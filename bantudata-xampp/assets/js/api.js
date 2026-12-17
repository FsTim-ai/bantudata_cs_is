export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(route, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["X-Case-Token"] = token;
  let response;
  try {
    response = await fetch(`api/index.php?r=${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.", 0);
  }
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    const detail = failure?.detail ?? "Terjadi kesalahan di server. Coba lagi.";
    const extra = (failure?.errors ?? []).map((e) => e.message).join(" ");
    throw new ApiError(extra ? `${detail} ${extra}` : detail, response.status);
  }
  return response;
}

const json = async (route, init) => (await request(route, init)).json();

export const api = {
  analyze: (body) => json("analyze", { method: "POST", body }),
  draft: (payload, documentType) => json("reports/draft", { method: "POST", body: { case: payload, document_type: documentType } }),
  pdf: async (draft) => (await request("reports/pdf", { method: "POST", body: draft })).blob(),
  chat: (question) => json("assistant/chat", { method: "POST", body: { question } }),
  sources: () => json("sources"),
  health: () => json("health"),
  saveCase: (payload) => json("cases", { method: "POST", body: { case: payload, consent_to_store: true } }),
  readCase: (id, token) => json(`cases/${id}`, { token }),
  deleteCase: async (id, token) => {
    await request(`cases/${id}`, { method: "DELETE", token });
  },
};
