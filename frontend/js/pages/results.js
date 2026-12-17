import { api, once } from "../api.js";
import { h, replace } from "../dom.js";
import { toPayload } from "../form.js";
import { icon } from "../icons.js";
import { getState, savedCases, storeSavedCases } from "../store.js";
import { CERTAINTY, TONE, accordion, busy, emptyCase, link, notice, page, statusBadge, toast } from "../ui.js";

const HEADLINE = {
  clarify: ["Perlu klarifikasi", "Ada hal yang sebaiknya Anda tanyakan melalui jalur resmi."],
  incomplete: ["Informasi belum lengkap", "Lengkapi atau konfirmasi dulu sebelum menyimpulkan."],
  clear: [
    "Tidak ditemukan ketidaksesuaian dari informasi yang dimasukkan",
    "Ini bukan konfirmasi bahwa data pemerintah sudah benar.",
  ],
};

const longDate = (iso) => new Date(iso).toLocaleDateString("id-ID", { dateStyle: "long" });

export function overallTone(findings) {
  const tones = findings.map((f) => CERTAINTY[f.certainty].tone);
  return tones.includes("clarify") ? "clarify" : tones.includes("incomplete") ? "incomplete" : "clear";
}

/** Penyimpanan atas permintaan pengguna. Hanya tampil bila server mengizinkan penyimpanan. */
function saveCase() {
  const host = h("div");
  once("health", api.health)
    .then((health) => {
      if (!health.storage) return;
      let consent = false;
      const result = h("div");
      const button = h("button", { type: "button", class: "btn btn-secondary btn-block mt-2", disabled: true }, "Simpan");
      const checkbox = h("input", {
        type: "checkbox",
        onChange: (e) => {
          consent = e.target.checked;
          button.disabled = !consent;
        },
      });
      button.addEventListener("click", () =>
        busy(button, async () => {
          button.textContent = "Menyimpan…";
          try {
            const created = await api.saveCase(toPayload(getState().values));
            storeSavedCases([created, ...savedCases()]);
            toast("Pemeriksaan tersimpan.");
            replace(
              host,
              notice(
                "ok",
                "Tersimpan dengan referensi ",
                h("strong", null, created.case_reference),
                `, terhapus otomatis pada ${longDate(created.expires_at)}. `,
                link("/riwayat", null, "Kelola di Riwayat"),
              ),
            );
          } catch (error) {
            button.textContent = "Simpan";
            replace(result, h("div", { class: "mt-3" }, notice("error", error.message)));
          }
        }),
      );
      replace(
        host,
        h(
          "div",
          { class: "card flush" },
          accordion(
            "Simpan pemeriksaan ini (tidak wajib)",
            [
              h(
                "p",
                { class: "muted" },
                "Jawaban akan disimpan di server untuk waktu terbatas. Kunci pembukanya hanya ada di peramban ini. Jangan simpan jika memakai perangkat bersama.",
              ),
              h("label", { class: "check-row bold" }, checkbox, "Saya setuju jawaban saya disimpan."),
              button,
              result,
            ],
          ),
        ),
      );
    })
    .catch(() => {});
  return host;
}

export default function results() {
  const { result, simulation } = getState();
  if (!result) return emptyCase("Hasil pemeriksaan");

  const { findings, recommendations, completeness, warnings, disclaimer } = result;
  const tone = overallTone(findings);
  const { icon: toneIcon, cls } = TONE[tone];
  const [headline, explanation] = HEADLINE[tone];
  const gaps = [...completeness.missing_information, ...completeness.optional_information];

  return page(
    { title: "Hasil pemeriksaan" },
    simulation && notice("check", "Mode simulasi: hasil untuk “Keluarga Demo A” yang fiktif."),

    h(
      "section",
      { class: `summary-card ${cls}`, "aria-label": "Ringkasan hasil" },
      h("span", { class: "stamp animate-stamp" }, icon(toneIcon, 26)),
      h("p", { class: "headline" }, headline),
      h("p", { class: "small mt-1" }, explanation),
    ),

    warnings.length > 0 && notice("check", h("ul", { class: "stack" }, ...warnings.map((w) => h("li", { style: { marginTop: "0.25rem" } }, w)))),

    h(
      "section",
      { "aria-labelledby": "temuan" },
      h("h2", { id: "temuan" }, tone === "clear" ? "Catatan pemeriksaan" : `${findings.length} hal yang perlu diperhatikan`),
      h(
        "ul",
        { class: "mt-3", style: { display: "grid", gap: "0.75rem" } },
        ...findings.map((f, i) =>
          h(
            "li",
            { class: `animate-rise card finding edge-${CERTAINTY[f.certainty].tone}`, style: { animationDelay: `${0.1 + i * 0.08}s` } },
            statusBadge(f.certainty),
            h("h3", null, f.title),
            h("p", { class: "small muted mt-1" }, f.explanation),
            h("p", { class: "small mt-2" }, h("strong", null, "Langkah:"), ` ${f.recommended_action}`),
            link(
              `/hasil/${f.code}`,
              { class: "finding-link" },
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
      link("/laporan", { class: "btn btn-primary" }, icon("fileText", 19), "Buat Laporan"),
      link("/panduan", { class: "btn btn-secondary" }, icon("bookOpen", 19), "Periksa Panduan Resmi"),
      link("/periksa", { class: "btn btn-quiet" }, icon("pencil", 18), "Ubah jawaban"),
    ),

    h(
      "div",
      { class: "card flush divided" },
      accordion(
        "Rekomendasi langkah berikutnya",
        h(
          "ol",
          { class: "numbered" },
          ...recommendations.map((r) => h("li", null, h("strong", null, r.title), h("p", { class: "muted" }, r.detail))),
        ),
        true,
      ),
      gaps.length > 0 &&
        accordion(`Informasi yang belum lengkap (${gaps.length})`, [
          h("ul", null, ...gaps.map((g) => h("li", { class: "icon-line" }, icon("circleDashed", 18), g))),
          h("p", { class: "small muted mt-2" }, "Laporan tetap bisa dibuat. Bagian ini ditandai belum diketahui."),
        ]),
    ),

    saveCase(),
    h("p", { class: "tiny muted" }, disclaimer),
  );
}
