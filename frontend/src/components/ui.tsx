import {
  ArrowLeft,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Info,
  SearchCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link } from "react-router";
import type { Certainty } from "../lib/types";
import { Mascot } from "./illustrations";

export function Page({
  title,
  intro,
  back,
  children,
}: {
  title: string;
  intro?: ReactNode;
  back?: { to: string; label: string };
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} | BantuData`;
  }, [title]);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-4 pb-8 sm:pt-8">
      {back && (
        <Link to={back.to} className="mb-1 -ml-2 inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold no-underline">
          <ArrowLeft aria-hidden="true" size={18} />
          {back.label}
        </Link>
      )}
      <h1>{title}</h1>
      {intro && <p className="mt-2 text-muted">{intro}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </div>
  );
}

const NOTICE: Record<"info" | "check" | "error" | "ok", [string, LucideIcon, string]> = {
  info: ["bg-brand-soft", Info, "text-brand"],
  check: ["bg-warn-soft", CircleAlert, "text-warn-ink"],
  error: ["bg-danger-soft", TriangleAlert, "text-danger-ink"],
  ok: ["bg-ok-soft", CircleCheck, "text-ok-ink"],
};

export function Notice({ tone = "info", children }: { tone?: keyof typeof NOTICE; children: ReactNode }) {
  const [background, Icon, color] = NOTICE[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex animate-rise gap-3 rounded-control p-3.5 text-sm ${background}`}>
      <Icon aria-hidden="true" size={20} className={`mt-0.5 shrink-0 ${color}`} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export type Tone = "clarify" | "incomplete" | "clear";

export const TONE: Record<Tone, { icon: LucideIcon; text: string; soft: string; edge: string }> = {
  clarify: { icon: SearchCheck, text: "text-warn-ink", soft: "bg-warn-soft", edge: "border-l-warn" },
  incomplete: { icon: CircleHelp, text: "text-brand-dark", soft: "bg-brand-soft", edge: "border-l-primary" },
  // Deliberately not green: finding nothing does not confirm anything.
  clear: { icon: Info, text: "text-muted", soft: "bg-line/60", edge: "border-l-field" },
};

export const CERTAINTY: Record<Certainty, { tone: Tone; label: string; meaning: string }> = {
  OBSERVED_DIFFERENCE: {
    tone: "clarify",
    label: "Perlu klarifikasi",
    meaning: "Jawaban Anda sendiri menunjukkan perbedaan. Penyebabnya belum diketahui.",
  },
  NEEDS_CLARIFICATION: {
    tone: "clarify",
    label: "Perlu klarifikasi",
    meaning: "Ada hal yang mungkin perlu diperiksa. Ini dugaan, bukan kepastian.",
  },
  INSUFFICIENT_EVIDENCE: {
    tone: "incomplete",
    label: "Informasi belum lengkap",
    meaning: "Belum cukup informasi untuk menyimpulkan apa pun.",
  },
  OFFICIAL_INFORMATION: { tone: "clear", label: "Informasi resmi", meaning: "Berasal dari sumber resmi." },
  NO_ISSUE_IDENTIFIED: {
    tone: "clear",
    label: "Tidak ada ketidaksesuaian terdeteksi",
    meaning: "Tidak ada aturan yang terpicu. Ini tidak berarti data pemerintah pasti benar.",
  },
};

export function StatusBadge({ certainty }: { certainty: Certainty }) {
  const { tone, label } = CERTAINTY[certainty];
  const { icon: Icon, soft, text } = TONE[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${soft} ${text}`}>
      <Icon aria-hidden="true" size={15} className="shrink-0" />
      {label}
    </span>
  );
}

export function Accordion({ title, children, open }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  return (
    <details className="group" open={open}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-bold [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <ChevronDown aria-hidden="true" size={20} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-4 text-[0.95rem]">{children}</div>
    </details>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Memuat" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-control bg-line" />
      ))}
    </div>
  );
}

export function Dots() {
  return (
    <span aria-hidden="true" className="inline-flex gap-1">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2 animate-dot rounded-full bg-current" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center py-8 text-center">
      <Mascot className="size-24" mood="think" />
      <h2 className="mt-3">{title}</h2>
      <p className="mt-1 max-w-xs text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function EmptyCase({ title }: { title: string }) {
  return (
    <Page title={title}>
      <EmptyState
        title="Belum ada pemeriksaan"
        action={
          <Link className="btn-primary" to="/mulai">
            Mulai Pemeriksaan
          </Link>
        }
      >
        Jawab beberapa pertanyaan dulu. Hasil dan laporannya akan muncul di sini.
      </EmptyState>
    </Page>
  );
}
