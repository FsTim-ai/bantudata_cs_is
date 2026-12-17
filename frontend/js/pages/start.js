import { h } from "../dom.js";
import { icon } from "../icons.js";
import { demoValues } from "../form.js";
import { mascot } from "../illustrations.js";
import { navigate } from "../router.js";
import { getState, reset, update } from "../store.js";
import { confirmDialog, link, page, toast } from "../ui.js";

const PROMISES = [
  ["eyeOff", "Tidak perlu NIK atau nomor KK", "Mohon jangan dituliskan di mana pun."],
  ["smartphone", "Sementara di tab ini", "Isian hilang saat tab ditutup. Server tidak menyimpannya tanpa izin."],
  ["scale", "Bukan keputusan resmi", "Hasilnya membantu Anda bertanya, bukan menentukan hak atas bantuan."],
];

export default function start() {
  const { values, result } = getState();
  const hasDraft = values.province !== "" || result !== null;

  const run = (action) => {
    reset();
    if (action === "demo") update({ values: demoValues(), simulation: true });
    if (action === "clear") {
      toast("Isian di tab ini sudah dihapus.");
      navigate("/mulai"); // muat ulang halaman ini tanpa tombol "lanjutkan"
    } else navigate("/periksa");
  };

  // Jangan pernah membuang jawaban tanpa bertanya.
  const confirmThen = (action) =>
    hasDraft
      ? confirmDialog({
          title: "Hapus isian sebelumnya?",
          message: "Jawaban dan hasil pemeriksaan di tab ini akan hilang. Kasus yang sudah disimpan di Riwayat tidak terpengaruh.",
          confirmLabel: "Ya, hapus isian",
          danger: true,
          onConfirm: () => run(action),
        })
      : run(action);

  return page(
    { title: "Pemeriksaan data", intro: "Seperti mengobrol: empat langkah, satu topik tiap layar." },
    h(
      "div",
      { class: "card" },
      h("div", { style: { display: "flex", alignItems: "center", gap: "0.75rem" } }, mascot("mascot", "smile"), h("p", { class: "bold" }, "Sebelum mulai, tiga hal penting:")),
      h(
        "ul",
        { class: "divided mt-3" },
        ...PROMISES.map(([name, title, text]) =>
          h(
            "li",
            { style: { display: "flex", gap: "0.75rem", padding: "0.75rem 0" } },
            icon(name, 22, "icon-brand"),
            h("div", null, h("h2", { style: { fontSize: "1rem" } }, title), h("p", { class: "small muted" }, text)),
          ),
        ),
      ),
      link("/privasi", { class: "btn btn-quiet btn-sm", style: { marginLeft: "-0.75rem" } }, "Baca kebijakan privasi"),
    ),
    h(
      "div",
      { class: "grid-gap" },
      hasDraft &&
        h(
          "button",
          { type: "button", class: "btn btn-primary", onClick: () => navigate(result ? "/hasil" : "/periksa") },
          result ? "Lihat hasil terakhir" : "Lanjutkan isian",
        ),
      h(
        "button",
        { type: "button", class: `btn ${hasDraft ? "btn-secondary" : "btn-primary"}`, onClick: () => confirmThen("new") },
        hasDraft ? "Mulai dari awal" : "Isi formulir",
      ),
      h("button", { type: "button", class: "btn btn-quiet", onClick: () => confirmThen("demo") }, icon("flask", 19), "Coba dengan data simulasi"),
      hasDraft &&
        h(
          "button",
          {
            type: "button",
            class: "btn btn-quiet text-danger",
            onClick: () =>
              confirmDialog({
                title: "Hapus isian sebelumnya?",
                message: "Jawaban dan hasil pemeriksaan di tab ini akan hilang. Kasus yang sudah disimpan di Riwayat tidak terpengaruh.",
                confirmLabel: "Ya, hapus isian",
                danger: true,
                onConfirm: () => run("clear"),
              }),
          },
          "Hapus isian di perangkat ini",
        ),
    ),
  );
}
