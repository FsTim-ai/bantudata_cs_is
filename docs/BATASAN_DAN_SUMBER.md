# Batasan sistem

- Tidak ada integrasi DTSEN, DTKS, Cek Bansos, atau sistem pemerintah lain.
- Semua temuan berasal dari keterangan pengguna dan tidak diverifikasi.
- Aturan pemeriksaan disusun untuk membantu bertanya, belum divalidasi petugas atau ahli kebijakan sosial.
- Belum diuji bersama warga sebagai pengguna.
- Aksesibilitas dirancang (label, keyboard, kontras) tetapi belum diaudit dengan pembaca layar.
- Nama kabupaten/kota, kecamatan, dan desa diketik bebas; tidak ada basis data wilayah.
- Asisten tanpa AI hanya mencocokkan kata kunci. Integrasi Gemini diuji dengan server tiruan, belum dengan API asli.
- Pemeriksaan keluaran AI mengurangi risiko, tidak menghilangkannya.
- Tidak ada akun: kehilangan data peramban berarti kehilangan akses ke kasus tersimpan (terhapus sendiri sesuai retensi).
- Penolakan angka 16 digit tidak menangkap semua cara menulis identitas, dan nama atau alamat tetap bisa diketik di isian bebas.
- Halaman privasi belum ditinjau secara hukum.

# Sumber dan tanggal verifikasi

Diperiksa pada **8 Desember 2026**. Daftar yang dipakai aplikasi ada di [sources.py](../backend/app/sources.py).

| Sumber | Yang diambil |
|---|---|
| <https://cekbansos.kemensos.go.id/> | Cek memakai NIK; sumber data DTSEN; pembaruan lewat desa/kelurahan, dinas sosial, aplikasi; desil 1-4 dapat diusulkan untuk PKH/Sembako |
| <https://peraturan.bpk.go.id/Details/314649/inpres-no-4-tahun-2025> | Inpres 4/2025 tentang DTSEN, ditetapkan 5 Februari 2025, berlaku |
| <https://infopublik.id/kategori/nasional-sosial-budaya/948382/kemensos-buka-pengaduan-publik-untuk-perbaikan-data-penerima-bansos> (25 November 2025) | Usul/sanggah lewat aplikasi Cek Bansos dan 021-171 |
| <https://perlinsos.kemensos.go.id/faq> | Portal uji coba; sanggah dikabulkan tidak otomatis berarti bantuan disalurkan |
| <https://www.lapor.go.id/> | Kanal pengaduan umum |

## Belum terverifikasi

- <https://kemensos.go.id/> menolak pembacaan otomatis (HTTP 403). Tautannya ditampilkan, isinya tidak dikutip.
- Nomor WhatsApp pengaduan yang disebut media tidak dimasukkan karena tidak ditemukan di sumber resmi.
- Teks Peraturan Menteri Sosial tentang pemutakhiran DTSEN belum diperiksa.
- "Pengecekan dan pengajuan tidak dipungut biaya" berasal dari pemberitaan; di aplikasi ditulis sebagai imbauan.

Sebelum rilis, dan berkala sesudahnya, buka ulang setiap sumber lalu perbarui `VERIFIED_ON`, `sources.py`,
`assistant/knowledge.py`, `engine/recommendations.py`, dan halaman Panduan.
