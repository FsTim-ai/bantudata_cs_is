import { ChevronRight, History, Info, MessageCircle, ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import { FAQ, FaqList } from "../components/Faq";
import { Mascot } from "../components/illustrations";
import { Accordion, Page } from "../components/ui";

const MENU = [
  ["/riwayat", History, "Riwayat pemeriksaan", "Buka atau hapus yang Anda simpan"],
  ["/privasi", ShieldCheck, "Privasi dan data Anda", "Apa yang diproses dan disimpan"],
  ["/tentang", Info, "Tentang BantuData", "Tujuan, batasan, dan disclaimer"],
] as const;

export default function Help() {
  return (
    <Page title="Bantuan">
      <Link to="/asisten" className="flex items-center gap-3 rounded-card bg-brand p-4 text-white no-underline transition hover:bg-brand-dark active:scale-[0.99]">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white">
          <Mascot className="size-12" />
        </span>
        <span className="flex-1">
          <span className="flex items-center gap-2 font-extrabold">
            <MessageCircle aria-hidden="true" size={19} />
            Tanya asisten
          </span>
          <span className="block text-sm">Cek status, dokumen, atau cara klarifikasi.</span>
        </span>
        <ChevronRight aria-hidden="true" size={22} />
      </Link>

      <nav aria-label="Informasi" className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-soft">
        {MENU.map(([to, Icon, title, text]) => (
          <Link key={to} to={to} className="row">
            <Icon aria-hidden="true" size={22} className="shrink-0 text-brand" />
            <span className="flex-1">
              <span className="block font-bold">{title}</span>
              <span className="block text-sm text-muted">{text}</span>
            </span>
            <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
          </Link>
        ))}
      </nav>

      <div className="card !py-1">
        <Accordion title="Cara menggunakan BantuData">
          <ol className="list-decimal space-y-2 pl-5">
            <li>Buka menu Periksa, lalu jawab empat langkah pertanyaan.</li>
            <li>Tinjau jawaban, kemudian tekan “Periksa sekarang”.</li>
            <li>Baca temuan dan dasarnya.</li>
            <li>Buka menu Laporan untuk mengunduh PDF.</li>
            <li>Ikuti menu Panduan untuk bertanya ke petugas.</li>
          </ol>
        </Accordion>
      </div>

      <section aria-labelledby="faq">
        <h2 id="faq" className="mb-3">
          Pertanyaan umum
        </h2>
        <FaqList items={FAQ} />
      </section>
    </Page>
  );
}
