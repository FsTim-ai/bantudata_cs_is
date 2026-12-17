// Komponen bersama: halaman, notice, lencana, akordeon, lembar bawah, konfirmasi, toast, dan salin.
import { h, replace } from "./dom.js";
import { icon } from "./icons.js";
import { mascot } from "./illustrations.js";

/** Tautan internal (router memakai hash). */
export const to = (path) => `#${path}`;

export function link(path, props, ...children) {
  return h("a", { href: to(path), ...props }, ...children);
}

/** Kerangka halaman standar: judul, pengantar, tombol kembali, dan isi. */
export function page({ title, intro, back }, ...children) {
  document.title = `${title} | BantuData`;
  return h(
    "div",
    { class: "page" },
    back && link(back.to, { class: "back-link" }, icon("arrowLeft", 18), back.label),
    h("h1", null, title),
    intro && h("p", { class: "page-intro" }, intro),
    h("div", { class: "page-body" }, ...children),
  );
}

const NOTICE = {
  info: ["notice-info", "info"],
  check: ["notice-check", "circleAlert"],
  error: ["notice-error", "triangleAlert"],
  ok: ["notice-ok", "circleCheck"],
};

export function notice(tone, ...children) {
  const [cls, name] = NOTICE[tone];
  return h(
    "div",
    { class: `notice ${cls}`, role: tone === "error" ? "alert" : "status" },
    icon(name, 20),
    h("div", null, ...children),
  );
}

// "Nada" status temuan. Sengaja bukan hijau untuk "tidak ada temuan": tidak menemukan apa pun tidak
// menegaskan apa pun.
export const TONE = {
  clarify: { icon: "searchCheck", cls: "tone-clarify" },
  incomplete: { icon: "circleHelp", cls: "tone-incomplete" },
  clear: { icon: "info", cls: "tone-clear" },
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
  const { icon: name, cls } = TONE[tone];
  return h("span", { class: `badge ${cls}` }, icon(name, 15), label);
}

export function accordion(title, content, open = false) {
  return h(
    "details",
    { class: "accordion", open },
    h("summary", null, h("span", null, title), icon("chevronDown", 20)),
    h("div", { class: "accordion-body" }, content),
  );
}

export function skeleton(rows = 3) {
  return h(
    "div",
    { class: "skeleton", role: "status", "aria-label": "Memuat" },
    ...Array.from({ length: rows }, () => h("div")),
  );
}

export const dots = () => h("span", { class: "dots", "aria-hidden": "true" }, h("span"), h("span"), h("span"));

export function emptyState(title, text, action) {
  return h(
    "div",
    { class: "card empty-state" },
    mascot("mascot", "think"),
    h("h2", { class: "mt-3" }, title),
    h("p", null, text),
    action && h("div", { class: "mt-5" }, action),
  );
}

export function emptyCase(title) {
  return page(
    { title },
    emptyState(
      "Belum ada pemeriksaan",
      "Jawab beberapa pertanyaan dulu. Hasil dan laporannya akan muncul di sini.",
      link("/mulai", { class: "btn btn-primary" }, "Mulai Pemeriksaan"),
    ),
  );
}

/** Menampilkan galat atau kosong pada sebuah wadah. */
export function showError(container, error) {
  replace(container, error ? notice("error", error.message ?? String(error)) : null);
}

// ---- Lembar bawah / dialog ---------------------------------------------------------------------

/**
 * Lembar bawah (ponsel) atau dialog (layar besar) di atas <dialog> bawaan: perangkap fokus dan tombol
 * Escape sudah disediakan peramban. build() dipanggil setiap dibuka dan mengembalikan isi.
 */
export function sheet(title, build, onClose) {
  const body = h("div", { class: "sheet-body" });
  const dialog = h(
    "dialog",
    { class: "sheet-dialog", "aria-label": title },
    h(
      "div",
      { class: "sheet-head" },
      h("h2", null, title),
      h("button", { type: "button", class: "btn btn-quiet btn-icon", "aria-label": "Tutup", onClick: () => dialog.close() }, icon("x", 22)),
    ),
    body,
  );
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  dialog.addEventListener("close", () => {
    dialog.remove();
    onClose?.();
  });
  return {
    open() {
      replace(body, build(() => dialog.close()));
      document.body.append(dialog);
      dialog.showModal();
    },
    close: () => dialog.close(),
  };
}

export function confirmDialog({ title, message, confirmLabel, danger = false, onConfirm }) {
  const dialog = sheet(title, (close) => [
    h("p", { class: "muted" }, message),
    h(
      "div",
      { class: "grid-gap mt-5", style: { paddingBottom: "0.75rem" } },
      h(
        "button",
        {
          type: "button",
          class: `btn ${danger ? "btn-danger" : "btn-primary"}`,
          onClick: () => {
            close();
            onConfirm();
          },
        },
        confirmLabel,
      ),
      h("button", { type: "button", class: "btn btn-secondary", onClick: close }, "Batal"),
    ),
  ]);
  dialog.open();
}

// ---- Toast dan salin ---------------------------------------------------------------------------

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
    h("p", { class: `toast ${ok ? "toast-ok" : "toast-error"}` }, icon(ok ? "circleCheck" : "circleX", 18), message),
  );
  toastTimer = setTimeout(() => replace(toastHost), 3500);
}

/** Salin ke papan klip dan katakan apa yang sebenarnya terjadi. */
export async function copyText(text, success) {
  try {
    await navigator.clipboard.writeText(text);
    toast(success);
  } catch {
    toast("Gagal menyalin. Salin teksnya secara manual.", false);
  }
}

/** Tombol dengan keadaan sibuk: menonaktifkan dirinya selama tindakan async berjalan. */
export async function busy(button, task) {
  button.disabled = true;
  try {
    return await task();
  } finally {
    button.disabled = false;
  }
}

/** Memunculkan elemen [data-reveal] dengan gerak halus saat masuk layar. Tanpa gerak jika pengguna memintanya. */
export function reveal(root) {
  const items = root.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const el of items) el.classList.add("in");
    return;
  }
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        seen.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  for (const el of items) seen.observe(el);
}
