// Pemeriksaan yang sedang berjalan disimpan di sessionStorage: bertahan saat dimuat ulang, hilang saat tab
// ditutup. localStorage hanya menyimpan kunci kasus yang sengaja disimpan pengguna, tidak pernah jawabannya.
import { emptyValues } from "./form.js";

const DRAFT_KEY = "bantudata:draft";
const SAVED_KEY = "bantudata:saved";

const initial = () => ({ values: emptyValues(), result: null, simulation: false });

function load() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
    return stored ? { ...initial(), ...stored, values: { ...emptyValues(), ...stored.values } } : initial();
  } catch {
    return initial();
  }
}

let state = load();

export const getState = () => state;

export function update(patch) {
  state = { ...state, ...patch };
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  } catch {
    // Penyimpanan penuh atau dimatikan: aplikasi tetap berjalan tanpa pemulihan setelah muat ulang.
  }
}

export function reset() {
  sessionStorage.removeItem(DRAFT_KEY);
  state = initial();
}

export function savedCases() {
  try {
    const list = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return list.filter((c) => new Date(c.expires_at) > new Date());
  } catch {
    return [];
  }
}

export function storeSavedCases(list) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(list));
}
