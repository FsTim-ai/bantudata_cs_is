import { CircleDashed, ListChecks, MessageSquareText, SearchCheck } from "lucide-react";
import { Link, useParams } from "react-router";
import { Accordion, CERTAINTY, EmptyCase, Page, StatusBadge } from "../components/ui";
import { useCase } from "../lib/case";

function Block({ icon: Icon, title, tag, children }: { icon: typeof SearchCheck; title: string; tag: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <div className="flex items-start gap-3">
        <Icon aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-brand" />
        <div>
          <h2 className="!text-base">{title}</h2>
          <p className="text-xs text-muted">{tag}</p>
        </div>
      </div>
      <div className="mt-3 text-[0.95rem]">{children}</div>
    </section>
  );
}

export default function FindingDetail() {
  const { code } = useParams();
  const { result } = useCase();
  const finding = result?.findings.find((f) => f.code === code);
  if (!result || !finding) return <EmptyCase title="Detail temuan" />;

  const reported = finding.evidence.filter((e) => e.origin === "reported");
  const unknown = [
    ...finding.evidence.filter((e) => e.origin === "unknown").map((e) => e.label),
    ...result.completeness.missing_information,
  ];

  return (
    <Page title={finding.title} intro={finding.category} back={{ to: "/hasil", label: "Hasil pemeriksaan" }}>
      <StatusBadge certainty={finding.certainty} />

      <Block icon={MessageSquareText} title="Yang Anda sampaikan" tag="Fakta dari isian Anda, belum diverifikasi">
        {reported.length === 0 ? (
          <p className="text-muted">Tidak ada isian khusus yang memicu temuan ini.</p>
        ) : (
          <dl className="divide-y divide-line">
            {reported.map((e) => (
              <div key={e.label} className="py-2">
                <dt className="text-sm text-muted">{e.label}</dt>
                <dd className="font-bold">{e.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Block>

      <Block icon={SearchCheck} title="Yang mungkin perlu diluruskan" tag="Hasil aturan BantuData, masih berupa dugaan">
        <p>{finding.explanation}</p>
      </Block>

      <Block icon={CircleDashed} title="Yang belum diketahui" tag="Belum ada informasinya">
        {unknown.length === 0 ? (
          <p className="text-muted">Informasi pokok sudah terisi. Status resmi tetap perlu dikonfirmasi petugas.</p>
        ) : (
          <ul className="list-disc pl-5">
            {[...new Set(unknown)].map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        )}
      </Block>

      <Block icon={ListChecks} title="Langkah selanjutnya" tag="Saran dari BantuData">
        <p>{finding.recommended_action}</p>
      </Block>

      <div className="card divide-y divide-line !py-1">
        <Accordion title="Seberapa pasti temuan ini?">
          <p>{CERTAINTY[finding.certainty].meaning}</p>
        </Accordion>
        <Accordion title="Tentang aturan pemeriksaan">
          <p className="text-muted">
            Aturan {finding.rule_id}, versi {finding.rule_version}. Diperiksa{" "}
            {new Date(finding.checked_at).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}. Aturan ini
            dibuat BantuData untuk membantu Anda bertanya, bukan aturan resmi pemerintah.
          </p>
        </Accordion>
      </div>

      <div className="grid gap-2">
        <Link className="btn-primary" to="/laporan">
          Buat Laporan
        </Link>
        <Link className="btn-secondary" to="/panduan">
          Periksa Panduan Resmi
        </Link>
      </div>
    </Page>
  );
}
