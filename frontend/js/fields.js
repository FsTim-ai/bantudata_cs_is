// Kolom formulir. Setiap pembuat menerima `form` (lihat makeForm) dan spesifikasi kolom, dan mendaftarkan
// dirinya agar wizard bisa menampilkan galat dan memindahkan fokus.
import { h, replace } from "./dom.js";
import { validateField } from "./form.js";
import { icon } from "./icons.js";
import { PROVINCES } from "./options.js";
import { sheet } from "./ui.js";

/** Keadaan bersama untuk satu sesi pengisian. */
export function makeForm(values, onPersist) {
  const form = {
    values,
    errors: {},
    fields: new Map(),
    touched: new Set(),
    conditionals: [],
    dynamic: [],
    change(name, value) {
      values[name] = value;
      onPersist(values);
      // Setelah pernah disentuh, galat diperbarui saat mengetik agar terhapus begitu benar.
      if (form.touched.has(name)) form.check(name);
      form.refresh();
    },
    blur(name) {
      form.touched.add(name);
      form.check(name);
    },
    check(name) {
      form.setError(name, validateField(name, values));
    },
    setError(name, message) {
      if (message) form.errors[name] = message;
      else delete form.errors[name];
      form.fields.get(name)?.setError(message);
    },
    /** Menampilkan/menyembunyikan kolom bersyarat dan memperbarui petunjuk dinamis. */
    refresh() {
      for (const { el, show } of form.conditionals) el.classList.toggle("hidden", !show(values));
      for (const { el, text } of form.dynamic) el.textContent = text(values);
    },
  };
  return form;
}

const errorText = (message) =>
  h("p", { class: "error-text", role: "alert" }, icon("circleAlert", 17), message);

function caption({ label, optional }) {
  return [label, optional && h("span", { class: "optional" }, " (opsional)")];
}

/** Petunjuk: teks tetap, atau fungsi (nilai) -> teks yang diperbarui setiap isian berubah. */
function hintElement(form, name, hint) {
  if (!hint) return null;
  const el = h("p", { id: `${name}-hint`, class: "hint" });
  if (typeof hint === "function") {
    el.textContent = hint(form.values);
    form.dynamic.push({ el, text: hint });
  } else el.textContent = hint;
  return el;
}

/** Mendaftarkan kolom: menerapkan galat yang sudah ada dan menyediakan setError/focus. */
function register(form, name, errorBox, controls, focusTarget) {
  const apply = (message) => {
    replace(errorBox, message ? errorText(message) : null);
    for (const control of controls) {
      if (message) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    }
  };
  form.fields.set(name, { setError: apply, focus: () => focusTarget.focus() });
  if (form.errors[name]) apply(form.errors[name]);
}

function describedBy(name, hint) {
  return [hint && `${name}-hint`, `${name}-error`].filter(Boolean).join(" ");
}

export function textField(form, spec) {
  const { name, label, hint, type = "text", inputMode, multiline, placeholder, prefix } = spec;
  const errorBox = h("div", { id: `${name}-error` });
  const shared = {
    id: name,
    placeholder,
    autocomplete: "off",
    enterKeyHint: "next",
    "aria-describedby": describedBy(name, hint),
    value: form.values[name],
    onInput: (e) => form.change(name, e.target.value),
    onBlur: () => form.blur(name),
  };
  const input = multiline
    ? h("textarea", { rows: 3, class: "input", ...shared })
    : h("input", { type, inputMode, class: "input", ...shared });
  register(form, name, errorBox, [input], input);

  return h(
    "div",
    null,
    h("label", { for: name, class: "field-label" }, caption(spec)),
    hintElement(form, name, hint),
    multiline
      ? input
      : h("div", { class: `input-wrap ${prefix ? "has-prefix" : ""}` }, prefix && h("span", { class: "input-prefix", "aria-hidden": "true" }, prefix), input),
    errorBox,
  );
}

/** Angka dengan tombol kurang/tambah besar; tetap bisa diketik. */
export function countField(form, spec) {
  const { name, hint, min, max, label } = spec;
  const errorBox = h("div", { id: `${name}-error` });
  const input = h("input", {
    id: name,
    class: "input",
    inputMode: "numeric",
    autocomplete: "off",
    "aria-describedby": describedBy(name, hint),
    value: form.values[name],
    onInput: (e) => form.change(name, e.target.value),
    onBlur: () => form.blur(name),
  });
  const step = (delta) => {
    const current = form.values[name];
    const next = current === "" ? Math.max(min, 1) : Number(current) + delta;
    if (!Number.isFinite(next)) return;
    input.value = String(Math.min(max, Math.max(min, next)));
    form.change(name, input.value);
    form.blur(name);
  };
  register(form, name, errorBox, [input], input);

  return h(
    "div",
    null,
    h("label", { for: name, class: "field-label" }, caption(spec)),
    hintElement(form, name, hint),
    h(
      "div",
      { class: "count" },
      h("button", { type: "button", class: "btn btn-secondary", "aria-label": `Kurangi ${label.toLowerCase()}`, onClick: () => step(-1) }, icon("minus", 20)),
      input,
      h("button", { type: "button", class: "btn btn-secondary", "aria-label": `Tambah ${label.toLowerCase()}`, onClick: () => step(1) }, icon("plus", 20)),
    ),
    errorBox,
  );
}

export function selectField(form, spec) {
  const { name, hint, options } = spec;
  const errorBox = h("div", { id: `${name}-error` });
  const select = h(
    "select",
    {
      id: name,
      class: "input",
      "aria-describedby": describedBy(name, hint),
      onChange: (e) => form.change(name, e.target.value),
      onBlur: () => form.blur(name),
    },
    ...options.map(([value, text]) => h("option", { value, selected: form.values[name] === value }, text)),
  );
  register(form, name, errorBox, [select], select);

  return h(
    "div",
    null,
    h("label", { for: name, class: "field-label" }, caption(spec)),
    hintElement(form, name, hint),
    h("div", { class: "select-wrap" }, select, icon("chevronDown", 20)),
    errorBox,
  );
}

/** Pilihan radio (satu jawaban) atau kotak centang (banyak jawaban). */
export function choiceField(form, spec) {
  const { name, hint, options, multiple = false, columns } = spec;
  const errorBox = h("div", { id: `${name}-error` });
  const inputs = options.map(([value]) =>
    h("input", {
      type: multiple ? "checkbox" : "radio",
      name,
      value,
      checked: multiple ? form.values[name].includes(value) : form.values[name] === value,
      onChange: () => {
        if (multiple) form.change(name, inputs.filter((i) => i.checked).map((i) => i.value));
        else form.change(name, value);
        form.blur(name);
      },
    }),
  );
  register(form, name, errorBox, [], inputs[0]);

  return h(
    "fieldset",
    { "aria-describedby": describedBy(name, hint) },
    h("legend", { class: "field-label" }, caption(spec)),
    hintElement(form, name, hint),
    h(
      "div",
      { class: `choices ${columns ? `cols-${columns}` : ""}` },
      ...options.map(([, text], i) => h("label", { class: "choice" }, inputs[i], text)),
    ),
    errorBox,
  );
}

/** Pilihan provinsi sebagai lembar bawah yang bisa dicari. */
export function provinceField(form) {
  const name = "province";
  const errorBox = h("div", { id: "province-error" });
  const value = h("span", { id: "province-value" });
  const trigger = h(
    "button",
    {
      type: "button",
      class: "input picker",
      "aria-haspopup": "dialog",
      "aria-labelledby": "province-label province-value",
      "aria-describedby": "province-error",
      onClick: () => picker.open(),
    },
    value,
    icon("chevronDown", 20, "icon-muted"),
  );
  const showValue = () => {
    value.textContent = form.values[name] || "Pilih provinsi";
    value.className = form.values[name] ? "" : "muted";
  };
  showValue();

  const picker = sheet(
    "Pilih provinsi",
    (close) => {
      const list = h("ul", { class: "sheet-list" });
      const draw = (query) => {
        const matches = PROVINCES.filter((p) => p.toLowerCase().includes(query.trim().toLowerCase()));
        replace(
          list,
          ...matches.map((province) =>
            h(
              "li",
              null,
              h(
                "button",
                {
                  type: "button",
                  class: "row",
                  onClick: () => {
                    form.change(name, province);
                    showValue();
                    close();
                  },
                },
                province,
                form.values[name] === province && icon("check", 20, "icon-brand"),
              ),
            ),
          ),
          matches.length === 0 && h("li", { class: "muted", style: { padding: "1.5rem 0", textAlign: "center" } }, "Tidak ada provinsi yang cocok."),
        );
      };
      draw("");
      return [
        h(
          "div",
          { class: "sheet-search" },
          h("label", { for: "cari-provinsi", class: "sr-only" }, "Cari provinsi"),
          icon("search", 19),
          h("input", { id: "cari-provinsi", class: "input", placeholder: "Ketik nama provinsi", autocomplete: "off", onInput: (e) => draw(e.target.value) }),
        ),
        list,
      ];
    },
    () => form.blur(name),
  );
  register(form, name, errorBox, [trigger], trigger);

  return h(
    "div",
    null,
    h("p", { id: "province-label", class: "field-label" }, "Provinsi"),
    trigger,
    errorBox,
  );
}
