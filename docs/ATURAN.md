# Rule engine (versi 1.0.0)

Kode: [rules.py](../backend/app/engine/rules.py). Aturan ini **bukan** aturan pemerintah; fungsinya menunjukkan
hal yang perlu ditanyakan.

| ID | Kode | Terpicu jika | Status bukti |
|---|---|---|---|
| R01 | `ASSISTANCE_STATUS_CHANGE` | pernah menerima = ya, sekarang tidak menerima | `OBSERVED_DIFFERENCE` |
| R02 | `FAMILY_DATA_REVIEW` | anggota keluarga berubah = ya | `NEEDS_CLARIFICATION` |
| R03 | `EMPLOYMENT_INCOME_UPDATE` | pekerjaan/penghasilan berubah = ya | `NEEDS_CLARIFICATION` |
| R04 | `ADMIN_DATA_CLARIFICATION` | data kependudukan perlu diperiksa = ya | `NEEDS_CLARIFICATION` |
| R05 | `OFFICIAL_STATUS_UNCONFIRMED` | cek resmi bukan "ya" | `INSUFFICIENT_EVIDENCE` |
| R06 | `CURRENT_STATUS_UNKNOWN` | status saat ini belum tahu | `INSUFFICIENT_EVIDENCE` |
| R07 | `HISTORY_UNKNOWN` | riwayat belum tahu | `INSUFFICIENT_EVIDENCE` |
| R08 | `ECONOMIC_CONDITION_TO_REPORT` | pekerjaan tidak tetap/informal/menganggur, rumah rusak, pengeluaran > penghasilan, atau ada catatan | `NEEDS_CLARIFICATION` |
| R09 | `DESIL_UNCONFIRMED` | desil diisi tetapi bukan dari pengecekan resmi | `NEEDS_CLARIFICATION` |
| R00 | `NO_ISSUE_IDENTIFIED` | tidak ada aturan lain yang terpicu | `NO_ISSUE_IDENTIFIED` |

## Prinsip

- Pertanyaan yang tidak dijawab tidak dianggap "tidak".
- Tidak ada ambang penghasilan: tidak ada dasar resmi yang diverifikasi untuk itu.
- Tidak ada skor atau persentase keyakinan.
- `OFFICIAL_INFORMATION` disediakan di skema tetapi tidak pernah dihasilkan, karena aplikasi tidak dapat
  memverifikasi keterangan pengguna.

## Algoritma lain

| Algoritma | Berkas |
|---|---|
| Validasi dan normalisasi | `app/schemas.py`, `app/engine/validation.py` (peringatan) |
| Kelengkapan kasus | `app/engine/completeness.py` |
| Rekomendasi (dedup, urut prioritas tindakan) | `app/engine/recommendations.py` |
| Penyusunan laporan | `app/reports/` |
| Grounding jawaban AI | `app/assistant/service.py` |
| Privasi dan kontrol akses | `app/privacy.py`, `app/cases.py`, `app/main.py` |

## Menambah aturan

1. Tambahkan satu `Rule` pada `RULES`, dengan dasar jawaban (`evidence`) yang bisa ditampilkan.
2. Petakan kodenya ke rekomendasi di `recommendations.py`.
3. Naikkan `RULE_VERSION`.
4. Tambahkan tes, termasuk kasus "tidak dijawab".
