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
    // Penyimpanan sesi penuh atau dinonaktifkan: isian tetap ada di memori selama halaman terbuka.
  }
}

export function reset() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Diabaikan: tidak ada yang perlu dihapus.
  }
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
