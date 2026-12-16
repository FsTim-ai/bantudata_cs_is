import type { AnalysisResult, CaseCreated, CasePayload, ChatResponse, DocumentType, ReportDraft, Source } from "./types";

const BASE: string = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers["X-Case-Token"] = init.token;
  let response: Response;
  try {
    response = await fetch(BASE + path, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.", 0);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail ?? "Terjadi kesalahan di server. Coba lagi.";
    const extra = (body?.errors ?? []).map((e: { message: string }) => e.message).join(" ");
    throw new ApiError(extra ? `${detail} ${extra}` : detail, response.status);
  }
  return response;
}

async function json<T>(path: string, init?: Parameters<typeof request>[1]): Promise<T> {
  return (await request(path, init)).json() as Promise<T>;
}

export const api = {
  analyze: (body: CasePayload) => json<AnalysisResult>("/api/v1/analyze", { method: "POST", body }),
  draft: (payload: CasePayload, documentType: DocumentType) =>
    json<ReportDraft>("/api/v1/reports/draft", {
      method: "POST",
      body: { case: payload, document_type: documentType },
    }),
  pdf: async (draft: ReportDraft) => (await request("/api/v1/reports/pdf", { method: "POST", body: draft })).blob(),
  chat: (question: string) => json<ChatResponse>("/api/v1/assistant/chat", { method: "POST", body: { question } }),
  sources: () => json<Source[]>("/api/v1/sources"),
  health: () => json<{ status: string; ai: boolean; storage: boolean }>("/health"),
  saveCase: (payload: CasePayload) =>
    json<CaseCreated>("/api/v1/cases", { method: "POST", body: { case: payload, consent_to_store: true } }),
  readCase: (id: string, token: string) => json<{ case: CasePayload }>(`/api/v1/cases/${id}`, { token }),
  deleteCase: async (id: string, token: string) => {
    await request(`/api/v1/cases/${id}`, { method: "DELETE", token });
  },
};
