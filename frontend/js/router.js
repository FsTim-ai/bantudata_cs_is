// Router berbasis hash (#/hasil): berjalan di server statis mana pun tanpa aturan penulisan ulang alamat.

const routes = [];

/** Pola seperti "/hasil/:code". Pemuat dipanggil dengan {params}. */
export function route(pattern, load) {
  const keys = [];
  const source = pattern.replace(/:([a-z]+)/g, (_, key) => {
    keys.push(key);
    return "([^/]+)";
  });
  routes.push({ regex: new RegExp(`^${source}$`), keys, load });
}

export const currentPath = () => {
  const hash = location.hash.slice(1).split("?")[0];
  return hash.startsWith("/") ? hash.replace(/(.)\/$/, "$1") : "/";
};

export const navigate = (path) => {
  if (currentPath() === path) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = path;
};

export function match(path) {
  for (const { regex, keys, load } of routes) {
    const found = regex.exec(path);
    if (found) {
      const params = {};
      keys.forEach((key, i) => (params[key] = decodeURIComponent(found[i + 1])));
      return { load, params };
    }
  }
  return null;
}
