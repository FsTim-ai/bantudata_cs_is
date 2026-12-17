// Pembuat elemen DOM kecil: h("div", {class: "x", onClick: fn}, anak...). Teks selalu lewat node teks,
// tidak pernah innerHTML, sehingga isian pengguna tidak bisa menyisipkan markup.

const ATTRIBUTE_ONLY = /^(aria-|data-)|^(role|for|viewBox|d|cx|cy|r|x|y|width|height|rx|fill|stroke)$/;

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "style" && typeof value === "object") Object.assign(el.style, value);
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === "for") el.htmlFor = value;
    else if (ATTRIBUTE_ONLY.test(key)) el.setAttribute(key, value === true ? "" : value);
    else if (key in el) el[key] = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  append(el, children);
  return el;
}

export function append(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

/** Mengganti seluruh isi sebuah elemen. */
export function replace(parent, ...children) {
  parent.replaceChildren();
  return append(parent, children);
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Membuat elemen SVG dari markup statis yang ditulis di kode ini (bukan dari masukan pengguna). */
export function svg(markup) {
  const template = document.createElement("template");
  template.innerHTML = markup.trim();
  const node = template.content.firstElementChild;
  return node.namespaceURI === SVG_NS ? node : document.importNode(node, true);
}
