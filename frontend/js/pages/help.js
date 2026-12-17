import { h } from "../dom.js";
import { icon } from "../icons.js";
import { mascot } from "../illustrations.js";
import { accordion, link, page } from "../ui.js";

const MENU = [
  ["/riwayat", "history", "Riwayat pemeriksaan", "Buka atau hapus yang Anda simpan"],
  ["/privasi", "shieldCheck", "Privasi dan data Anda", "Apa yang diproses dan disimpan"],
  ["/tentang", "info", "Tentang BantuData", "Tujuan, batasan, dan disclaimer"],
];

export const FAQ = [
  ["Apakah ini aplikasi pemerintah?", "Bukan. BantuData adalah pendamping mandiri dan tidak terhubung ke sistem pemerintah."],
  [
    "Apakah BantuData bisa memastikan saya berhak menerima bantuan?",
    "Tidak. Kelayakan ditentukan oleh pihak berwenang. BantuData hanya membantu Anda menyiapkan pertanyaan dan berkas.",
  ],
  ["Bantuan saya berhenti. Apakah berarti data saya salah?", "Belum tentu. Penyebabnya perlu ditanyakan melalui kanal resmi."],
  ["Mengapa tidak diminta NIK?", "Pemeriksaan mandiri tidak memerlukannya, sehingga lebih aman bila tidak dikumpulkan."],
  ["Apakah surat saya otomatis terkirim?", "Tidak. Anda mengunduh PDF, menandatanganinya, lalu menyerahkannya sendiri."],
  [
    "Apa itu DTSEN?",
    "Data Tunggal Sosial dan Ekonomi Nasional, dibentuk berdasarkan Inpres Nomor 4 Tahun 2025. Situs Cek Bansos menyatakan datanya bersumber dari DTSEN.",
  ],
  ["Apa itu desil?", "Pengelompokan keluarga menurut tingkat kesejahteraan, dari 1 (terendah) sampai 10."],
];

export function faqList(items = FAQ) {
  return h("div", { class: "card flush divided" }, ...items.map(([question, answer]) => accordion(question, h("p", { class: "muted" }, answer))));
}

export default function help() {
  return page(
    { title: "Bantuan" },
    link(
      "/asisten",
      { class: "cta-card" },
      h("span", { class: "avatar" }, mascot("mascot", "smile")),
      h(
        "span",
        { class: "grow" },
        h("strong", null, icon("messageCircle", 19), "Tanya asisten"),
        h("span", { class: "small" }, "Cek status, dokumen, atau cara klarifikasi."),
      ),
      icon("chevronRight", 22),
    ),

    h(
      "nav",
      { class: "menu", "aria-label": "Informasi" },
      ...MENU.map(([path, name, title, text]) =>
        link(
          path,
          { class: "row" },
          icon(name, 22, "icon-brand"),
          h("span", { class: "grow" }, h("span", { class: "bold", style: { display: "block" } }, title), h("span", { class: "small muted", style: { display: "block" } }, text)),
          icon("chevronRight", 20, "icon-muted"),
        ),
      ),
    ),

    h(
      "div",
      { class: "card flush" },
      accordion(
        "Cara menggunakan BantuData",
        h(
          "ol",
          { class: "numbered" },
          h("li", null, "Buka menu Periksa, lalu jawab empat langkah pertanyaan."),
          h("li", null, "Tinjau jawaban, kemudian tekan “Periksa sekarang”."),
          h("li", null, "Baca temuan dan dasarnya."),
          h("li", null, "Buka menu Laporan untuk mengunduh PDF."),
          h("li", null, "Ikuti menu Panduan untuk bertanya ke petugas."),
        ),
      ),
    ),

    h("section", { "aria-labelledby": "faq" }, h("h2", { id: "faq", style: { marginBottom: "0.75rem" } }, "Pertanyaan umum"), faqList()),
  );
}
