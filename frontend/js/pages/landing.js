import { h } from "../dom.js";
import { icon } from "../icons.js";
import { exhibit, mascot } from "../illustrations.js";
import { getState } from "../store.js";
import { link, reveal } from "../ui.js";

const STEPS = [
  ["Jawab pertanyaan", "Tentang keluarga dan bantuan. Boleh “tidak tahu”."],
  ["Lihat temuan", "Apa yang perlu ditanyakan, dan mengapa."],
  ["Unduh laporan", "Ringkasan atau draf surat dalam PDF."],
  ["Bawa ke petugas", "Desa/kelurahan, Dinas Sosial, atau kanal resmi."],
];

const HELPS = [
  ["searchCheck", "Memahami apa yang berubah", "Setiap temuan menunjukkan jawaban yang menjadi dasarnya."],
  ["fileText", "Menyiapkan berkas", "Surat yang sopan, bisa Anda ubah sebelum diunduh."],
  ["shieldCheck", "Menjaga data Anda", "Tanpa akun, tanpa NIK, dan tidak disimpan tanpa izin."],
];

const LINKS = [
  ["/panduan", "Panduan klarifikasi"],
  ["/bantuan", "Pertanyaan umum"],
  ["/asisten", "Tanya Asisten BantuData"],
];

const SYMBOLS = [
  ["eyeOff", "Tanpa NIK"],
  ["smartphone", "Di tab ini"],
  ["scale", "Bukan putusan"],
];

const two = (n) => String(n).padStart(2, "0");
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Objek pameran bergerak sedikit mengikuti penunjuk. Tidak aktif di layar sentuh atau saat gerak dikurangi. */
function parallax(stage) {
  if (calm() || !matchMedia("(hover: hover)").matches) return;
  stage.addEventListener("pointermove", (event) => {
    const box = stage.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    stage.style.setProperty("--px", (x * 14).toFixed(2));
    stage.style.setProperty("--py", (y * 10).toFixed(2));
  });
  stage.addEventListener("pointerleave", () => {
    stage.style.setProperty("--px", 0);
    stage.style.setProperty("--py", 0);
  });
}

export default function landing() {
  document.title = "BantuData | Pendamping periksa data bansos";
  const { result } = getState();

  const next = h("div", { class: "sections", id: "bagian-berikut", tabindex: -1 });
  const down = h(
    "button",
    {
      class: "scroll-btn",
      type: "button",
      "aria-label": "Gulir ke bagian berikutnya",
      onClick: () => next.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }),
    },
    icon("arrowDown", 18),
  );

  const stage = h(
    "section",
    { class: "stage", "aria-labelledby": "judul-utama" },
    // Latar: huruf raksasa terpotong, kisi teknis, dan blok piksel. Semuanya dekoratif.
    h("div", { class: "ghosts", "aria-hidden": "true" }, h("span", { class: "ghost-a" }, "BD"), h("span", { class: "ghost-b" }, "01"), h("i", { class: "px px-1" }), h("i", { class: "px px-2" }), h("i", { class: "px px-3" })),

    h(
      "div",
      { class: "stage-intro" },
      h("p", { class: "tag" }, "Pendamping mandiri / Bansos"),
      h("h1", { id: "judul-utama" }, "Pahami status bantuan sosial Anda"),
      h(
        "p",
        { class: "lede" },
        "BantuData menemani Anda mencatat kondisi keluarga, melihat hal yang perlu diklarifikasi, dan menyiapkan laporan untuk jalur resmi.",
      ),
      h(
        "div",
        { class: "hero-actions" },
        link("/mulai", { class: "btn btn-primary" }, "Mulai pemeriksaan", icon("arrowRight", 16)),
        result && link("/hasil", { class: "btn btn-secondary" }, "Hasil terakhir"),
      ),
      h(
        "ul",
        { class: "symbols", "aria-label": "Prinsip" },
        ...SYMBOLS.map(([name, label]) => h("li", null, h("span", { class: "symbol" }, icon(name, 15)), h("span", null, label))),
      ),
      h("span", { class: "dot-mark", "aria-hidden": "true" }),
    ),

    link("/mulai", { class: "exhibit", "aria-label": "Mulai pemeriksaan data bantuan" }, exhibit()),

    h(
      "aside",
      { class: "stage-meta", "aria-label": "Keterangan" },
      h("p", { class: "status" }, h("i", { class: "status-dot", "aria-hidden": "true" }), "Layanan mandiri"),
      h("p", { class: "mono-note" }, "Bukan aplikasi pemerintah. Tidak terhubung ke DTSEN."),
      h(
        "div",
        { class: "exh-num" },
        h("span", { class: "exh-num-icon" }, icon("clipboardCheck", 18)),
        h("span", { class: "exh-num-rule", "aria-hidden": "true" }),
        h("div", null, h("b", null, "01"), h("span", null, STEPS[0][0])),
      ),
      h("ol", { class: "index", start: 2 }, ...STEPS.slice(1).map(([title], i) => h("li", null, h("span", null, two(i + 2)), title))),
    ),

    link("/panduan", { class: "preview" }, h("span", { class: "preview-thumb", "aria-hidden": "true" }, h("span", { class: "preview-btn" }, icon("arrowRight", 13))), h("span", { class: "preview-cap" }, "Panduan klarifikasi")),

    h("div", { class: "scroll-ind" }, h("span", { class: "scroll-label", "aria-hidden": "true" }, "Gulir / 02"), h("span", { class: "scroll-line", "aria-hidden": "true" }), down),
  );
  parallax(stage);

  next.append(
    h(
      "section",
      { class: "band", "aria-labelledby": "langkah", "data-reveal": "" },
      h("header", null, h("span", { class: "band-no" }, "02"), h("h2", { id: "langkah" }, "Empat langkah ringan")),
      h(
        "ol",
        { class: "ledger" },
        ...STEPS.map(([title, text], i) => h("li", null, h("span", { class: "ledger-no", "aria-hidden": "true" }, two(i + 1)), h("div", null, h("h3", null, title), h("p", { class: "muted" }, text)))),
      ),
    ),
    h(
      "section",
      { class: "band", "aria-labelledby": "manfaat", "data-reveal": "" },
      h("header", null, h("span", { class: "band-no" }, "03"), h("h2", { id: "manfaat" }, "Bagaimana BantuData membantu Anda?")),
      h(
        "ul",
        { class: "ledger" },
        ...HELPS.map(([name, title, text]) => h("li", null, h("span", { class: "ledger-icon" }, icon(name, 20)), h("div", null, h("h3", null, title), h("p", { class: "muted" }, text)))),
      ),
    ),
    h(
      "nav",
      { class: "band", "aria-label": "Informasi lain", "data-reveal": "" },
      h("header", null, h("span", { class: "band-no" }, "04"), h("h2", null, "Informasi lain")),
      h("ul", { class: "ledger links" }, ...LINKS.map(([path, label]) => h("li", null, link(path, { class: "index-link" }, h("span", null, label), icon("arrowRight", 18))))),
    ),
    h(
      "aside",
      { class: "aside-note", "data-reveal": "" },
      mascot("mascot", "smile"),
      h("p", null, h("strong", null, "BantuData bukan aplikasi resmi pemerintah."), " Kami tidak terhubung ke DTSEN, tidak menentukan kelayakan, dan tidak menjamin bantuan."),
    ),
  );
  reveal(next);

  return h("div", { class: "landing" }, stage, next);
}
