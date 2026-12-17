// Pilihan isian: [nilai, label]. Nilai harus sama dengan yang diterima backend (backend/src/Schema.php).

export const PROVINCES = [
  "Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau", "Jambi", "Sumatera Selatan",
  "Kepulauan Bangka Belitung", "Bengkulu", "Lampung", "DKI Jakarta", "Jawa Barat", "Banten", "Jawa Tengah",
  "DI Yogyakarta", "Jawa Timur", "Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Kalimantan Barat",
  "Kalimantan Tengah", "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara", "Sulawesi Utara",
  "Gorontalo", "Sulawesi Tengah", "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara", "Maluku",
  "Maluku Utara", "Papua", "Papua Barat", "Papua Barat Daya", "Papua Selatan", "Papua Tengah", "Papua Pegunungan",
];

export const ANSWER = [["yes", "Ya"], ["no", "Tidak"], ["unknown", "Tidak tahu"]];
export const RESIDENCE = [
  ["milik_sendiri", "Milik sendiri"], ["sewa", "Sewa atau kontrak"],
  ["menumpang", "Menumpang"], ["lainnya", "Lainnya"], ["unknown", "Tidak tahu"],
];
export const EMPLOYMENT = [
  ["tetap", "Tetap"], ["tidak_tetap", "Tidak tetap"], ["informal", "Informal"],
  ["menganggur", "Menganggur"], ["lainnya", "Lainnya"], ["unknown", "Tidak tahu"],
];
export const HOUSING = [
  ["layak", "Layak huni"], ["rusak_ringan", "Rusak ringan (bocor, retak)"],
  ["rusak_berat", "Rusak berat (membahayakan penghuni)"], ["unknown", "Tidak tahu"],
];
export const ASSISTANCE = [
  ["pkh", "PKH"], ["bpnt_sembako", "BPNT / Sembako"], ["pbi_jk", "PBI Jaminan Kesehatan"], ["blt", "BLT"],
  ["lainnya", "Lainnya"],
];
export const CURRENT_STATUS = [
  ["receiving", "Masih menerima"], ["not_receiving", "Tidak menerima lagi / belum menerima"], ["unknown", "Saya tidak yakin"],
];
export const STATUS_SOURCE = [
  ["unknown", "Tidak diisi"], ["cek_bansos_web", "Situs Cek Bansos"], ["cek_bansos_app", "Aplikasi Cek Bansos"],
  ["desa_kelurahan", "Desa/kelurahan"], ["dinas_sosial", "Dinas Sosial"], ["pendamping_sosial", "Pendamping sosial"],
  ["bank_atau_pos", "Bank penyalur atau kantor pos"], ["kabar_tidak_resmi", "Kabar tetangga atau media sosial"],
  ["lainnya", "Lainnya"],
];
export const DESIL_SOURCE = [
  ["unknown", "Tidak diisi"], ["pengecekan_resmi", "Dari pengecekan resmi"], ["perkiraan", "Perkiraan saja"],
];
export const DOCUMENTS = [
  ["kartu_keluarga", "Kartu Keluarga"], ["ktp", "KTP"], ["foto_rumah", "Foto rumah"],
  ["keterangan_penghasilan", "Keterangan penghasilan"], ["bukti_pernah_menerima", "Bukti pernah menerima"],
  ["tangkapan_layar_status", "Tangkapan layar status"], ["lainnya", "Lainnya"],
];

/** Label dari sebuah nilai, atau "Tidak diisi". */
export function labelOf(options, value) {
  return options.find(([v]) => v === value)?.[1] ?? "Tidak diisi";
}
