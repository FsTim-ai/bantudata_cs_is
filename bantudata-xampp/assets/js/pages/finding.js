import { formatDateTime, h } from "../dom.js";
import { icon } from "../icons.js";
import { getState } from "../state.js";
import { accordion, CERTAINTY, emptyCase, page, statusBadge } from "../ui.js";

function block(iconName, title, tag, ...children) {
  return h(
    "section",
    { class: "card" },
    h("div", { class: "block-head" }, icon(iconName, 22), h("div", null, h("h2", { style: "font-size:1rem" }, title), h("p", { class: "xsmall muted" }, tag))),
    h("div", { class: "block-body" }, children),
  );
}

export function render({ code }) {
  const { result } = getState();
  const finding = result?.findings.find((f) => f.code === code);
  if (!result || !finding) return emptyCase("Detail temuan");

  const reported = finding.evidence.filter((e) => e.origin === "reported");
  const unknown = [...new Set([...finding.evidence.filter((e) => e.origin === "unknown").map((e) => e.label), ...result.completeness.missing_information])];

  return page({
    title: finding.title,
    intro: finding.category,
    back: { to: "/hasil", label: "Hasil pemeriksaan" },
    children: [
      statusBadge(finding.certainty),

      block(
        "messageSquareText",
        "Yang Anda sampaikan",
        "Fakta dari isian Anda, belum diverifikasi",
        reported.length === 0
          ? h("p", { class: "muted" }, "Tidak ada isian khusus yang memicu temuan ini.")
          : h(
              "dl",
              { class: "dl stacked divide", style: "margin:0" },
              reported.map((e) => h("div", { style: "padding:0.5rem 0" }, h("dt", null, e.label), h("dd", null, e.value))),
            ),
      ),

      block("searchCheck", "Yang mungkin perlu diluruskan", "Hasil aturan BantuData, masih berupa dugaan", h("p", null, finding.explanation)),

      block(
        "circleDashed",
        "Yang belum diketahui",
        "Belum ada informasinya",
        unknown.length === 0
          ? h("p", { class: "muted" }, "Informasi pokok sudah terisi. Status resmi tetap perlu dikonfirmasi petugas.")
          : h("ul", { class: "list-disc" }, unknown.map((u) => h("li", null, u))),
      ),

      block("listChecks", "Langkah selanjutnya", "Saran dari BantuData", h("p", null, finding.recommended_action)),

      h(
        "div",
        { class: "card card-tight divide" },
        accordion("Seberapa pasti temuan ini?", h("p", null, CERTAINTY[finding.certainty].meaning)),
        accordion(
          "Tentang aturan pemeriksaan",
          h(
            "p",
            { class: "muted" },
            `Aturan ${finding.rule_id}, versi ${finding.rule_version}. Diperiksa ${formatDateTime(finding.checked_at)}. Aturan ini dibuat BantuData untuk membantu Anda bertanya, bukan aturan resmi pemerintah.`,
          ),
        ),
      ),

      h(
        "div",
        { class: "grid-gap" },
        h("a", { class: "btn btn-primary", href: "#/laporan" }, "Buat Laporan"),
        h("a", { class: "btn btn-secondary", href: "#/panduan" }, "Periksa Panduan Resmi"),
      ),
    ],
  });
}
