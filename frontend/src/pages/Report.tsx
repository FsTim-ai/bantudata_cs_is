import { useMutation } from "@tanstack/react-query";
import { CircleCheck, CircleDashed, Download, FileSignature, FileText, Share2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Confirm, useToast } from "../components/overlay";
import { Accordion, Dots, EmptyCase, Notice, Page, Skeleton, StatusBadge } from "../components/ui";
import { api } from "../lib/api";
import { useCase } from "../lib/case";
import { toPayload } from "../lib/form";
import type { DocumentType, ReportDraft } from "../lib/types";

const TYPES = [
  ["ringkasan", "Ringkasan pemeriksaan", "Temuan, dokumen yang disarankan, dan pertanyaan untuk petugas.", FileText],
  ["surat_permohonan", "Surat permohonan", "Draf surat meminta pemeriksaan data, Anda yang tanda tangani.", FileSignature],
] as const;

// Letter parts the PDF prints without a heading (backend/app/reports/pdf.py).
const UNTITLED = ["Tujuan surat", "Pembuka", "Penutup"];

// Mirrors the labels in backend/app/engine/completeness.py.
const CHECKLIST = [
  "Riwayat bantuan sebelumnya",
  "Status bantuan saat ini",
  "Sumber informasi status",
  "Ringkasan kondisi ekonomi (penghasilan atau status pekerjaan)",
  "Perubahan kondisi keluarga",
  "Ketersediaan dokumen pendukung",
  "Angka desil dari pengecekan resmi",
  "Perkiraan pengeluaran pokok",
];

function download(file: File) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Report() {
  const { values, result } = useCase();
  const toast = useToast();
  const [draft, setDraft] = useState<ReportDraft | null>(null);
  const [view, setView] = useState<"preview" | "edit">("preview");
  const [confirmShare, setConfirmShare] = useState(false);

  const pdf = useMutation({
    mutationFn: async (current: ReportDraft) => {
      const file = new File([await api.pdf(current)], `bantudata-${current.reference}.pdf`, { type: "application/pdf" });
      download(file);
      return file;
    },
    onSuccess: () => toast("PDF diunduh ke perangkat Anda."),
  });
  const create = useMutation({
    mutationFn: (type: DocumentType) => api.draft(toPayload(values), type),
    onSuccess: (next) => {
      pdf.reset();
      setDraft(next);
      setView("preview");
    },
  });

  if (!result) return <EmptyCase title="Laporan pemeriksaan" />;

  const gaps = [...result.completeness.missing_information, ...result.completeness.optional_information];
  const file = pdf.data;
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });

  const share = async () => {
    try {
      await navigator.share({ files: [file!], title: "Laporan BantuData" });
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast("Tidak bisa membagikan. Kirim berkas yang sudah diunduh.", false);
    }
  };

  const edit = (index: number, body: string) => {
    pdf.reset(); // the downloaded file no longer matches the draft
    setDraft((d) => d && { ...d, sections: d.sections.map((s, i) => (i === index ? { ...s, body } : s)) });
  };

  return (
    <Page title="Laporan pemeriksaan" intro="Pilih jenisnya, lihat pratinjau, ubah bila perlu, lalu unduh.">
      <div className="card divide-y divide-line !py-1">
        <Accordion title={`Temuan dalam laporan (${result.findings.length})`}>
          <ul className="space-y-3">
            {result.findings.map((f) => (
              <li key={f.code}>
                <StatusBadge certainty={f.certainty} />
                <p className="mt-1 font-bold">{f.title}</p>
              </li>
            ))}
          </ul>
          <Link to="/hasil" className="mt-2 inline-flex min-h-11 items-center font-bold">
            Lihat hasil lengkap
          </Link>
        </Accordion>
        <Accordion title={`Kelengkapan data (${CHECKLIST.length - gaps.length} dari ${CHECKLIST.length})`}>
          <ul className="space-y-2">
            {CHECKLIST.map((item) => {
              const missing = gaps.includes(item);
              const Icon = missing ? CircleDashed : CircleCheck;
              return (
                <li key={item} className="flex gap-2">
                  <Icon aria-hidden="true" size={19} className={`mt-0.5 shrink-0 ${missing ? "text-muted" : "text-ok"}`} />
                  <span>
                    {item}
                    <span className="block text-xs text-muted">{missing ? "Belum diisi" : "Sudah diisi"}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Accordion>
      </div>

      <fieldset>
        <legend className="mb-2 font-extrabold">Jenis dokumen</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {TYPES.map(([type, title, text, Icon]) => (
            <button
              key={type}
              type="button"
              aria-pressed={draft?.document_type === type}
              className="flex cursor-pointer gap-3 rounded-card border-2 border-line bg-surface p-4 text-left transition hover:border-primary active:scale-[0.98] aria-pressed:border-brand aria-pressed:bg-brand-soft"
              disabled={create.isPending}
              onClick={() => draft?.document_type !== type && create.mutate(type)}
            >
              <Icon aria-hidden="true" size={26} className="shrink-0 text-brand" />
              <span>
                <span className="block font-bold">{title}</span>
                <span className="block text-sm text-muted">{text}</span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      {create.isPending && <Skeleton rows={3} />}
      {create.isError && <Notice tone="error">{create.error.message}</Notice>}

      {draft && !create.isPending && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            pdf.mutate(draft);
          }}
        >
          <p className="text-sm">
            <strong>Status:</strong>{" "}
            {file ? "PDF sudah diunduh, belum dikirim ke mana pun" : "Draf, belum diunduh"}
            <span className="block text-muted">Referensi {draft.reference}</span>
          </p>
          <div className="grid grid-cols-2 gap-1 rounded-control bg-line/70 p-1">
            {(["preview", "edit"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                className="min-h-11 cursor-pointer rounded-[0.65rem] text-sm font-bold text-muted transition aria-pressed:bg-surface aria-pressed:text-brand aria-pressed:shadow-sm"
                onClick={() => setView(v)}
              >
                {v === "preview" ? "Pratinjau" : "Ubah isi"}
              </button>
            ))}
          </div>

          {view === "preview" ? (
            <article aria-label="Pratinjau laporan" className="animate-rise rounded-lg border border-line bg-surface p-5 text-sm shadow-soft">
              <p className="border-b border-line pb-2 text-xs text-muted">Dokumen buatan mandiri. Bukan dokumen resmi pemerintah.</p>
              {draft.sections.map((s) => (
                <section key={s.heading} className="mt-4">
                  <h2
                    className={
                      draft.document_type === "surat_permohonan" && UNTITLED.includes(s.heading) ? "sr-only" : "!text-sm"
                    }
                  >
                    {s.heading}
                  </h2>
                  <p className="mt-1 whitespace-pre-line">{s.body}</p>
                </section>
              ))}
            </article>
          ) : (
            <div className="card animate-rise space-y-4">
              <p className="text-sm text-muted">
                Ganti bagian dalam [kurung siku], atau tulis tangan setelah dicetak. Jangan mengetik NIK atau nomor KK.
              </p>
              {draft.sections.map((section, i) => (
                <div key={`${draft.document_type}-${section.heading}`}>
                  <label htmlFor={`bagian-${i}`} className="mb-1 block text-sm font-bold">
                    {section.heading}
                  </label>
                  <textarea
                    id={`bagian-${i}`}
                    className="input"
                    maxLength={5000}
                    rows={Math.min(10, section.body.split("\n").length + 2)}
                    value={section.body}
                    onChange={(e) => edit(i, e.target.value)}
                  />
                </div>
              ))}
            </div>
          )}

          {pdf.isError && <Notice tone="error">{pdf.error.message}</Notice>}
          {file && (
            <Notice tone="ok">
              PDF sudah ada di perangkat Anda. Dokumen ini <strong>belum dikirim</strong> ke instansi mana pun.
            </Notice>
          )}
          <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 lg:bottom-3">
            <button type="submit" className="btn-primary w-full shadow-lg" disabled={pdf.isPending}>
              {pdf.isPending ? (
                <>
                  Menyiapkan <Dots />
                </>
              ) : (
                <>
                  <Download aria-hidden="true" size={19} />
                  Unduh PDF
                </>
              )}
            </button>
          </div>
          {canShare && (
            <button type="button" className="btn-secondary w-full" onClick={() => setConfirmShare(true)}>
              <Share2 aria-hidden="true" size={19} />
              Bagikan
            </button>
          )}
        </form>
      )}

      <Confirm
        open={confirmShare}
        title="Bagikan laporan?"
        message="Laporan berisi informasi keluarga Anda. Kirim hanya kepada orang atau petugas yang Anda percaya."
        confirmLabel="Lanjut bagikan"
        onConfirm={() => void share()}
        onClose={() => setConfirmShare(false)}
      />
    </Page>
  );
}
