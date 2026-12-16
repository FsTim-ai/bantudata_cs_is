import itertools
import re

import pytest
from pydantic import ValidationError

from app.demo import DEMO_CASE
from app.engine import analyze
from app.reports.builder import build_draft
from app.schemas import CaseInput, Certainty

BASE = dict(
    province="Jawa Barat",
    regency="Kabupaten Uji",
    household_size=3,
    previously_received="no",
    current_status="not_receiving",
    official_check="yes",
    status_source="cek_bansos_web",
)


def make(**overrides) -> CaseInput:
    return CaseInput(**{**BASE, **overrides})


def codes(case: CaseInput) -> set[str]:
    return {f.code for f in analyze(case).findings}


def test_demo_case_matches_expected_result():
    result = analyze(DEMO_CASE)
    assert {f.code for f in result.findings} == {"ASSISTANCE_STATUS_CHANGE", "OFFICIAL_STATUS_UNCONFIRMED"}
    assert result.recommendations[0].id == "check_official_status"
    assert "make_report" in [r.id for r in result.recommendations]


def test_never_received_is_not_a_status_change():
    assert "ASSISTANCE_STATUS_CHANGE" not in codes(make())


def test_unknown_current_status():
    found = codes(make(current_status="unknown", previously_received="yes"))
    assert "CURRENT_STATUS_UNKNOWN" in found
    assert "ASSISTANCE_STATUS_CHANGE" not in found


@pytest.mark.parametrize("answer", ["no", "unknown"])
def test_official_status_not_checked(answer):
    assert "OFFICIAL_STATUS_UNCONFIRMED" in codes(make(official_check=answer))


def test_unknown_income_is_not_zero():
    unknown, zero = make(income_monthly=None), make(income_monthly=0)
    assert unknown.income_monthly is None and zero.income_monthly == 0
    assert any("belum diketahui" in w for w in analyze(unknown).warnings)
    assert not any("Penghasilan bulanan belum" in w for w in analyze(zero).warnings)
    assert "Rp0" in build_draft(zero, "ringkasan").sections[0].body
    assert "penghasilan bulanan keluarga: Belum diketahui" in build_draft(unknown, "ringkasan").sections[0].body


def test_blank_strings_become_unknown():
    case = make(income_monthly="", desil="", village="  ")
    assert case.income_monthly is None and case.desil is None and case.village is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"household_size": 0},
        {"household_size": 31},
        {"dependent_count": 4},
        {"income_monthly": -1},
        {"status_checked_on": "2999-01-01"},
        {"last_received_period": "2999-01"},
        {"economic_notes": "NIK saya 3201 0112 3456 7890"},
        {"nik": "x"},
    ],
)
def test_invalid_input_rejected(overrides):
    with pytest.raises(ValidationError):
        make(**overrides)


def test_job_and_family_changes():
    found = codes(make(family_members_changed="yes", job_or_income_changed="yes"))
    assert {"FAMILY_DATA_REVIEW", "EMPLOYMENT_INCOME_UPDATE"} <= found


def test_unanswered_questions_do_not_trigger_or_clear_rules():
    found = codes(make())
    assert not found & {"FAMILY_DATA_REVIEW", "EMPLOYMENT_INCOME_UPDATE", "ADMIN_DATA_CLARIFICATION"}


def test_no_rule_fires():
    result = analyze(make(previously_received="yes", current_status="receiving"))
    assert [f.certainty for f in result.findings] == [Certainty.NO_ISSUE_IDENTIFIED]
    assert "tidak berarti data pemerintah pasti benar" in result.findings[0].explanation


def test_income_alone_never_triggers_a_finding():
    assert codes(make(income_monthly=0)) == codes(make(income_monthly=100_000_000))


def test_unconfirmed_desil():
    assert "DESIL_UNCONFIRMED" in codes(make(desil=2, desil_source="perkiraan"))
    assert "DESIL_UNCONFIRMED" not in codes(make(desil=2, desil_source="pengecekan_resmi"))


def test_report_ready_flag_does_not_block_report():
    case = make(previously_received="unknown", status_source="unknown")
    assert analyze(case).completeness.ready_for_report is False
    assert build_draft(case, "surat_permohonan").sections


def test_no_output_ever_decides_eligibility():
    forbidden = re.compile(
        r"(?<!bukan penilaian bahwa )(anda )?(pasti|dinyatakan) (layak|berhak|menerima)"
        r"|akan menerima bantuan|pemerintah (telah )?(salah|melakukan kesalahan)",
        re.IGNORECASE,
    )
    options = itertools.product(
        ["yes", "no", "unknown"],
        ["receiving", "not_receiving", "unknown"],
        [None, 0, 50_000_000],
        ["unknown", "rusak_berat"],
    )
    for previously, current, income, housing in options:
        case = make(
            previously_received=previously,
            current_status=current,
            income_monthly=income,
            housing_condition=housing,
            employment_status="menganggur",
        )
        text = analyze(case).model_dump_json()
        for kind in ("ringkasan", "surat_permohonan"):
            text += build_draft(case, kind).model_dump_json()
        assert not forbidden.search(text)
        assert all(f.certainty != Certainty.OFFICIAL_INFORMATION for f in analyze(case).findings)


def test_findings_are_explainable():
    for finding in analyze(DEMO_CASE).findings:
        assert finding.rule_id and finding.explanation and finding.recommended_action
        assert finding.evidence and finding.rule_version
