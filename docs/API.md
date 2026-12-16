# API

Skema lengkap: `http://localhost:8000/docs` (Swagger) atau `/openapi.json`.

## Anonim (tidak menyimpan apa pun)

| Metode | Path | Isi |
|---|---|---|
| POST | `/api/v1/analyze` | `CaseInput` ke temuan, rekomendasi, kelengkapan, peringatan |
| POST | `/api/v1/reports/draft` | `{case, document_type}` ke draf yang bisa diubah |
| POST | `/api/v1/reports/pdf` | draf ke berkas PDF |
| POST | `/api/v1/assistant/chat` | `{question}` ke jawaban dan sumber |
| GET | `/api/v1/sources` | sumber dan tanggal verifikasi |
| GET | `/health` | status, ketersediaan AI dan penyimpanan |

`document_type`: `ringkasan` atau `surat_permohonan`.

## Kasus tersimpan

`POST /api/v1/cases` dengan `{case, consent_to_store: true}` mengembalikan `access_token` **satu kali**.
Endpoint lain wajib mengirim header `X-Case-Token`.

| Metode | Path |
|---|---|
| GET | `/api/v1/cases/{case_id}` |
| POST | `/api/v1/cases/{case_id}/analyze` |
| GET | `/api/v1/cases/{case_id}/findings` |
| GET | `/api/v1/cases/{case_id}/recommendations` |
| POST | `/api/v1/cases/{case_id}/reports` |
| GET | `/api/v1/cases/{case_id}/reports/{report_id}` (PDF disusun ulang dari data kasus, tanpa suntingan) |
| PATCH | `/api/v1/cases/{case_id}` dengan `{"status": "closed"}` |
| DELETE | `/api/v1/cases/{case_id}` |

## Status galat

| Kode | Arti |
|---|---|
| 403 | Penyimpanan dinonaktifkan |
| 404 | Tidak ditemukan **atau** token salah (sengaja disamakan) |
| 411, 413, 415 | Tanpa ukuran, terlalu besar (>256 KB), bukan JSON |
| 422 | Isian tidak valid; nilai yang dikirim tidak digemakan |
| 429 | Melewati batas permintaan |
