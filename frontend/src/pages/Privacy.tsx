import { Mascot } from "../components/illustrations";
import { Accordion, Notice, Page } from "../components/ui";

const SECTIONS: [string, string[]][] = [
  [
    "Data apa yang diproses?",
    [
      "Wilayah, jumlah keluarga, kondisi ekonomi, dan riwayat bantuan yang Anda isi sendiri.",
      "NIK, nomor KK, foto KTP, dan unggahan dokumen tidak diminta. Angka 16 digit ditolak.",
      "Tujuannya hanya menjalankan pemeriksaan dan menyusun dokumen yang Anda minta.",
    ],
  ],
  [
    "Disimpan di mana dan berapa lama?",
    [
      "Tanpa persetujuan, jawaban hanya diproses sesaat di server dan tidak disimpan ke database.",
      "Isian sementara ada di tab peramban (sessionStorage) dan hilang saat tab ditutup.",
      "Jika Anda memilih menyimpan, data tersimpan paling lama 30 hari (atau sesuai pengaturan pengelola), lalu dihapus.",
      "Kunci akses kasus disimpan di peramban ini. Siapa pun yang memakai peramban ini dapat membuka kasus tersebut.",
    ],
  ],
  [
    "Apa hak Anda?",
    [
      "Menghapus kasus tersimpan kapan saja lewat halaman Riwayat. Penghapusan bersifat permanen.",
      "Tidak menjawab pertanyaan opsional.",
      "Pemrosesan data pribadi mengacu pada UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, berdasarkan persetujuan Anda.",
    ],
  ],
  [
    "Apakah dibagikan ke pihak lain?",
    [
      "Jika asisten AI diaktifkan, hanya teks pertanyaan yang dikirim ke Google Gemini. Jawaban formulir tidak dikirim.",
      "Data tidak dijual dan tidak dipakai BantuData untuk melatih model. Ketentuan penyedia AI berlaku untuk teks pertanyaan.",
      "Tidak ada pelacak iklan atau analitik pihak ketiga.",
    ],
  ],
];

export default function Privacy() {
  return (
    <Page title="Privasi dan data Anda" intro="Singkatnya: sesedikit mungkin, dan tidak disimpan tanpa izin." back={{ to: "/bantuan", label: "Bantuan" }}>
      <div className="card divide-y divide-line !py-1">
        {SECTIONS.map(([title, items], i) => (
          <Accordion key={title} title={title} open={i === 0}>
            <ul className="list-disc space-y-2 pl-5">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Accordion>
        ))}
      </div>
    </Page>
  );
}

export function About() {
  return (
    <Page title="Tentang BantuData" back={{ to: "/bantuan", label: "Bantuan" }}>
      <div className="card flex items-center gap-4">
        <Mascot className="size-20 shrink-0" />
        <p>
          BantuData menemani warga memahami perubahan status bantuan sosial dan menyiapkan pertanyaan serta berkas untuk
          jalur resmi.
        </p>
      </div>
      <Notice tone="check">
        <strong>Disclaimer.</strong> BantuData bukan layanan resmi pemerintah dan bukan pengganti DTSEN, DTKS, atau Cek
        Bansos. Tidak menentukan kelayakan, tidak menjamin bantuan, dan tidak dapat mengubah data pemerintah. Temuan
        didasarkan pada jawaban Anda dan belum diverifikasi.
      </Notice>
      <div className="card">
        <h2>Menghubungi pengelola</h2>
        <p className="mt-1 text-muted">
          Kanal kontak pengelola belum tersedia pada versi ini. Untuk urusan bantuan sosial, hubungi desa/kelurahan atau
          Dinas Sosial setempat.
        </p>
      </div>
    </Page>
  );
}
