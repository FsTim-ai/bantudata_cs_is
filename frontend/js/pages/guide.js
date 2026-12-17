import { api, once } from "../api.js";
import { h, replace } from "../dom.js";
import { icon } from "../icons.js";
import { accordion, copyText, link, notice, page, skeleton } from "../ui.js";

const longDate = (iso) => new Date(iso).toLocaleDateString("id-ID", { dateStyle: "long" });

const STEPS = [
  [
    "Periksa status lewat kanal resmi",
    "Buka cekbansos.kemensos.go.id atau aplikasi Cek Bansos. Isi NIK hanya di kanal resmi. Catat tanggal dan hasilnya.",
  ],
  ["Siapkan informasi dan dokumen", "Pakai daftar di bawah. Persyaratan pasti bergantung pada program dan prosedur setempat."],
  ["Hubungi desa atau kelurahan", "Sampaikan kondisi yang sebenarnya dan tanyakan cara memperbarui data."],
  [
    "Tanyakan ke Dinas Sosial",
    "Minta penjelasan mekanisme klarifikasi atau sanggah. Pusat layanan 021-171 juga disebut menerima usul dan sanggah.",
  ],
  ["Simpan bukti dan ikuti arahan", "Catat tanggal, nama petugas, dan tindak lanjut yang dijanjikan."],
];

const DOCUMENTS = [
  "KTP dan Kartu Keluarga",
  "Foto kondisi rumah",
  "Informasi aset dan anggota keluarga",
  "Bukti pernah menerima bantuan (bila ada)",
  "Laporan atau surat dari BantuData (bila perlu)",
];

const QUESTIONS = [
  "Bagaimana status keluarga kami dalam data yang digunakan saat ini?",
  "Jika bantuan berhenti, apa alasannya?",
  "Data apa yang perlu diperbarui, dan apa persyaratannya?",
  "Bagaimana cara memantau tindak lanjut, dan berapa perkiraan waktunya?",
];

const OFFICIAL = [
  ["Cek Bansos", "https://cekbansos.kemensos.go.id/"],
  ["Kementerian Sosial", "https://kemensos.go.id/"],
  ["LAPOR! (pengaduan umum)", "https://www.lapor.go.id/"],
];

function sourcesList() {
  const host = h("div", null, skeleton());
  const load = () =>
    once("sources", api.sources)
      .then((sources) =>
        replace(
          host,
          h(
            "ul",
            { class: "divided" },
            ...sources.map((s) =>
              h(
                "li",
                { class: "source-item" },
                h("a", { href: s.url, target: "_blank", rel: "noreferrer", class: "bold" }, s.title),
                h("p", { class: "muted" }, `${s.publisher}. ${s.publication_date ? `Terbit ${longDate(s.publication_date)}. ` : ""}Diperiksa ${longDate(s.last_verified_at)}.`),
                h("p", null, s.note),
              ),
            ),
          ),
        ),
      )
      .catch(() =>
        replace(
          host,
          notice(
            "error",
            "Daftar sumber tidak dapat dimuat. ",
            h("button", { type: "button", class: "btn-link bold", style: { background: "none", border: 0, textDecoration: "underline", cursor: "pointer", minHeight: "2.75rem" }, onClick: () => (replace(host, skeleton()), load()) }, "Coba lagi"),
          ),
        ),
      );
  load();
  return host;
}

export default function guide() {
  const ready = new Set();
  const counter = h("p", { class: "small muted" });
  const showCount = () => (counter.textContent = `${ready.size} dari ${DOCUMENTS.length} siap. Centang hanya untuk catatan Anda.`);
  showCount();

  return page(
    { title: "Panduan klarifikasi", intro: "Prosedur bisa berbeda antarprogram dan antardaerah, serta bisa berubah." },
    notice(
      "check",
      h("strong", null, "Ini panduan dari BantuData"),
      ", bukan instruksi resmi pemerintah. Jangan berikan OTP, PIN, kata sandi, atau uang kepada siapa pun yang menjanjikan bantuan.",
    ),

    h(
      "section",
      { class: "card", "aria-labelledby": "alur" },
      h("h2", { id: "alur" }, "Lima langkah"),
      h(
        "ol",
        { class: "divided mt-1" },
        ...STEPS.map(([title, text], i) =>
          h(
            "li",
            null,
            accordion(
              h("span", { class: "step-title" }, h("span", { class: "step-num", "aria-hidden": "true" }, i + 1), title),
              h("p", { class: "muted", style: { paddingLeft: "2.75rem" } }, text),
              i === 0,
            ),
          ),
        ),
      ),
    ),

    h(
      "section",
      { class: "card", "aria-labelledby": "dokumen" },
      h("h2", { id: "dokumen" }, "Checklist dokumen"),
      counter,
      h(
        "ul",
        { class: "mt-2" },
        ...DOCUMENTS.map((item) =>
          h(
            "li",
            null,
            h(
              "label",
              { class: "check-row strike" },
              h("input", {
                type: "checkbox",
                onChange: (e) => {
                  e.target.checked ? ready.add(item) : ready.delete(item);
                  showCount();
                },
              }),
              item,
            ),
          ),
        ),
      ),
      h(
        "button",
        { type: "button", class: "btn btn-secondary btn-block mt-2", onClick: () => copyText(DOCUMENTS.map((d) => `- ${d}`).join("\n"), "Daftar dokumen disalin.") },
        icon("copy", 18),
        "Salin daftar dokumen",
      ),
    ),

    h(
      "section",
      { class: "card", "aria-labelledby": "tanya" },
      h("h2", { id: "tanya" }, "Yang perlu ditanyakan"),
      h("ul", { class: "bullets mt-2" }, ...QUESTIONS.map((q) => h("li", null, q))),
      h(
        "button",
        { type: "button", class: "btn btn-secondary btn-block mt-3", onClick: () => copyText(QUESTIONS.map((q) => `- ${q}`).join("\n"), "Daftar pertanyaan disalin.") },
        icon("copy", 18),
        "Salin pertanyaan",
      ),
    ),

    h(
      "section",
      { class: "card", "aria-labelledby": "resmi" },
      h("h2", { id: "resmi" }, "Situs resmi pemerintah"),
      h("p", { class: "small muted" }, "Terbuka di tab baru, di luar BantuData."),
      h(
        "div",
        { class: "grid-gap mt-3" },
        ...OFFICIAL.map(([label, url]) =>
          h("a", { href: url, target: "_blank", rel: "noreferrer", class: "btn btn-secondary btn-between" }, label, icon("externalLink", 18)),
        ),
      ),
    ),

    h("section", { class: "card flush" }, accordion("Sumber panduan dan tanggal pemeriksaan", sourcesList())),

    link("/asisten", { class: "btn btn-quiet btn-block" }, icon("messageCircle", 19), "Masih bingung? Tanya asisten"),
  );
}
