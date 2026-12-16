"""Curated guidance used both as the offline fallback and as retrieval context for the AI model."""

from typing import NamedTuple


class Entry(NamedTuple):
    id: str
    keywords: tuple[str, ...]
    answer: str
    source_ids: tuple[str, ...]


ENTRIES: tuple[Entry, ...] = (
    Entry(
        "status_berubah",
        ("dulu", "berubah", "tidak lagi", "berhenti", "dicoret", "hilang", "tidak cair", "tidak dapat", "pkh", "sembako", "bpnt"),
        "Perubahan status belum tentu berarti data Anda salah. Langkah yang disarankan:\n"
        "1. Cek status di cekbansos.kemensos.go.id atau aplikasi Cek Bansos, lalu catat tanggal dan hasilnya.\n"
        "2. Tanyakan alasan perubahan ke desa/kelurahan atau Dinas Sosial.\n"
        "3. Jika kondisi keluarga tidak sesuai dengan data, minta pemutakhiran dan siapkan data pendukung.\n"
        "Pengajuan tidak menjamin bantuan akan diberikan kembali.",
        ("cekbansos", "infopublik-pengaduan"),
    ),
    Entry(
        "dtks_dtsen",
        ("dtks", "dtsen", "perbedaan", "data tunggal", "inpres"),
        "DTSEN (Data Tunggal Sosial dan Ekonomi Nasional) dibentuk berdasarkan Inpres Nomor 4 Tahun 2025 "
        "untuk menyatukan data sosial dan ekonomi. DTKS adalah basis data Kementerian Sosial yang dipakai "
        "sebelumnya. Situs Cek Bansos menyatakan sumber datanya kini DTSEN. Rincian teknis perbedaan "
        "keduanya belum saya verifikasi, jadi tanyakan ke Dinas Sosial bila memengaruhi kasus Anda.",
        ("inpres-4-2025", "cekbansos"),
    ),
    Entry(
        "minta_pemeriksaan",
        ("pemeriksaan data", "pemutakhiran", "memperbarui", "perbarui", "sanggah", "usul", "ajukan", "keberatan", "klarifikasi"),
        "Anda bisa meminta pemeriksaan atau pemutakhiran data melalui desa/kelurahan, Dinas Sosial, atau "
        "aplikasi Cek Bansos. Pusat layanan 021-171 juga disebut menerima usul dan sanggah. Di sebagian "
        "wilayah uji coba tersedia Portal Perlinsos. Sanggah yang dikabulkan tidak otomatis berarti bantuan "
        "disalurkan.",
        ("cekbansos", "infopublik-pengaduan", "perlinsos-faq"),
    ),
    Entry(
        "dokumen",
        ("dokumen", "berkas", "persyaratan", "syarat", "siapkan", "bawa"),
        "Yang umumnya berguna: KTP dan Kartu Keluarga, foto kondisi rumah, informasi aset dan anggota "
        "keluarga, serta bukti pernah menerima bantuan bila ada. Persyaratan pasti bergantung pada kanal dan "
        "program, jadi tanyakan dulu ke petugas.",
        ("infopublik-pengaduan",),
    ),
    Entry(
        "surat",
        ("surat", "permohonan", "membuat", "contoh", "laporan", "pdf"),
        "Selesaikan pemeriksaan mandiri, lalu pilih 'Buat dokumen'. Pilih draf surat permohonan, ubah isinya "
        "sesuai keadaan Anda, unduh PDF, tulis nama dan tanda tangan, lalu serahkan sendiri. BantuData tidak "
        "mengirim apa pun ke pemerintah.",
        (),
    ),
    Entry(
        "cek_status",
        ("cek", "mengecek", "status", "desil", "nik"),
        "Buka cekbansos.kemensos.go.id, isi NIK dan kode huruf, lalu pilih cari data. Masukkan NIK hanya di "
        "kanal resmi. Situs tersebut menyebut desil 1-4 dapat diusulkan untuk PKH dan Program Sembako; "
        "'dapat diusulkan' bukan berarti pasti menerima.",
        ("cekbansos",),
    ),
    Entry(
        "pengaduan",
        ("lapor", "pengaduan", "mengadu", "pungli", "bayar", "diminta uang", "telepon", "hotline"),
        "Untuk bansos, pusat layanan 021-171 disebut beroperasi 24 jam. LAPOR! (lapor.go.id) adalah kanal "
        "pengaduan umum. Waspadai siapa pun yang meminta uang atau menjanjikan kelulusan bansos.",
        ("infopublik-pengaduan", "lapor"),
    ),
)

DEFAULT_ANSWER = (
    "Saya belum punya informasi terverifikasi untuk menjawab pertanyaan itu. Coba tanyakan tentang cara cek "
    "status, perubahan bantuan, pemutakhiran data, dokumen, atau surat permohonan. Untuk kepastian, hubungi "
    "desa/kelurahan atau Dinas Sosial setempat."
)


def retrieve(question: str, limit: int = 3) -> list[Entry]:
    text = question.lower()
    # Longer (more specific) keywords weigh more.
    scored = [(sum(len(k.split()) + (len(k) > 4) for k in e.keywords if k in text), e) for e in ENTRIES]
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [e for score, e in scored[:limit] if score > 0]
