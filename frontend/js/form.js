// Nilai formulir dan validasinya (cerminan backend/src/Schema.php; backend tetap menjadi penentu akhir).
// Angka disimpan sebagai string di formulir agar "" (belum diketahui) tidak pernah menjadi 0.

const ID_NUMBER = /(?<!\d)\d(?:[ .-]?\d){15}(?!\d)/;
export const ID_NUMBER_MESSAGE = "Jangan tuliskan NIK atau nomor KK (16 angka).";

export const emptyValues = () => ({
  province: "",
  regency: "",
  district: "",
  village: "",
  residence_status: "unknown",
  household_size: "",
  employment_type: "",
  employment_status: "unknown",
  income_monthly: "",
  expenses_monthly: "",
  dependent_count: "",
  housing_condition: "unknown",
  economic_notes: "",
  previously_received: "",
  assistance_types: [],
  last_received_period: "",
  current_status: "",
  status_source: "unknown",
  official_check: "",
  official_check_result: "",
  status_checked_on: "",
  family_members_changed: "unknown",
  job_or_income_changed: "unknown",
  admin_data_issue: "unknown",
  change_notes: "",
  desil: "",
  desil_source: "unknown",
  has_supporting_documents: "unknown",
  documents: [],
});

/** DATA SIMULASI: "Keluarga Demo A" fiktif. */
export const demoValues = () => ({
  ...emptyValues(),
  province: "Jawa Tengah",
  regency: "Kabupaten Simulasi",
  village: "Sukacontoh",
  household_size: "4",
  income_monthly: "1200000",
  previously_received: "yes",
  assistance_types: ["pkh"],
  current_status: "not_receiving",
  official_check: "no",
});

const pad = (n) => String(n).padStart(2, "0");
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const today = () => `${thisMonth()}-${pad(new Date().getDate())}`;

export function toNumber(value) {
  return value === "" ? null : Number(String(value).replaceAll(".", ""));
}

// ---- Aturan per kolom: fungsi (nilai, semuaNilai) -> pesan galat atau null --------------------

const text = (max) => (v) => {
  if (v.length > max) return `Maksimal ${max} huruf.`;
  if (ID_NUMBER.test(v)) return ID_NUMBER_MESSAGE;
  return null;
};
const whole = (min, max, message) => (v) =>
  v === "" || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max) ? null : message;
const answered = (v) => (v ? null : "Pilih salah satu jawaban.");
const money = (v) => {
  if (v === "") return null;
  const valid = /^(\d+|\d{1,3}(\.\d{3})+)$/.test(v) && toNumber(v) <= 1_000_000_000;
  return valid ? null : "Isi angka rupiah saja, misalnya 1200000. Kosongkan jika tidak tahu.";
};

const RULES = {
  province: (v) => (v ? null : "Pilih provinsi."),
  regency: (v) => text(80)(v) ?? (v.trim().length >= 2 ? null : "Kabupaten/kota wajib diisi."),
  district: text(80),
  village: text(80),
  household_size: (v) => (v === "" ? "Jumlah anggota keluarga wajib diisi." : whole(1, 30, "Isi angka 1 sampai 30.")(v)),
  employment_type: text(100),
  income_monthly: money,
  expenses_monthly: money,
  dependent_count: (v, all) =>
    whole(0, 30, "Isi angka 0 sampai 30.")(v) ??
    (v && all.household_size && Number(v) > Number(all.household_size)
      ? "Tanggungan tidak boleh melebihi jumlah anggota keluarga."
      : null),
  economic_notes: text(600),
  previously_received: answered,
  last_received_period: (v) =>
    v === "" || (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v >= "2000-01" && v <= thisMonth())
      ? null
      : "Pilih bulan antara tahun 2000 dan bulan ini.",
  current_status: answered,
  official_check: answered,
  official_check_result: text(500),
  status_checked_on: (v) => (v === "" || v <= today() ? null : "Tanggal tidak boleh di masa depan."),
  change_notes: text(600),
  desil: whole(1, 10, "Desil bernilai 1 sampai 10."),
};

export function validateField(name, values) {
  return RULES[name]?.(values[name], values) ?? null;
}

/** Galat untuk sekumpulan kolom: { nama: pesan }. */
export function validateFields(names, values) {
  const errors = {};
  for (const name of names) {
    const message = validateField(name, values);
    if (message) errors[name] = message;
  }
  return errors;
}

// ---- Kirim ke / baca dari API ------------------------------------------------------------------

const NUMERIC = ["household_size", "income_monthly", "expenses_monthly", "dependent_count", "desil"];
const DEFAULT_UNKNOWN = ["residence_status", "employment_status", "housing_condition", "status_source", "desil_source"];

export function toPayload(values) {
  const payload = {};
  for (const [key, value] of Object.entries(values)) payload[key] = value === "" ? null : value;
  for (const key of NUMERIC) payload[key] = toNumber(values[key]);
  for (const key of DEFAULT_UNKNOWN) payload[key] ??= "unknown";
  return payload;
}

export function fromPayload(payload) {
  const values = emptyValues();
  for (const [key, value] of Object.entries(payload)) {
    if (key in values && value !== null) values[key] = Array.isArray(value) ? value : String(value);
  }
  return values;
}

export const rupiah = (value) => `Rp${toNumber(value).toLocaleString("id-ID")}`;
