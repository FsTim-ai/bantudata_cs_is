// BantuData: kerangka aplikasi (bilah atas, tab, router). Setiap halaman ada di js/pages/.
import { h, replace } from "./dom.js";
import { icon } from "./icons.js";
import { brandMark } from "./illustrations.js";
import { currentPath, match, route } from "./router.js";
import { link, page, to } from "./ui.js";

import assistant from "./pages/assistant.js";
import findingDetail from "./pages/finding.js";
import guide from "./pages/guide.js";
import help from "./pages/help.js";
import history from "./pages/history.js";
import landing from "./pages/landing.js";
import { about, privacy } from "./pages/privacy.js";
import report from "./pages/report.js";
import results from "./pages/results.js";
import start from "./pages/start.js";
import wizard from "./pages/wizard.js";

route("/", landing);
route("/mulai", start);
route("/periksa", wizard);
route("/hasil", results);
route("/hasil/:code", findingDetail);
route("/laporan", report);
route("/panduan", guide);
route("/bantuan", help);
route("/asisten", assistant);
route("/privasi", privacy);
route("/tentang", about);
route("/riwayat", history);

// [alamat, label, ikon, alamat lain yang termasuk tab ini]
const TABS = [
  ["/", "Beranda", "house", []],
  ["/mulai", "Periksa", "clipboardCheck", ["/periksa", "/hasil"]],
  ["/laporan", "Laporan", "fileText", []],
  ["/panduan", "Panduan", "bookOpen", []],
  ["/bantuan", "Bantuan", "lifeBuoy", ["/asisten", "/privasi", "/tentang", "/riwayat"]],
];

const isActive = (path, [tab, , , related]) =>
  tab === "/" ? path === "/" : [tab, ...related].some((p) => path === p || path.startsWith(`${p}/`));

function tabs(placement) {
  const bottom = placement === "bottom";
  return h(
    "nav",
    { class: bottom ? "tabbar" : "tabs-top", "aria-label": bottom ? "Menu bawah" : "Menu utama" },
    ...TABS.map((tab) => {
      const [path, label, name] = tab;
      return h(
        "a",
        { class: "tab", href: to(path), "data-tab": path },
        bottom && h("span", { class: "tab-icon" }, icon(name, 20)),
        h("span", { class: "tab-label" }, label),
      );
    }),
  );
}

const main = h("main", { id: "konten", tabindex: -1 });
const footer = h(
  "footer",
  { class: "site-footer" },
  h("a", { href: to("/"), class: "footer-brand" }, "BantuData", h("sup", { "aria-hidden": "true" }, "®")),
  h(
    "p",
    { class: "footer-note" },
    "BantuData tidak berafiliasi dengan instansi pemerintah mana pun. Hasil pemeriksaan bukan keputusan resmi.",
  ),
  h(
    "nav",
    { class: "footer-links", "aria-label": "Tautan kaki" },
    link("/privasi", null, "Privasi"),
    link("/tentang", null, "Tentang"),
    link("/riwayat", null, "Riwayat"),
    link("/bantuan", null, "Bantuan"),
  ),
);
const bottomTabs = tabs("bottom");
const topTabs = tabs("top");
const shell = h(
  "div",
  { class: "app" },
  h("a", { href: "#konten", class: "skip-link", onClick: (e) => (e.preventDefault(), main.focus()) }, "Lewati ke konten"),
  h(
    "header",
    { class: "topbar" },
    h(
      "div",
      { class: "topbar-inner" },
      h("a", { href: to("/"), class: "brand", "aria-label": "BantuData, beranda" }, brandMark(), h("span", null, "BantuData", h("sup", { "aria-hidden": "true" }, "®"))),
      topTabs,
      h("p", { class: "topbar-note" }, h("span", { class: "status-dot", "aria-hidden": "true" }), h("span", { lang: "id" }, "ID"), h("span", { class: "topbar-sep", "aria-hidden": "true" }, "/"), "Bukan aplikasi pemerintah"),
    ),
  ),
  main,
  footer,
  bottomTabs,
);

function markActive(path) {
  for (const nav of [topTabs, bottomTabs]) {
    for (const el of nav.querySelectorAll(".tab")) {
      const tab = TABS.find(([p]) => p === el.dataset.tab);
      const active = isActive(path, tab);
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    }
  }
}

let renderId = 0;

async function render() {
  const id = ++renderId;
  const path = currentPath();
  // Kuesioner punya tombol bawah sendiri; bilah tab di sana akan bersaing dengannya.
  const focused = path === "/periksa";
  shell.classList.toggle("focused", focused);
  footer.classList.toggle("hidden", focused);
  bottomTabs.classList.toggle("hidden", focused);
  markActive(path);

  const found = match(path);
  let content;
  try {
    content = found
      ? await found.load({ params: found.params })
      : page({ title: "Halaman tidak ditemukan" }, link("/", { class: "btn btn-primary" }, "Kembali ke beranda"));
  } catch (error) {
    console.error(error);
    content = page({ title: "Terjadi kesalahan" }, h("p", { class: "muted" }, "Halaman tidak dapat ditampilkan. Muat ulang lalu coba lagi."));
  }
  if (id !== renderId) return; // pindah halaman lagi saat menunggu
  replace(main, h("div", { class: "animate-rise" }, content));
  window.scrollTo(0, 0);
}

replace(document.getElementById("root"), shell);
window.addEventListener("hashchange", render);
render();
