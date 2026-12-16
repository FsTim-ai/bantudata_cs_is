"""Request/response schemas. Unknown values stay unknown: never coerced to zero or "no"."""

from datetime import date, datetime
from enum import StrEnum
from typing import Annotated

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, field_validator, model_validator

from .privacy import ID_NUMBER_MESSAGE, contains_id_number


def _no_id_number(value: str) -> str:
    if contains_id_number(value):
        raise ValueError(ID_NUMBER_MESSAGE)
    return value


def _blank_to_none(value):
    if isinstance(value, str) and not value.strip():
        return None
    return value


def _text(max_length: int):
    return Annotated[str, Field(max_length=max_length), AfterValidator(str.strip), AfterValidator(_no_id_number)]


def _optional_text(max_length: int):
    return Annotated[_text(max_length) | None, BeforeValidator(_blank_to_none)]


Money = Annotated[Annotated[int, Field(ge=0, le=1_000_000_000)] | None, BeforeValidator(_blank_to_none)]

Period = Annotated[str, Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")]


class Answer(StrEnum):
    YES = "yes"
    NO = "no"
    UNKNOWN = "unknown"


class ResidenceStatus(StrEnum):
    OWNED = "milik_sendiri"
    RENTED = "sewa"
    LODGING = "menumpang"
    OTHER = "lainnya"
    UNKNOWN = "unknown"


class EmploymentStatus(StrEnum):
    PERMANENT = "tetap"
    NOT_PERMANENT = "tidak_tetap"
    INFORMAL = "informal"
    UNEMPLOYED = "menganggur"
    OTHER = "lainnya"
    UNKNOWN = "unknown"


class HousingCondition(StrEnum):
    GOOD = "layak"
    MINOR_DAMAGE = "rusak_ringan"
    MAJOR_DAMAGE = "rusak_berat"
    UNKNOWN = "unknown"


class AssistanceType(StrEnum):
    PKH = "pkh"
    SEMBAKO = "bpnt_sembako"
    PBI_JK = "pbi_jk"
    BLT = "blt"
    OTHER = "lainnya"


class CurrentStatus(StrEnum):
    RECEIVING = "receiving"
    NOT_RECEIVING = "not_receiving"
    UNKNOWN = "unknown"


class StatusSource(StrEnum):
    CEK_BANSOS_WEB = "cek_bansos_web"
    CEK_BANSOS_APP = "cek_bansos_app"
    VILLAGE = "desa_kelurahan"
    SOCIAL_OFFICE = "dinas_sosial"
    COMPANION = "pendamping_sosial"
    BANK_POST = "bank_atau_pos"
    INFORMAL = "kabar_tidak_resmi"
    OTHER = "lainnya"
    UNKNOWN = "unknown"


class DesilSource(StrEnum):
    OFFICIAL = "pengecekan_resmi"
    ESTIMATE = "perkiraan"
    UNKNOWN = "unknown"


class SupportingDocument(StrEnum):
    FAMILY_CARD = "kartu_keluarga"
    ID_CARD = "ktp"
    HOUSE_PHOTO = "foto_rumah"
    INCOME_PROOF = "keterangan_penghasilan"
    ASSISTANCE_PROOF = "bukti_pernah_menerima"
    STATUS_SCREENSHOT = "tangkapan_layar_status"
    OTHER = "lainnya"


class CaseInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # Required
    province: _text(60) = Field(min_length=2)
    regency: _text(80) = Field(min_length=2)
    household_size: int = Field(ge=1, le=30)
    previously_received: Answer
    current_status: CurrentStatus
    official_check: Answer

    # Optional
    district: _optional_text(80) = None
    village: _optional_text(80) = None
    residence_status: ResidenceStatus = ResidenceStatus.UNKNOWN
    employment_type: _optional_text(100) = None
    employment_status: EmploymentStatus = EmploymentStatus.UNKNOWN
    income_monthly: Money = None
    expenses_monthly: Money = None
    dependent_count: Annotated[Annotated[int, Field(ge=0, le=30)] | None, BeforeValidator(_blank_to_none)] = None
    housing_condition: HousingCondition = HousingCondition.UNKNOWN
    economic_notes: _optional_text(600) = None

    assistance_types: list[AssistanceType] = Field(default_factory=list, max_length=5)
    last_received_period: Annotated[Period | None, BeforeValidator(_blank_to_none)] = None
    status_source: StatusSource = StatusSource.UNKNOWN
    official_check_result: _optional_text(500) = None
    status_checked_on: Annotated[date | None, BeforeValidator(_blank_to_none)] = None

    family_members_changed: Answer = Answer.UNKNOWN
    job_or_income_changed: Answer = Answer.UNKNOWN
    admin_data_issue: Answer = Answer.UNKNOWN
    change_notes: _optional_text(600) = None
    desil: Annotated[Annotated[int, Field(ge=1, le=10)] | None, BeforeValidator(_blank_to_none)] = None
    desil_source: DesilSource = DesilSource.UNKNOWN
    has_supporting_documents: Answer = Answer.UNKNOWN
    documents: list[SupportingDocument] = Field(default_factory=list, max_length=7)

    @field_validator("assistance_types", "documents")
    @classmethod
    def unique_values(cls, values):
        return list(dict.fromkeys(values))

    @field_validator("last_received_period")
    @classmethod
    def period_in_range(cls, value):
        if value and not ("2000-01" <= value <= date.today().strftime("%Y-%m")):
            raise ValueError("Periode harus antara tahun 2000 dan bulan ini.")
        return value

    @field_validator("status_checked_on")
    @classmethod
    def check_date_in_range(cls, value):
        if value and not (date(2000, 1, 1) <= value <= date.today()):
            raise ValueError("Tanggal pengecekan tidak boleh di masa depan.")
        return value

    @model_validator(mode="after")
    def dependents_within_household(self):
        if self.dependent_count is not None and self.dependent_count > self.household_size:
            raise ValueError("Jumlah tanggungan tidak boleh melebihi jumlah anggota keluarga.")
        return self


class Certainty(StrEnum):
    OBSERVED_DIFFERENCE = "OBSERVED_DIFFERENCE"
    NEEDS_CLARIFICATION = "NEEDS_CLARIFICATION"
    INSUFFICIENT_EVIDENCE = "INSUFFICIENT_EVIDENCE"
    OFFICIAL_INFORMATION = "OFFICIAL_INFORMATION"
    NO_ISSUE_IDENTIFIED = "NO_ISSUE_IDENTIFIED"


class Evidence(BaseModel):
    label: str
    value: str
    origin: str  # "reported" (by the user) or "unknown"


class Finding(BaseModel):
    rule_id: str
    code: str
    category: str
    title: str
    explanation: str
    evidence: list[Evidence]
    certainty: Certainty
    recommended_action: str
    rule_version: str
    checked_at: datetime


class Recommendation(BaseModel):
    id: str
    priority: int
    title: str
    detail: str
    source_ids: list[str]


class Completeness(BaseModel):
    ready_for_report: bool
    missing_information: list[str]
    optional_information: list[str]


class AnalysisResult(BaseModel):
    findings: list[Finding]
    recommendations: list[Recommendation]
    completeness: Completeness
    warnings: list[str]
    rule_version: str
    disclaimer: str


class DocumentType(StrEnum):
    SUMMARY = "ringkasan"
    LETTER = "surat_permohonan"


class ReportSection(BaseModel):
    model_config = ConfigDict(extra="forbid")

    heading: _text(120)
    body: _text(5000)


Reference = Annotated[str, Field(pattern=r"^BD-\d{8}-[A-Z2-9]{6}$")]


class ReportDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_type: DocumentType
    reference: Reference
    sections: list[ReportSection] = Field(min_length=1, max_length=20)


class DraftRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    case: CaseInput
    document_type: DocumentType
    reference: Reference | None = None


class CaseCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    case: CaseInput
    consent_to_store: bool

    @field_validator("consent_to_store")
    @classmethod
    def consent_required(cls, value):
        if not value:
            raise ValueError("Penyimpanan memerlukan persetujuan Anda.")
        return value


class CaseCreated(BaseModel):
    case_id: str
    case_reference: str
    access_token: str
    expires_at: datetime


class CaseDetail(BaseModel):
    case_id: str
    case_reference: str
    status: str
    created_at: datetime
    expires_at: datetime
    case: CaseInput


class CaseStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: str = Field(pattern=r"^closed$")


class CaseReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_type: DocumentType


class CaseReportCreated(BaseModel):
    report_id: str
    draft: ReportDraft


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: str = Field(min_length=3, max_length=800)


class Source(BaseModel):
    id: str
    title: str
    publisher: str
    url: str
    publication_date: date | None
    last_verified_at: date
    note: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source]
    mode: str  # "ai" or "panduan" (rule-based fallback)
    notices: list[str]
