import { mascot } from "../art.js";
import { h } from "../dom.js";
import { demoValues } from "../form.js";
import { icon } from "../icons.js";
import { navigate, refresh } from "../router.js";
import { getState, reset, update } from "../state.js";
import { confirmSheet, page, toast } from "../ui.js";

const PROMISES = [
  ["eyeOff", "Tidak perlu NIK atau nomor KK", "Mohon jangan dituliskan di mana pun."],
  ["smartphone", "Sementara di tab ini", "Isian hilang saat tab ditutup. Server tidak menyimpannya tanpa izin."],
  ["scale", "Bukan keputusan resmi", "Hasilnya membantu Anda bertanya, bukan menentukan hak atas bantuan."],
];

export function render() {
  const { values, result } = getState();
  const hasDraft = values.province !== "" || result !== null;

  const run = (action) => {
    reset();
    if (action === "demo") update({ values: demoValues(), simulation: true });
    if (action === "clear") {
      toast("Isian di tab ini sudah dihapus.");
      refresh();
    } else {
      navigate("/periksa");
    }
  };

  const ask = (action) => {
    if (!hasDraft) return run(action);
    confirmSheet({
      title: "Hapus isian sebelumnya?",
      message: "Jawaban dan hasil pemeriksaan di tab ini akan hilang. Kasus yang sudah disimpan di Riwayat tidak terpengaruh.",
      confirmLabel: "Ya, hapus isian",
      danger: true,
      onConfirm: () => run(action),
    });
  };

  return page({
    title: "Pemeriksaan data",
    intro: "Seperti mengobrol: empat langkah, satu topik tiap layar.",
    children: [
      h(
        "div",
        { class: "card" },
        h("div", { class: "flex center gap" }, mascot("mascot-md"), h("p", { class: "bold" }, "Sebelum mulai, tiga hal penting:")),
        h(
          "ul",
          { class: "divide mt", style: "list-style:none" },
          PROMISES.map(([name, title, text]) =>
            h(
              "li",
              { class: "flex gap", style: "padding:0.75rem 0" },
              icon(name, 22),
              h("div", null, h("h2", { style: "font-size:1rem" }, title), h("p", { class: "small muted" }, text)),
            ),
          ),
        ),
        h("a", { href: "#/privasi", class: "small bold", style: "display:inline-flex;min-height:2.75rem;align-items:center" }, "Baca kebijakan privasi"),
      ),

      h(
        "div",
        { class: "grid-gap" },
        hasDraft &&
          h("button", { type: "button", class: "btn btn-primary", onClick: () => navigate(result ? "/hasil" : "/periksa") }, result ? "Lihat hasil terakhir" : "Lanjutkan isian"),
        h("button", { type: "button", class: `btn ${hasDraft ? "btn-secondary" : "btn-primary"}`, onClick: () => ask("new") }, hasDraft ? "Mulai dari awal" : "Isi formulir"),
        h("button", { type: "button", class: "btn btn-quiet", onClick: () => ask("demo") }, icon("flask", 19), "Coba dengan data simulasi"),
        hasDraft &&
          h(
            "button",
            {
              type: "button",
              class: "btn btn-quiet text-danger",
              onClick: () =>
                confirmSheet({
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
    ],
  });
}
