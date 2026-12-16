import { Accordion } from "./ui";

export const FAQ: [question: string, answer: string][] = [
  ["Apakah ini aplikasi pemerintah?", "Bukan. BantuData adalah pendamping mandiri dan tidak terhubung ke sistem pemerintah."],
  [
    "Apakah BantuData bisa memastikan saya berhak menerima bantuan?",
    "Tidak. Kelayakan ditentukan oleh pihak berwenang. BantuData hanya membantu Anda menyiapkan pertanyaan dan berkas.",
  ],
  [
    "Bantuan saya berhenti. Apakah berarti data saya salah?",
    "Belum tentu. Penyebabnya perlu ditanyakan melalui kanal resmi.",
  ],
  ["Mengapa tidak diminta NIK?", "Pemeriksaan mandiri tidak memerlukannya, sehingga lebih aman bila tidak dikumpulkan."],
  [
    "Apakah surat saya otomatis terkirim?",
    "Tidak. Anda mengunduh PDF, menandatanganinya, lalu menyerahkannya sendiri.",
  ],
  [
    "Apa itu DTSEN?",
    "Data Tunggal Sosial dan Ekonomi Nasional, dibentuk berdasarkan Inpres Nomor 4 Tahun 2025. Situs Cek Bansos menyatakan datanya bersumber dari DTSEN.",
  ],
  ["Apa itu desil?", "Pengelompokan keluarga menurut tingkat kesejahteraan, dari 1 (terendah) sampai 10."],
];

export function FaqList({ items }: { items: typeof FAQ }) {
  return (
    <div className="card divide-y divide-line !py-1">
      {items.map(([question, answer]) => (
        <Accordion key={question} title={question}>
          <p className="text-muted">{answer}</p>
        </Accordion>
      ))}
    </div>
  );
}
