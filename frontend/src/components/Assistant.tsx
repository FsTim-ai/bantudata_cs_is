import { useMutation, useQuery } from "@tanstack/react-query";
import { Copy, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api";
import type { ChatResponse } from "../lib/types";
import { Mascot } from "./illustrations";
import { useCopy } from "./overlay";
import { Dots, Notice, Page } from "./ui";

const PROMPTS = [
  "Bagaimana cara mengecek status bantuan?",
  "Apa yang harus dilakukan jika status berubah?",
  "Dokumen apa yang perlu disiapkan?",
  "Bagaimana cara mengajukan klarifikasi?",
];

function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Mascot className="size-9 shrink-0" />
      <div className="min-w-0 rounded-card rounded-tl-sm border border-line bg-surface px-4 py-3 shadow-soft">{children}</div>
    </div>
  );
}

export default function Assistant() {
  const copy = useCopy();
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<{ question: string; reply: ChatResponse }[]>([]);
  const latest = useRef<HTMLDivElement>(null);
  const health = useQuery({ queryKey: ["health"], queryFn: api.health });
  const ask = useMutation({
    mutationFn: api.chat,
    onSuccess: (reply, asked) => {
      setHistory((h) => [...h, { question: asked, reply }]);
      setQuestion("");
    },
  });
  const send = (text: string) => {
    if (text.trim().length >= 3 && !ask.isPending) ask.mutate(text.trim());
  };

  // Start reading a new answer from its question, not from its last line.
  useEffect(() => {
    latest.current?.scrollIntoView?.({ block: "start" });
  }, [history.length]);

  return (
    <Page
      title="Asisten BantuData"
      back={{ to: "/bantuan", label: "Bantuan" }}
      intro={
        health.data?.ai
          ? "Pertanyaan Anda dikirim ke layanan AI Google Gemini. Jangan tulis data pribadi."
          : "Mode panduan: jawaban diambil dari materi yang sudah disiapkan, bukan AI."
      }
    >
      <Bubble>
        Halo! Saya bantu menjelaskan langkah mengurus data bantuan. Saya tidak bisa melihat sistem pemerintah dan tidak bisa
        menjanjikan bantuan disetujui.
      </Bubble>

      <div role="log" aria-live="polite" className="space-y-4">
        {history.map((turn, i) => (
          <div key={i} ref={i === history.length - 1 ? latest : undefined} className="animate-rise space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-card rounded-tr-sm bg-brand px-4 py-2.5 text-white">{turn.question}</p>
            <Bubble>
              {turn.reply.notices.map((n) => (
                <p key={n} className="mb-2 text-sm font-bold text-warn-ink">
                  {n}
                </p>
              ))}
              <p className="whitespace-pre-line">{turn.reply.answer}</p>
              {turn.reply.sources.length > 0 && (
                <ul className="mt-2 text-sm">
                  {turn.reply.sources.map((s) => (
                    <li key={s.id}>
                      Sumber:{" "}
                      <a href={s.url} target="_blank" rel="noreferrer">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-muted">
                {turn.reply.mode === "ai" ? "Disusun AI, bisa keliru. Periksa sumbernya." : "Dari panduan bawaan."}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                <button type="button" className="btn-quiet !min-h-11 !px-3 text-sm" onClick={() => copy(turn.reply.answer, "Jawaban disalin.")}>
                  <Copy aria-hidden="true" size={16} />
                  Salin
                </button>
                <Link className="btn-quiet !min-h-11 !px-3 text-sm" to={/surat/i.test(turn.question) ? "/laporan" : "/panduan"}>
                  {/surat/i.test(turn.question) ? "Buat surat" : "Buka panduan"}
                </Link>
              </div>
            </Bubble>
          </div>
        ))}
        {ask.isPending && (
          <Bubble>
            <span className="sr-only">Mencari jawaban</span>
            <span className="text-brand">
              <Dots />
            </span>
          </Bubble>
        )}
      </div>
      {ask.isError && <Notice tone="error">{ask.error.message}</Notice>}

      <div
        role="group"
        aria-label="Pertanyaan cepat"
        className={history.length ? "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 *:shrink-0" : "flex flex-wrap gap-2"}
      >
        {PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="min-h-11 cursor-pointer rounded-control border border-line bg-surface px-3 py-2 text-left text-sm font-semibold text-brand transition hover:bg-brand-soft active:scale-[0.97] disabled:opacity-55"
            disabled={ask.isPending}
            onClick={() => send(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>
      <form
        className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 flex gap-2 rounded-card border border-line bg-surface p-2 shadow-soft has-focus:bottom-2 lg:bottom-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
      >
        <label htmlFor="pertanyaan" className="sr-only">
          Tulis pertanyaan
        </label>
        <input
          id="pertanyaan"
          className="input !border-transparent !bg-canvas"
          maxLength={800}
          autoComplete="off"
          enterKeyHint="send"
          placeholder="Tulis pertanyaan Anda"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" aria-label="Kirim" className="btn-primary !w-12 shrink-0 !px-0" disabled={ask.isPending || question.trim().length < 3}>
          <SendHorizontal aria-hidden="true" size={20} />
        </button>
      </form>
    </Page>
  );
}
