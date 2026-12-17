import { api, once } from "../api.js";
import { h, replace } from "../dom.js";
import { icon } from "../icons.js";
import { mascot } from "../illustrations.js";
import { copyText, dots, link, notice, page } from "../ui.js";

const PROMPTS = [
  "Bagaimana cara mengecek status bantuan?",
  "Apa yang harus dilakukan jika status berubah?",
  "Dokumen apa yang perlu disiapkan?",
  "Bagaimana cara mengajukan klarifikasi?",
];

const bubble = (...children) => h("div", { class: "bubble-row" }, mascot("mascot", "smile"), h("div", { class: "bubble-bot" }, ...children));

export default function assistant() {
  let asking = false;
  let turns = 0;

  const intro = h("span", null, "Mode panduan: jawaban diambil dari materi yang sudah disiapkan, bukan AI.");
  once("health", api.health)
    .then((health) => {
      if (health.ai) intro.textContent = "Pertanyaan Anda dikirim ke layanan AI Google Gemini. Jangan tulis data pribadi.";
    })
    .catch(() => {});

  const log = h("div", { class: "chat", role: "log", "aria-live": "polite" });
  const errorHost = h("div");
  const chips = h("div", { class: "chips", role: "group", "aria-label": "Pertanyaan cepat" });
  const input = h("input", {
    id: "pertanyaan",
    class: "input",
    maxLength: 800,
    autocomplete: "off",
    enterKeyHint: "send",
    placeholder: "Tulis pertanyaan Anda",
    onInput: syncSend,
  });
  const send = h("button", { type: "submit", class: "btn btn-primary", "aria-label": "Kirim", disabled: true }, icon("send", 20));

  function syncSend() {
    send.disabled = asking || input.value.trim().length < 3;
    for (const chip of chips.children) chip.disabled = asking;
  }

  function turn(question, reply) {
    const askedForLetter = /surat/i.test(question);
    return h(
      "div",
      { class: "turn animate-rise" },
      h("p", { class: "bubble-user" }, question),
      bubble(
        ...reply.notices.map((n) => h("p", { class: "chat-notice" }, n)),
        h("p", { class: "pre-line" }, reply.answer),
        reply.sources.length > 0 &&
          h(
            "ul",
            { class: "small mt-2" },
            ...reply.sources.map((s) => h("li", null, "Sumber: ", h("a", { href: s.url, target: "_blank", rel: "noreferrer" }, s.title))),
          ),
        h("p", { class: "tiny muted mt-2" }, reply.mode === "ai" ? "Disusun AI, bisa keliru. Periksa sumbernya." : "Dari panduan bawaan."),
        h(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: "0.25rem", marginTop: "0.25rem" } },
          h("button", { type: "button", class: "btn btn-quiet btn-sm", onClick: () => copyText(reply.answer, "Jawaban disalin.") }, icon("copy", 16), "Salin"),
          link(askedForLetter ? "/laporan" : "/panduan", { class: "btn btn-quiet btn-sm" }, askedForLetter ? "Buat surat" : "Buka panduan"),
        ),
      ),
    );
  }

  async function ask(text) {
    const question = text.trim();
    if (question.length < 3 || asking) return;
    asking = true;
    syncSend();
    replace(errorHost);
    const waiting = bubble(h("span", { class: "sr-only" }, "Mencari jawaban"), h("span", { style: { color: "var(--brand)" } }, dots()));
    log.append(waiting);
    try {
      const reply = await api.chat(question);
      waiting.remove();
      const node = turn(question, reply);
      log.append(node);
      turns += 1;
      input.value = "";
      chips.classList.add("scroll");
      // Mulai membaca jawaban baru dari pertanyaannya, bukan dari baris terakhir.
      node.scrollIntoView({ block: "start" });
    } catch (error) {
      waiting.remove();
      replace(errorHost, notice("error", error.message));
    }
    asking = false;
    syncSend();
  }

  for (const prompt of PROMPTS) chips.append(h("button", { type: "button", class: "chip", onClick: () => ask(prompt) }, prompt));

  return page(
    { title: "Asisten BantuData", back: { to: "/bantuan", label: "Bantuan" }, intro },
    bubble(
      "Halo! Saya bantu menjelaskan langkah mengurus data bantuan. Saya tidak bisa melihat sistem pemerintah dan tidak bisa menjanjikan bantuan disetujui.",
    ),
    log,
    errorHost,
    chips,
    h(
      "form",
      {
        class: "chat-form",
        onSubmit: (e) => {
          e.preventDefault();
          ask(input.value);
        },
      },
      h("label", { for: "pertanyaan", class: "sr-only" }, "Tulis pertanyaan"),
      input,
      send,
    ),
  );
}
