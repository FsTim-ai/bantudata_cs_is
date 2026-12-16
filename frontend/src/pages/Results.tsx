import { useMutation, useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronRight, CircleDashed, FileText, Pencil } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useToast } from "../components/overlay";
import { Accordion, CERTAINTY, EmptyCase, Notice, Page, StatusBadge, TONE, type Tone } from "../components/ui";
import { api } from "../lib/api";
import { savedCases, storeSavedCases, useCase } from "../lib/case";
import { toPayload } from "../lib/form";
import type { Finding } from "../lib/types";

const HEADLINE: Record<Tone, [string, string]> = {
  clarify: ["Perlu klarifikasi", "Ada hal yang sebaiknya Anda tanyakan melalui jalur resmi."],
  incomplete: ["Informasi belum lengkap", "Lengkapi atau konfirmasi dulu sebelum menyimpulkan."],
  clear: [
    "Tidak ditemukan ketidaksesuaian dari informasi yang dimasukkan",
    "Ini bukan konfirmasi bahwa data pemerintah sudah benar.",
  ],
};

export function overallTone(findings: Finding[]): Tone {
  const tones = findings.map((f) => CERTAINTY[f.certainty].tone);
  return tones.includes("clarify") ? "clarify" : tones.includes("incomplete") ? "incomplete" : "clear";
}

function SaveCase() {
  const { values } = useCase();
  const toast = useToast();
  const [consent, setConsent] = useState(false);
  const health = useQuery({ queryKey: ["health"], queryFn: api.health });
  const save = useMutation({
    mutationFn: () => api.saveCase(toPayload(values)),
    onSuccess: (created) => {
      storeSavedCases([created, ...savedCases()]);
      toast("Pemeriksaan tersimpan.");
    },
  });

  if (!health.data?.storage) return null;
  if (save.data) {
    return (
      <Notice tone="ok">
        Tersimpan dengan referensi <strong>{save.data.case_reference}</strong>, terhapus otomatis pada{" "}
        {new Date(save.data.expires_at).toLocaleDateString("id-ID", { dateStyle: "long" })}.{" "}
        <Link to="/riwayat">Kelola di Riwayat</Link>
      </Notice>
    );
  }
  return (
    <div className="card !py-1">
      <Accordion title="Simpan pemeriksaan ini (tidak wajib)">
        <p className="text-muted">
          Jawaban akan disimpan di server untuk waktu terbatas. Kunci pembukanya hanya ada di peramban ini. Jangan simpan
          jika memakai perangkat bersama.
        </p>
        <label className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          Saya setuju jawaban saya disimpan.
        </label>
        <button type="button" className="btn-secondary mt-2 w-full" disabled={!consent || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? "Menyimpan…" : "Simpan"}
        </button>
        {save.isError && (
          <div className="mt-3">
            <Notice tone="error">{save.error.message}</Notice>
          </div>
        )}
      </Accordion>
    </div>
  );
}

export default function Results() {
  const { result, simulation } = useCase();
  if (!result) return <EmptyCase title="Hasil pemeriksaan" />;
  const { findings, recommendations, completeness, warnings, disclaimer } = result;
  const tone = overallTone(findings);
  const { icon: Icon, soft, text } = TONE[tone];
  const [headline, explanation] = HEADLINE[tone];
  const gaps = [...completeness.missing_information, ...completeness.optional_information];

  return (
    <Page title="Hasil pemeriksaan">
      {simulation && <Notice tone="check">Mode simulasi: hasil untuk “Keluarga Demo A” yang fiktif.</Notice>}

      <section aria-label="Ringkasan hasil" className={`rounded-card p-5 ${soft}`}>
        <span className={`grid size-12 animate-stamp place-items-center rounded-full bg-surface ${text}`}>
          <Icon aria-hidden="true" size={26} />
        </span>
        <p className="mt-3 text-xl leading-snug font-extrabold">{headline}</p>
        <p className="mt-1 text-sm">{explanation}</p>
      </section>

      {warnings.length > 0 && (
        <Notice tone="check">
          <ul className="space-y-1">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Notice>
      )}

      <section aria-labelledby="temuan">
        <h2 id="temuan">
          {tone === "clear" ? "Catatan pemeriksaan" : `${findings.length} hal yang perlu diperhatikan`}
        </h2>
        <ul className="mt-3 space-y-3">
          {findings.map((f, i) => (
            <li
              key={f.code}
              className={`animate-rise card border-l-[6px] ${TONE[CERTAINTY[f.certainty].tone].edge}`}
              style={{ animationDelay: `${0.1 + i * 0.08}s` }}
            >
              <StatusBadge certainty={f.certainty} />
              <h3 className="mt-2 text-[1.05rem]">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.explanation}</p>
              <p className="mt-2 text-sm">
                <strong>Langkah:</strong> {f.recommended_action}
              </p>
              <Link to={`/hasil/${f.code}`} className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold no-underline">
                Lihat Detail Temuan<span className="sr-only">: {f.title}</span>
                <ChevronRight aria-hidden="true" size={17} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-2">
        <Link className="btn-primary" to="/laporan">
          <FileText aria-hidden="true" size={19} />
          Buat Laporan
        </Link>
        <Link className="btn-secondary" to="/panduan">
          <BookOpen aria-hidden="true" size={19} />
          Periksa Panduan Resmi
        </Link>
        <Link className="btn-quiet" to="/periksa">
          <Pencil aria-hidden="true" size={18} />
          Ubah jawaban
        </Link>
      </div>

      <div className="card divide-y divide-line !py-1">
        <Accordion title="Rekomendasi langkah berikutnya" open>
          <ol className="list-decimal space-y-3 pl-5">
            {recommendations.map((r) => (
              <li key={r.id}>
                <strong>{r.title}</strong>
                <p className="text-muted">{r.detail}</p>
              </li>
            ))}
          </ol>
        </Accordion>
        {gaps.length > 0 && (
          <Accordion title={`Informasi yang belum lengkap (${gaps.length})`}>
            <ul className="space-y-2">
              {gaps.map((g) => (
                <li key={g} className="flex gap-2">
                  <CircleDashed aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-muted" />
                  {g}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted">Laporan tetap bisa dibuat. Bagian ini ditandai belum diketahui.</p>
          </Accordion>
        )}
      </div>

      <SaveCase />
      <p className="text-xs text-muted">{disclaimer}</p>
    </Page>
  );
}
