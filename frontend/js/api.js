// Klien API. Hanya fetch bawaan peramban.
import { apiUrl } from "./config.js";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["X-Case-Token"] = token;

  let response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.", 0);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const detail = data?.detail ?? "Terjadi kesalahan di server. Coba lagi.";
    const extra = (data?.errors ?? []).map((e) => e.message).join(" ");
    throw new ApiError(extra ? `${detail} ${extra}` : detail, response.status);
  }
  return response;
}

const json = async (path, init) => (await request(path, init)).json();

export const api = {
  analyze: (body) => json("/api/v1/analyze", { method: "POST", body }),
  draft: (payload, documentType) =>
    json("/api/v1/reports/draft", { method: "POST", body: { case: payload, document_type: documentType } }),
  pdf: async (draft) => (await request("/api/v1/reports/pdf", { method: "POST", body: draft })).blob(),
  chat: (question) => json("/api/v1/assistant/chat", { method: "POST", body: { question } }),
  sources: () => json("/api/v1/sources"),
  health: () => json("/health"),
  saveCase: (payload) => json("/api/v1/cases", { method: "POST", body: { case: payload, consent_to_store: true } }),
  readCase: (id, token) => json(`/api/v1/cases/${id}`, { token }),
  deleteCase: async (id, token) => {
    await request(`/api/v1/cases/${id}`, { method: "DELETE", token });
  },
};

/** Memuat sekali dan menyimpan hasilnya (untuk /health dan daftar sumber yang jarang berubah). */
const memo = new Map();
export function once(key, load) {
  if (!memo.has(key)) {
    memo.set(
      key,
      load().catch((error) => {
        memo.delete(key); // jangan menyimpan kegagalan
        throw error;
      }),
    );
  }
  return memo.get(key);
}
