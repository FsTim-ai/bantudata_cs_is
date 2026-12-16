import { EyeOff, FlaskConical, MonitorSmartphone, Scale } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Mascot } from "../components/illustrations";
import { Confirm, useToast } from "../components/overlay";
import { Page } from "../components/ui";
import { useCase } from "../lib/case";
import { demoValues } from "../lib/form";

const PROMISES = [
  [EyeOff, "Tidak perlu NIK atau nomor KK", "Mohon jangan dituliskan di mana pun."],
  [MonitorSmartphone, "Sementara di tab ini", "Isian hilang saat tab ditutup. Server tidak menyimpannya tanpa izin."],
  [Scale, "Bukan keputusan resmi", "Hasilnya membantu Anda bertanya, bukan menentukan hak atas bantuan."],
] as const;

export default function Start() {
  const navigate = useNavigate();
  const toast = useToast();
  const { values, result, update, reset } = useCase();
  const hasDraft = values.province !== "" || result !== null;
  const [pending, setPending] = useState<"new" | "demo" | "clear" | null>(null);

  const run = (action: "new" | "demo" | "clear") => {
    reset();
    if (action === "demo") update({ values: demoValues, simulation: true });
    if (action === "clear") toast("Isian di tab ini sudah dihapus.");
    else navigate("/periksa");
  };
  // Never throw away answers without asking.
  const ask = (action: "new" | "demo") => (hasDraft ? setPending(action) : run(action));

  return (
    <Page title="Pemeriksaan data" intro="Seperti mengobrol: empat langkah, satu topik tiap layar.">
      <div className="card">
        <div className="flex items-center gap-3">
          <Mascot className="size-16 shrink-0" />
          <p className="font-bold">Sebelum mulai, tiga hal penting:</p>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {PROMISES.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-3 py-3">
              <Icon aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-brand" />
              <div>
                <h2 className="!text-base">{title}</h2>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <Link to="/privasi" className="inline-flex min-h-11 items-center text-sm font-bold">
          Baca kebijakan privasi
        </Link>
      </div>

      <div className="grid gap-2">
        {hasDraft && (
          <button type="button" className="btn-primary" onClick={() => navigate(result ? "/hasil" : "/periksa")}>
            {result ? "Lihat hasil terakhir" : "Lanjutkan isian"}
          </button>
        )}
        <button type="button" className={hasDraft ? "btn-secondary" : "btn-primary"} onClick={() => ask("new")}>
          {hasDraft ? "Mulai dari awal" : "Isi formulir"}
        </button>
        <button type="button" className="btn-quiet" onClick={() => ask("demo")}>
          <FlaskConical aria-hidden="true" size={19} />
          Coba dengan data simulasi
        </button>
        {hasDraft && (
          <button type="button" className="btn-quiet !text-danger-ink" onClick={() => setPending("clear")}>
            Hapus isian di perangkat ini
          </button>
        )}
      </div>

      <Confirm
        open={pending !== null}
        title="Hapus isian sebelumnya?"
        message="Jawaban dan hasil pemeriksaan di tab ini akan hilang. Kasus yang sudah disimpan di Riwayat tidak terpengaruh."
        confirmLabel="Ya, hapus isian"
        danger
        onConfirm={() => pending && run(pending)}
        onClose={() => setPending(null)}
      />
    </Page>
  );
}
