import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { ChoiceField, CountField, ProvinceField, SelectField, TextField } from "../components/fields";
import { Mascot } from "../components/illustrations";
import { Dots, Notice } from "../components/ui";
import { api } from "../lib/api";
import { useCase } from "../lib/case";
import { formSchema, toNumber, toPayload, type FormValues } from "../lib/form";
import * as opt from "../lib/options";

const STEPS: { title: string; say: string; fields: (keyof FormValues)[] }[] = [
  {
    title: "Informasi dasar",
    say: "Kenalan dulu. Di mana keluarga Anda tinggal?",
    fields: ["province", "regency", "district", "village", "residence_status", "household_size"],
  },
  {
    title: "Keluarga dan ekonomi",
    say: "Ceritakan kondisi sekarang. Lewati yang tidak ingin diisi.",
    fields: [
      "employment_type", "employment_status", "income_monthly", "expenses_monthly", "dependent_count",
      "housing_condition", "economic_notes",
    ],
  },
  {
    title: "Riwayat bantuan",
    say: "Tidak ingat pasti? Pilih “Tidak tahu”, tidak perlu menebak.",
    fields: [
      "previously_received", "assistance_types", "last_received_period", "current_status", "status_source",
      "official_check", "official_check_result", "status_checked_on",
    ],
  },
  {
    title: "Perubahan dan dokumen",
    say: "Hampir selesai. Adakah yang berubah akhir-akhir ini?",
    fields: [
      "family_members_changed", "job_or_income_changed", "admin_data_issue", "change_notes", "desil",
      "desil_source", "has_supporting_documents", "documents",
    ],
  },
];
const REVIEW = STEPS.length;

const label = (options: readonly (readonly [string, string])[], value: string) =>
  options.find(([v]) => v === value)?.[1] ?? "Tidak diisi";
const money = (value: string) => (value === "" ? "Tidak diisi" : `Rp${toNumber(value)!.toLocaleString("id-ID")}`);

function summary(v: FormValues): [step: number, rows: [string, string][]][] {
  return [
    [0, [
      ["Wilayah", [v.village, v.district, v.regency, v.province].filter(Boolean).join(", ")],
      ["Anggota keluarga", `${v.household_size} orang`],
    ]],
    [1, [
      ["Status pekerjaan", label(opt.EMPLOYMENT, v.employment_status)],
      ["Penghasilan per bulan", money(v.income_monthly)],
      ["Kondisi rumah", label(opt.HOUSING, v.housing_condition)],
    ]],
    [2, [
      ["Pernah menerima", label(opt.ANSWER, v.previously_received)],
      ["Jenis bantuan", v.assistance_types.map((t) => label(opt.ASSISTANCE, t)).join(", ") || "Tidak diisi"],
      ["Status sekarang", label(opt.CURRENT_STATUS, v.current_status)],
      ["Sudah cek resmi", label(opt.ANSWER, v.official_check)],
    ]],
    [3, [
      ["Anggota keluarga berubah", label(opt.ANSWER, v.family_members_changed)],
      ["Pekerjaan/penghasilan berubah", label(opt.ANSWER, v.job_or_income_changed)],
      ["Data KTP/KK perlu diperiksa", label(opt.ANSWER, v.admin_data_issue)],
      ["Dokumen tersedia", v.documents.map((d) => label(opt.DOCUMENTS, d)).join(", ") || "Tidak diisi"],
    ]],
  ];
}

export default function Wizard() {
  const navigate = useNavigate();
  const { values, simulation, update } = useCase();
  const [step, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const moved = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const methods = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: values, mode: "onTouched" });

  const setStep = (next: number) => {
    moved.current = true;
    setDirection(next < step ? "back" : "forward");
    setCurrentStep(next);
  };

  useEffect(() => {
    document.title = "Pemeriksaan data | BantuData";
  }, []);

  // Keep a temporary copy in this tab only.
  useEffect(() => {
    const subscription = methods.watch((next) => update({ values: next as FormValues, result: null }));
    return () => subscription.unsubscribe();
  }, [methods, update]);

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo?.(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const analyze = useMutation({
    mutationFn: (form: FormValues) => api.analyze(toPayload(form)),
    onSuccess: (result, form) => {
      update({ values: form, result });
      navigate("/hasil");
    },
  });

  const next = async () => {
    if (await methods.trigger(STEPS[step].fields, { shouldFocus: true })) setStep(step + 1);
  };

  const submit = methods.handleSubmit(
    (form) => analyze.mutate(form),
    (errors) => {
      const first = STEPS.findIndex((s) => s.fields.some((f) => errors[f]));
      if (first >= 0) setStep(first);
    },
  );

  const income = methods.watch("income_monthly");
  const previously = methods.watch("previously_received");
  const shown = Math.min(step + 1, STEPS.length);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-4">
      <h1 className="sr-only">Pemeriksaan data</h1>
      <div className="flex items-center justify-between gap-3 text-sm">
        <p className="font-bold" aria-live="polite">
          {step === REVIEW ? "Tinjau jawaban" : `Langkah ${shown} dari ${STEPS.length}`}
        </p>
        <p className="flex items-center gap-1 whitespace-nowrap text-muted">
          <Check aria-hidden="true" size={15} />
          Tersimpan di tab ini
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Kemajuan pengisian"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={shown}
        className="mt-2 grid grid-cols-4 gap-1.5"
      >
        {STEPS.map((s, i) => (
          <div key={s.title} className="h-2 overflow-hidden rounded-full bg-line">
            <div className={`h-full rounded-full bg-primary transition-[width] duration-500 ease-out-soft ${i < step + 1 ? "w-full" : "w-0"}`} />
          </div>
        ))}
      </div>

      {simulation && (
        <div className="mt-3">
          <Notice tone="check">Mode simulasi: data “Keluarga Demo A” ini fiktif.</Notice>
        </div>
      )}

      <FormProvider {...methods}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (step < REVIEW) void next();
            else void submit();
          }}
        >
          <div className="mt-5 flex items-start gap-3">
            <Mascot className="size-14 shrink-0" />
            <div className="rounded-card rounded-tl-sm bg-brand-soft px-4 py-3">
              <h2 ref={heading} tabIndex={-1} className="!text-base outline-none">
                {step === REVIEW ? "Sudah sesuai?" : STEPS[step].title}
              </h2>
              <p className="text-sm text-muted">
                {step === REVIEW ? "Periksa dulu jawaban Anda sebelum kami cocokkan dengan aturan." : STEPS[step].say}
              </p>
            </div>
          </div>

          <div key={step} className={`mt-4 ${direction === "back" ? "animate-step-back" : "animate-step-forward"}`}>
            {step < REVIEW && (
              <div className="card space-y-6">
                {step === 0 && (
                  <>
                    <ProvinceField />
                    <TextField name="regency" label="Kabupaten/kota" placeholder="Contoh: Kabupaten Klaten" />
                    <TextField name="district" label="Kecamatan" optional />
                    <TextField name="village" label="Desa/kelurahan" optional />
                    <CountField name="household_size" label="Jumlah anggota keluarga" hint="Termasuk Anda sendiri." min={1} max={30} />
                    <ChoiceField name="residence_status" label="Status tempat tinggal" options={opt.RESIDENCE} columns={2} optional />
                  </>
                )}
                {step === 1 && (
                  <>
                    <ChoiceField name="employment_status" label="Status pekerjaan" options={opt.EMPLOYMENT} columns={2} optional />
                    <TextField name="employment_type" label="Jenis pekerjaan" placeholder="Contoh: buruh tani" optional />
                    <TextField
                      name="income_monthly"
                      label="Penghasilan keluarga per bulan"
                      prefix="Rp"
                      inputMode="numeric"
                      optional
                      hint={
                        /^[\d.]+$/.test(income)
                          ? `Terbaca: ${money(income)}`
                          : "Perkiraan saja. Kosongkan jika tidak tahu; isi 0 jika tidak ada."
                      }
                    />
                    <TextField name="expenses_monthly" label="Pengeluaran pokok per bulan" prefix="Rp" inputMode="numeric" optional />
                    <CountField name="dependent_count" label="Anggota yang ditanggung" min={0} max={30} optional />
                    <ChoiceField name="housing_condition" label="Kondisi rumah" options={opt.HOUSING} columns={1} optional />
                    <TextField name="economic_notes" label="Hal lain yang ingin disampaikan" multiline optional />
                  </>
                )}
                {step === 2 && (
                  <>
                    <ChoiceField name="previously_received" label="Pernah menerima bantuan sosial?" options={opt.ANSWER} columns={3} />
                    {previously !== "no" && (
                      <>
                        <ChoiceField
                          name="assistance_types"
                          label="Bantuan apa?"
                          options={opt.ASSISTANCE}
                          multiple
                          optional
                          hint="PKH: Program Keluarga Harapan. BPNT: bantuan pangan. PBI: iuran BPJS dibayar pemerintah. BLT: bantuan tunai."
                        />
                        <TextField name="last_received_period" label="Terakhir menerima sekitar" type="month" optional />
                      </>
                    )}
                    <ChoiceField name="current_status" label="Status bantuan saat ini" options={opt.CURRENT_STATUS} columns={1} />
                    <SelectField name="status_source" label="Dari mana Anda tahu?" options={opt.STATUS_SOURCE} optional />
                    <ChoiceField
                      name="official_check"
                      label="Sudah mengecek lewat kanal resmi?"
                      options={opt.ANSWER}
                      columns={3}
                      hint="Situs atau aplikasi Cek Bansos, desa/kelurahan, atau Dinas Sosial."
                    />
                    <TextField name="official_check_result" label="Apa hasil pengecekannya?" multiline optional />
                    <TextField name="status_checked_on" label="Tanggal pengecekan" type="date" optional />
                  </>
                )}
                {step === 3 && (
                  <>
                    <ChoiceField name="family_members_changed" label="Anggota keluarga berubah?" hint="Misalnya kelahiran, kematian, menikah, atau pindah." options={opt.ANSWER} columns={3} optional />
                    <ChoiceField name="job_or_income_changed" label="Pekerjaan atau penghasilan berubah?" options={opt.ANSWER} columns={3} optional />
                    <ChoiceField name="admin_data_issue" label="Ada data KTP atau KK yang perlu diperiksa?" hint="Cukup pilih jawaban. Jangan tuliskan nomornya." options={opt.ANSWER} columns={3} optional />
                    <TextField name="change_notes" label="Ceritakan perubahannya" multiline optional />
                    <TextField name="desil" label="Desil keluarga (1–10)" inputMode="numeric" hint="Kelompok tingkat kesejahteraan; 1 paling rendah. Kosongkan jika tidak tahu." optional />
                    <SelectField name="desil_source" label="Asal angka desil" options={opt.DESIL_SOURCE} optional />
                    <ChoiceField name="has_supporting_documents" label="Punya dokumen pendukung?" options={opt.ANSWER} columns={3} optional />
                    <ChoiceField name="documents" label="Dokumen yang tersedia" hint="Cukup dicentang. Tidak ada yang diunggah." options={opt.DOCUMENTS} multiple optional />
                  </>
                )}
              </div>
            )}

            {step === REVIEW && (
              <div className="space-y-3">
                {summary(methods.getValues()).map(([index, rows]) => (
                  <section key={index} className="card">
                    <div className="flex items-center justify-between gap-2">
                      <h3>{STEPS[index].title}</h3>
                      <button type="button" className="btn-quiet !min-h-11 !px-3 text-sm" aria-label={`Ubah ${STEPS[index].title}`} onClick={() => setStep(index)}>
                        <Pencil aria-hidden="true" size={16} />
                        Ubah
                      </button>
                    </div>
                    <dl className="mt-1 divide-y divide-line text-sm">
                      {rows.map(([term, value]) => (
                        <div key={term} className="grid grid-cols-2 gap-3 py-2">
                          <dt className="text-muted">{term}</dt>
                          <dd className="font-semibold">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </div>
            )}
          </div>

          {analyze.isError && (
            <div className="mt-3">
              <Notice tone="error">{analyze.error.message} Jawaban Anda masih ada, silakan coba lagi.</Notice>
            </div>
          )}

          {/* Within thumb reach, and part of the page flow so it never hides the last field. */}
          <div className="safe-bottom sticky bottom-0 z-20 -mx-4 mt-5 flex gap-2 border-t border-line bg-canvas/95 px-4 pt-3 backdrop-blur">
            <button type="button" className="btn-secondary !px-4" onClick={() => (step === 0 ? navigate("/mulai") : setStep(step - 1))}>
              <ArrowLeft aria-hidden="true" size={19} />
              Kembali
            </button>
            <button type="submit" className="btn-primary flex-1 !px-3" disabled={analyze.isPending}>
              {analyze.isPending ? (
                <>
                  Memeriksa <Dots />
                </>
              ) : (
                <>
                  {step < REVIEW ? "Lanjut" : "Periksa sekarang"}
                  <ArrowRight aria-hidden="true" size={19} />
                </>
              )}
            </button>
          </div>
        </form>
      </FormProvider>
    </div>
  );
}
