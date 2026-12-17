import { api } from "../api.js";
import { formatDate, h, replace } from "../dom.js";
import { toPayload } from "../form.js";
import { icon } from "../icons.js";
import { getState, savedCases, storeSavedCases } from "../state.js";
import { accordion, CERTAINTY, emptyCase, notice, page, statusBadge, toast, TONE } from "../ui.js";

const HEADLINE = {
  clarify: ["Perlu klarifikasi", "Ada hal yang sebaiknya Anda tanyakan melalui jalur resmi."],
  incomplete: ["Informasi belum lengkap", "Lengkapi atau konfirmasi dulu sebelum menyimpulkan."],
  clear: ["Tidak ditemukan ketidaksesuaian dari informasi yang dimasukkan", "Ini bukan konfirmasi bahwa data pemerintah sudah benar."],
};

export function overallTone(findings) {
  const tones = findings.map((f) => CERTAINTY[f.certainty].tone);
  return tones.includes("clarify") ? "clarify" : tones.includes("incomplete") ? "incomplete" : "clear";
}

function saveSection(values) {
  const box = h("div");
  let consent = false;
  let busy = false;
  let created = null;
  let failure = null;

  function draw() {
    if (created) {
      replace(
        box,
        notice(
          "ok",
          "Tersimpan dengan referensi ",
          h("strong", null, created.case_reference),
          `, terhapus otomatis pada ${formatDate(created.expires_at)}. `,
          h("a", { href: "#/riwayat" }, "Kelola di Riwayat"),
        ),
      );
      return;
    }
    const checkbox = h("input", {
      type: "checkbox",
      style: "width:1.25rem;height:1.25rem;flex-shrink:0;accent-color:var(--brand)",
      checked: consent,
      onChange: (event) => {
        consent = event.target.checked;
        button.disabled = !consent || busy;
      },
    });
    const button = h(
      "button",
      { type: "button", class: "btn btn-secondary full mt-sm", disabled: !consent || busy, onClick: save },
      busy ? "Menyimpan…" : "Simpan",
    );
    replace(
      box,
      h(
        "div",
        { class: "card card-tight" },
        accordion("Simpan pemeriksaan ini (tidak wajib)", [
          h(
            "p",
            { class: "muted" },
            "Jawaban akan disimpan di server untuk waktu terbatas. Kunci pembukanya hanya ada di peramban ini. Jangan simpan jika memakai perangkat bersama.",
          ),
          h("label", { class: "flex center gap bold mt-sm", style: "min-height:3rem;cursor:pointer" }, checkbox, "Saya setuju jawaban saya disimpan."),
          button,
          failure && h("div", { class: "mt" }, notice("error", failure)),
        ]),
      ),
    );
  }

  async function save() {
    busy = true;
    failure = null;
    draw();
    try {
      created = await api.saveCase(toPayload(values));
      storeSavedCases([created, ...savedCases()]);
      toast("Pemeriksaan tersimpan.");
    } catch (error) {
      failure = error.message;
    }
    busy = false;
    draw();
  }

  api
    .health()
    .then((health) => {
      if (health.storage) draw();
    })
    .catch(() => {});
  return box;
}

export function render() {
  const { result, simulation, values } = getState();
  if (!result) return emptyCase("Hasil pemeriksaan");

  const { findings, recommendations, completeness, warnings, disclaimer } = result;
  const tone = overallTone(findings);
  const [headline, explanation] = HEADLINE[tone];
  const gaps = [...completeness.missing_information, ...completeness.optional_information];

  return page({
    title: "Hasil pemeriksaan",
    children: [
      simulation && notice("check", "Mode simulasi: hasil untuk “Keluarga Demo A” yang fiktif."),

      h(
        "section",
        { class: `headline tone-${tone}`, "aria-label": "Ringkasan hasil" },
        h("span", { class: "stamp" }, icon(TONE[tone].icon, 26)),
        h("p", { class: "big", style: "color:var(--ink)" }, headline),
        h("p", { class: "small mt-sm", style: "color:var(--ink)" }, explanation),
      ),

      warnings.length > 0 && notice("check", h("ul", { class: "stack-sm", style: "list-style:none" }, warnings.map((w) => h("li", null, w)))),

      h(
        "section",
        { "aria-labelledby": "temuan" },
        h("h2", { id: "temuan" }, tone === "clear" ? "Catatan pemeriksaan" : `${findings.length} hal yang perlu diperhatikan`),
        h(
          "ul",
          { class: "stack mt", style: "list-style:none" },
          findings.map((f, i) =>
            h(
              "li",
              { class: `finding card card-edge edge-${CERTAINTY[f.certainty].tone}`, style: `animation-delay:${0.1 + i * 0.08}s` },
              statusBadge(f.certainty),
              h("h3", null, f.title),
              h("p", { class: "small muted mt-sm" }, f.explanation),
              h("p", { class: "small", style: "margin-top:0.5rem" }, h("strong", null, "Langkah:"), ` ${f.recommended_action}`),
              h(
                "a",
                { href: `#/hasil/${f.code}`, class: "small bold", style: "display:inline-flex;min-height:2.75rem;align-items:center;gap:0.25rem;text-decoration:none" },
                "Lihat Detail Temuan",
                h("span", { class: "sr-only" }, `: ${f.title}`),
                icon("chevronRight", 17),
              ),
            ),
          ),
        ),
      ),

      h(
        "div",
        { class: "grid-gap" },
        h("a", { class: "btn btn-primary", href: "#/laporan" }, icon("fileText", 19), "Buat Laporan"),
        h("a", { class: "btn btn-secondary", href: "#/panduan" }, icon("book", 19), "Periksa Panduan Resmi"),
        h("a", { class: "btn btn-quiet", href: "#/periksa" }, icon("pencil", 18), "Ubah jawaban"),
      ),

      h(
        "div",
        { class: "card card-tight divide" },
        accordion(
          "Rekomendasi langkah berikutnya",
          h(
            "ol",
            { class: "list-dec" },
            recommendations.map((r) => h("li", null, h("strong", null, r.title), h("p", { class: "muted" }, r.detail))),
          ),
          true,
        ),
        gaps.length > 0 &&
          accordion(`Informasi yang belum lengkap (${gaps.length})`, [
            h("ul", { class: "gaps" }, gaps.map((g) => h("li", null, icon("circleDashed", 18, "muted"), g))),
            h("p", { class: "small muted mt-sm" }, "Laporan tetap bisa dibuat. Bagian ini ditandai belum diketahui."),
          ]),
      ),

      saveSection(values),
      h("p", { class: "xsmall muted" }, disclaimer),
    ],
  });
}
