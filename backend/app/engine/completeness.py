"""What is still unknown. A report can always be made; gaps are simply marked."""

from ..schemas import Answer, CaseInput, Completeness, CurrentStatus, EmploymentStatus, StatusSource


def check_completeness(case: CaseInput) -> Completeness:
    required = [
        (case.previously_received == Answer.UNKNOWN, "Riwayat bantuan sebelumnya"),
        (case.current_status == CurrentStatus.UNKNOWN, "Status bantuan saat ini"),
        (case.status_source == StatusSource.UNKNOWN, "Sumber informasi status"),
        (
            case.income_monthly is None and case.employment_status == EmploymentStatus.UNKNOWN,
            "Ringkasan kondisi ekonomi (penghasilan atau status pekerjaan)",
        ),
    ]
    optional = [
        (
            Answer.UNKNOWN in (case.family_members_changed, case.job_or_income_changed),
            "Perubahan kondisi keluarga",
        ),
        (case.has_supporting_documents == Answer.UNKNOWN, "Ketersediaan dokumen pendukung"),
        (case.desil is None, "Angka desil dari pengecekan resmi"),
        (case.expenses_monthly is None, "Perkiraan pengeluaran pokok"),
    ]
    missing = [label for is_missing, label in required if is_missing]
    return Completeness(
        ready_for_report=not missing,
        missing_information=missing,
        optional_information=[label for is_missing, label in optional if is_missing],
    )
