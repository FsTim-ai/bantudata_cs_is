"""Builds an editable plain-text draft from a case. The user reviews it before the PDF is made."""

import secrets
from datetime import date

from .. import labels
from ..engine import analyze
from ..schemas import Answer, CaseInput, Certainty, DocumentType, ReportDraft, ReportSection
from ..sources import get_sources

TITLES = {
    DocumentType.SUMMARY: "Ringkasan Hasil Pemeriksaan Mandiri",
    DocumentType.LETTER: "Draf Surat Permohonan Pemeriksaan Data",
}
_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
_MONTHS = (
    "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember".split()
)
_CERTAINTY = {
    Certainty.OBSERVED_DIFFERENCE: "Ada perbedaan menurut keterangan pemohon",
    Certainty.NEEDS_CLARIFICATION: "Perlu diklarifikasi",
    Certainty.INSUFFICIENT_EVIDENCE: "Informasi belum cukup",
    Certainty.NO_ISSUE_IDENTIFIED: "Tidak ada indikator",
    Certainty.OFFICIAL_INFORMATION: "Informasi resmi",
}


def new_reference() -> str:
    """Random identifier. Contains no personal data."""
    suffix = "".join(secrets.choice(_ALPHABET) for _ in range(6))
    return f"BD-{date.today():%Y%m%d}-{suffix}"


def format_date(value: date) -> str:
    return f"{value.day} {_MONTHS[value.month - 1]} {value.year}"


def _lines(pairs) -> str:
    return "\n".join(f"{label}: {value}" for label, value in pairs)


def _bullets(items) -> str:
    return "\n".join(f"- {item}" for item in items)


def _region(case: CaseInput) -> str:
    parts = [
        f"Desa/Kelurahan {case.village}" if case.village else None,
        f"Kecamatan {case.district}" if case.district else None,
        case.regency,
        case.province,
    ]
    return ", ".join(p for p in parts if p)


def _family_summary(case: CaseInput) -> str:
    pairs = [
        ("Wilayah", _region(case)),
        ("Jumlah anggota keluarga", f"{case.household_size} orang"),
        ("Jumlah tanggungan", "Belum diketahui" if case.dependent_count is None else f"{case.dependent_count} orang"),
        ("Status tempat tinggal", labels.RESIDENCE[case.residence_status]),
        ("Kondisi tempat tinggal", labels.HOUSING[case.housing_condition]),
        ("Jenis pekerjaan", case.employment_type or "Belum diketahui"),
        ("Status pekerjaan", labels.EMPLOYMENT[case.employment_status]),
        ("Perkiraan penghasilan bulanan keluarga", labels.rupiah(case.income_monthly)),
        ("Perkiraan pengeluaran pokok bulanan", labels.rupiah(case.expenses_monthly)),
    ]
    if case.economic_notes:
        pairs.append(("Keterangan tambahan", case.economic_notes))
    if case.change_notes:
        pairs.append(("Perubahan kondisi", case.change_notes))
    return _lines(pairs)


def _history(case: CaseInput) -> str:
    return _lines(
        [
            ("Pernah menerima bantuan", labels.ANSWER[case.previously_received]),
            (
                "Jenis bantuan",
                "Tidak ada" if case.previously_received == Answer.NO else labels.assistance_names(case.assistance_types),
            ),
            ("Terakhir menerima", case.last_received_period or "Belum diketahui"),
        ]
    )


def _status(case: CaseInput) -> str:
    pairs = [
        ("Status saat ini", labels.CURRENT_STATUS[case.current_status]),
        ("Sumber informasi", labels.STATUS_SOURCE[case.status_source]),
        ("Sudah mengecek lewat kanal resmi", labels.ANSWER[case.official_check]),
        (
            "Tanggal pengecekan",
            format_date(case.status_checked_on) if case.status_checked_on else "Belum diketahui",
        ),
        ("Hasil pengecekan menurut pemohon", case.official_check_result or "Belum diketahui"),
    ]
    if case.desil is not None:
        pairs.append(("Desil", f"{case.desil} ({labels.DESIL_SOURCE[case.desil_source]})"))
    return _lines(pairs)


def _suggested_documents(case: CaseInput) -> str:
    available = [labels.DOCUMENTS[d] for d in case.documents]
    suggested = ["Kartu Keluarga dan KTP (dibawa, tidak perlu disalin ke dokumen ini)", "Foto kondisi rumah"]
    if case.previously_received == Answer.YES:
        suggested.append("Bukti pernah menerima bantuan, bila ada")
    if case.job_or_income_changed == Answer.YES:
        suggested.append("Keterangan perubahan pekerjaan atau penghasilan, bila ada")
    text = _bullets(suggested) + "\nPersyaratan yang berlaku mengikuti prosedur resmi setempat."
    if available:
        text += "\n\nSudah tersedia: " + ", ".join(available) + "."
    return text


def _questions(case: CaseInput) -> list[str]:
    questions = ["Bagaimana status keluarga kami dalam data yang digunakan saat ini?"]
    if case.previously_received == Answer.YES:
        questions.append("Apa alasan bantuan yang dulu diterima tidak lagi kami terima?")
    questions += [
        "Apakah ada data keluarga kami yang perlu diperbarui atau diperbaiki?",
        "Bagaimana langkah, persyaratan, dan perkiraan waktu pemeriksaan data?",
        "Bagaimana kami dapat memantau tindak lanjut permohonan ini?",
    ]
    return questions


def _sources(result) -> str:
    ids = list(dict.fromkeys(i for r in result.recommendations for i in r.source_ids))
    return _bullets(
        f"{s.title} ({s.publisher}), {s.url}, diperiksa {format_date(s.last_verified_at)}" for s in get_sources(ids)
    ) or "Tidak ada sumber khusus untuk kasus ini."


def _summary_sections(case: CaseInput, result) -> list[tuple[str, str]]:
    findings = "\n\n".join(
        f"{n}. {f.title} ({_CERTAINTY[f.certainty]})\n{f.explanation}"
        + ("\nDasar: " + "; ".join(f"{e.label} = {e.value}" for e in f.evidence) if f.evidence else "")
        for n, f in enumerate(result.findings, 1)
    )
    gaps = result.completeness.missing_information + result.completeness.optional_information
    return [
        ("Ringkasan kondisi keluarga (menurut pemohon)", _family_summary(case)),
        ("Riwayat bantuan yang dilaporkan", _history(case)),
        ("Status terkini yang dilaporkan", _status(case)),
        ("Hal yang perlu diklarifikasi", findings),
        ("Informasi yang belum tersedia", _bullets(gaps) or "Tidak ada."),
        ("Dokumen pendukung yang disarankan", _suggested_documents(case)),
        ("Pertanyaan untuk petugas", _bullets(_questions(case))),
        ("Langkah tindak lanjut", _bullets(f"{r.title}. {r.detail}" for r in result.recommendations)),
        ("Sumber informasi", _sources(result)),
    ]


def _letter_sections(case: CaseInput, result) -> list[tuple[str, str]]:
    village = case.village or "[nama desa/kelurahan]"
    points = [f.title for f in result.findings if f.certainty != Certainty.NO_ISSUE_IDENTIFIED]
    return [
        (
            "Tujuan surat",
            f"{village}, {format_date(date.today())}\n\nKepada Yth.\nKepala Desa/Lurah {village}\n"
            f"u.p. petugas yang menangani data sosial\ndi {case.regency}\n\n"
            "Perihal: Permohonan pemeriksaan dan pemutakhiran data sosial ekonomi keluarga",
        ),
        (
            "Pembuka",
            "Dengan hormat,\n\nSaya yang bertanda tangan di bawah ini:\nNama: [isi nama Anda]\n"
            f"Alamat: [isi alamat], {_region(case)}\n\n"
            "dengan ini memohon pemeriksaan data sosial ekonomi keluarga saya.",
        ),
        ("Riwayat dan status bantuan", _history(case) + "\n" + _status(case)),
        ("Kondisi keluarga saat ini", _family_summary(case)),
        ("Hal yang mohon diperiksa", _bullets(points) or "- Kesesuaian data keluarga saya."),
        ("Pertanyaan", _bullets(_questions(case))),
        (
            "Penutup",
            "Saya memahami bahwa permohonan ini tidak menjamin pemberian bantuan, dan bahwa keputusan "
            "berada pada pihak yang berwenang. Saya bersedia memberikan keterangan dan dokumen yang "
            "diperlukan sesuai prosedur.\n\nAtas perhatian Bapak/Ibu, saya ucapkan terima kasih.\n\n"
            "Hormat saya,\n\n\n\n[nama dan tanda tangan pemohon]",
        ),
    ]


def build_draft(case: CaseInput, document_type: DocumentType, reference: str | None = None) -> ReportDraft:
    result = analyze(case)
    make = _summary_sections if document_type == DocumentType.SUMMARY else _letter_sections
    return ReportDraft(
        document_type=document_type,
        reference=reference or new_reference(),
        sections=[ReportSection(heading=h, body=b[:5000]) for h, b in make(case, result)],
    )
