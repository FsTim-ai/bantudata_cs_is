<?php
declare(strict_types=1);

const REPORT_TITLES = [
    'ringkasan' => 'Ringkasan Hasil Pemeriksaan Mandiri',
    'surat_permohonan' => 'Draf Surat Permohonan Pemeriksaan Data',
];
const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CERTAINTY_LABELS = [
    'OBSERVED_DIFFERENCE' => 'Ada perbedaan menurut keterangan pemohon',
    'NEEDS_CLARIFICATION' => 'Perlu diklarifikasi',
    'INSUFFICIENT_EVIDENCE' => 'Informasi belum cukup',
    'NO_ISSUE_IDENTIFIED' => 'Tidak ada indikator',
    'OFFICIAL_INFORMATION' => 'Informasi resmi',
];

function new_reference(): string
{
    $suffix = '';
    for ($i = 0; $i < 6; $i++) {
        $suffix .= REFERENCE_ALPHABET[random_int(0, strlen(REFERENCE_ALPHABET) - 1)];
    }
    return 'BD-' . date('Ymd') . '-' . $suffix;
}

function report_lines(array $pairs): string
{
    return implode("\n", array_map(static fn($p) => $p[0] . ': ' . $p[1], $pairs));
}

function report_bullets(array $items): string
{
    return implode("\n", array_map(static fn($item) => '- ' . $item, $items));
}

function report_region(array $c): string
{
    $parts = [
        $c['village'] ? 'Desa/Kelurahan ' . $c['village'] : null,
        $c['district'] ? 'Kecamatan ' . $c['district'] : null,
        $c['regency'],
        $c['province'],
    ];
    return implode(', ', array_filter($parts, static fn($p) => $p !== null && $p !== ''));
}

function family_summary(array $c): string
{
    $pairs = [
        ['Wilayah', report_region($c)],
        ['Jumlah anggota keluarga', $c['household_size'] . ' orang'],
        ['Jumlah tanggungan', $c['dependent_count'] === null ? 'Belum diketahui' : $c['dependent_count'] . ' orang'],
        ['Status tempat tinggal', LBL_RESIDENCE[$c['residence_status']]],
        ['Kondisi tempat tinggal', LBL_HOUSING[$c['housing_condition']]],
        ['Jenis pekerjaan', $c['employment_type'] ?? 'Belum diketahui'],
        ['Status pekerjaan', LBL_EMPLOYMENT[$c['employment_status']]],
        ['Perkiraan penghasilan bulanan keluarga', rupiah($c['income_monthly'])],
        ['Perkiraan pengeluaran pokok bulanan', rupiah($c['expenses_monthly'])],
    ];
    if ($c['economic_notes']) {
        $pairs[] = ['Keterangan tambahan', $c['economic_notes']];
    }
    if ($c['change_notes']) {
        $pairs[] = ['Perubahan kondisi', $c['change_notes']];
    }
    return report_lines($pairs);
}

function history_summary(array $c): string
{
    return report_lines([
        ['Pernah menerima bantuan', LBL_ANSWER[$c['previously_received']]],
        ['Jenis bantuan', $c['previously_received'] === 'no' ? 'Tidak ada' : assistance_names($c['assistance_types'])],
        ['Terakhir menerima', $c['last_received_period'] ?? 'Belum diketahui'],
    ]);
}

function status_summary(array $c): string
{
    $pairs = [
        ['Status saat ini', LBL_CURRENT_STATUS[$c['current_status']]],
        ['Sumber informasi', LBL_STATUS_SOURCE[$c['status_source']]],
        ['Sudah mengecek lewat kanal resmi', LBL_ANSWER[$c['official_check']]],
        ['Tanggal pengecekan', $c['status_checked_on'] ? format_date($c['status_checked_on']) : 'Belum diketahui'],
        ['Hasil pengecekan menurut pemohon', $c['official_check_result'] ?? 'Belum diketahui'],
    ];
    if ($c['desil'] !== null) {
        $pairs[] = ['Desil', $c['desil'] . ' (' . LBL_DESIL_SOURCE[$c['desil_source']] . ')'];
    }
    return report_lines($pairs);
}

function suggested_documents(array $c): string
{
    $available = array_map(static fn($d) => LBL_DOCUMENTS[$d], $c['documents']);
    $suggested = ['Kartu Keluarga dan KTP (dibawa, tidak perlu disalin ke dokumen ini)', 'Foto kondisi rumah'];
    if ($c['previously_received'] === 'yes') {
        $suggested[] = 'Bukti pernah menerima bantuan, bila ada';
    }
    if ($c['job_or_income_changed'] === 'yes') {
        $suggested[] = 'Keterangan perubahan pekerjaan atau penghasilan, bila ada';
    }
    $text = report_bullets($suggested) . "\nPersyaratan yang berlaku mengikuti prosedur resmi setempat.";
    if ($available !== []) {
        $text .= "\n\nSudah tersedia: " . implode(', ', $available) . '.';
    }
    return $text;
}

function officer_questions(array $c): array
{
    $questions = ['Bagaimana status keluarga kami dalam data yang digunakan saat ini?'];
    if ($c['previously_received'] === 'yes') {
        $questions[] = 'Apa alasan bantuan yang dulu diterima tidak lagi kami terima?';
    }
    return array_merge($questions, [
        'Apakah ada data keluarga kami yang perlu diperbarui atau diperbaiki?',
        'Bagaimana langkah, persyaratan, dan perkiraan waktu pemeriksaan data?',
        'Bagaimana kami dapat memantau tindak lanjut permohonan ini?',
    ]);
}

function sources_summary(array $result): string
{
    $ids = [];
    foreach ($result['recommendations'] as $r) {
        foreach ($r['source_ids'] as $id) {
            $ids[$id] = true;
        }
    }
    $lines = array_map(
        static fn($s) => $s['title'] . ' (' . $s['publisher'] . '), ' . $s['url'] . ', diperiksa ' . format_date($s['last_verified_at']),
        get_sources(array_keys($ids))
    );
    return $lines === [] ? 'Tidak ada sumber khusus untuk kasus ini.' : report_bullets($lines);
}

function summary_sections(array $c, array $result): array
{
    $blocks = [];
    foreach ($result['findings'] as $n => $f) {
        $text = ($n + 1) . '. ' . $f['title'] . ' (' . CERTAINTY_LABELS[$f['certainty']] . ")\n" . $f['explanation'];
        if ($f['evidence'] !== []) {
            $text .= "\nDasar: " . implode('; ', array_map(static fn($e) => $e['label'] . ' = ' . $e['value'], $f['evidence']));
        }
        $blocks[] = $text;
    }
    $gaps = array_merge($result['completeness']['missing_information'], $result['completeness']['optional_information']);
    return [
        ['Ringkasan kondisi keluarga (menurut pemohon)', family_summary($c)],
        ['Riwayat bantuan yang dilaporkan', history_summary($c)],
        ['Status terkini yang dilaporkan', status_summary($c)],
        ['Hal yang perlu diklarifikasi', implode("\n\n", $blocks)],
        ['Informasi yang belum tersedia', $gaps === [] ? 'Tidak ada.' : report_bullets($gaps)],
        ['Dokumen pendukung yang disarankan', suggested_documents($c)],
        ['Pertanyaan untuk petugas', report_bullets(officer_questions($c))],
        ['Langkah tindak lanjut', report_bullets(array_map(static fn($r) => $r['title'] . '. ' . $r['detail'], $result['recommendations']))],
        ['Sumber informasi', sources_summary($result)],
    ];
}

function letter_sections(array $c, array $result): array
{
    $village = $c['village'] ?: '[nama desa/kelurahan]';
    $points = [];
    foreach ($result['findings'] as $f) {
        if ($f['certainty'] !== 'NO_ISSUE_IDENTIFIED') {
            $points[] = $f['title'];
        }
    }
    return [
        [
            'Tujuan surat',
            $village . ', ' . format_date(today()) . "\n\nKepada Yth.\nKepala Desa/Lurah " . $village . "\n"
            . 'u.p. petugas yang menangani data sosial' . "\n" . 'di ' . $c['regency'] . "\n\n"
            . 'Perihal: Permohonan pemeriksaan dan pemutakhiran data sosial ekonomi keluarga',
        ],
        [
            'Pembuka',
            "Dengan hormat,\n\nSaya yang bertanda tangan di bawah ini:\nNama: [isi nama Anda]\n"
            . 'Alamat: [isi alamat], ' . report_region($c) . "\n\n"
            . 'dengan ini memohon pemeriksaan data sosial ekonomi keluarga saya.',
        ],
        ['Riwayat dan status bantuan', history_summary($c) . "\n" . status_summary($c)],
        ['Kondisi keluarga saat ini', family_summary($c)],
        ['Hal yang mohon diperiksa', $points === [] ? '- Kesesuaian data keluarga saya.' : report_bullets($points)],
        ['Pertanyaan', report_bullets(officer_questions($c))],
        [
            'Penutup',
            'Saya memahami bahwa permohonan ini tidak menjamin pemberian bantuan, dan bahwa keputusan '
            . 'berada pada pihak yang berwenang. Saya bersedia memberikan keterangan dan dokumen yang '
            . "diperlukan sesuai prosedur.\n\nAtas perhatian Bapak/Ibu, saya ucapkan terima kasih.\n\n"
            . "Hormat saya,\n\n\n\n[nama dan tanda tangan pemohon]",
        ],
    ];
}

function build_draft(array $c, string $documentType, ?string $reference = null): array
{
    $result = analyze($c);
    $pairs = $documentType === 'ringkasan' ? summary_sections($c, $result) : letter_sections($c, $result);
    return [
        'document_type' => $documentType,
        'reference' => $reference ?? new_reference(),
        'sections' => array_map(
            static fn($pair) => ['heading' => $pair[0], 'body' => mb_substr($pair[1], 0, 5000)],
            $pairs
        ),
    ];
}
