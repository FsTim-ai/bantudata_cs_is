import { api } from "../api.js";
import { formatDate, h, replace } from "../dom.js";
import { icon } from "../icons.js";
import { accordion, copyText, notice, page, skeleton } from "../ui.js";

const STEPS = [
  ["Periksa status lewat kanal resmi", "Buka cekbansos.kemensos.go.id atau aplikasi Cek Bansos. Isi NIK hanya di kanal resmi. Catat tanggal dan hasilnya."],
  ["Siapkan informasi dan dokumen", "Pakai daftar di bawah. Persyaratan pasti bergantung pada program dan prosedur setempat."],
  ["Hubungi desa atau kelurahan", "Sampaikan kondisi yang sebenarnya dan tanyakan cara memperbarui data."],
  ["Tanyakan ke Dinas Sosial", "Minta penjelasan mekanisme klarifikasi atau sanggah. Pusat layanan 021-171 juga disebut menerima usul dan sanggah."],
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

export function render() {
  const ready = new Set();
  const counter = h("p", { class: "small muted" });
  const updateCounter = () => replace(counter, `${ready.size} dari ${DOCUMENTS.length} siap. Centang hanya untuk catatan Anda.`);
  updateCounter();

  const sourcesBox = h("div", null, skeleton());
  const loadSources = async () => {
    replace(sourcesBox, skeleton());
    try {
      const sources = await api.sources();
      replace(
        sourcesBox,
        h(
          "ul",
          { class: "divide", style: "list-style:none" },
          sources.map((s) =>
            h(
              "li",
              { class: "small", style: "padding:0.75rem 0" },
              h("a", { href: s.url, target: "_blank", rel: "noreferrer", class: "bold" }, s.title),
              h("p", { class: "muted" }, `${s.publisher}. ${s.publication_date ? `Terbit ${formatDate(s.publication_date)}. ` : ""}Diperiksa ${formatDate(s.last_verified_at)}.`),
              h("p", null, s.note),
            ),
          ),
        ),
      );
    } catch {
      replace(
        sourcesBox,
        notice(
          "error",
          "Daftar sumber tidak dapat dimuat. ",
          h("button", { type: "button", class: "bold", style: "min-height:2.75rem;cursor:pointer;background:none;border:0;text-decoration:underline", onClick: loadSources }, "Coba lagi"),
        ),
      );
    }
  };
  loadSources();

  return page({
    title: "Panduan klarifikasi",
    intro: "Prosedur bisa berbeda antarprogram dan antardaerah, serta bisa berubah.",
    children: [
      notice(
        "check",
        "Ini ",
        h("strong", null, "panduan dari BantuData"),
        ", bukan instruksi resmi pemerintah. Jangan berikan OTP, PIN, kata sandi, atau uang kepada siapa pun yang menjanjikan bantuan.",
      ),

      h(
        "section",
        { class: "card", "aria-labelledby": "alur" },
        h("h2", { id: "alur" }, "Lima langkah"),
        h(
          "ol",
          { class: "divide", style: "list-style:none;margin-top:0.25rem" },
          STEPS.map(([title, text], i) =>
            h(
              "li",
              null,
              accordion(
                h("span", { class: "flex center gap" }, h("span", { class: "num", style: "width:2rem;height:2rem;font-size:0.875rem", "aria-hidden": "true" }, i + 1), title),
                h("p", { class: "muted", style: "padding-left:2.75rem" }, text),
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
          { style: "list-style:none;margin-top:0.5rem" },
          DOCUMENTS.map((item) => {
            const label = h("label", { class: "flex center gap", style: "min-height:3rem;cursor:pointer;padding:0.25rem 0" });
            const box = h("input", {
              type: "checkbox",
              style: "width:1.25rem;height:1.25rem;accent-color:var(--brand)",
              onChange: (event) => {
                if (event.target.checked) ready.add(item);
                else ready.delete(item);
                label.style.textDecoration = event.target.checked ? "line-through" : "";
                label.style.color = event.target.checked ? "var(--muted)" : "";
                updateCounter();
              },
            });
            label.append(box, item);
            return h("li", null, label);
          }),
        ),
        h(
          "button",
          { type: "button", class: "btn btn-secondary full mt-sm", onClick: () => copyText(DOCUMENTS.map((d) => `- ${d}`).join("\n"), "Daftar dokumen disalin.") },
          icon("copy", 18),
          "Salin daftar dokumen",
        ),
      ),

      h(
        "section",
        { class: "card", "aria-labelledby": "tanya" },
        h("h2", { id: "tanya" }, "Yang perlu ditanyakan"),
        h("ul", { class: "list-disc mt" }, QUESTIONS.map((q) => h("li", null, q))),
        h(
          "button",
          { type: "button", class: "btn btn-secondary full mt", onClick: () => copyText(QUESTIONS.map((q) => `- ${q}`).join("\n"), "Daftar pertanyaan disalin.") },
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
          { class: "grid-gap mt" },
          OFFICIAL.map(([label, url]) => h("a", { href: url, target: "_blank", rel: "noreferrer", class: "btn btn-secondary btn-between" }, label, icon("externalLink", 18))),
        ),
      ),

      h("section", { class: "card card-tight" }, accordion("Sumber panduan dan tanggal pemeriksaan", sourcesBox)),

      h("a", { class: "btn btn-quiet full", href: "#/asisten" }, icon("messageCircle", 19), "Masih bingung? Tanya asisten"),
    ],
  });
}
