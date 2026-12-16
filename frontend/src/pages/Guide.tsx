import { useQuery } from "@tanstack/react-query";
import { Copy, ExternalLink, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useCopy } from "../components/overlay";
import { Accordion, Notice, Page, Skeleton } from "../components/ui";
import { api } from "../lib/api";

const date = (value: string) => new Date(value).toLocaleDateString("id-ID", { dateStyle: "long" });

const STEPS = [
  [
    "Periksa status lewat kanal resmi",
    "Buka cekbansos.kemensos.go.id atau aplikasi Cek Bansos. Isi NIK hanya di kanal resmi. Catat tanggal dan hasilnya.",
  ],
  ["Siapkan informasi dan dokumen", "Pakai daftar di bawah. Persyaratan pasti bergantung pada program dan prosedur setempat."],
  ["Hubungi desa atau kelurahan", "Sampaikan kondisi yang sebenarnya dan tanyakan cara memperbarui data."],
  [
    "Tanyakan ke Dinas Sosial",
    "Minta penjelasan mekanisme klarifikasi atau sanggah. Pusat layanan 021-171 juga disebut menerima usul dan sanggah.",
  ],
  ["Simpan bukti dan ikuti arahan", "Catat tanggal, nama petugas, dan tindak lanjut yang dijanjikan."],
];

const DOCUMENTS = [
  "KTP dan Kartu Keluarga",
  "Foto kondisi rumah",
  "Informasi aset dan anggota keluarga",
  "Bukti pernah menerima bantuan (bila ada)",
  "Laporan atau surat dari BantuData (bila perlu)",
];

const QUESTIONS = [
  "Bagaimana status keluarga kami dalam data yang digunakan saat ini?",
  "Jika bantuan berhenti, apa alasannya?",
  "Data apa yang perlu diperbarui, dan apa persyaratannya?",
  "Bagaimana cara memantau tindak lanjut, dan berapa perkiraan waktunya?",
];

const OFFICIAL = [
  ["Cek Bansos", "https://cekbansos.kemensos.go.id/"],
  ["Kementerian Sosial", "https://kemensos.go.id/"],
  ["LAPOR! (pengaduan umum)", "https://www.lapor.go.id/"],
];

export default function Guide() {
  const copy = useCopy();
  const sources = useQuery({ queryKey: ["sources"], queryFn: api.sources });
  const [ready, setReady] = useState<string[]>([]);

  return (
    <Page title="Panduan klarifikasi" intro="Prosedur bisa berbeda antarprogram dan antardaerah, serta bisa berubah.">
      <Notice tone="check">
        Ini <strong>panduan dari BantuData</strong>, bukan instruksi resmi pemerintah. Jangan berikan OTP, PIN, kata
        sandi, atau uang kepada siapa pun yang menjanjikan bantuan.
      </Notice>

      <section aria-labelledby="alur" className="card">
        <h2 id="alur">Lima langkah</h2>
        <ol className="mt-1 divide-y divide-line">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <Accordion
                open={i === 0}
                title={
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-sm text-brand">
                      {i + 1}
                    </span>
                    {title}
                  </span>
                }
              >
                <p className="pl-11 text-muted">{text}</p>
              </Accordion>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="dokumen" className="card">
        <h2 id="dokumen">Checklist dokumen</h2>
        <p className="text-sm text-muted">
          {ready.length} dari {DOCUMENTS.length} siap. Centang hanya untuk catatan Anda.
        </p>
        <ul className="mt-2">
          {DOCUMENTS.map((item) => (
            <li key={item}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1 has-checked:text-muted has-checked:line-through">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-brand"
                  checked={ready.includes(item)}
                  onChange={(e) => setReady((r) => (e.target.checked ? [...r, item] : r.filter((x) => x !== item)))}
                />
                {item}
              </label>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn-secondary mt-2 w-full"
          onClick={() => copy(DOCUMENTS.map((d) => `- ${d}`).join("\n"), "Daftar dokumen disalin.")}
        >
          <Copy aria-hidden="true" size={18} />
          Salin daftar dokumen
        </button>
      </section>

      <section aria-labelledby="tanya" className="card">
        <h2 id="tanya">Yang perlu ditanyakan</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          {QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
        <button
          type="button"
          className="btn-secondary mt-3 w-full"
          onClick={() => copy(QUESTIONS.map((q) => `- ${q}`).join("\n"), "Daftar pertanyaan disalin.")}
        >
          <Copy aria-hidden="true" size={18} />
          Salin pertanyaan
        </button>
      </section>

      <section aria-labelledby="resmi" className="card">
        <h2 id="resmi">Situs resmi pemerintah</h2>
        <p className="text-sm text-muted">Terbuka di tab baru, di luar BantuData.</p>
        <div className="mt-3 grid gap-2">
          {OFFICIAL.map(([label, url]) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="btn-secondary !justify-between">
              {label}
              <ExternalLink aria-hidden="true" size={18} />
            </a>
          ))}
        </div>
      </section>

      <section className="card !py-1">
        <Accordion title="Sumber panduan dan tanggal pemeriksaan">
          {sources.isPending && <Skeleton />}
          {sources.isError && (
            <Notice tone="error">
              Daftar sumber tidak dapat dimuat.{" "}
              <button type="button" className="min-h-11 cursor-pointer font-bold underline" onClick={() => sources.refetch()}>
                Coba lagi
              </button>
            </Notice>
          )}
          <ul className="divide-y divide-line">
            {sources.data?.map((s) => (
              <li key={s.id} className="py-3 text-sm">
                <a href={s.url} target="_blank" rel="noreferrer" className="font-bold">
                  {s.title}
                </a>
                <p className="text-muted">
                  {s.publisher}. {s.publication_date && `Terbit ${date(s.publication_date)}. `}Diperiksa{" "}
                  {date(s.last_verified_at)}.
                </p>
                <p>{s.note}</p>
              </li>
            ))}
          </ul>
        </Accordion>
      </section>

      <Link className="btn-quiet w-full" to="/asisten">
        <MessageCircle aria-hidden="true" size={19} />
        Masih bingung? Tanya asisten
      </Link>
    </Page>
  );
}
