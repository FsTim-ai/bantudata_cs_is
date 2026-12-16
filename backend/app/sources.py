"""Official sources. Only add an entry after opening the page and confirming what it says."""

from datetime import date

from .schemas import Source

VERIFIED_ON = date(2026, 12, 8)

SOURCES: dict[str, Source] = {
    s.id: s
    for s in [
        Source(
            id="cekbansos",
            title="Cek Bansos: pencarian data penerima manfaat",
            publisher="Kementerian Sosial RI",
            url="https://cekbansos.kemensos.go.id/",
            publication_date=None,
            last_verified_at=VERIFIED_ON,
            note=(
                "Pengecekan memakai NIK dan kode huruf, bersumber dari DTSEN. Halaman menyebut data desil "
                "dapat diperbarui lewat desa/kelurahan, dinas sosial, atau aplikasi Cek Bansos."
            ),
        ),
        Source(
            id="inpres-4-2025",
            title="Instruksi Presiden Nomor 4 Tahun 2025 tentang Data Tunggal Sosial dan Ekonomi Nasional",
            publisher="JDIH BPK",
            url="https://peraturan.bpk.go.id/Details/314649/inpres-no-4-tahun-2025",
            publication_date=date(2025, 2, 5),
            last_verified_at=VERIFIED_ON,
            note="Dasar pembentukan DTSEN. Berstatus berlaku saat diperiksa.",
        ),
        Source(
            id="infopublik-pengaduan",
            title="Kemensos Buka Pengaduan Publik untuk Perbaikan Data Penerima Bansos",
            publisher="InfoPublik",
            url=(
                "https://infopublik.id/kategori/nasional-sosial-budaya/948382/"
                "kemensos-buka-pengaduan-publik-untuk-perbaikan-data-penerima-bansos"
            ),
            publication_date=date(2025, 11, 25),
            last_verified_at=VERIFIED_ON,
            note=(
                "Menyebut aplikasi Cek Bansos dan pusat layanan 021-171 (24 jam) untuk usul dan sanggah, "
                "dengan data pendukung seperti foto kondisi rumah, aset, dan informasi keluarga."
            ),
        ),
        Source(
            id="perlinsos-faq",
            title="Pertanyaan yang Sering Diajukan, Portal Perlinsos",
            publisher="Kementerian Sosial RI",
            url="https://perlinsos.kemensos.go.id/faq",
            publication_date=None,
            last_verified_at=VERIFIED_ON,
            note=(
                "Portal uji coba di wilayah terbatas untuk PKH dan Program Sembako. Menegaskan sanggah yang "
                "dikabulkan tidak otomatis berarti bantuan disalurkan."
            ),
        ),
        Source(
            id="lapor",
            title="LAPOR!: Layanan Aspirasi dan Pengaduan Online Rakyat",
            publisher="Pemerintah RI",
            url="https://www.lapor.go.id/",
            publication_date=None,
            last_verified_at=VERIFIED_ON,
            note="Kanal pengaduan umum ke instansi pemerintah, tidak khusus bansos.",
        ),
    ]
}


def get_sources(ids: list[str]) -> list[Source]:
    return [SOURCES[i] for i in ids if i in SOURCES]
