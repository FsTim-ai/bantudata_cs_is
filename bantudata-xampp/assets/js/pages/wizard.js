import { api } from "../api.js";
import { h, replace } from "../dom.js";
import { toNumber, toPayload, validateField } from "../form.js";
import { icon } from "../icons.js";
import { mascot } from "../art.js";
import {
  ANSWER, ASSISTANCE, CURRENT_STATUS, DESIL_SOURCE, DOCUMENTS, EMPLOYMENT, HOUSING, PROVINCES, RESIDENCE, STATUS_SOURCE,
} from "../options.js";
import { navigate } from "../router.js";
import { getState, update } from "../state.js";
import { dots, notice, sheet } from "../ui.js";

const STEPS = [
  {
    title: "Informasi dasar",
    says: "Kita mulai dari tempat tinggal Anda. Tidak perlu alamat lengkap.",
    fields: ["province", "regency", "district", "village", "residence_status", "household_size"],
  },
  {
    title: "Keluarga dan ekonomi",
    says: "Isi sebisanya. Boleh dikosongkan jika tidak tahu.",
    fields: ["employment_type", "employment_status", "income_monthly", "expenses_monthly", "dependent_count", "housing_condition", "economic_notes"],
  },
  {
    title: "Riwayat bantuan",
    says: "Ceritakan bantuan yang pernah atau sedang diterima.",
    fields: ["previously_received", "assistance_types", "last_received_period", "current_status", "status_source", "official_check", "official_check_result", "status_checked_on"],
  },
  {
    title: "Perubahan dan dokumen",
    says: "Langkah terakhir: perubahan keadaan dan dokumen yang Anda punya.",
    fields: ["family_members_changed", "job_or_income_changed", "admin_data_issue", "change_notes", "desil", "desil_source", "has_supporting_documents", "documents"],
  },
];

const rupiahHint = (v) => {
  const n = toNumber(v);
  return n === null || Number.isNaN(n) ? null : `Terbaca: Rp${n.toLocaleString("id-ID")}`;
};

const FIELDS = {
  province: { label: "Provinsi", kind: "province" },
  regency: { label: "Kabupaten/kota", kind: "text", autocomplete: "off", required: true },
  district: { label: "Kecamatan (boleh dikosongkan)", kind: "text" },
  village: { label: "Desa/kelurahan (boleh dikosongkan)", kind: "text" },
  residence_status: { label: "Status tempat tinggal", kind: "select", options: RESIDENCE },
  household_size: { label: "Jumlah anggota keluarga", hint: "Termasuk Anda sendiri.", kind: "count", min: 1, max: 30 },
  employment_type: { label: "Pekerjaan utama (boleh dikosongkan)", kind: "text" },
  employment_status: { label: "Status pekerjaan", kind: "select", options: EMPLOYMENT },
  income_monthly: { label: "Penghasilan keluarga per bulan (Rp)", hint: "Kosongkan jika tidak tahu. Kosong tidak sama dengan nol.", kind: "money" },
  expenses_monthly: { label: "Perkiraan pengeluaran pokok per bulan (Rp)", kind: "money" },
  dependent_count: { label: "Jumlah tanggungan", hint: "Anggota keluarga yang dibiayai.", kind: "count", min: 0, max: 30 },
  housing_condition: { label: "Kondisi rumah", kind: "choice", options: HOUSING, cols: 1 },
  economic_notes: { label: "Catatan kondisi ekonomi (boleh dikosongkan)", kind: "textarea" },
  previously_received: { label: "Apakah keluarga pernah menerima bantuan sosial?", kind: "choice", options: ANSWER, cols: 3 },
  assistance_types: { label: "Bantuan apa saja yang pernah diterima?", kind: "multi", options: ASSISTANCE, when: (v) => v.previously_received !== "no" },
  last_received_period: { label: "Kapan terakhir menerima? (bulan)", kind: "month", when: (v) => v.previously_received !== "no" },
  current_status: { label: "Apakah sekarang masih menerima?", kind: "choice", options: CURRENT_STATUS, cols: 1 },
  status_source: { label: "Dari mana Anda tahu statusnya?", kind: "select", options: STATUS_SOURCE },
  official_check: { label: "Sudah memeriksa lewat jalur resmi?", kind: "choice", options: ANSWER, cols: 3 },
  official_check_result: { label: "Apa hasil pengecekan resmi itu? (boleh dikosongkan)", kind: "textarea", when: (v) => v.official_check === "yes" },
  status_checked_on: { label: "Tanggal pengecekan (boleh dikosongkan)", kind: "date", when: (v) => v.official_check === "yes" },
  family_members_changed: { label: "Apakah susunan keluarga berubah?", kind: "choice", options: ANSWER, cols: 3 },
  job_or_income_changed: { label: "Apakah pekerjaan atau penghasilan berubah?", kind: "choice", options: ANSWER, cols: 3 },
  admin_data_issue: { label: "Apakah ada masalah data kependudukan?", kind: "choice", options: ANSWER, cols: 3 },
  change_notes: { label: "Catatan perubahan (boleh dikosongkan)", kind: "textarea" },
  desil: { label: "Angka desil (1 sampai 10, boleh dikosongkan)", hint: "Hanya jika Anda tahu dari pengecekan resmi.", kind: "count", min: 1, max: 10, optional: true },
  desil_source: { label: "Asal angka desil", kind: "select", options: DESIL_SOURCE },
  has_supporting_documents: { label: "Apakah punya dokumen pendukung?", kind: "choice", options: ANSWER, cols: 3 },
  documents: { label: "Dokumen apa saja?", kind: "multi", options: DOCUMENTS, when: (v) => v.has_supporting_documents !== "no" },
};

const REVIEW = [
  ["Lokasi", (v) => [v.village, v.district, v.regency, v.province].filter(Boolean).join(", "), 0],
  ["Anggota keluarga", (v) => v.household_size, 0],
  ["Penghasilan per bulan", (v) => (v.income_monthly ? `Rp${toNumber(v.income_monthly).toLocaleString("id-ID")}` : "Belum diisi"), 1],
  ["Pernah menerima bantuan", (v) => ({ yes: "Ya", no: "Tidak", unknown: "Tidak tahu" })[v.previously_received], 2],
  ["Status sekarang", (v) => (CURRENT_STATUS.find(([k]) => k === v.current_status) ?? [])[1], 2],
  ["Dokumen", (v) => (v.documents.length ? v.documents.length + " jenis" : "Belum diisi"), 3],
];

export function render() {
  const state = getState();
  let values = { ...state.values };
  let step = 0;
  let direction = "forward";
  let errors = {};
  let reviewing = false;
  let submitting = false;
  let failure = null;

  const root = h("div", { class: "wizard" });

  const save = () => update({ values, result: state.result, simulation: false });

  function setValue(name, value) {
    values = { ...values, [name]: value };
    save();
  }

  function errorFor(name) {
    const field = FIELDS[name];
    if (field.when && !field.when(values)) return null;
    return validateField(name, values);
  }

  function showError(slot, input, name) {
    const message = errorFor(name);
    errors[name] = message;
    replace(slot, message ? [icon("circleAlert", 16), message] : []);
    slot.hidden = !message;
    input?.setAttribute?.("aria-invalid", message ? "true" : "false");
    return message;
  }

  function wrap(name, control, input) {
    const f = FIELDS[name];
    const id = `f-${name}`;
    const slot = h("p", { class: "field-error", id: `${id}-err`, role: "alert", hidden: !errors[name] });
    if (errors[name]) replace(slot, icon("circleAlert", 16), errors[name]);
    return {
      node: h(
        "div",
        { class: "field", "data-field": name },
        f.kind === "choice" || f.kind === "multi"
          ? null
          : h("label", { class: "field-label", htmlFor: id }, f.label),
        f.hint && h("p", { class: "field-hint" }, f.hint),
        control,
        slot,
      ),
      slot,
      input,
    };
  }

  function textInput(name, f, extra = {}) {
    const input = h("input", {
      id: `f-${name}`,
      class: "input",
      type: "text",
      value: values[name],
      maxLength: 200,
      autocomplete: f.autocomplete ?? "off",
      "aria-describedby": `f-${name}-err`,
      "aria-invalid": errors[name] ? "true" : "false",
      ...extra,
    });
    return input;
  }

  function buildField(name) {
    const f = FIELDS[name];
    if (f.when && !f.when(values)) return null;
    const id = `f-${name}`;
    let built;

    if (f.kind === "text" || f.kind === "money" || f.kind === "month" || f.kind === "date") {
      const hint = h("p", { class: "xsmall muted", style: "margin-top:0.25rem", "aria-live": "polite" });
      const type = f.kind === "month" ? "month" : f.kind === "date" ? "date" : "text";
      const input = textInput(name, f, {
        type,
        inputmode: f.kind === "money" ? "numeric" : null,
        maxLength: f.kind === "money" ? 14 : 200,
      });
      if (f.kind === "money") hint.textContent = rupiahHint(values[name]) ?? "";
      const control = h("div", null, input, f.kind === "money" ? hint : null);
      built = wrap(name, control, input);
      input.addEventListener("input", () => {
        setValue(name, input.value);
        if (f.kind === "money") hint.textContent = rupiahHint(input.value) ?? "";
        if (errors[name]) showError(built.slot, input, name);
      });
      input.addEventListener("blur", () => showError(built.slot, input, name));
    } else if (f.kind === "textarea") {
      const input = h("textarea", {
        id,
        class: "input",
        rows: 3,
        value: values[name],
        maxLength: 600,
        "aria-describedby": `${id}-err`,
      });
      built = wrap(name, input, input);
      input.addEventListener("input", () => {
        setValue(name, input.value);
        if (errors[name]) showError(built.slot, input, name);
      });
      input.addEventListener("blur", () => showError(built.slot, input, name));
    } else if (f.kind === "select") {
      const input = h(
        "select",
        { id, class: "input" },
        f.options.map(([value, label]) => h("option", { value, selected: values[name] === value }, label)),
      );
      built = wrap(name, h("div", { class: "input-wrap" }, input, h("span", { class: "input-chevron" }, icon("chevronDown", 20))), input);
      input.addEventListener("change", () => setValue(name, input.value));
    } else if (f.kind === "count") {
      const input = h("input", {
        id,
        class: "input",
        type: "text",
        inputmode: "numeric",
        value: values[name],
        maxLength: 2,
        "aria-describedby": `${id}-err`,
      });
      built = wrap(
        name,
        h(
          "div",
          { class: "counter" },
          h("button", { type: "button", class: "btn btn-secondary btn-icon", "aria-label": `Kurangi ${f.label}`, onClick: () => step_count(-1) }, icon("minus", 20)),
          input,
          h("button", { type: "button", class: "btn btn-secondary btn-icon", "aria-label": `Tambah ${f.label}`, onClick: () => step_count(1) }, icon("plus", 20)),
        ),
        input,
      );
      const step_count = (delta) => {
        const current = input.value === "" ? (f.optional ? f.min - 1 : f.min - 1) : Number(input.value) || 0;
        const next = Math.min(f.max, Math.max(f.min, current + delta));
        input.value = String(next);
        setValue(name, input.value);
        showError(built.slot, input, name);
      };
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "");
        setValue(name, input.value);
        if (errors[name]) showError(built.slot, input, name);
      });
      input.addEventListener("blur", () => showError(built.slot, input, name));
    } else if (f.kind === "choice" || f.kind === "multi") {
      const multi = f.kind === "multi";
      const grid = h(
        "div",
        { class: `choice-grid cols-${f.cols ?? 1}` },
        f.options.map(([value, label]) => {
          const checked = multi ? values[name].includes(value) : values[name] === value;
          const input = h("input", { type: multi ? "checkbox" : "radio", name: `r-${name}`, value, checked });
          input.addEventListener("change", () => {
            if (multi) {
              const next = new Set(values[name]);
              input.checked ? next.add(value) : next.delete(value);
              setValue(name, [...next]);
            } else {
              setValue(name, value);
              errors[name] = null;
              if (["previously_received", "official_check", "has_supporting_documents"].includes(name)) redrawBody();
              else showError(built.slot, null, name);
            }
          });
          return h("label", { class: "choice" }, input, h("span", null, label));
        }),
      );
      const group = h("fieldset", { style: "border:0;padding:0;margin:0;min-width:0" }, h("legend", { class: "field-label" }, f.label), f.hint && h("p", { class: "field-hint" }, f.hint), grid);
      built = wrap(name, group, null);
    } else if (f.kind === "province") {
      const button = h(
        "button",
        {
          id,
          type: "button",
          class: "input",
          style: "text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between",
          "aria-haspopup": "dialog",
          "aria-describedby": `${id}-err`,
          onClick: openProvinces,
        },
        h("span", { style: values[name] ? "" : "color:var(--muted)" }, values[name] || "Pilih provinsi"),
        icon("chevronDown", 20),
      );
      built = wrap(name, button, button);
      function openProvinces() {
        const search = h("input", { class: "input", type: "search", placeholder: "Cari provinsi", "aria-label": "Cari provinsi" });
        const list = h("ul", { style: "list-style:none;margin-top:0.5rem" });
        const draw = () => {
          const q = search.value.trim().toLowerCase();
          const items = PROVINCES.filter((p) => p.toLowerCase().includes(q));
          replace(
            list,
            items.length
              ? items.map((p) =>
                  h(
                    "li",
                    null,
                    h(
                      "button",
                      {
                        type: "button",
                        class: "btn btn-quiet full",
                        style: "justify-content:space-between",
                        onClick: () => {
                          setValue(name, p);
                          handle.close();
                          replace(button, h("span", null, p), icon("chevronDown", 20));
                          showError(built.slot, button, name);
                        },
                      },
                      p,
                      p === values[name] && icon("check", 18),
                    ),
                  ),
                )
              : h("li", { class: "muted" }, "Provinsi tidak ditemukan."),
          );
        };
        search.addEventListener("input", draw);
        draw();
        const handle = sheet({ title: "Pilih provinsi", content: [search, list], onClose: () => button.focus() });
        search.focus();
      }
    }
    return built.node;
  }

  const body = h("div", { class: "step-body" });

  function redrawBody() {
    const y = window.scrollY;
    replace(body, h("div", { class: "fields" }, STEPS[step].fields.map(buildField)));
    window.scrollTo?.(0, y);
  }

  function validateStep(index) {
    errors = {};
    let first = null;
    for (const name of STEPS[index].fields) {
      const message = errorFor(name);
      if (message) {
        errors[name] = message;
        first ??= name;
      }
    }
    return first;
  }

  function focusField(name) {
    const el = root.querySelector(`#f-${name}`) ?? root.querySelector(`[data-field="${name}"] input`);
    el?.focus();
    el?.scrollIntoView?.({ block: "center" });
  }

  function next() {
    const bad = validateStep(step);
    if (bad) {
      redrawBody();
      focusField(bad);
      return;
    }
    direction = "forward";
    if (step === STEPS.length - 1) reviewing = true;
    else step += 1;
    draw();
  }

  function back() {
    if (reviewing) {
      reviewing = false;
      direction = "back";
      draw();
    } else if (step === 0) {
      navigate("/mulai");
    } else {
      step -= 1;
      direction = "back";
      draw();
    }
  }

  async function submit() {
    for (let i = 0; i < STEPS.length; i++) {
      const bad = validateStep(i);
      if (bad) {
        reviewing = false;
        step = i;
        draw();
        focusField(bad);
        return;
      }
    }
    submitting = true;
    failure = null;
    draw();
    try {
      const result = await api.analyze(toPayload(values));
      update({ values, result, simulation: false });
      navigate("/hasil");
    } catch (error) {
      failure = error.message;
      submitting = false;
      draw();
    }
  }

  function draw() {
    const heading = h("h2", { tabIndex: -1, id: "judul-langkah" }, reviewing ? "Periksa jawaban Anda" : STEPS[step].title);
    const total = STEPS.length;
    const done = reviewing ? total : step;

    body.className = `step-body ${direction}`;
    const content = reviewing
      ? h(
          "div",
          { class: "stack" },
          h(
            "div",
            { class: "card divide" },
            REVIEW.map(([label, read, at]) =>
              h(
                "div",
                { class: "flex center gap", style: "justify-content:space-between;padding:0.75rem 0" },
                h("div", null, h("p", { class: "small muted" }, label), h("p", { class: "bold" }, read(values) || "Belum diisi")),
                h(
                  "button",
                  {
                    type: "button",
                    class: "btn btn-quiet",
                    onClick: () => {
                      reviewing = false;
                      step = at;
                      direction = "back";
                      draw();
                    },
                  },
                  "Ubah",
                  h("span", { class: "sr-only" }, ` ${label}`),
                ),
              ),
            ),
          ),
          notice("info", "Hasil adalah bahan untuk bertanya ke petugas resmi, bukan keputusan kelayakan."),
          failure && notice("error", failure),
        )
      : body;

    root.replaceChildren(
      h(
        "div",
        { class: "wizard-meta" },
        h("span", { class: "bold" }, reviewing ? "Tinjau" : `Langkah ${step + 1} dari ${total}`),
        h("span", { class: "saved" }, icon("check", 15), "Tersimpan di perangkat ini"),
      ),
      h("div", { class: "progress", "aria-hidden": "true" }, STEPS.map((_, i) => h("div", null, h("i", { class: i < done ? "on" : "" })))),
      h(
        "div",
        { class: "guide-bubble" },
        mascot("mascot-sm", "happy"),
        h("div", { class: "says" }, heading, h("p", { class: "small muted" }, reviewing ? "Pastikan semuanya benar, lalu periksa." : STEPS[step].says)),
      ),
      reviewing ? h("div", { class: `step-body ${direction}` }, content) : body,
      h(
        "div",
        { class: "wizard-actions" },
        h("button", { type: "button", class: "btn btn-secondary", disabled: submitting, onClick: back }, icon("arrowLeft", 18), "Kembali"),
        h(
          "button",
          { type: "button", class: "btn btn-primary", style: "flex:1", disabled: submitting, onClick: reviewing ? submit : next },
          submitting ? ["Memeriksa ", dots()] : reviewing ? "Periksa Sekarang" : step === total - 1 ? "Tinjau" : "Lanjut",
        ),
      ),
    );

    if (!reviewing) redrawBody();
    heading.focus({ preventScroll: true });
    window.scrollTo?.(0, 0);
  }

  document.title = "Pemeriksaan | BantuData";
  draw();
  return root;
}
