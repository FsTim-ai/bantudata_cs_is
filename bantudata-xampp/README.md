# BantuData (versi XAMPP)

Pendamping mandiri untuk memeriksa informasi bantuan sosial. Bukan layanan resmi pemerintah dan bukan penentu kelayakan.

Seluruh kode hanya memakai HTML, CSS, JavaScript, PHP dan SQL (MySQL/MariaDB). Tidak ada framework, paket, maupun pustaka, baik di sisi peramban maupun di server.

## Menjalankan di XAMPP

1. Buka XAMPP Control Panel, lalu jalankan **Apache** dan **MySQL**.
2. Salin folder ini ke `C:\xampp\htdocs\bantudata`.
3. Buka `http://localhost/bantudata/install.php` sekali. Halaman ini membuat database `bantudata`, tabel-tabelnya, dan data sumber resmi. Aman dijalankan ulang. Dari terminal: `C:\xampp\php\php.exe install.php`.
4. Buka `http://localhost/bantudata/index.html`.

Pemeriksaan, laporan, PDF, dan asisten berjalan tanpa database. Database hanya dipakai untuk fitur "Simpan pemeriksaan" (opsional, atas persetujuan pengguna).

## Konfigurasi

Salin `api/config.local.example.php` menjadi `api/config.local.php`, lalu ubah nilainya (host/user/password database, kunci Gemini). Berkas itu tidak boleh dibagikan. Alternatifnya, atur variabel lingkungan `BANTUDATA_DB_HOST`, `BANTUDATA_DB_PORT`, `BANTUDATA_DB_NAME`, `BANTUDATA_DB_USER`, `BANTUDATA_DB_PASS`, `BANTUDATA_RATE_LIMIT`, `BANTUDATA_GEMINI_API_KEY`, `BANTUDATA_AI_MODEL`.

Tanpa kunci Gemini, asisten memakai jawaban bawaan dari basis pengetahuan lokal.

## Struktur

- `index.html`, `assets/`: tampilan (halaman tunggal dengan rute `#/...`).
- `api/index.php`: satu pintu API (`api/index.php?r=<rute>`). Logika aturan, validasi, PDF, asisten, dan kasus ada di `api/lib/`.
- `sql/schema.sql`: skema MySQL. `install.php`: pemasang.
- `tests/run.php`: uji lewat terminal.

## Pengujian

```
C:\xampp\php\php.exe tests\run.php
```

Bagian pertama tidak butuh database. Untuk bagian HTTP dan database, jalankan server (`php -S 127.0.0.1:8099`), pasang ke database uji (`BANTUDATA_DB_NAME=bantudata_test`), lalu set `BANTUDATA_TEST_URL=http://127.0.0.1:8099`.

## Privasi dan keamanan

- NIK dan nomor KK (16 angka) ditolak di server maupun di formulir.
- Pemeriksaan tidak disimpan kecuali pengguna menyetujui. Kasus tersimpan dilindungi kunci rahasia per kasus (disimpan di peramban, di database hanya hash-nya) dan terhapus otomatis setelah masa simpan.
- Batas laju permintaan, batas ukuran 256 KB, dan header keamanan diterapkan di `api/index.php`.
- Folder `api/lib`, `api/storage`, `sql`, dan `tests` ditutup dari akses web lewat `.htaccess`.
