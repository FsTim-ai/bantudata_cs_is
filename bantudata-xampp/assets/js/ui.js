import { h, replace } from "./dom.js";
import { icon } from "./icons.js";
import { mascot } from "./art.js";

export function page({ title, intro, back, children = [] }) {
  document.title = `${title} | BantuData`;
  return h(
    "div",
    { class: "page" },
    back && h("a", { class: "backlink", href: `#${back.to}` }, icon("arrowLeft", 18), back.label),
    h("h1", null, title),
    intro && h("p", { class: "muted mt-sm" }, intro),
    h("div", { class: "page-body" }, children),
  );
}

const NOTICE_ICONS = { info: "info", check: "circleAlert", error: "triangleAlert", ok: "circleCheck" };

export function notice(tone, ...children) {
  return h(
    "div",
    { class: `notice notice-${tone}`, role: tone === "error" ? "alert" : "status" },
    icon(NOTICE_ICONS[tone], 20),
    h("div", null, children),
  );
}

export const TONE = {
  clarify: { icon: "searchCheck", text: "Perlu klarifikasi" },
  incomplete: { icon: "circleHelp", text: "Informasi belum lengkap" },
  clear: { icon: "info", text: "" },
};

export const CERTAINTY = {
  OBSERVED_DIFFERENCE: {
    tone: "clarify",
    label: "Perlu klarifikasi",
    meaning: "Jawaban Anda sendiri menunjukkan perbedaan. Penyebabnya belum diketahui.",
  },
  NEEDS_CLARIFICATION: {
    tone: "clarify",
    label: "Perlu klarifikasi",
    meaning: "Ada hal yang mungkin perlu diperiksa. Ini dugaan, bukan kepastian.",
  },
  INSUFFICIENT_EVIDENCE: {
    tone: "incomplete",
    label: "Informasi belum lengkap",
    meaning: "Belum cukup informasi untuk menyimpulkan apa pun.",
  },
  OFFICIAL_INFORMATION: { tone: "clear", label: "Informasi resmi", meaning: "Berasal dari sumber resmi." },
  NO_ISSUE_IDENTIFIED: {
    tone: "clear",
    label: "Tidak ada ketidaksesuaian terdeteksi",
    meaning: "Tidak ada aturan yang terpicu. Ini tidak berarti data pemerintah pasti benar.",
  },
};

export function statusBadge(certainty) {
  const { tone, label } = CERTAINTY[certainty];
  return h("span", { class: `badge tone-${tone}` }, icon(TONE[tone].icon, 15), label);
}

export function accordion(title, children, open = false) {
  return h(
    "details",
    { class: "acc", open },
    h("summary", null, h("span", null, title), icon("chevronDown", 20, "chev")),
    h("div", { class: "acc-body" }, children),
  );
}

export function skeleton(rows = 3) {
  return h(
    "div",
    { class: "skeleton", role: "status", "aria-label": "Memuat" },
    Array.from({ length: rows }, () => h("div", { class: "skeleton-row" })),
  );
}

export function dots() {
  return h("span", { class: "dots", "aria-hidden": "true" }, h("span"), h("span"), h("span"));
}

export function emptyState(title, text, action) {
  return h(
    "div",
    { class: "card empty" },
    mascot("mascot-lg", "think"),
    h("h2", { class: "mt-sm" }, title),
    h("p", null, text),
    action && h("div", { class: "mt-lg" }, action),
  );
}

export function emptyCase(title) {
  return page({
    title,
    children: emptyState(
      "Belum ada pemeriksaan",
      "Jawab beberapa pertanyaan dulu. Hasil dan laporannya akan muncul di sini.",
      h("a", { class: "btn btn-primary", href: "#/mulai" }, "Mulai Pemeriksaan"),
    ),
  });
}

let toastHost;
let toastTimer;

export function toast(message, ok = true) {
  if (!toastHost) {
    toastHost = h("div", { class: "toast-host", "aria-live": "polite" });
    document.body.append(toastHost);
  }
  clearTimeout(toastTimer);
  replace(
    toastHost,
    h("p", { class: "toast" }, icon(ok ? "circleCheck" : "circleX", 18, ok ? "ok" : "bad"), message),
  );
  toastTimer = setTimeout(() => replace(toastHost), 3500);
}

export async function copyText(text, success) {
  try {
    await navigator.clipboard.writeText(text);
    toast(success);
  } catch {
    toast("Gagal menyalin. Salin teksnya secara manual.", false);
  }
}

export function sheet({ title, content, onClose }) {
  const dialog = h("dialog", { class: "sheet", "aria-label": title });
  const close = () => {
    if (dialog.open) dialog.close();
  };
  dialog.addEventListener("close", () => {
    dialog.remove();
    onClose?.();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  dialog.append(
    h(
      "div",
      { class: "sheet-head" },
      h("h2", null, title),
      h("button", { type: "button", class: "btn btn-quiet btn-icon", "aria-label": "Tutup", onClick: close }, icon("x", 22)),
    ),
    h("div", { class: "sheet-body" }, content),
  );
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, close };
}

export function confirmSheet({ title, message, confirmLabel, danger = false, onConfirm }) {
  const handle = sheet({
    title,
    content: [
      h("p", { class: "muted" }, message),
      h(
        "div",
        { class: "grid-gap mt-lg", style: "padding-bottom:0.75rem" },
        h(
          "button",
          {
            type: "button",
            class: `btn ${danger ? "btn-danger" : "btn-primary"}`,
            onClick: () => {
              handle.close();
              onConfirm();
            },
          },
          confirmLabel,
        ),
        h("button", { type: "button", class: "btn btn-secondary", onClick: () => handle.close() }, "Batal"),
      ),
    ],
  });
}

export function link(to, className, ...children) {
  return h("a", { class: className, href: `#${to}` }, children);
}

export async function runTask(button, task, { busyLabel, onError } = {}) {
  const original = [...button.childNodes];
  button.disabled = true;
  if (busyLabel) replace(button, busyLabel, " ", dots());
  try {
    return await task();
  } catch (error) {
    onError?.(error);
    return undefined;
  } finally {
    button.disabled = false;
    if (busyLabel) replace(button, original);
  }
}
