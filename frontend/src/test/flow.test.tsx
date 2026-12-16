import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { ToastProvider } from "../components/overlay";
import { CaseProvider } from "../lib/case";
import { demoValues, emptyValues, toPayload } from "../lib/form";

const result = {
  findings: [
    {
      rule_id: "R01",
      code: "ASSISTANCE_STATUS_CHANGE",
      category: "Perbedaan",
      title: "Dulu menerima, sekarang tidak",
      explanation: "Riwayat berbeda dari status saat ini.",
      evidence: [{ label: "Status saat ini", value: "Tidak menerima", origin: "reported" }],
      certainty: "OBSERVED_DIFFERENCE",
      recommended_action: "Minta penjelasan.",
      rule_version: "1.0.0",
      checked_at: "2026-12-08T00:00:00Z",
    },
  ],
  recommendations: [{ id: "make_report", priority: 5, title: "Buat ringkasan", detail: "Unduh.", source_ids: [] }],
  completeness: { ready_for_report: true, missing_information: [], optional_information: [] },
  warnings: [],
  rule_version: "1.0.0",
  disclaimer: "Bukan keputusan resmi.",
};

const draft = {
  document_type: "ringkasan",
  reference: "BD-20261208-ABCDEF",
  sections: [{ heading: "Ringkasan kondisi", body: "Isi awal" }],
};

const calls: { url: string; body: any }[] = [];

let failAnalyze = false;

function respond(url: string): Response {
  if (failAnalyze && url.endsWith("/api/v1/analyze")) return Response.json({ detail: "Server sibuk." }, { status: 500 });
  if (url.endsWith("/api/v1/analyze")) return Response.json(result);
  if (url.endsWith("/reports/draft")) return Response.json(draft);
  if (url.endsWith("/reports/pdf")) return new Response("%PDF-1.4");
  if (url.endsWith("/sources")) return Response.json([]);
  return Response.json({ status: "ok", ai: false, storage: false });
}

function renderApp(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <CaseProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </CaseProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  calls.length = 0;
  failAnalyze = false;
  sessionStorage.clear();
  localStorage.clear();
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  window.scrollTo = () => {};
  URL.createObjectURL = () => "blob:test";
  URL.revokeObjectURL = () => {};
  HTMLAnchorElement.prototype.click = () => {};
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body as string) : undefined });
    return respond(url);
  });
});
afterEach(cleanup);

const next = () => userEvent.click(screen.getByRole("button", { name: "Lanjut" }));

describe("form payload", () => {
  it("keeps unknown income distinct from zero", () => {
    expect(toPayload(emptyValues).income_monthly).toBeNull();
    expect(toPayload({ ...demoValues, income_monthly: "0" }).income_monthly).toBe(0);
    expect(toPayload({ ...demoValues, income_monthly: "1.200.000" }).income_monthly).toBe(1200000);
  });
});

const click = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));

async function toReview() {
  await click("Coba dengan data simulasi");
  for (const n of [2, 3, 4]) {
    await next();
    await screen.findByText(`Langkah ${n} dari 4`);
  }
  await next();
  await screen.findByText("Tinjau jawaban");
}

describe("main flow", () => {
  it("blocks the next step until required fields are valid", async () => {
    renderApp("/periksa");
    await next();
    expect(await screen.findByText("Pilih provinsi.")).toBeTruthy();
    expect(screen.getByText("Jumlah anggota keluarga wajib diisi.")).toBeTruthy();
    expect(screen.getByText("Langkah 1 dari 4")).toBeTruthy();
  });

  it("chooses a province from the searchable sheet and counts members with buttons", async () => {
    renderApp("/periksa");
    await click(/Provinsi/);
    await userEvent.type(screen.getByLabelText("Cari provinsi"), "bali");
    await click("Bali");
    expect(screen.getByRole("button", { name: /Provinsi Bali/ })).toBeTruthy();
    await click("Tambah jumlah anggota keluarga");
    await click("Tambah jumlah anggota keluarga");
    expect((screen.getByLabelText("Jumlah anggota keluarga") as HTMLInputElement).value).toBe("2");
  });

  it("goes from simulation data through review to findings and a downloaded document", async () => {
    renderApp("/mulai");
    await toReview();
    expect(screen.getByText("Rp1.200.000")).toBeTruthy();
    expect(calls.some((c) => c.url.endsWith("/analyze"))).toBe(false); // nothing sent before confirming
    await click("Periksa sekarang");

    expect(await screen.findByRole("heading", { name: "Dulu menerima, sekarang tidak" })).toBeTruthy();
    const sent = calls.find((c) => c.url.endsWith("/analyze"))!.body;
    expect(sent).toMatchObject({ household_size: 4, income_monthly: 1200000, desil: null, official_check: "no" });

    await userEvent.click(screen.getByRole("link", { name: "Buat Laporan" }));
    await click(/Ringkasan pemeriksaan/);
    expect(await screen.findByRole("article", { name: "Pratinjau laporan" })).toBeTruthy();
    await click("Ubah isi");
    await userEvent.type(screen.getByLabelText("Ringkasan kondisi"), " disunting");
    await click("Unduh PDF");

    expect(await screen.findByText("belum dikirim")).toBeTruthy();
    expect(calls.at(-1)!.body.sections[0].body).toBe("Isi awal disunting");
  });

  it("keeps the answers and explains when the server fails", async () => {
    failAnalyze = true;
    renderApp("/mulai");
    await toReview();
    await click("Periksa sekarang");
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", expect.stringContaining("Server sibuk."));
    expect(screen.getByText("Rp1.200.000")).toBeTruthy();
  });

  it("asks before discarding answers", async () => {
    sessionStorage.setItem("bantudata:draft", JSON.stringify({ values: demoValues }));
    renderApp("/mulai");
    await click("Mulai dari awal");
    expect(screen.getByRole("dialog", { name: "Hapus isian sebelumnya?" })).toBeTruthy();
    await click("Batal");
    expect(sessionStorage.getItem("bantudata:draft")).toContain("Sukacontoh");
  });

  it("confirms a copy only after the clipboard accepted it", async () => {
    const user = userEvent.setup();
    renderApp("/panduan");
    await user.click(screen.getByRole("button", { name: "Salin daftar dokumen" }));
    expect(await screen.findByText("Daftar dokumen disalin.")).toBeTruthy();
    expect(await navigator.clipboard.readText()).toContain("KTP dan Kartu Keluarga");
  });

  it("shows a helpful empty state without a check", () => {
    renderApp("/hasil");
    expect(screen.getByRole("heading", { name: "Belum ada pemeriksaan" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Menu bawah" })).toBeTruthy();
  });
});
