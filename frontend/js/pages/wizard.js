import { api } from "../api.js";
import { h, replace } from "../dom.js";
import { choiceField, countField, makeForm, provinceField, selectField, textField } from "../fields.js";
import { rupiah, toPayload, validateFields } from "../form.js";
import { icon } from "../icons.js";
import { mascot } from "../illustrations.js";
import * as opt from "../options.js";
import { navigate } from "../router.js";
import { getState, update } from "../store.js";
import { dots, notice } from "../ui.js";

const STEPS = [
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

const money = (value) => (value === "" ? "Tidak diisi" : rupiah(value));
const names = (options, list) => list.map((v) => opt.labelOf(options, v)).join(", ") || "Tidak diisi";

function summary(v) {
  return [
    [0, [
      ["Wilayah", [v.village, v.district, v.regency, v.province].filter(Boolean).join(", ")],
      ["Anggota keluarga", `${v.household_size} orang`],
    ]],
    [1, [
      ["Status pekerjaan", opt.labelOf(opt.EMPLOYMENT, v.employment_status)],
      ["Penghasilan per bulan", money(v.income_monthly)],
      ["Kondisi rumah", opt.labelOf(opt.HOUSING, v.housing_condition)],
    ]],
    [2, [
      ["Pernah menerima", opt.labelOf(opt.ANSWER, v.previously_received)],
      ["Jenis bantuan", names(opt.ASSISTANCE, v.assistance_types)],
      ["Status sekarang", opt.labelOf(opt.CURRENT_STATUS, v.current_status)],
      ["Sudah cek resmi", opt.labelOf(opt.ANSWER, v.official_check)],
    ]],
    [3, [
      ["Anggota keluarga berubah", opt.labelOf(opt.ANSWER, v.family_members_changed)],
      ["Pekerjaan/penghasilan berubah", opt.labelOf(opt.ANSWER, v.job_or_income_changed)],
      ["Data KTP/KK perlu diperiksa", opt.labelOf(opt.ANSWER, v.admin_data_issue)],
      ["Dokumen tersedia", names(opt.DOCUMENTS, v.documents)],
    ]],
  ];
}

/** Kolom untuk setiap langkah, sesuai urutan di STEPS. */
function stepFields(form, index) {
  const hide = (el, show) => (form.conditionals.push({ el, show }), el);
  if (index === 0) {
    return [
      provinceField(form),
      textField(form, { name: "regency", label: "Kabupaten/kota", placeholder: "Contoh: Kabupaten Klaten" }),
      textField(form, { name: "district", label: "Kecamatan", optional: true }),
      textField(form, { name: "village", label: "Desa/kelurahan", optional: true }),
      countField(form, { name: "household_size", label: "Jumlah anggota keluarga", hint: "Termasuk Anda sendiri.", min: 1, max: 30 }),
      choiceField(form, { name: "residence_status", label: "Status tempat tinggal", options: opt.RESIDENCE, columns: 2, optional: true }),
    ];
  }
  if (index === 1) {
    return [
      choiceField(form, { name: "employment_status", label: "Status pekerjaan", options: opt.EMPLOYMENT, columns: 2, optional: true }),
      textField(form, { name: "employment_type", label: "Jenis pekerjaan", placeholder: "Contoh: buruh tani", optional: true }),
      textField(form, {
        name: "income_monthly",
        label: "Penghasilan keluarga per bulan",
        prefix: "Rp",
        inputMode: "numeric",
        optional: true,
        hint: (v) =>
          /^[\d.]+$/.test(v.income_monthly)
            ? `Terbaca: ${money(v.income_monthly)}`
            : "Perkiraan saja. Kosongkan jika tidak tahu; isi 0 jika tidak ada.",
      }),
      textField(form, { name: "expenses_monthly", label: "Pengeluaran pokok per bulan", prefix: "Rp", inputMode: "numeric", optional: true }),
      countField(form, { name: "dependent_count", label: "Anggota yang ditanggung", min: 0, max: 30, optional: true }),
      choiceField(form, { name: "housing_condition", label: "Kondisi rumah", options: opt.HOUSING, columns: 1, optional: true }),
      textField(form, { name: "economic_notes", label: "Hal lain yang ingin disampaikan", multiline: true, optional: true }),
    ];
  }
  if (index === 2) {
    // Rincian bantuan disembunyikan (bukan dihapus) bila jawabannya "Tidak".
    const details = hide(
      h(
        "div",
        { class: "field-stack" },
        choiceField(form, {
          name: "assistance_types",
          label: "Bantuan apa?",
          options: opt.ASSISTANCE,
          multiple: true,
          optional: true,
          hint: "PKH: Program Keluarga Harapan. BPNT: bantuan pangan. PBI: iuran BPJS dibayar pemerintah. BLT: bantuan tunai.",
        }),
        textField(form, { name: "last_received_period", label: "Terakhir menerima sekitar", type: "month", optional: true }),
      ),
      (v) => v.previously_received !== "no",
    );
    return [
      choiceField(form, { name: "previously_received", label: "Pernah menerima bantuan sosial?", options: opt.ANSWER, columns: 3 }),
      details,
      choiceField(form, { name: "current_status", label: "Status bantuan saat ini", options: opt.CURRENT_STATUS, columns: 1 }),
      selectField(form, { name: "status_source", label: "Dari mana Anda tahu?", options: opt.STATUS_SOURCE, optional: true }),
      choiceField(form, {
        name: "official_check",
        label: "Sudah mengecek lewat kanal resmi?",
        options: opt.ANSWER,
        columns: 3,
        hint: "Situs atau aplikasi Cek Bansos, desa/kelurahan, atau Dinas Sosial.",
      }),
      textField(form, { name: "official_check_result", label: "Apa hasil pengecekannya?", multiline: true, optional: true }),
      textField(form, { name: "status_checked_on", label: "Tanggal pengecekan", type: "date", optional: true }),
    ];
  }
  return [
    choiceField(form, { name: "family_members_changed", label: "Anggota keluarga berubah?", hint: "Misalnya kelahiran, kematian, menikah, atau pindah.", options: opt.ANSWER, columns: 3, optional: true }),
    choiceField(form, { name: "job_or_income_changed", label: "Pekerjaan atau penghasilan berubah?", options: opt.ANSWER, columns: 3, optional: true }),
    choiceField(form, { name: "admin_data_issue", label: "Ada data KTP atau KK yang perlu diperiksa?", hint: "Cukup pilih jawaban. Jangan tuliskan nomornya.", options: opt.ANSWER, columns: 3, optional: true }),
    textField(form, { name: "change_notes", label: "Ceritakan perubahannya", multiline: true, optional: true }),
    textField(form, { name: "desil", label: "Desil keluarga (1–10)", inputMode: "numeric", hint: "Kelompok tingkat kesejahteraan; 1 paling rendah. Kosongkan jika tidak tahu.", optional: true }),
    selectField(form, { name: "desil_source", label: "Asal angka desil", options: opt.DESIL_SOURCE, optional: true }),
    choiceField(form, { name: "has_supporting_documents", label: "Punya dokumen pendukung?", options: opt.ANSWER, columns: 3, optional: true }),
    choiceField(form, { name: "documents", label: "Dokumen yang tersedia", hint: "Cukup dicentang. Tidak ada yang diunggah.", options: opt.DOCUMENTS, multiple: true, optional: true }),
  ];
}

export default function wizard() {
  document.title = "Pemeriksaan data | BantuData";
  const { values: stored, simulation } = getState();
  const values = { ...stored };
  // Salinan sementara hanya di tab ini.
  const form = makeForm(values, (next) => update({ values: { ...next }, result: null }));

  let step = 0;
  let direction = "forward";
  let moved = false;
  let submitting = false;
  let submitError = null;
  const root = h("div", { class: "wizard" });

  function goTo(next) {
    moved = true;
    direction = next < step ? "back" : "forward";
    step = next;
    draw();
  }

  function showErrors(errors) {
    for (const [name, message] of Object.entries(errors)) form.setError(name, message);
    form.touched = new Set([...form.touched, ...Object.keys(errors)]);
  }

  function next() {
    const errors = validateFields(STEPS[step].fields, values);
    for (const name of STEPS[step].fields) form.setError(name, errors[name] ?? null);
    const first = STEPS[step].fields.find((name) => errors[name]);
    if (first) {
      form.touched = new Set([...form.touched, ...Object.keys(errors)]);
      form.fields.get(first)?.focus();
      return;
    }
    goTo(step + 1);
  }

  async function submit() {
    const all = STEPS.flatMap((s) => s.fields);
    const errors = validateFields(all, values);
    const firstStep = STEPS.findIndex((s) => s.fields.some((f) => errors[f]));
    if (firstStep >= 0) {
      form.errors = errors;
      form.touched = new Set(Object.keys(errors));
      goTo(firstStep);
      return;
    }
    submitting = true;
    submitError = null;
    draw();
    try {
      const result = await api.analyze(toPayload(values));
      update({ values: { ...values }, result });
      navigate("/hasil");
    } catch (error) {
      submitError = error;
      submitting = false;
      draw();
    }
  }

  function draw() {
    form.fields.clear();
    form.conditionals.length = 0;
    form.dynamic.length = 0;

    const shown = Math.min(step + 1, STEPS.length);
    const heading = h(
      "h2",
      { tabindex: -1 },
      step === REVIEW ? "Sudah sesuai?" : STEPS[step].title,
    );

    let body;
    if (step < REVIEW) {
      body = h("div", { class: "card field-stack" }, ...stepFields(form, step));
    } else {
      body = h(
        "div",
        { class: "stack", style: { display: "grid", gap: "0.75rem" } },
        ...summary(values).map(([index, rows]) =>
          h(
            "section",
            { class: "card review" },
            h(
              "div",
              { class: "review-head" },
              h("h3", null, STEPS[index].title),
              h("button", { type: "button", class: "btn btn-quiet btn-sm", "aria-label": `Ubah ${STEPS[index].title}`, onClick: () => goTo(index) }, icon("pencil", 16), "Ubah"),
            ),
            h("dl", null, ...rows.map(([term, value]) => h("div", null, h("dt", null, term), h("dd", null, value)))),
          ),
        ),
      );
    }

    replace(
      root,
      h("h1", { class: "sr-only" }, "Pemeriksaan data"),
      h(
        "div",
        { class: "wizard-top" },
        h("p", { class: "bold", "aria-live": "polite" }, step === REVIEW ? "Tinjau jawaban" : `Langkah ${shown} dari ${STEPS.length}`),
        h("p", { class: "wizard-saved" }, icon("check", 15), "Tersimpan di tab ini"),
      ),
      h(
        "div",
        { class: "progress", role: "progressbar", "aria-label": "Kemajuan pengisian", "aria-valuemin": 1, "aria-valuemax": STEPS.length, "aria-valuenow": shown },
        ...STEPS.map((_, i) => h("div", { class: i < step + 1 ? "done" : "" })),
      ),
      simulation && h("div", { class: "mt-3" }, notice("check", "Mode simulasi: data “Keluarga Demo A” ini fiktif.")),
      h(
        "form",
        {
          noValidate: true,
          onSubmit: (event) => {
            event.preventDefault();
            if (submitting) return;
            if (step < REVIEW) next();
            else submit();
          },
        },
        h(
          "div",
          { class: "coach" },
          mascot("mascot", "smile"),
          h(
            "div",
            { class: "bubble" },
            heading,
            h("p", { class: "small muted" }, step === REVIEW ? "Periksa dulu jawaban Anda sebelum kami cocokkan dengan aturan." : STEPS[step].say),
          ),
        ),
        h("div", { class: `mt-4 ${direction === "back" ? "animate-step-back" : "animate-step-forward"}` }, body),
        submitError && h("div", { class: "mt-3" }, notice("error", `${submitError.message} Jawaban Anda masih ada, silakan coba lagi.`)),
        h(
          "div",
          { class: "wizard-actions" },
          h(
            "button",
            { type: "button", class: "btn btn-secondary", style: { paddingInline: "1rem" }, onClick: () => (step === 0 ? navigate("/mulai") : goTo(step - 1)) },
            icon("arrowLeft", 19),
            "Kembali",
          ),
          h(
            "button",
            { type: "submit", class: "btn btn-primary grow", disabled: submitting },
            submitting
              ? ["Memeriksa ", dots()]
              : [step < REVIEW ? "Lanjut" : "Periksa sekarang", icon("arrowRight", 19)],
          ),
        ),
      ),
    );

    form.refresh();
    if (moved) {
      window.scrollTo(0, 0);
      heading.focus({ preventScroll: true });
    }
  }

  draw();
  return root;
}
