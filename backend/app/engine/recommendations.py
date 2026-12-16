"""Next steps, ordered by what needs doing first. Not a prediction of any outcome."""

from ..schemas import CaseInput, Finding, Recommendation

_CHECK = Recommendation(
    id="check_official_status",
    priority=1,
    title="Cek status melalui kanal resmi",
    detail=(
        "Buka cekbansos.kemensos.go.id atau aplikasi Cek Bansos. Masukkan NIK hanya di kanal resmi, "
        "jangan di BantuData. Catat tanggal dan hasilnya."
    ),
    source_ids=["cekbansos"],
)
_CLARIFY = Recommendation(
    id="clarify_status",
    priority=2,
    title="Minta penjelasan tentang perubahan status",
    detail=(
        "Datangi desa/kelurahan atau Dinas Sosial dan tanyakan status serta alasannya. Pusat layanan "
        "021-171 juga disebut menerima usul dan sanggah."
    ),
    source_ids=["cekbansos", "infopublik-pengaduan"],
)
_UPDATE = Recommendation(
    id="ask_data_update",
    priority=3,
    title="Tanyakan prosedur pemutakhiran data",
    detail=(
        "Data dapat diperbarui lewat desa/kelurahan, Dinas Sosial, atau aplikasi Cek Bansos dengan "
        "menyampaikan kondisi yang sebenarnya."
    ),
    source_ids=["cekbansos"],
)
_DOCUMENTS = Recommendation(
    id="review_documents",
    priority=3,
    title="Periksa dokumen kependudukan",
    detail="Cocokkan KTP dan Kartu Keluarga dengan kondisi sebenarnya sebelum bertanya kepada petugas.",
    source_ids=[],
)
_GATHER = Recommendation(
    id="gather_information",
    priority=4,
    title="Lengkapi informasi yang masih kosong",
    detail="Cukup cari informasi yang relevan: riwayat bantuan, status terkini, dan sumbernya.",
    source_ids=[],
)
_REPORT = Recommendation(
    id="make_report",
    priority=5,
    title="Buat ringkasan atau surat permohonan",
    detail="Tinjau dan ubah isinya, unduh, lalu bawa saat bertanya kepada petugas.",
    source_ids=[],
)

_BY_CODE = {
    "OFFICIAL_STATUS_UNCONFIRMED": [_CHECK],
    "ASSISTANCE_STATUS_CHANGE": [_CLARIFY],
    "FAMILY_DATA_REVIEW": [_UPDATE],
    "EMPLOYMENT_INCOME_UPDATE": [_UPDATE],
    "ECONOMIC_CONDITION_TO_REPORT": [_UPDATE],
    "ADMIN_DATA_CLARIFICATION": [_DOCUMENTS],
    "CURRENT_STATUS_UNKNOWN": [_CHECK, _GATHER],
    "HISTORY_UNKNOWN": [_GATHER],
    "DESIL_UNCONFIRMED": [_CHECK],
    "NO_ISSUE_IDENTIFIED": [_CHECK],
}


def recommend_next_steps(case: CaseInput, findings: list[Finding]) -> list[Recommendation]:
    picked = {r.id: r for f in findings for r in _BY_CODE.get(f.code, [])}
    picked[_REPORT.id] = _REPORT
    return sorted(picked.values(), key=lambda r: r.priority)
