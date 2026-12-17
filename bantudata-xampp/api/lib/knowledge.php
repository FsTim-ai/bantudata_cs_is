<?php
declare(strict_types=1);

const DEFAULT_ANSWER = 'Saya belum punya informasi terverifikasi untuk menjawab pertanyaan itu. Coba tanyakan tentang cara cek '
    . 'status, perubahan bantuan, pemutakhiran data, dokumen, atau surat permohonan. Untuk kepastian, hubungi '
    . 'desa/kelurahan atau Dinas Sosial setempat.';

function knowledge_entries(): array
{
    static $entries = null;
    if ($entries !== null) {
        return $entries;
    }
    $entries = [
        [
            'id' => 'status_berubah',
            'keywords' => ['dulu', 'berubah', 'tidak lagi', 'berhenti', 'dicoret', 'hilang', 'tidak cair', 'tidak dapat', 'pkh', 'sembako', 'bpnt'],
            'answer' => "Perubahan status belum tentu berarti data Anda salah. Langkah yang disarankan:\n"
                . "1. Cek status di cekbansos.kemensos.go.id atau aplikasi Cek Bansos, lalu catat tanggal dan hasilnya.\n"
                . "2. Tanyakan alasan perubahan ke desa/kelurahan atau Dinas Sosial.\n"
                . "3. Jika kondisi keluarga tidak sesuai dengan data, minta pemutakhiran dan siapkan data pendukung.\n"
                . 'Pengajuan tidak menjamin bantuan akan diberikan kembali.',
            'source_ids' => ['cekbansos', 'infopublik-pengaduan'],
        ],
        [
            'id' => 'dtks_dtsen',
            'keywords' => ['dtks', 'dtsen', 'perbedaan', 'data tunggal', 'inpres'],
            'answer' => 'DTSEN (Data Tunggal Sosial dan Ekonomi Nasional) dibentuk berdasarkan Inpres Nomor 4 Tahun 2025 '
                . 'untuk menyatukan data sosial dan ekonomi. DTKS adalah basis data Kementerian Sosial yang dipakai '
                . 'sebelumnya. Situs Cek Bansos menyatakan sumber datanya kini DTSEN. Rincian teknis perbedaan '
                . 'keduanya belum saya verifikasi, jadi tanyakan ke Dinas Sosial bila memengaruhi kasus Anda.',
            'source_ids' => ['inpres-4-2025', 'cekbansos'],
        ],
        [
            'id' => 'minta_pemeriksaan',
            'keywords' => ['pemeriksaan data', 'pemutakhiran', 'memperbarui', 'perbarui', 'sanggah', 'usul', 'ajukan', 'keberatan', 'klarifikasi'],
            'answer' => 'Anda bisa meminta pemeriksaan atau pemutakhiran data melalui desa/kelurahan, Dinas Sosial, atau '
                . 'aplikasi Cek Bansos. Pusat layanan 021-171 juga disebut menerima usul dan sanggah. Di sebagian '
                . 'wilayah uji coba tersedia Portal Perlinsos. Sanggah yang dikabulkan tidak otomatis berarti bantuan '
                . 'disalurkan.',
            'source_ids' => ['cekbansos', 'infopublik-pengaduan', 'perlinsos-faq'],
        ],
        [
            'id' => 'dokumen',
            'keywords' => ['dokumen', 'berkas', 'persyaratan', 'syarat', 'siapkan', 'bawa'],
            'answer' => 'Yang umumnya berguna: KTP dan Kartu Keluarga, foto kondisi rumah, informasi aset dan anggota '
                . 'keluarga, serta bukti pernah menerima bantuan bila ada. Persyaratan pasti bergantung pada kanal dan '
                . 'program, jadi tanyakan dulu ke petugas.',
            'source_ids' => ['infopublik-pengaduan'],
        ],
        [
            'id' => 'surat',
            'keywords' => ['surat', 'permohonan', 'membuat', 'contoh', 'laporan', 'pdf'],
            'answer' => "Selesaikan pemeriksaan mandiri, lalu pilih 'Buat dokumen'. Pilih draf surat permohonan, ubah isinya "
                . 'sesuai keadaan Anda, unduh PDF, tulis nama dan tanda tangan, lalu serahkan sendiri. BantuData tidak '
                . 'mengirim apa pun ke pemerintah.',
            'source_ids' => [],
        ],
        [
            'id' => 'cek_status',
            'keywords' => ['cek', 'mengecek', 'status', 'desil', 'nik'],
            'answer' => 'Buka cekbansos.kemensos.go.id, isi NIK dan kode huruf, lalu pilih cari data. Masukkan NIK hanya di '
                . 'kanal resmi. Situs tersebut menyebut desil 1-4 dapat diusulkan untuk PKH dan Program Sembako; '
                . "'dapat diusulkan' bukan berarti pasti menerima.",
            'source_ids' => ['cekbansos'],
        ],
        [
            'id' => 'pengaduan',
            'keywords' => ['lapor', 'pengaduan', 'mengadu', 'pungli', 'bayar', 'diminta uang', 'telepon', 'hotline'],
            'answer' => 'Untuk bansos, pusat layanan 021-171 disebut beroperasi 24 jam. LAPOR! (lapor.go.id) adalah kanal '
                . 'pengaduan umum. Waspadai siapa pun yang meminta uang atau menjanjikan kelulusan bansos.',
            'source_ids' => ['infopublik-pengaduan', 'lapor'],
        ],
    ];
    return $entries;
}

function retrieve_entries(string $question, int $limit = 3): array
{
    $text = mb_strtolower($question);
    $scored = [];
    foreach (knowledge_entries() as $entry) {
        $score = 0;
        foreach ($entry['keywords'] as $keyword) {
            if (str_contains($text, $keyword)) {
                $score += count(explode(' ', $keyword)) + (mb_strlen($keyword) > 4 ? 1 : 0);
            }
        }
        $scored[] = [$score, $entry];
    }
    usort($scored, static fn($a, $b) => $b[0] <=> $a[0]);
    $picked = [];
    foreach (array_slice($scored, 0, $limit) as [$score, $entry]) {
        if ($score > 0) {
            $picked[] = $entry;
        }
    }
    return $picked;
}
