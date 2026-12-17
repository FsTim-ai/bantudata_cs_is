import { LOGO } from "./art.js";
import { h, htmlToNode, replace } from "./dom.js";
import { icon } from "./icons.js";
import { startRouter } from "./router.js";
import * as assistant from "./pages/assistant.js";
import * as finding from "./pages/finding.js";
import * as guide from "./pages/guide.js";
import * as help from "./pages/help.js";
import * as history from "./pages/history.js";
import * as landing from "./pages/landing.js";
import * as privacy from "./pages/privacy.js";
import * as report from "./pages/report.js";
import * as results from "./pages/results.js";
import * as start from "./pages/start.js";
import * as wizard from "./pages/wizard.js";

const TABS = [
  ["/", "Beranda", "house", ["/"]],
  ["/mulai", "Periksa", "clipboardCheck", ["/mulai", "/periksa", "/hasil"]],
  ["/laporan", "Laporan", "fileText", ["/laporan"]],
  ["/panduan", "Panduan", "book", ["/panduan"]],
  ["/bantuan", "Bantuan", "lifebuoy", ["/bantuan", "/asisten", "/privasi", "/tentang", "/riwayat"]],
];

const routes = [
  ["/", landing.render],
  ["/mulai", start.render],
  ["/periksa", wizard.render],
  ["/hasil", results.render],
  ["/hasil/:code", finding.render],
  ["/laporan", report.render],
  ["/panduan", guide.render],
  ["/bantuan", help.render],
  ["/asisten", assistant.render],
  ["/privasi", privacy.renderPrivacy],
  ["/tentang", privacy.renderAbout],
  ["/riwayat", history.render],
];

function tab([to, label, name]) {
  return h("a", { class: "tab", href: `#${to}`, "data-to": to }, h("span", { class: "tab-icon" }, icon(name, 22)), h("span", null, label));
}

const brand = document.getElementById("brand");
brand.append(htmlToNode(LOGO), "BantuData");
replace(document.getElementById("tabs-top"), TABS.map(tab));
replace(document.getElementById("tabbar"), TABS.map(tab));

function isActive(related, path) {
  return related.some((base) => (base === "/" ? path === "/" : path === base || path.startsWith(`${base}/`)));
}

function onShow(path) {
  for (const link of document.querySelectorAll(".tab")) {
    const entry = TABS.find(([to]) => to === link.dataset.to);
    if (isActive(entry[3], path)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.body.classList.toggle("focused", path === "/periksa");
  document.body.classList.remove("typing");
}

const TEXT_FIELDS = "input:not([type=checkbox]):not([type=radio]), textarea";
document.addEventListener("focusin", (event) => {
  if (event.target.matches?.(TEXT_FIELDS) && window.matchMedia("(max-width: 47.99rem)").matches) document.body.classList.add("typing");
});
document.addEventListener("focusout", () => document.body.classList.remove("typing"));

startRouter(routes, document.getElementById("konten"), onShow);
