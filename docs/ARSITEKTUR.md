# Arsitektur

```mermaid
flowchart LR
  U[Warga] --> W[React + Vite]
  W -->|JSON lewat HTTPS| A[FastAPI]
  A --> E[Rule engine]
  A --> P[Penyusun PDF]
  A --> S[Asisten]
  S --> K[Panduan bawaan]
  S -. opsional, hanya teks pertanyaan .-> G[Gemini API]
  A -. hanya jika pengguna setuju .-> D[(PostgreSQL / SQLite)]
```

Tidak ada koneksi ke sistem pemerintah.

## Alur pemeriksaan

```mermaid
flowchart TD
  F[Wizard 4 bagian] --> V{Validasi browser}
  V -- gagal --> F
  V -- lolos --> B{Validasi server}
  B -- gagal 422 --> F
  B -- lolos --> R[Aturan R01-R09]
  R --> N{Ada yang terpicu?}
  N -- tidak --> Z[NO_ISSUE_IDENTIFIED]
  N -- ya --> T[Temuan + dasar jawaban]
  Z --> C[Kelengkapan dan rekomendasi]
  T --> C
  C --> H[Halaman hasil]
  H --> DR[Draf dokumen] --> ED[Ditinjau dan diubah pengguna] --> PDF[Unduh PDF]
  H -. persetujuan .-> SV[Simpan 30 hari]
```

## Alur jawaban asisten

```mermaid
flowchart TD
  Q[Pertanyaan] --> M[Sembunyikan NIK/KK]
  M --> RT[Cari panduan yang relevan]
  RT --> C{AI aktif, ada panduan, bukan injeksi prompt?}
  C -- tidak --> FB[Panduan bawaan]
  C -- ya --> LLM[Gemini dengan bahan dan sumber]
  LLM --> CK{Format valid, tanpa janji kelayakan, tautan dan nomor dikenal?}
  CK -- tidak atau error --> FB
  CK -- ya --> OUT[Jawaban + sumber]
```

## Keputusan desain

| Keputusan | Alasan |
|---|---|
| Tanpa akun | Data minimal; warga tidak perlu mendaftar |
| Pemeriksaan stateless | Tidak ada data tersimpan secara bawaan |
| Token rahasia per kasus (disimpan sebagai hash) | UUID saja bukan otorisasi |
| Token lewat header, bukan cookie | Permintaan lintas situs tidak membawa kredensial, jadi tidak perlu token CSRF |
| Tanpa unggah berkas | Menghindari penyimpanan dokumen identitas |
| PDF dibuat saat diminta | Tidak ada berkas keluarga di penyimpanan |
| Retrieval sederhana berbasis kata kunci | Basis pengetahuan masih kecil; vector database belum diperlukan |
| Tanpa Supabase Auth/Storage | Belum ada kebutuhan; Supabase tetap bisa dipakai sebagai PostgreSQL |
