<?php
declare(strict_types=1);

const SOURCES_VERIFIED_ON = '2026-12-08';

function all_sources(): array
{
    static $sources = null;
    if ($sources !== null) {
        return $sources;
    }
    $list = [
        [
            'id' => 'cekbansos',
            'title' => 'Cek Bansos: pencarian data penerima manfaat',
            'publisher' => 'Kementerian Sosial RI',
            'url' => 'https://cekbansos.kemensos.go.id/',
            'publication_date' => null,
            'note' => 'Pengecekan memakai NIK dan kode huruf, bersumber dari DTSEN. Halaman menyebut data desil '
                . 'dapat diperbarui lewat desa/kelurahan, dinas sosial, atau aplikasi Cek Bansos.',
        ],
        [
            'id' => 'inpres-4-2025',
            'title' => 'Instruksi Presiden Nomor 4 Tahun 2025 tentang Data Tunggal Sosial dan Ekonomi Nasional',
            'publisher' => 'JDIH BPK',
            'url' => 'https://peraturan.bpk.go.id/Details/314649/inpres-no-4-tahun-2025',
            'publication_date' => '2025-02-05',
            'note' => 'Dasar pembentukan DTSEN. Berstatus berlaku saat diperiksa.',
        ],
        [
            'id' => 'infopublik-pengaduan',
            'title' => 'Kemensos Buka Pengaduan Publik untuk Perbaikan Data Penerima Bansos',
            'publisher' => 'InfoPublik',
            'url' => 'https://infopublik.id/kategori/nasional-sosial-budaya/948382/'
                . 'kemensos-buka-pengaduan-publik-untuk-perbaikan-data-penerima-bansos',
            'publication_date' => '2025-11-25',
            'note' => 'Menyebut aplikasi Cek Bansos dan pusat layanan 021-171 (24 jam) untuk usul dan sanggah, '
                . 'dengan data pendukung seperti foto kondisi rumah, aset, dan informasi keluarga.',
        ],
        [
            'id' => 'perlinsos-faq',
            'title' => 'Pertanyaan yang Sering Diajukan, Portal Perlinsos',
            'publisher' => 'Kementerian Sosial RI',
            'url' => 'https://perlinsos.kemensos.go.id/faq',
            'publication_date' => null,
            'note' => 'Portal uji coba di wilayah terbatas untuk PKH dan Program Sembako. Menegaskan sanggah yang '
                . 'dikabulkan tidak otomatis berarti bantuan disalurkan.',
        ],
        [
            'id' => 'lapor',
            'title' => 'LAPOR!: Layanan Aspirasi dan Pengaduan Online Rakyat',
            'publisher' => 'Pemerintah RI',
            'url' => 'https://www.lapor.go.id/',
            'publication_date' => null,
            'note' => 'Kanal pengaduan umum ke instansi pemerintah, tidak khusus bansos.',
        ],
    ];
    $sources = [];
    foreach ($list as $source) {
        $source['last_verified_at'] = SOURCES_VERIFIED_ON;
        $sources[$source['id']] = $source;
    }
    return $sources;
}

function get_sources(array $ids): array
{
    $all = all_sources();
    $found = [];
    foreach ($ids as $id) {
        if (isset($all[$id])) {
            $found[] = $all[$id];
        }
    }
    return $found;
}
