import { h, replace } from "./dom.js";

let table = [];
let outlet = null;
let afterShow = () => {};
let ticket = 0;

function match(pattern, path) {
  const want = pattern.split("/");
  const have = path.split("/");
  if (want.length !== have.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) params[want[i].slice(1)] = decodeURIComponent(have[i]);
    else if (want[i] !== have[i]) return null;
  }
  return params;
}

export function currentPath() {
  return (location.hash.replace(/^#/, "") || "/").split("?")[0];
}

export function navigate(to) {
  location.hash = to;
}

export async function refresh() {
  const path = currentPath();
  const mine = ++ticket;
  let render = null;
  let params = {};
  for (const [pattern, handler] of table) {
    const found = match(pattern, path);
    if (found) {
      render = handler;
      params = found;
      break;
    }
  }
  const node = await (render ?? notFound)(params);
  if (mine !== ticket) return;
  replace(outlet, h("div", { class: "view" }, node));
  window.scrollTo?.(0, 0);
  afterShow(path);
}

export function startRouter(routes, element, onShow) {
  table = routes;
  outlet = element;
  afterShow = onShow;
  window.addEventListener("hashchange", refresh);
  return refresh();
}

function notFound() {
  document.title = "Halaman tidak ditemukan | BantuData";
  return h(
    "div",
    { class: "page" },
    h("h1", null, "Halaman tidak ditemukan"),
    h("div", { class: "page-body" }, h("a", { class: "btn btn-primary", href: "#/" }, "Kembali ke beranda")),
  );
}
