import { z } from "zod";
import type { CasePayload } from "./types";

const ID_NUMBER = /(?<!\d)\d(?:[ .-]?\d){15}(?!\d)/;
export const ID_NUMBER_MESSAGE = "Jangan tuliskan NIK atau nomor KK (16 angka).";

const text = (max: number) =>
  z
    .string()
    .max(max, `Maksimal ${max} huruf.`)
    .refine((v) => !ID_NUMBER.test(v), ID_NUMBER_MESSAGE);

const required = (label: string) => text(80).refine((v) => v.trim().length >= 2, `${label} wajib diisi.`);

// Numbers stay strings in the form so that "" (unknown) never becomes 0.
const wholeNumber = (min: number, max: number, message: string) =>
  z.string().refine((v) => v === "" || (/^\d+$/.test(v) && +v >= min && +v <= max), message);

const money = z
  .string()
  .refine((v) => v === "" || (/^(\d+|\d{1,3}(\.\d{3})+)$/.test(v) && toNumber(v)! <= 1_000_000_000), {
    message: "Isi angka rupiah saja, misalnya 1200000. Kosongkan jika tidak tahu.",
  });

const answered = z.string().min(1, "Pilih salah satu jawaban.");

export const formSchema = z
  .object({
    province: z.string().min(1, "Pilih provinsi."),
    regency: required("Kabupaten/kota"),
    district: text(80),
    village: text(80),
    residence_status: z.string(),
    household_size: z
      .string()
      .min(1, "Jumlah anggota keluarga wajib diisi.")
      .and(wholeNumber(1, 30, "Isi angka 1 sampai 30.")),

    employment_type: text(100),
    employment_status: z.string(),
    income_monthly: money,
    expenses_monthly: money,
    dependent_count: wholeNumber(0, 30, "Isi angka 0 sampai 30."),
    housing_condition: z.string(),
    economic_notes: text(600),

    previously_received: answered,
    assistance_types: z.array(z.string()),
    last_received_period: z
      .string()
      .refine((v) => v === "" || (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v >= "2000-01" && v <= thisMonth()), {
        message: "Pilih bulan antara tahun 2000 dan bulan ini.",
      }),
    current_status: answered,
    status_source: z.string(),
    official_check: answered,
    official_check_result: text(500),
    status_checked_on: z.string().refine((v) => v === "" || v <= today(), "Tanggal tidak boleh di masa depan."),

    family_members_changed: z.string(),
    job_or_income_changed: z.string(),
    admin_data_issue: z.string(),
    change_notes: text(600),
    desil: wholeNumber(1, 10, "Desil bernilai 1 sampai 10."),
    desil_source: z.string(),
    has_supporting_documents: z.string(),
    documents: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    if (v.dependent_count && v.household_size && +v.dependent_count > +v.household_size) {
      ctx.addIssue({
        code: "custom",
        path: ["dependent_count"],
        message: "Tanggungan tidak boleh melebihi jumlah anggota keluarga.",
      });
    }
  });

export type FormValues = z.infer<typeof formSchema>;

export const emptyValues: FormValues = {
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
};

/** SIMULATION data only. */
export const demoValues: FormValues = {
  ...emptyValues,
  province: "Jawa Tengah",
  regency: "Kabupaten Simulasi",
  village: "Sukacontoh",
  household_size: "4",
  income_monthly: "1200000",
  previously_received: "yes",
  assistance_types: ["pkh"],
  current_status: "not_receiving",
  official_check: "no",
};

function today() {
  const d = new Date();
  return `${thisMonth()}-${String(d.getDate()).padStart(2, "0")}`;
}

function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function toNumber(value: string): number | null {
  return value === "" ? null : Number(value.replaceAll(".", ""));
}

const NUMERIC = ["household_size", "income_monthly", "expenses_monthly", "dependent_count", "desil"] as const;

export function toPayload(values: FormValues): CasePayload {
  const payload: CasePayload = {};
  for (const [key, value] of Object.entries(values)) {
    payload[key] = value === "" ? null : value;
  }
  for (const key of NUMERIC) payload[key] = toNumber(values[key]);
  for (const key of ["residence_status", "employment_status", "housing_condition", "status_source", "desil_source"]) {
    payload[key] ??= "unknown";
  }
  return payload;
}

export function fromPayload(payload: CasePayload): FormValues {
  const values: Record<string, unknown> = { ...emptyValues };
  for (const [key, value] of Object.entries(payload)) {
    if (key in emptyValues && value !== null) values[key] = Array.isArray(value) ? value : String(value);
  }
  return values as FormValues;
}
