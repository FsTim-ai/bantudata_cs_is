import { h } from "../dom.js";
import { icon } from "../icons.js";
import { getState } from "../store.js";
import { CERTAINTY, accordion, emptyCase, link, page, statusBadge } from "../ui.js";

function block(iconName, title, tag, ...children) {
  return h(
    "section",
    { class: "card" },
    h("div", { class: "block-head" }, icon(iconName, 22), h("div", null, h("h2", null, title), h("p", { class: "tiny muted" }, tag))),
    h("div", { class: "mt-3", style: { fontSize: "0.95rem" } }, ...children),
  );
}

export default function findingDetail({ params }) {
  const { result } = getState();
  const finding = result?.findings.find((f) => f.code === params.code);
  if (!result || !finding) return emptyCase("Detail temuan");

  const reported = finding.evidence.filter((e) => e.origin === "reported");
  const unknown = [
    ...finding.evidence.filter((e) => e.origin === "unknown").map((e) => e.label),
    ...result.completeness.missing_information,
  ];
  const checkedAt = new Date(finding.checked_at).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });

  return page(
    { title: finding.title, intro: finding.category, back: { to: "/hasil", label: "Hasil pemeriksaan" } },
    statusBadge(finding.certainty),

    block(
      "messageSquareText",
      "Yang Anda sampaikan",
      "Fakta dari isian Anda, belum diverifikasi",
      reported.length === 0
        ? h("p", { class: "muted" }, "Tidak ada isian khusus yang memicu temuan ini.")
        : h(
            "dl",
            { class: "facts" },
            ...reported.map((e) => h("div", null, h("dt", null, e.label), h("dd", null, e.value))),
          ),
    ),

    block("searchCheck", "Yang mungkin perlu diluruskan", "Hasil aturan BantuData, masih berupa dugaan", h("p", null, finding.explanation)),

    block(
      "circleDashed",
      "Yang belum diketahui",
      "Belum ada informasinya",
      unknown.length === 0
        ? h("p", { class: "muted" }, "Informasi pokok sudah terisi. Status resmi tetap perlu dikonfirmasi petugas.")
        : h("ul", { class: "bullets" }, ...[...new Set(unknown)].map((u) => h("li", null, u))),
    ),

    block("listChecks", "Langkah selanjutnya", "Saran dari BantuData", h("p", null, finding.recommended_action)),

    h(
      "div",
      { class: "card flush divided" },
      accordion("Seberapa pasti temuan ini?", h("p", null, CERTAINTY[finding.certainty].meaning)),
      accordion(
        "Tentang aturan pemeriksaan",
        h(
          "p",
          { class: "muted" },
          `Aturan ${finding.rule_id}, versi ${finding.rule_version}. Diperiksa ${checkedAt}. Aturan ini dibuat BantuData untuk membantu Anda bertanya, bukan aturan resmi pemerintah.`,
        ),
      ),
    ),

    h(
      "div",
      { class: "grid-gap" },
      link("/laporan", { class: "btn btn-primary" }, "Buat Laporan"),
      link("/panduan", { class: "btn btn-secondary" }, "Periksa Panduan Resmi"),
    ),
  );
}
