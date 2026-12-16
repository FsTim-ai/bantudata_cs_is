# BantuData

Pendamping warga untuk memeriksa kemungkinan ketidaksesuaian informasi bantuan sosial, menyiapkan dokumen
permohonan, dan mengetahui jalur tindak lanjut.

> **Bukan layanan resmi pemerintah.** Tidak terhubung ke DTSEN/DTKS, tidak menentukan kelayakan bansos,
> tidak mengirim apa pun ke instansi.

## Kebutuhan

- Windows 10/11 (Linux dan macOS juga bisa, sesuaikan perintahnya)
- Python 3.11 atau lebih baru (diuji dengan 3.14)
- Node.js 22.12 atau lebih baru (diuji dengan 24)
- PostgreSQL hanya untuk produksi. Lokal memakai SQLite tanpa instalasi.

## Cara cepat

Dari folder proyek (PowerShell atau Git Bash):

```powershell
./run dev
```

Perintah ini memasang dependensi yang belum ada, menerapkan migrasi, lalu menjalankan backend dan frontend
dalam satu terminal. `Ctrl+C` menghentikan keduanya. Jika port 8000 atau 5173 sedang dipakai, port kosong
berikutnya dipilih otomatis; alamat yang benar tercetak di terminal. Di Command Prompt gunakan `run dev`.

## Instalasi dan menjalankan manual di Windows (PowerShell)

Terminal 1, backend:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Terminal 2, frontend:

```powershell
cd frontend
npm install
npm run dev
```

Buka <http://localhost:5173>. Dokumentasi API interaktif ada di <http://localhost:8000/docs>.

Di server pengembangan, Vite meneruskan `/api` dan `/health` ke `http://127.0.0.1:8000`. Jika backend memakai
port lain, salin `frontend/.env.example` menjadi `frontend/.env` lalu ubah `BACKEND_URL`.

## Environment variables

Semua opsional untuk pengembangan lokal. Rincian ada di [backend/.env.example](backend/.env.example).

| Variabel | Bawaan | Fungsi |
|---|---|---|
| `APP_ENV` | `development` | `production` mewajibkan HTTPS dan PostgreSQL |
| `FRONTEND_URL` | `http://localhost:5173` | Satu-satunya origin yang diizinkan CORS |
| `DATABASE_URL` | SQLite lokal | PostgreSQL atau Supabase |
| `ALLOW_CASE_STORAGE` | `true` | `false` mematikan penyimpanan kasus baru |
| `DATA_RETENTION_DAYS` | `30` | Umur kasus tersimpan |
| `GEMINI_API_KEY`, `AI_MODEL` | kosong | Keduanya harus diisi agar AI aktif |
| `AI_ENABLED` | `true` | `false` mematikan AI walau kunci terisi |
| `RATE_LIMIT_PER_MINUTE`, `AI_RATE_LIMIT_PER_MINUTE` | `60`, `10` | Batas per alamat IP |

Tanpa kunci AI, asisten memakai panduan bawaan dan semua fitur lain tetap berjalan.

## Migrasi database

```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head                          # terapkan
.\.venv\Scripts\alembic.exe revision --autogenerate -m "ubah x"   # buat migrasi baru
.\.venv\Scripts\alembic.exe check                                 # model dan migrasi selaras?
.\.venv\Scripts\alembic.exe downgrade -1                          # mundur (menghapus data tabel terkait)
```

Data contoh berlabel simulasi: `.\.venv\Scripts\python.exe seed.py --demo`.

## Pengujian

Backend (dari folder `backend`):

```powershell
.\.venv\Scripts\python.exe -m pytest
```

Frontend (dari folder `frontend`):

```powershell
npm test
npm run build
```

Untuk menguji backend terhadap PostgreSQL, isi `TEST_DATABASE_URL` dengan database **kosong yang boleh dibuang**.

## Struktur

```text
backend/
  app/
    engine/       validasi lanjutan, aturan, kelengkapan, rekomendasi
    reports/      penyusun draf dan PDF
    assistant/    panduan bawaan, retrieval, Gemini
    main.py       endpoint anonim, keamanan
    cases.py      kasus tersimpan (opt-in)
    db.py         model database
    schemas.py    validasi request/response
    sources.py    sumber dan tanggal verifikasi
  alembic/        migrasi
  tests/
frontend/src/     pages/, components/, lib/, test/
docs/
```

## Dokumentasi

- [Arsitektur dan alur](docs/ARSITEKTUR.md)
- [Desain antarmuka](docs/DESAIN.md)
- [Rule engine](docs/ATURAN.md)
- [Database](docs/DATABASE.md)
- [API](docs/API.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Batasan dan sumber](docs/BATASAN_DAN_SUMBER.md)
