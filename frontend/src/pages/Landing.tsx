import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Clock,
  FileText,
  MessageCircle,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router";
import { FamilyScene, Mascot } from "../components/illustrations";
import { useCase } from "../lib/case";

const STEPS = [
  ["Jawab pertanyaan", "Tentang keluarga dan bantuan. Boleh “tidak tahu”."],
  ["Lihat temuan", "Apa yang perlu ditanyakan, dan mengapa."],
  ["Unduh laporan", "Ringkasan atau draf surat dalam PDF."],
  ["Bawa ke petugas", "Desa/kelurahan, Dinas Sosial, atau kanal resmi."],
];

const HELPS = [
  [SearchCheck, "Memahami apa yang berubah", "Setiap temuan menunjukkan jawaban yang menjadi dasarnya."],
  [FileText, "Menyiapkan berkas", "Surat yang sopan, bisa Anda ubah sebelum diunduh."],
  [ShieldCheck, "Menjaga data Anda", "Tanpa akun, tanpa NIK, dan tidak disimpan tanpa izin."],
] as const;

const LINKS = [
  ["/panduan", BookOpen, "Panduan klarifikasi"],
  ["/bantuan", CircleHelp, "Pertanyaan umum"],
  ["/asisten", MessageCircle, "Tanya Asisten BantuData"],
] as const;

export default function Landing() {
  const { result } = useCase();
  useEffect(() => {
    document.title = "BantuData | Pendamping periksa data bansos";
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 pb-4 lg:pt-12">
      <section className="grid gap-4 lg:grid-cols-2 lg:items-center lg:gap-10">
        <FamilyScene className="mx-auto w-full max-w-sm lg:order-2 lg:max-w-lg" />
        <div>
          <h1 className="text-[1.75rem] sm:text-4xl">Halo, mari pahami status bantuan Anda.</h1>
          <p className="mt-3 text-muted">
            BantuData menemani Anda mencatat kondisi keluarga, melihat hal yang perlu diklarifikasi, dan menyiapkan
            laporan untuk jalur resmi.
          </p>
          <div className="mt-5 grid gap-2 sm:flex">
            <Link className="btn-primary !min-h-14 !text-base" to="/mulai">
              Mulai Pemeriksaan
              <ArrowRight aria-hidden="true" size={20} />
            </Link>
            {result && (
              <Link className="btn-secondary !min-h-14" to="/hasil">
                Lihat hasil terakhir
              </Link>
            )}
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-sm text-muted sm:justify-start">
            <Clock aria-hidden="true" size={16} />
            Beberapa menit saja, tanpa daftar akun
          </p>
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="langkah">
          <h2 id="langkah">Empat langkah ringan</h2>
          <ol className="mt-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="relative flex gap-4 pb-5 last:pb-0">
                {i < STEPS.length - 1 && (
                  <span aria-hidden="true" className="absolute top-9 bottom-1 left-[1.05rem] w-0.5 rounded bg-primary/30" />
                )}
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-extrabold text-brand"
                >
                  {i + 1}
                </span>
                <div>
                  <h3>{title}</h3>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="manfaat">
          <h2 id="manfaat">Bagaimana BantuData membantu Anda?</h2>
          <ul className="card mt-4 divide-y divide-line !py-1">
            {HELPS.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-3 py-4">
                <Icon aria-hidden="true" size={24} className="mt-0.5 shrink-0 text-brand" />
                <div>
                  <h3>{title}</h3>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-label="Informasi lain" className="mt-8 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-soft">
        {LINKS.map(([to, Icon, label]) => (
          <Link key={to} to={to} className="row">
            <Icon aria-hidden="true" size={22} className="shrink-0 text-brand" />
            <span className="flex-1 font-bold">{label}</span>
            <ChevronRight aria-hidden="true" size={20} className="text-muted" />
          </Link>
        ))}
      </section>

      <aside className="mt-6 flex items-center gap-3 rounded-card bg-brand-soft p-4">
        <Mascot className="size-14 shrink-0" />
        <p className="text-sm">
          <strong>BantuData bukan aplikasi resmi pemerintah.</strong> Kami tidak terhubung ke DTSEN, tidak menentukan
          kelayakan, dan tidak menjamin bantuan.
        </p>
      </aside>
    </div>
  );
}
