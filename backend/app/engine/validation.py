"""Non-blocking warnings. Hard validation lives in schemas.CaseInput."""

from ..schemas import Answer, CaseInput, CurrentStatus, DesilSource, StatusSource

_UNOFFICIAL_SOURCES = {StatusSource.INFORMAL, StatusSource.OTHER, StatusSource.UNKNOWN}


def collect_warnings(case: CaseInput) -> list[str]:
    warnings: list[str] = []
    if case.income_monthly is None:
        warnings.append("Penghasilan bulanan belum diisi, sehingga dicatat sebagai belum diketahui (bukan nol).")
    if case.official_check == Answer.YES and case.status_source in _UNOFFICIAL_SOURCES:
        warnings.append(
            "Anda menyatakan sudah mengecek secara resmi, tetapi sumber informasinya belum jelas. "
            "Periksa kembali jawaban tersebut."
        )
    if case.previously_received == Answer.NO and (case.assistance_types or case.last_received_period):
        warnings.append("Anda menjawab belum pernah menerima bantuan, tetapi mengisi rincian bantuan.")
    if case.previously_received == Answer.NO and case.current_status == CurrentStatus.RECEIVING:
        warnings.append("Jawaban 'belum pernah menerima' bertentangan dengan 'masih menerima'.")
    if case.desil is not None and case.desil_source == DesilSource.UNKNOWN:
        warnings.append("Asal angka desil belum diisi, sehingga diperlakukan sebagai belum terkonfirmasi.")
    return warnings
