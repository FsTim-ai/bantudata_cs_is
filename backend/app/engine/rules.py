"""Transparent rule-based issue detection.

Rules describe what to *check*, never whether someone is eligible. A rule fires only on an explicit
answer; an unanswered question is never treated as "no". Income has no threshold rule on purpose:
there is no verified official basis for one.

OFFICIAL_INFORMATION is never produced here: the app cannot verify anything a user reports.
"""

from collections.abc import Callable
from datetime import UTC, datetime
from typing import NamedTuple

from ..labels import (
    ANSWER,
    CURRENT_STATUS,
    DESIL_SOURCE,
    EMPLOYMENT,
    HOUSING,
    STATUS_SOURCE,
    assistance_names,
    rupiah,
)
from ..schemas import (
    Answer,
    CaseInput,
    Certainty,
    CurrentStatus,
    DesilSource,
    EmploymentStatus,
    Evidence,
    Finding,
    HousingCondition,
)

RULE_VERSION = "1.0.0"


class Rule(NamedTuple):
    rule_id: str
    code: str
    category: str
    title: str
    certainty: Certainty
    applies: Callable[[CaseInput], bool]
    evidence: Callable[[CaseInput], list[Evidence]]
    explanation: str
    action: str


def _ev(label: str, value: str) -> Evidence:
    origin = "unknown" if value == "Belum diketahui" else "reported"
    return Evidence(label=label, value=value, origin=origin)


def _economic_evidence(case: CaseInput) -> list[Evidence]:
    """Circumstances worth telling an officer about. Empty list means the rule does not apply."""
    items: list[Evidence] = []
    if case.employment_status in {
        EmploymentStatus.UNEMPLOYED,
        EmploymentStatus.INFORMAL,
        EmploymentStatus.NOT_PERMANENT,
    }:
        items.append(_ev("Status pekerjaan", EMPLOYMENT[case.employment_status]))
    if case.housing_condition in {HousingCondition.MINOR_DAMAGE, HousingCondition.MAJOR_DAMAGE}:
        items.append(_ev("Kondisi tempat tinggal", HOUSING[case.housing_condition]))
    if (
        case.income_monthly is not None
        and case.expenses_monthly is not None
        and case.expenses_monthly > case.income_monthly
    ):
        items.append(_ev("Penghasilan bulanan", rupiah(case.income_monthly)))
        items.append(_ev("Pengeluaran pokok bulanan", rupiah(case.expenses_monthly)))
    if case.economic_notes:
        items.append(_ev("Catatan Anda", case.economic_notes))
    return items


RULES: tuple[Rule, ...] = (
    Rule(
        "R01",
        "ASSISTANCE_STATUS_CHANGE",
        "Perbedaan riwayat dan status bantuan",
        "Dulu menerima, sekarang tidak",
        Certainty.OBSERVED_DIFFERENCE,
        lambda c: c.previously_received == Answer.YES and c.current_status == CurrentStatus.NOT_RECEIVING,
        lambda c: [
            _ev("Pernah menerima", assistance_names(c.assistance_types)),
            _ev("Terakhir menerima", c.last_received_period or "Belum diketahui"),
            _ev("Status saat ini", CURRENT_STATUS[c.current_status]),
        ],
        "Riwayat bantuan yang Anda sampaikan berbeda dari status saat ini. Perbedaan ini belum "
        "menunjukkan adanya kesalahan data; penyebabnya perlu ditanyakan.",
        "Minta penjelasan status dan alasan perubahannya melalui desa/kelurahan atau Dinas Sosial.",
    ),
    Rule(
        "R02",
        "FAMILY_DATA_REVIEW",
        "Informasi keluarga mungkin belum diperbarui",
        "Anggota keluarga berubah",
        Certainty.NEEDS_CLARIFICATION,
        lambda c: c.family_members_changed == Answer.YES,
        lambda c: [
            _ev("Perubahan anggota keluarga", ANSWER[c.family_members_changed]),
            _ev("Jumlah anggota saat ini", f"{c.household_size} orang"),
        ],
        "Anda menyebut susunan keluarga berubah. Data yang tercatat mungkin belum mencerminkan perubahan itu.",
        "Tanyakan prosedur pemutakhiran data keluarga kepada desa/kelurahan.",
    ),
    Rule(
        "R03",
        "EMPLOYMENT_INCOME_UPDATE",
        "Informasi keluarga mungkin belum diperbarui",
        "Pekerjaan atau penghasilan berubah",
        Certainty.NEEDS_CLARIFICATION,
        lambda c: c.job_or_income_changed == Answer.YES,
        lambda c: [
            _ev("Perubahan pekerjaan atau penghasilan", ANSWER[c.job_or_income_changed]),
            _ev("Status pekerjaan saat ini", EMPLOYMENT[c.employment_status]),
            _ev("Penghasilan bulanan saat ini", rupiah(c.income_monthly)),
        ],
        "Anda menyebut pekerjaan atau penghasilan berubah. Kondisi terbaru mungkin perlu disampaikan.",
        "Sampaikan kondisi terbaru saat meminta pemutakhiran data.",
    ),
    Rule(
        "R04",
        "ADMIN_DATA_CLARIFICATION",
        "Informasi administrasi perlu diklarifikasi",
        "Data kependudukan perlu diperiksa",
        Certainty.NEEDS_CLARIFICATION,
        lambda c: c.admin_data_issue == Answer.YES,
        lambda c: [_ev("Data identitas atau kependudukan perlu diperiksa", ANSWER[c.admin_data_issue])],
        "Anda menilai ada informasi identitas atau kependudukan yang perlu diperiksa.",
        "Cocokkan KTP dan Kartu Keluarga, lalu minta petunjuk ke Dinas Kependudukan dan Pencatatan Sipil "
        "atau desa/kelurahan.",
    ),
    Rule(
        "R05",
        "OFFICIAL_STATUS_UNCONFIRMED",
        "Status perlu dikonfirmasi",
        "Status resmi belum terkonfirmasi",
        Certainty.INSUFFICIENT_EVIDENCE,
        lambda c: c.official_check != Answer.YES,
        lambda c: [
            _ev("Sudah mengecek lewat kanal resmi", ANSWER[c.official_check]),
            _ev("Sumber informasi status", STATUS_SOURCE[c.status_source]),
        ],
        "Status terkini belum dikonfirmasi melalui sumber resmi.",
        "Lakukan pengecekan di situs atau aplikasi Cek Bansos, atau tanyakan ke desa/kelurahan.",
    ),
    Rule(
        "R06",
        "CURRENT_STATUS_UNKNOWN",
        "Informasi belum cukup",
        "Status bantuan saat ini belum diketahui",
        Certainty.INSUFFICIENT_EVIDENCE,
        lambda c: c.current_status == CurrentStatus.UNKNOWN,
        lambda c: [_ev("Status saat ini", CURRENT_STATUS[c.current_status])],
        "Tanpa mengetahui status saat ini, belum bisa disimpulkan apakah ada perubahan.",
        "Cari tahu status saat ini sebelum mengajukan keberatan.",
    ),
    Rule(
        "R07",
        "HISTORY_UNKNOWN",
        "Informasi belum cukup",
        "Riwayat bantuan belum diketahui",
        Certainty.INSUFFICIENT_EVIDENCE,
        lambda c: c.previously_received == Answer.UNKNOWN,
        lambda c: [_ev("Pernah menerima bantuan", ANSWER[c.previously_received])],
        "Riwayat bantuan belum diketahui, sehingga tidak bisa dibandingkan dengan status sekarang.",
        "Tanyakan kepada anggota keluarga atau desa/kelurahan tentang riwayat bantuan.",
    ),
    Rule(
        "R08",
        "ECONOMIC_CONDITION_TO_REPORT",
        "Kondisi ekonomi untuk disampaikan",
        "Sampaikan kondisi ekonomi Anda",
        Certainty.NEEDS_CLARIFICATION,
        lambda c: bool(_economic_evidence(c)),
        _economic_evidence,
        "Ada kondisi yang sebaiknya Anda sampaikan saat meminta pemeriksaan. Ini bukan penilaian "
        "bahwa Anda berhak atau tidak berhak atas bantuan.",
        "Siapkan keterangan atau foto yang menggambarkan kondisi tersebut.",
    ),
    Rule(
        "R09",
        "DESIL_UNCONFIRMED",
        "Status perlu dikonfirmasi",
        "Angka desil belum terkonfirmasi",
        Certainty.NEEDS_CLARIFICATION,
        lambda c: c.desil is not None and c.desil_source != DesilSource.OFFICIAL,
        lambda c: [_ev("Desil", f"{c.desil} ({DESIL_SOURCE[c.desil_source]})")],
        "Angka desil yang Anda isi bukan dari pengecekan resmi, jadi jangan dijadikan dasar kesimpulan.",
        "Periksa desil keluarga melalui Cek Bansos atau tanyakan ke desa/kelurahan.",
    ),
)


def _finding(rule_id, code, category, title, certainty, explanation, action, evidence, now) -> Finding:
    return Finding(
        rule_id=rule_id,
        code=code,
        category=category,
        title=title,
        certainty=certainty,
        explanation=explanation,
        recommended_action=action,
        evidence=evidence,
        rule_version=RULE_VERSION,
        checked_at=now,
    )


def detect_issues(case: CaseInput) -> list[Finding]:
    now = datetime.now(UTC)
    findings = [
        _finding(
            r.rule_id, r.code, r.category, r.title, r.certainty, r.explanation, r.action, r.evidence(case), now
        )
        for r in RULES
        if r.applies(case)
    ]
    if not findings:
        findings.append(
            _finding(
                "R00",
                "NO_ISSUE_IDENTIFIED",
                "Tidak ada indikator",
                "Tidak ada hal yang terdeteksi",
                Certainty.NO_ISSUE_IDENTIFIED,
                "Tidak ada aturan yang terpicu. Ini tidak berarti data pemerintah pasti benar, "
                "karena pemeriksaan ini terbatas pada jawaban Anda.",
                "Pastikan jawaban sudah lengkap dan cek status melalui kanal resmi.",
                [],
                now,
            )
        )
    return findings
