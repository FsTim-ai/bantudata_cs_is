# Desain antarmuka

Konsep: pendamping layanan publik. Dirancang untuk ponsel 360–430px, tetap berfungsi di 320px, dan melebar di desktop.

## Token

Semua token ada di `frontend/src/index.css` (`@theme`).

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `primary` | `#4F8EF7` | Ilustrasi, progres, aksen. Bukan latar teks putih (kontras kurang). |
| `brand` | `#2864C7` | Tombol utama, tautan, navigasi aktif. |
| `canvas` / `surface` | `#F6F9FF` / `#FFFFFF` | Latar halaman / kartu. |
| `ink` / `muted` | `#172B4D` / `#5B6B82` | Teks utama / sekunder. |
| `line` / `field` | `#E5ECF5` / `#8B9BB4` | Garis pemisah / tepi isian. |
| `ok`, `warn`, `danger` | `#25855A`, `#D99520`, `#D9534F` | Hanya untuk status. Teks memakai varian `*-ink` yang lebih gelap. |
| `radius-control` / `radius-card` | `0.875rem` / `1.25rem` | Tombol dan isian / kartu. |

Huruf: Plus Jakarta Sans (disajikan sendiri, tanpa CDN). Ikon: Lucide.

## Komponen

| Berkas (`frontend/src/components/`) | Isi |
| --- | --- |
| `ui.tsx` | `Page`, `Notice`, `StatusBadge`, `Accordion`, `Skeleton`, `Dots`, `EmptyState` |
| `overlay.tsx` | `Sheet` (bottom sheet), `Confirm`, toast, salin ke clipboard |
| `fields.tsx` | Isian teks, penghitung, pilihan, pemilih provinsi |
| `illustrations.tsx` | Karakter pendamping "Lembar" dan ilustrasi keluarga |

Kelas tombol, isian, kartu, dan baris menu ada di `index.css`.

## Aturan

- Target sentuh minimal 44×44px.
- Status selalu berupa ikon dan teks, tidak hanya warna.
- "Tidak ditemukan ketidaksesuaian" sengaja tidak berwarna hijau, karena bukan konfirmasi.
- Konfirmasi sebelum menghapus isian, menghapus kasus, atau membagikan laporan.
- Toast hanya muncul setelah tindakannya benar-benar berhasil atau gagal.
- Tombol "Bagikan" hanya muncul jika peramban mendukung berbagi berkas dan PDF sudah dibuat.
- Navigasi bawah disembunyikan saat mengisi pemeriksaan dan saat mengetik.
- Animasi pendek, dan mati bila perangkat meminta `prefers-reduced-motion`.

## Salinan teks yang harus sinkron dengan backend

- Daftar kelengkapan di `pages/Report.tsx` mengikuti label di `backend/app/engine/completeness.py`.
- Judul bagian surat yang disembunyikan di pratinjau mengikuti `backend/app/reports/pdf.py`.
