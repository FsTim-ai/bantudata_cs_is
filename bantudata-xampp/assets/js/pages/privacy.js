import { mascot } from "../art.js";
import { h } from "../dom.js";
import { accordion, notice, page } from "../ui.js";

const SECTIONS = [
  [
    "Data apa yang diproses?",
    [
      "Wilayah, jumlah keluarga, kondisi ekonomi, dan riwayat bantuan yang Anda isi sendiri.",
      "NIK, nomor KK, foto KTP, dan unggahan dokumen tidak diminta. Angka 16 digit ditolak.",
      "Tujuannya hanya menjalankan pemeriksaan dan menyusun dokumen yang Anda minta.",
    ],
  ],
  [
    "Disimpan di mana dan berapa lama?",
    [
      "Tanpa persetujuan, jawaban hanya diproses sesaat di server dan tidak disimpan ke database.",
      "Isian sementara ada di tab peramban (sessionStorage) dan hilang saat tab ditutup.",
      "Jika Anda memilih menyimpan, data tersimpan paling lama 30 hari (atau sesuai pengaturan pengelola), lalu dihapus.",
      "Kunci akses kasus disimpan di peramban ini. Siapa pun yang memakai peramban ini dapat membuka kasus tersebut.",
    ],
  ],
  [
    "Apa hak Anda?",
    [
      "Menghapus kasus tersimpan kapan saja lewat halaman Riwayat. Penghapusan bersifat permanen.",
      "Tidak menjawab pertanyaan opsional.",
      "Pemrosesan data pribadi mengacu pada UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, berdasarkan persetujuan Anda.",
    ],
  ],
  [
    "Apakah dibagikan ke pihak lain?",
    [
      "Jika asisten AI diaktifkan, hanya teks pertanyaan yang dikirim ke Google Gemini. Jawaban formulir tidak dikirim.",
      "Data tidak dijual dan tidak dipakai BantuData untuk melatih model. Ketentuan penyedia AI berlaku untuk teks pertanyaan.",
      "Tidak ada pelacak iklan atau analitik pihak ketiga.",
    ],
  ],
];

export function renderPrivacy() {
  return page({
    title: "Privasi dan data Anda",
    intro: "Singkatnya: sesedikit mungkin, dan tidak disimpan tanpa izin.",
    back: { to: "/bantuan", label: "Bantuan" },
    children: h(
      "div",
      { class: "card card-tight divide" },
      SECTIONS.map(([title, items], i) =>
        accordion(title, h("ul", { class: "list-disc" }, items.map((item) => h("li", null, item))), i === 0),
      ),
    ),
  });
}

export function renderAbout() {
  return page({
    title: "Tentang BantuData",
    back: { to: "/bantuan", label: "Bantuan" },
    children: [
      h(
        "div",
        { class: "card flex center", style: "gap:1rem" },
        mascot("mascot-xl"),
        h("p", null, "BantuData menemani warga memahami perubahan status bantuan sosial dan menyiapkan pertanyaan serta berkas untuk jalur resmi."),
      ),
      notice(
        "check",
        h("strong", null, "Disclaimer."),
        " BantuData bukan layanan resmi pemerintah dan bukan pengganti DTSEN, DTKS, atau Cek Bansos. Tidak menentukan kelayakan, tidak menjamin bantuan, dan tidak dapat mengubah data pemerintah. Temuan didasarkan pada jawaban Anda dan belum diverifikasi.",
      ),
      h(
        "div",
        { class: "card" },
        h("h2", null, "Menghubungi pengelola"),
        h(
          "p",
          { class: "muted mt-sm" },
          "Kanal kontak pengelola belum tersedia pada versi ini. Untuk urusan bantuan sosial, hubungi desa/kelurahan atau Dinas Sosial setempat.",
        ),
      ),
    ],
  });
}
