import { api } from "../api.js";
import { h, replace } from "../dom.js";
import { toPayload } from "../form.js";
import { icon } from "../icons.js";
import { getState } from "../store.js";
import { accordion, confirmDialog, dots, emptyCase, link, notice, page, skeleton, statusBadge, toast } from "../ui.js";

const TYPES = [
  ["ringkasan", "Ringkasan pemeriksaan", "Temuan, dokumen yang disarankan, dan pertanyaan untuk petugas.", "fileText"],
  ["surat_permohonan", "Surat permohonan", "Draf surat meminta pemeriksaan data, Anda yang tanda tangani.", "fileSignature"],
];

// Bagian surat yang dicetak PDF tanpa judul (backend/src/Pdf.php).
const UNTITLED = ["Tujuan surat", "Pembuka", "Penutup"];

// Cerminan label di backend/src/Engine.php (completeness).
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
  h("a", { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function report() {
  const { values, result } = getState();
  if (!result) return emptyCase("Laporan pemeriksaan");

  const gaps = [...result.completeness.missing_information, ...result.completeness.optional_information];

  let draft = null;
  let view = "preview";
  let file = null; // PDF terakhir yang diunduh; dibuang bila draf diubah
  let creating = false;
  let downloading = false;
  let error = null;

  const typesHost = h("div");
  const draftHost = h("div");

  // ---- Jenis dokumen ---------------------------------------------------------------------------

  function drawTypes() {
    replace(
      typesHost,
      h(
        "fieldset",
        null,
        h("legend", { class: "bold mb", style: { marginBottom: "0.5rem", fontWeight: 800 } }, "Jenis dokumen"),
        h(
          "div",
          { class: "doc-types" },
          ...TYPES.map(([type, title, text, name]) =>
            h(
              "button",
              {
                type: "button",
                class: "doc-type",
                "aria-pressed": String(draft?.document_type === type),
                disabled: creating,
                onClick: () => draft?.document_type !== type && create(type),
              },
              icon(name, 26),
              h("span", null, h("strong", null, title), h("span", { class: "doc-text" }, text)),
            ),
          ),
        ),
      ),
    );
  }

  async function create(type) {
    creating = true;
    error = null;
    drawTypes();
    drawDraft();
    try {
      draft = await api.draft(toPayload(values), type);
      file = null;
      view = "preview";
    } catch (e) {
      error = e;
    }
    creating = false;
    drawTypes();
    drawDraft();
  }

  // ---- PDF -------------------------------------------------------------------------------------

  async function makePdf() {
    downloading = true;
    error = null;
    drawDraft();
    try {
      const blob = await api.pdf(draft);
      file = new File([blob], `bantudata-${draft.reference}.pdf`, { type: "application/pdf" });
      download(file);
      toast("PDF diunduh ke perangkat Anda.");
    } catch (e) {
      error = e;
    }
    downloading = false;
    drawDraft();
  }

  async function share() {
    try {
      await navigator.share({ files: [file], title: "Laporan BantuData" });
    } catch (e) {
      if (e.name !== "AbortError") toast("Tidak bisa membagikan. Kirim berkas yang sudah diunduh.", false);
    }
  }

  // ---- Draf ------------------------------------------------------------------------------------

  /** Bagian yang berubah saat mengetik: status dan pemberitahuan, bukan kolom teks (agar fokus tetap). */
  const statusHost = h("div");
  function drawStatus() {
    replace(
      statusHost,
      h(
        "p",
        { class: "small" },
        h("strong", null, "Status:"),
        ` ${file ? "PDF sudah diunduh, belum dikirim ke mana pun" : "Draf, belum diunduh"}`,
        h("span", { class: "muted", style: { display: "block" } }, `Referensi ${draft.reference}`),
      ),
    );
  }
  const noticeHost = h("div");
  function drawNotice() {
    replace(
      noticeHost,
      error && notice("error", error.message),
      file && notice("ok", "PDF sudah ada di perangkat Anda. Dokumen ini ", h("strong", null, "belum dikirim"), " ke instansi mana pun."),
    );
  }

  function edit(index, body) {
    file = null; // berkas yang diunduh tidak lagi sama dengan draf
    draft.sections[index].body = body;
    drawStatus();
    drawNotice();
    drawShare();
  }

  const shareHost = h("div");
  function drawShare() {
    const canShare = !!file && !!navigator.canShare?.({ files: [file] });
    replace(
      shareHost,
      canShare &&
        h(
          "button",
          {
            type: "button",
            class: "btn btn-secondary btn-block",
            onClick: () =>
              confirmDialog({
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

  function preview() {
    return h(
      "article",
      { class: "doc-preview animate-rise", "aria-label": "Pratinjau laporan" },
      h("p", { class: "doc-note" }, "Dokumen buatan mandiri. Bukan dokumen resmi pemerintah."),
      ...draft.sections.map((s) =>
        h(
          "section",
          null,
          h("h2", { class: draft.document_type === "surat_permohonan" && UNTITLED.includes(s.heading) ? "sr-only" : "" }, s.heading),
          h("p", null, s.body),
        ),
      ),
    );
  }

  function editor() {
    return h(
      "div",
      { class: "card animate-rise", style: { display: "grid", gap: "1rem" } },
      h("p", { class: "small muted" }, "Ganti bagian dalam [kurung siku], atau tulis tangan setelah dicetak. Jangan mengetik NIK atau nomor KK."),
      ...draft.sections.map((section, i) =>
        h(
          "div",
          null,
          h("label", { for: `bagian-${i}`, class: "small bold", style: { display: "block", marginBottom: "0.25rem" } }, section.heading),
          h("textarea", {
            id: `bagian-${i}`,
            class: "input",
            maxLength: 5000,
            rows: Math.min(10, section.body.split("\n").length + 2),
            value: section.body,
            onInput: (e) => edit(i, e.target.value),
          }),
        ),
      ),
    );
  }

  function drawDraft() {
    if (creating) return replace(draftHost, skeleton(3));
    if (!draft) return replace(draftHost, error && notice("error", error.message));

    const switcher = h(
      "div",
      { class: "segmented" },
      ...[
        ["preview", "Pratinjau"],
        ["edit", "Ubah isi"],
      ].map(([key, text]) =>
        h("button", { type: "button", "aria-pressed": String(view === key), onClick: () => ((view = key), drawDraft()) }, text),
      ),
    );
    const submit = h(
      "div",
      { class: "sticky-action" },
      h(
        "button",
        { type: "submit", class: "btn btn-primary btn-block", disabled: downloading },
        downloading ? ["Menyiapkan ", dots()] : [icon("download", 19), "Unduh PDF"],
      ),
    );

    drawStatus();
    drawNotice();
    drawShare();
    replace(
      draftHost,
      h(
        "form",
        {
          class: "stack",
          onSubmit: (e) => {
            e.preventDefault();
            if (!downloading) makePdf();
          },
        },
        statusHost,
        switcher,
        view === "preview" ? preview() : editor(),
        noticeHost,
        submit,
        shareHost,
      ),
    );
  }

  drawTypes();

  return page(
    { title: "Laporan pemeriksaan", intro: "Pilih jenisnya, lihat pratinjau, ubah bila perlu, lalu unduh." },
    h(
      "div",
      { class: "card flush divided" },
      accordion(
        `Temuan dalam laporan (${result.findings.length})`,
        [
          h("ul", { class: "stack" }, ...result.findings.map((f) => h("li", null, statusBadge(f.certainty), h("p", { class: "bold mt-1" }, f.title)))),
          link("/hasil", { class: "btn btn-quiet btn-sm", style: { marginTop: "0.5rem" } }, "Lihat hasil lengkap"),
        ],
      ),
      accordion(
        `Kelengkapan data (${CHECKLIST.length - gaps.length} dari ${CHECKLIST.length})`,
        h(
          "ul",
          { class: "stack" },
          ...CHECKLIST.map((item) => {
            const missing = gaps.includes(item);
            return h(
              "li",
              { class: "icon-line" },
              icon(missing ? "circleDashed" : "circleCheck", 19),
              h("span", null, item, h("span", { class: "tiny muted", style: { display: "block" } }, missing ? "Belum diisi" : "Sudah diisi")),
            );
          }),
        ),
      ),
    ),
    typesHost,
    draftHost,
  );
}
