"""Indonesian display labels shared by the rule engine and the report builder."""

ANSWER = {"yes": "Ya", "no": "Tidak", "unknown": "Belum diketahui"}
CURRENT_STATUS = {"receiving": "Masih menerima", "not_receiving": "Tidak menerima", "unknown": "Belum diketahui"}
EMPLOYMENT = {
    "tetap": "Tetap",
    "tidak_tetap": "Tidak tetap",
    "informal": "Informal",
    "menganggur": "Menganggur",
    "lainnya": "Lainnya",
    "unknown": "Belum diketahui",
}
HOUSING = {
    "layak": "Layak huni",
    "rusak_ringan": "Rusak ringan",
    "rusak_berat": "Rusak berat",
    "unknown": "Belum diketahui",
}
RESIDENCE = {
    "milik_sendiri": "Milik sendiri",
    "sewa": "Sewa atau kontrak",
    "menumpang": "Menumpang",
    "lainnya": "Lainnya",
    "unknown": "Belum diketahui",
}
ASSISTANCE = {
    "pkh": "PKH",
    "bpnt_sembako": "BPNT / Program Sembako",
    "pbi_jk": "PBI Jaminan Kesehatan",
    "blt": "Bantuan Langsung Tunai",
    "lainnya": "Bantuan lainnya",
}
STATUS_SOURCE = {
    "cek_bansos_web": "Situs Cek Bansos",
    "cek_bansos_app": "Aplikasi Cek Bansos",
    "desa_kelurahan": "Pemerintah desa/kelurahan",
    "dinas_sosial": "Dinas Sosial",
    "pendamping_sosial": "Pendamping sosial",
    "bank_atau_pos": "Bank penyalur atau kantor pos",
    "kabar_tidak_resmi": "Kabar tidak resmi",
    "lainnya": "Lainnya",
    "unknown": "Belum diketahui",
}
DESIL_SOURCE = {"pengecekan_resmi": "hasil pengecekan resmi", "perkiraan": "perkiraan", "unknown": "asal belum diketahui"}
DOCUMENTS = {
    "kartu_keluarga": "Kartu Keluarga",
    "ktp": "KTP",
    "foto_rumah": "Foto kondisi rumah",
    "keterangan_penghasilan": "Keterangan penghasilan atau pekerjaan",
    "bukti_pernah_menerima": "Bukti pernah menerima bantuan",
    "tangkapan_layar_status": "Tangkapan layar hasil cek status",
    "lainnya": "Dokumen lainnya",
}


def rupiah(value: int | None) -> str:
    return "Belum diketahui" if value is None else "Rp" + f"{value:,}".replace(",", ".")


def assistance_names(types) -> str:
    return ", ".join(ASSISTANCE[t] for t in types) or "Jenis belum disebutkan"
