import { familyScene, mascot } from "../art.js";
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { getState } from "../state.js";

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
  ["/panduan", "book", "Panduan klarifikasi"],
  ["/bantuan", "circleHelp", "Pertanyaan umum"],
  ["/asisten", "messageCircle", "Tanya Asisten BantuData"],
];

export function render() {
  document.title = "BantuData | Pendamping periksa data bansos";
  const { result } = getState();

  return h(
    "div",
    { class: "landing" },
    h(
      "section",
      { class: "hero" },
      familyScene("hero-art"),
      h(
        "div",
        null,
        h("h1", null, "Halo, mari pahami status bantuan Anda."),
        h(
          "p",
          { class: "muted mt" },
          "BantuData menemani Anda mencatat kondisi keluarga, melihat hal yang perlu diklarifikasi, dan menyiapkan laporan untuk jalur resmi.",
        ),
        h(
          "div",
          { class: "hero-cta" },
          h("a", { class: "btn btn-primary btn-lg", href: "#/mulai" }, "Mulai Pemeriksaan", icon("arrowRight", 20)),
          result && h("a", { class: "btn btn-secondary btn-lg", href: "#/hasil" }, "Lihat hasil terakhir"),
        ),
        h("p", { class: "hero-note" }, icon("clock", 16), "Beberapa menit saja, tanpa daftar akun"),
      ),
    ),

    h(
      "div",
      { class: "landing-cols" },
      h(
        "section",
        { "aria-labelledby": "langkah" },
        h("h2", { id: "langkah" }, "Empat langkah ringan"),
        h(
          "ol",
          { class: "timeline mt-lg" },
          STEPS.map(([title, text], i) =>
            h("li", null, h("span", { class: "num", "aria-hidden": "true" }, i + 1), h("div", null, h("h3", null, title), h("p", { class: "small muted" }, text))),
          ),
        ),
      ),
      h(
        "section",
        { "aria-labelledby": "manfaat" },
        h("h2", { id: "manfaat" }, "Bagaimana BantuData membantu Anda?"),
        h(
          "ul",
          { class: "card card-tight divide mt-lg", style: "list-style:none" },
          HELPS.map(([name, title, text]) =>
            h(
              "li",
              { class: "flex gap", style: "padding:1rem 0" },
              icon(name, 24),
              h("div", null, h("h3", null, title), h("p", { class: "small muted" }, text)),
            ),
          ),
        ),
      ),
    ),

    h(
      "section",
      { class: "panel divide", "aria-label": "Informasi lain", style: "margin-top:2rem" },
      LINKS.map(([to, name, label]) =>
        h("a", { class: "row", href: `#${to}` }, icon(name, 22), h("span", { class: "row-grow bold" }, label), icon("chevronRight", 20, "muted")),
      ),
    ),

    h(
      "aside",
      { class: "aside-note" },
      mascot("mascot-sm"),
      h(
        "p",
        null,
        h("strong", null, "BantuData bukan aplikasi resmi pemerintah."),
        " Kami tidak terhubung ke DTSEN, tidak menentukan kelayakan, dan tidak menjamin bantuan.",
      ),
    ),
  );
}
