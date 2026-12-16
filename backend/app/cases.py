"""Opt-in storage of cases, protected by a per-case secret token."""

import hashlib
import secrets
import uuid
from datetime import UTC, timedelta

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from sqlalchemy.orm import Session

from .config import Settings, get_settings
from .db import (
    AssistanceHistory,
    Case,
    CaseFinding,
    HouseholdProfile,
    ReportMetadata,
    get_db,
    purge_expired,
    utcnow,
)
from .engine import analyze
from .reports.builder import build_draft, new_reference
from .reports.pdf import render_pdf
from .schemas import (
    AnalysisResult,
    CaseCreated,
    CaseCreateRequest,
    CaseDetail,
    CaseInput,
    CaseReportCreated,
    CaseReportRequest,
    CaseStatusUpdate,
    DocumentType,
    Finding,
    Recommendation,
)

router = APIRouter(prefix="/api/v1/cases", tags=["Kasus tersimpan"])

_PROFILE_FIELDS = (
    "household_size",
    "dependent_count",
    "residence_status",
    "employment_type",
    "employment_status",
    "income_monthly",
    "expenses_monthly",
    "housing_condition",
    "economic_notes",
    "family_members_changed",
    "job_or_income_changed",
    "admin_data_issue",
    "change_notes",
    "desil",
    "desil_source",
    "has_supporting_documents",
    "documents",
)


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _aware(value):
    # SQLite drops the timezone; every stored timestamp is UTC.
    return value if value.tzinfo else value.replace(tzinfo=UTC)


def require_storage(settings: Settings = Depends(get_settings)) -> Settings:
    if not settings.allow_case_storage:
        raise HTTPException(403, "Penyimpanan kasus dinonaktifkan di server ini.")
    return settings


def owned_case(
    case_id: uuid.UUID,
    x_case_token: str = Header("", max_length=100),
    db: Session = Depends(get_db),
) -> Case:
    case = db.get(Case, case_id)
    if case is not None and _aware(case.retention_expires_at) <= utcnow():
        db.delete(case)
        db.commit()
        case = None
    # Same answer for "does not exist" and "not yours", so existence is not revealed.
    if case is None or not secrets.compare_digest(case.access_token_hash, _hash(x_case_token)):
        raise HTTPException(404, "Kasus tidak ditemukan.")
    return case


def _to_input(case: Case) -> CaseInput:
    first = case.histories[0]
    return CaseInput(
        province=case.province,
        regency=case.regency,
        district=case.district,
        village=case.village,
        previously_received=first.previously_received,
        current_status=first.reported_current_status,
        official_check=first.official_check,
        assistance_types=[h.assistance_type for h in case.histories if h.assistance_type],
        last_received_period=first.last_received_period,
        status_source=first.status_source,
        official_check_result=first.official_check_result,
        status_checked_on=first.status_checked_at,
        **{name: getattr(case.profile, name) for name in _PROFILE_FIELDS},
    )


def _run_analysis(case: Case, db: Session) -> AnalysisResult:
    result = analyze(_to_input(case))
    case.findings = [
        CaseFinding(
            rule_id=f.rule_id,
            code=f.code,
            category=f.category,
            title=f.title,
            evidence_summary=[e.model_dump() for e in f.evidence],
            explanation=f.explanation,
            certainty_status=f.certainty,
            recommended_action=f.recommended_action,
            rule_version=f.rule_version,
            created_at=f.checked_at,
        )
        for f in result.findings
    ]
    if case.status == "draft":
        case.status = "analyzed"
    db.commit()
    return result


@router.post("", response_model=CaseCreated, status_code=201)
def create_case(
    payload: CaseCreateRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(require_storage),
):
    purge_expired(db)
    data = payload.case.model_dump(mode="json")
    token = secrets.token_urlsafe(32)
    case = Case(
        case_reference=new_reference(),
        access_token_hash=_hash(token),
        province=data["province"],
        regency=data["regency"],
        district=data["district"],
        village=data["village"],
        retention_expires_at=utcnow() + timedelta(days=settings.data_retention_days),
        profile=HouseholdProfile(**{name: data[name] for name in _PROFILE_FIELDS}),
        histories=[
            AssistanceHistory(
                assistance_type=kind,
                previously_received=data["previously_received"],
                last_received_period=data["last_received_period"],
                reported_current_status=data["current_status"],
                status_source=data["status_source"],
                official_check=data["official_check"],
                official_check_result=data["official_check_result"],
                status_checked_at=payload.case.status_checked_on,
            )
            for kind in (data["assistance_types"] or [None])
        ],
    )
    db.add(case)
    db.commit()
    return CaseCreated(
        case_id=str(case.id),
        case_reference=case.case_reference,
        access_token=token,
        expires_at=_aware(case.retention_expires_at),
    )


@router.get("/{case_id}", response_model=CaseDetail)
def read_case(case: Case = Depends(owned_case)):
    return CaseDetail(
        case_id=str(case.id),
        case_reference=case.case_reference,
        status=case.status,
        created_at=_aware(case.created_at),
        expires_at=_aware(case.retention_expires_at),
        case=_to_input(case),
    )


@router.post("/{case_id}/analyze", response_model=AnalysisResult)
def analyze_case(case: Case = Depends(owned_case), db: Session = Depends(get_db)):
    return _run_analysis(db.merge(case), db)


@router.get("/{case_id}/findings", response_model=list[Finding])
def case_findings(case: Case = Depends(owned_case)):
    return [
        Finding(
            rule_id=f.rule_id,
            code=f.code,
            category=f.category,
            title=f.title,
            explanation=f.explanation,
            evidence=f.evidence_summary,
            certainty=f.certainty_status,
            recommended_action=f.recommended_action,
            rule_version=f.rule_version,
            checked_at=_aware(f.created_at),
        )
        for f in sorted(case.findings, key=lambda item: item.rule_id)
    ]


@router.get("/{case_id}/recommendations", response_model=list[Recommendation])
def case_recommendations(case: Case = Depends(owned_case)):
    return analyze(_to_input(case)).recommendations


@router.post("/{case_id}/reports", response_model=CaseReportCreated, status_code=201)
def create_report(
    payload: CaseReportRequest,
    case: Case = Depends(owned_case),
    db: Session = Depends(get_db),
):
    case = db.merge(case)
    draft = build_draft(_to_input(case), payload.document_type, case.case_reference)
    report = ReportMetadata(document_type=payload.document_type, expires_at=case.retention_expires_at)
    case.reports.append(report)
    case.status = "report_generated"
    db.commit()
    return CaseReportCreated(report_id=str(report.id), draft=draft)


@router.get("/{case_id}/reports/{report_id}")
def download_report(report_id: uuid.UUID, case: Case = Depends(owned_case)):
    report = next((r for r in case.reports if r.id == report_id), None)
    if report is None:
        raise HTTPException(404, "Laporan tidak ditemukan.")
    draft = build_draft(_to_input(case), DocumentType(report.document_type), case.case_reference)
    return Response(
        render_pdf(draft),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="bantudata-{case.case_reference}.pdf"'},
    )


@router.patch("/{case_id}", response_model=CaseDetail)
def close_case(payload: CaseStatusUpdate, case: Case = Depends(owned_case), db: Session = Depends(get_db)):
    case = db.merge(case)
    case.status = payload.status
    db.commit()
    return read_case(case)


@router.delete("/{case_id}", status_code=204)
def delete_case(case: Case = Depends(owned_case), db: Session = Depends(get_db)):
    db.delete(db.merge(case))
    db.commit()
    return Response(status_code=204)
