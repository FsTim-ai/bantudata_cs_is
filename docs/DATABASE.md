# Database

Migrasi: [0001_initial.py](../backend/alembic/versions/0001_initial.py). Model: [db.py](../backend/app/db.py).

```mermaid
erDiagram
  cases ||--|| household_profiles : memiliki
  cases ||--|{ assistance_histories : memiliki
  cases ||--o{ case_findings : memiliki
  cases ||--o{ report_metadata : memiliki
  cases {
    uuid id PK
    string case_reference UK
    string access_token_hash
    string status
    string province
    string regency
    datetime retention_expires_at
  }
  household_profiles {
    uuid case_id PK
    int household_size
    int income_monthly "NULL berarti belum diketahui"
    string employment_status
    json documents "daftar jenis saja"
  }
  assistance_histories {
    uuid id PK
    uuid case_id FK
    string assistance_type
    string reported_current_status
    string status_source
  }
  case_findings {
    uuid id PK
    uuid case_id FK
    string rule_id
    string certainty_status
    string rule_version
  }
  report_metadata {
    uuid id PK
    uuid case_id FK
    string document_type
    datetime expires_at
  }
  official_sources {
    string id PK
    string url
    date last_verified_at
  }
```

- Semua tabel anak memakai `ON DELETE CASCADE`.
- Tidak ada kolom NIK, nomor KK, nama, atau berkas.
- Status kasus: `draft`, `analyzed`, `report_generated`, `closed`.
- Kasus kedaluwarsa dihapus saat server mulai, setiap jam, saat ada kasus baru, dan saat diakses.
- PostgreSQL: Row Level Security aktif di semua tabel **tanpa policy**, sehingga REST API Supabase
  (`anon`/`authenticated`) tidak bisa membaca apa pun. Backend harus terhubung sebagai pemilik tabel.
- `official_sources` diisi `seed.py`. API membaca daftar dari `app/sources.py`; tabel ini adalah salinannya.
