import { api } from "../api.js";
import { mascot } from "../art.js";
import { h, replace } from "../dom.js";
import { icon } from "../icons.js";
import { copyText, dots, notice, page } from "../ui.js";

const PROMPTS = [
  "Bagaimana cara mengecek status bantuan?",
  "Apa yang harus dilakukan jika status berubah?",
  "Dokumen apa yang perlu disiapkan?",
  "Bagaimana cara mengajukan klarifikasi?",
];

const bubble = (...children) => h("div", { class: "bubble" }, mascot("mascot-xs"), h("div", { class: "said" }, children));

export function render() {
  let pending = false;
  let turns = 0;

  const intro = h("span", null, "Mode panduan: jawaban diambil dari materi yang sudah disiapkan, bukan AI.");
  api
    .health()
    .then((health) => {
      if (health.ai) replace(intro, "Pertanyaan Anda dikirim ke layanan AI Google Gemini. Jangan tulis data pribadi.");
    })
    .catch(() => {});

  const log = h("div", { class: "chat-log", role: "log", "aria-live": "polite" });
  const status = h("div");
  const quick = h("div", { class: "quick", role: "group", "aria-label": "Pertanyaan cepat" });
  const input = h("input", {
    id: "pertanyaan",
    class: "input",
    maxLength: 800,
    autocomplete: "off",
    enterkeyhint: "send",
    placeholder: "Tulis pertanyaan Anda",
    onInput: syncControls,
  });
  const sendButton = h("button", { type: "submit", class: "btn btn-primary btn-icon", style: "width:3rem;min-height:3rem", "aria-label": "Kirim", disabled: true }, icon("send", 20));

  function syncControls() {
    sendButton.disabled = pending || input.value.trim().length < 3;
    for (const button of quick.querySelectorAll("button")) button.disabled = pending;
  }

  function answerView(question, reply) {
    const wantsLetter = /surat/i.test(question);
    return h(
      "div",
      { class: "turn" },
      h("p", { class: "asked" }, question),
      bubble(
        reply.notices.map((n) => h("p", { class: "chat-note" }, n)),
        h("p", { class: "pre-line" }, reply.answer),
        reply.sources.length > 0 &&
          h(
            "ul",
            { class: "small mt-sm", style: "list-style:none" },
            reply.sources.map((s) => h("li", null, "Sumber: ", h("a", { href: s.url, target: "_blank", rel: "noreferrer" }, s.title))),
          ),
        h("p", { class: "xsmall muted mt-sm" }, reply.mode === "ai" ? "Disusun AI, bisa keliru. Periksa sumbernya." : "Dari panduan bawaan."),
        h(
          "div",
          { class: "flex", style: "flex-wrap:wrap;gap:0.25rem;margin-top:0.25rem" },
          h("button", { type: "button", class: "btn btn-quiet btn-sm", onClick: () => copyText(reply.answer, "Jawaban disalin.") }, icon("copy", 16), "Salin"),
          h("a", { class: "btn btn-quiet btn-sm", href: wantsLetter ? "#/laporan" : "#/panduan" }, wantsLetter ? "Buat surat" : "Buka panduan"),
        ),
      ),
    );
  }

  async function send(text) {
    const question = text.trim();
    if (question.length < 3 || pending) return;
    pending = true;
    syncControls();
    replace(status);
    const waiting = bubble(h("span", { class: "sr-only" }, "Mencari jawaban"), h("span", { style: "color:var(--brand)" }, dots()));
    log.append(waiting);
    try {
      const reply = await api.chat(question);
      waiting.remove();
      const view = answerView(question, reply);
      log.append(view);
      turns += 1;
      quick.classList.add("scroll");
      input.value = "";
      view.scrollIntoView?.({ block: "start" });
    } catch (error) {
      waiting.remove();
      replace(status, notice("error", error.message));
    }
    pending = false;
    syncControls();
  }

  for (const prompt of PROMPTS) quick.append(h("button", { type: "button", onClick: () => send(prompt) }, prompt));

  return page({
    title: "Asisten BantuData",
    back: { to: "/bantuan", label: "Bantuan" },
    intro,
    children: [
      bubble("Halo! Saya bantu menjelaskan langkah mengurus data bantuan. Saya tidak bisa melihat sistem pemerintah dan tidak bisa menjanjikan bantuan disetujui."),
      log,
      status,
      quick,
      h(
        "form",
        {
          class: "chat-form",
          onSubmit: (event) => {
            event.preventDefault();
            send(input.value);
          },
        },
        h("label", { htmlFor: "pertanyaan", class: "sr-only" }, "Tulis pertanyaan"),
        input,
        sendButton,
      ),
    ],
  });
}
