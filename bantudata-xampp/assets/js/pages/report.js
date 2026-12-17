import { api } from "../api.js";
import { h, replace } from "../dom.js";
import { toPayload } from "../form.js";
import { icon } from "../icons.js";
import { getState } from "../state.js";
import { accordion, confirmSheet, dots, emptyCase, notice, page, skeleton, statusBadge, toast } from "../ui.js";

const TYPES = [
  ["ringkasan", "Ringkasan pemeriksaan", "Temuan, dokumen yang disarankan, dan pertanyaan untuk petugas.", "fileText"],
  ["surat_permohonan", "Surat permohonan", "Draf surat meminta pemeriksaan data, Anda yang tanda tangani.", "fileSignature"],
];

const UNTITLED = ["Tujuan surat", "Pembuka", "Penutup"];

const CHECKLIST = [
  "Riwayat bantuan sebelumnya",
  "Status bantuan saat ini",
  "Sumber informasi status",
  "Ringkasan kondisi ekonomi (penghasilan atau status pekerjaan)",
  "Perubahan kondisi keluarga",
  "Ketersediaan dokumen pendukung",
  "Angka desil dari pengecekan resmi",
  "Perkiraan pengeluaran pokok",
];

function download(file) {
  const url = URL.createObjectURL(file);
  const link = h("a", { href: url, download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function render() {
  const { values, result } = getState();
  if (!result) return emptyCase("Laporan pemeriksaan");

  let draft = null;
  let view = "preview";
  let file = null;
  let creating = false;
  let downloading = false;
  let failure = null;

  const gaps = [...result.completeness.missing_information, ...result.completeness.optional_information];
  const area = h("div", { class: "stack" });

  const typePicker = () =>
    h(
      "fieldset",
      null,
      h("legend", { style: "font-weight:800;margin-bottom:0.5rem" }, "Jenis dokumen"),
      h(
        "div",
        { class: "pick-grid" },
        TYPES.map(([type, title, text, name]) =>
          h(
            "button",
            { type: "button", class: "pick", "aria-pressed": String(draft?.document_type === type), disabled: creating, onClick: () => draft?.document_type !== type && create(type) },
            icon(name, 26),
            h("span", null, h("strong", null, title), h("span", { class: "small muted", style: "display:block" }, text)),
          ),
        ),
      ),
    );

  async function create(type) {
    creating = true;
    failure = null;
    draw();
    try {
      draft = await api.draft(toPayload(values), type);
      file = null;
      view = "preview";
    } catch (error) {
      failure = error.message;
    }
    creating = false;
    draw();
  }

  async function downloadPdf(event) {
    event.preventDefault();
    downloading = true;
    failure = null;
    draw();
    try {
      const blob = await api.pdf(draft);
      file = new File([blob], `bantudata-${draft.reference}.pdf`, { type: "application/pdf" });
      download(file);
    } catch (error) {
      failure = error.message;
    }
    downloading = false;
    draw();
  }

  async function share() {
    try {
      await navigator.share({ files: [file], title: "Laporan BantuData" });
    } catch (error) {
      if (error.name !== "AbortError") toast("Tidak bisa membagikan. Kirim berkas yang sudah diunduh.", false);
    }
  }

  function editSection(index, body) {
    file = null;
    draft = { ...draft, sections: draft.sections.map((s, i) => (i === index ? { ...s, body } : s)) };
  }

  function draftForm() {
    const canShare = !!file && !!navigator.canShare?.({ files: [file] });
    const preview = h(
      "article",
      { class: "preview", "aria-label": "Pratinjau laporan" },
      h("p", null, "Dokumen buatan mandiri. Bukan dokumen resmi pemerintah."),
      draft.sections.map((s) =>
        h(
          "section",
          null,
          h("h2", { class: draft.document_type === "surat_permohonan" && UNTITLED.includes(s.heading) ? "sr-only" : "" }, s.heading),
          h("p", { class: "pre-line mt-sm" }, s.body),
        ),
      ),
    );
    const editor = h(
      "div",
      { class: "card stack", style: "animation:rise 0.4s var(--ease) backwards" },
      h("p", { class: "small muted" }, "Ganti bagian dalam [kurung siku], atau tulis tangan setelah dicetak. Jangan mengetik NIK atau nomor KK."),
      draft.sections.map((section, i) =>
        h(
          "div",
          null,
          h("label", { htmlFor: `bagian-${i}`, class: "small bold", style: "display:block;margin-bottom:0.25rem" }, section.heading),
          h("textarea", {
            id: `bagian-${i}`,
            class: "input",
            maxLength: 5000,
            rows: Math.min(10, section.body.split("\n").length + 2),
            value: section.body,
            onInput: (event) => {
              editSection(i, event.target.value);
              status.replaceChildren(statusText());
              download_note.hidden = true;
            },
          }),
        ),
      ),
    );
    const statusText = () =>
      h(
        "p",
        { class: "small" },
        h("strong", null, "Status:"),
        ` ${file ? "PDF sudah diunduh, belum dikirim ke mana pun" : "Draf, belum diunduh"}`,
        h("span", { class: "muted", style: "display:block" }, `Referensi ${draft.reference}`),
      );
    const status = h("div", null, statusText());
    const download_note = h(
      "div",
      { hidden: !file },
      notice("ok", "PDF sudah ada di perangkat Anda. Dokumen ini ", h("strong", null, "belum dikirim"), " ke instansi mana pun."),
    );

    return h(
      "form",
      { class: "stack", onSubmit: downloadPdf },
      status,
      h(
        "div",
        { class: "segmented" },
        ["preview", "edit"].map((v) =>
          h(
            "button",
            {
              type: "button",
              "aria-pressed": String(view === v),
              onClick: () => {
                view = v;
                draw();
              },
            },
            v === "preview" ? "Pratinjau" : "Ubah isi",
          ),
        ),
      ),
      view === "preview" ? preview : editor,
      failure && notice("error", failure),
      download_note,
      h(
        "div",
        { class: "sticky-cta" },
        h("button", { type: "submit", class: "btn btn-primary full", disabled: downloading }, downloading ? ["Menyiapkan ", dots()] : [icon("download", 19), "Unduh PDF"]),
      ),
      canShare &&
        h(
          "button",
          {
            type: "button",
            class: "btn btn-secondary full",
            onClick: () =>
              confirmSheet({
                title: "Bagikan laporan?",
                message: "Laporan berisi informasi keluarga Anda. Kirim hanya kepada orang atau petugas yang Anda percaya.",
                confirmLabel: "Lanjut bagikan",
                onConfirm: share,
              }),
          },
          icon("share", 19),
          "Bagikan",
        ),
    );
  }

  function draw() {
    const scroll = window.scrollY;
    replace(
      area,
      typePicker(),
      creating && skeleton(3),
      failure && !draft && notice("error", failure),
      draft && !creating && draftForm(),
    );
    window.scrollTo?.(0, scroll);
  }

  const panels = h(
    "div",
    { class: "card card-tight divide" },
    accordion(`Temuan dalam laporan (${result.findings.length})`, [
      h(
        "ul",
        { class: "stack-sm", style: "list-style:none" },
        result.findings.map((f) => h("li", null, statusBadge(f.certainty), h("p", { class: "bold mt-sm" }, f.title))),
      ),
      h("a", { href: "#/hasil", class: "bold", style: "display:inline-flex;min-height:2.75rem;align-items:center;margin-top:0.5rem" }, "Lihat hasil lengkap"),
    ]),
    accordion(
      `Kelengkapan data (${CHECKLIST.length - gaps.length} dari ${CHECKLIST.length})`,
      h(
        "ul",
        { class: "check-list" },
        CHECKLIST.map((item) => {
          const missing = gaps.includes(item);
          return h(
            "li",
            null,
            icon(missing ? "circleDashed" : "circleCheck", 19, missing ? "muted" : "ok-text"),
            h("span", null, item, h("span", { class: "xsmall muted", style: "display:block" }, missing ? "Belum diisi" : "Sudah diisi")),
          );
        }),
      ),
    ),
  );

  draw();
  return page({
    title: "Laporan pemeriksaan",
    intro: "Pilih jenisnya, lihat pratinjau, ubah bila perlu, lalu unduh.",
    children: [panels, area],
  });
}
