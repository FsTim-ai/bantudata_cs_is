<?php
declare(strict_types=1);

const RULE_VERSION = '1.0.0';
const DISCLAIMER = 'Hasil ini adalah pemeriksaan mandiri berdasarkan keterangan Anda. BantuData bukan layanan resmi '
    . 'pemerintah, tidak mengakses DTSEN, dan tidak menentukan kelayakan bantuan.';

function ev(string $label, string $value): array
{
    return ['label' => $label, 'value' => $value, 'origin' => $value === 'Belum diketahui' ? 'unknown' : 'reported'];
}

function economic_evidence(array $c): array
{
    $items = [];
    if (in_array($c['employment_status'], ['menganggur', 'informal', 'tidak_tetap'], true)) {
        $items[] = ev('Status pekerjaan', LBL_EMPLOYMENT[$c['employment_status']]);
    }
    if (in_array($c['housing_condition'], ['rusak_ringan', 'rusak_berat'], true)) {
        $items[] = ev('Kondisi tempat tinggal', LBL_HOUSING[$c['housing_condition']]);
    }
    if ($c['income_monthly'] !== null && $c['expenses_monthly'] !== null && $c['expenses_monthly'] > $c['income_monthly']) {
        $items[] = ev('Penghasilan bulanan', rupiah($c['income_monthly']));
        $items[] = ev('Pengeluaran pokok bulanan', rupiah($c['expenses_monthly']));
    }
    if ($c['economic_notes'] !== null && $c['economic_notes'] !== '') {
        $items[] = ev('Catatan Anda', $c['economic_notes']);
    }
    return $items;
}

function rule_definitions(): array
{
    static $rules = null;
    if ($rules !== null) {
        return $rules;
    }
    $rules = [
        [
            'id' => 'R01', 'code' => 'ASSISTANCE_STATUS_CHANGE',
            'category' => 'Perbedaan riwayat dan status bantuan',
            'title' => 'Dulu menerima, sekarang tidak',
            'certainty' => 'OBSERVED_DIFFERENCE',
            'applies' => static fn(array $c) => $c['previously_received'] === 'yes' && $c['current_status'] === 'not_receiving',
            'evidence' => static fn(array $c) => [
                ev('Pernah menerima', assistance_names($c['assistance_types'])),
                ev('Terakhir menerima', $c['last_received_period'] ?? 'Belum diketahui'),
                ev('Status saat ini', LBL_CURRENT_STATUS[$c['current_status']]),
            ],
            'explanation' => 'Riwayat bantuan yang Anda sampaikan berbeda dari status saat ini. Perbedaan ini belum '
                . 'menunjukkan adanya kesalahan data; penyebabnya perlu ditanyakan.',
            'action' => 'Minta penjelasan status dan alasan perubahannya melalui desa/kelurahan atau Dinas Sosial.',
        ],
        [
            'id' => 'R02', 'code' => 'FAMILY_DATA_REVIEW',
            'category' => 'Informasi keluarga mungkin belum diperbarui',
            'title' => 'Anggota keluarga berubah',
            'certainty' => 'NEEDS_CLARIFICATION',
            'applies' => static fn(array $c) => $c['family_members_changed'] === 'yes',
            'evidence' => static fn(array $c) => [
                ev('Perubahan anggota keluarga', LBL_ANSWER[$c['family_members_changed']]),
                ev('Jumlah anggota saat ini', $c['household_size'] . ' orang'),
            ],
            'explanation' => 'Anda menyebut susunan keluarga berubah. Data yang tercatat mungkin belum mencerminkan perubahan itu.',
            'action' => 'Tanyakan prosedur pemutakhiran data keluarga kepada desa/kelurahan.',
        ],
        [
            'id' => 'R03', 'code' => 'EMPLOYMENT_INCOME_UPDATE',
            'category' => 'Informasi keluarga mungkin belum diperbarui',
            'title' => 'Pekerjaan atau penghasilan berubah',
            'certainty' => 'NEEDS_CLARIFICATION',
            'applies' => static fn(array $c) => $c['job_or_income_changed'] === 'yes',
            'evidence' => static fn(array $c) => [
                ev('Perubahan pekerjaan atau penghasilan', LBL_ANSWER[$c['job_or_income_changed']]),
                ev('Status pekerjaan saat ini', LBL_EMPLOYMENT[$c['employment_status']]),
                ev('Penghasilan bulanan saat ini', rupiah($c['income_monthly'])),
            ],
            'explanation' => 'Anda menyebut pekerjaan atau penghasilan berubah. Kondisi terbaru mungkin perlu disampaikan.',
            'action' => 'Sampaikan kondisi terbaru saat meminta pemutakhiran data.',
        ],
        [
            'id' => 'R04', 'code' => 'ADMIN_DATA_CLARIFICATION',
            'category' => 'Informasi administrasi perlu diklarifikasi',
            'title' => 'Data kependudukan perlu diperiksa',
            'certainty' => 'NEEDS_CLARIFICATION',
            'applies' => static fn(array $c) => $c['admin_data_issue'] === 'yes',
            'evidence' => static fn(array $c) => [
                ev('Data identitas atau kependudukan perlu diperiksa', LBL_ANSWER[$c['admin_data_issue']]),
            ],
            'explanation' => 'Anda menilai ada informasi identitas atau kependudukan yang perlu diperiksa.',
            'action' => 'Cocokkan KTP dan Kartu Keluarga, lalu minta petunjuk ke Dinas Kependudukan dan Pencatatan Sipil '
                . 'atau desa/kelurahan.',
        ],
        [
            'id' => 'R05', 'code' => 'OFFICIAL_STATUS_UNCONFIRMED',
            'category' => 'Status perlu dikonfirmasi',
            'title' => 'Status resmi belum terkonfirmasi',
            'certainty' => 'INSUFFICIENT_EVIDENCE',
            'applies' => static fn(array $c) => $c['official_check'] !== 'yes',
            'evidence' => static fn(array $c) => [
                ev('Sudah mengecek lewat kanal resmi', LBL_ANSWER[$c['official_check']]),
                ev('Sumber informasi status', LBL_STATUS_SOURCE[$c['status_source']]),
            ],
            'explanation' => 'Status terkini belum dikonfirmasi melalui sumber resmi.',
            'action' => 'Lakukan pengecekan di situs atau aplikasi Cek Bansos, atau tanyakan ke desa/kelurahan.',
        ],
        [
            'id' => 'R06', 'code' => 'CURRENT_STATUS_UNKNOWN',
            'category' => 'Informasi belum cukup',
            'title' => 'Status bantuan saat ini belum diketahui',
            'certainty' => 'INSUFFICIENT_EVIDENCE',
            'applies' => static fn(array $c) => $c['current_status'] === 'unknown',
            'evidence' => static fn(array $c) => [ev('Status saat ini', LBL_CURRENT_STATUS[$c['current_status']])],
            'explanation' => 'Tanpa mengetahui status saat ini, belum bisa disimpulkan apakah ada perubahan.',
            'action' => 'Cari tahu status saat ini sebelum mengajukan keberatan.',
        ],
        [
            'id' => 'R07', 'code' => 'HISTORY_UNKNOWN',
            'category' => 'Informasi belum cukup',
            'title' => 'Riwayat bantuan belum diketahui',
            'certainty' => 'INSUFFICIENT_EVIDENCE',
            'applies' => static fn(array $c) => $c['previously_received'] === 'unknown',
            'evidence' => static fn(array $c) => [ev('Pernah menerima bantuan', LBL_ANSWER[$c['previously_received']])],
            'explanation' => 'Riwayat bantuan belum diketahui, sehingga tidak bisa dibandingkan dengan status sekarang.',
            'action' => 'Tanyakan kepada anggota keluarga atau desa/kelurahan tentang riwayat bantuan.',
        ],
        [
            'id' => 'R08', 'code' => 'ECONOMIC_CONDITION_TO_REPORT',
            'category' => 'Kondisi ekonomi untuk disampaikan',
            'title' => 'Sampaikan kondisi ekonomi Anda',
            'certainty' => 'NEEDS_CLARIFICATION',
            'applies' => static fn(array $c) => economic_evidence($c) !== [],
            'evidence' => static fn(array $c) => economic_evidence($c),
            'explanation' => 'Ada kondisi yang sebaiknya Anda sampaikan saat meminta pemeriksaan. Ini bukan penilaian '
                . 'bahwa Anda berhak atau tidak berhak atas bantuan.',
            'action' => 'Siapkan keterangan atau foto yang menggambarkan kondisi tersebut.',
        ],
        [
            'id' => 'R09', 'code' => 'DESIL_UNCONFIRMED',
            'category' => 'Status perlu dikonfirmasi',
            'title' => 'Angka desil belum terkonfirmasi',
            'certainty' => 'NEEDS_CLARIFICATION',
            'applies' => static fn(array $c) => $c['desil'] !== null && $c['desil_source'] !== 'pengecekan_resmi',
            'evidence' => static fn(array $c) => [
                ev('Desil', $c['desil'] . ' (' . LBL_DESIL_SOURCE[$c['desil_source']] . ')'),
            ],
            'explanation' => 'Angka desil yang Anda isi bukan dari pengecekan resmi, jadi jangan dijadikan dasar kesimpulan.',
            'action' => 'Periksa desil keluarga melalui Cek Bansos atau tanyakan ke desa/kelurahan.',
        ],
    ];
    return $rules;
}

function make_finding(string $ruleId, string $code, string $category, string $title, string $certainty,
    string $explanation, string $action, array $evidence, string $now): array
{
    return [
        'rule_id' => $ruleId,
        'code' => $code,
        'category' => $category,
        'title' => $title,
        'explanation' => $explanation,
        'evidence' => $evidence,
        'certainty' => $certainty,
        'recommended_action' => $action,
        'rule_version' => RULE_VERSION,
        'checked_at' => $now,
    ];
}

function detect_issues(array $c): array
{
    $now = iso_now();
    $findings = [];
    foreach (rule_definitions() as $r) {
        if ($r['applies']($c)) {
            $findings[] = make_finding(
                $r['id'], $r['code'], $r['category'], $r['title'], $r['certainty'],
                $r['explanation'], $r['action'], $r['evidence']($c), $now
            );
        }
    }
    if ($findings === []) {
        $findings[] = make_finding(
            'R00', 'NO_ISSUE_IDENTIFIED', 'Tidak ada indikator', 'Tidak ada hal yang terdeteksi', 'NO_ISSUE_IDENTIFIED',
            'Tidak ada aturan yang terpicu. Ini tidak berarti data pemerintah pasti benar, '
            . 'karena pemeriksaan ini terbatas pada jawaban Anda.',
            'Pastikan jawaban sudah lengkap dan cek status melalui kanal resmi.',
            [], $now
        );
    }
    return $findings;
}

function check_completeness(array $c): array
{
    $required = [
        [$c['previously_received'] === 'unknown', 'Riwayat bantuan sebelumnya'],
        [$c['current_status'] === 'unknown', 'Status bantuan saat ini'],
        [$c['status_source'] === 'unknown', 'Sumber informasi status'],
        [
            $c['income_monthly'] === null && $c['employment_status'] === 'unknown',
            'Ringkasan kondisi ekonomi (penghasilan atau status pekerjaan)',
        ],
    ];
    $optional = [
        [
            $c['family_members_changed'] === 'unknown' || $c['job_or_income_changed'] === 'unknown',
            'Perubahan kondisi keluarga',
        ],
        [$c['has_supporting_documents'] === 'unknown', 'Ketersediaan dokumen pendukung'],
        [$c['desil'] === null, 'Angka desil dari pengecekan resmi'],
        [$c['expenses_monthly'] === null, 'Perkiraan pengeluaran pokok'],
    ];
    $pick = static fn(array $pairs) => array_values(array_map(
        static fn($pair) => $pair[1],
        array_filter($pairs, static fn($pair) => $pair[0])
    ));
    $missing = $pick($required);
    return [
        'ready_for_report' => $missing === [],
        'missing_information' => $missing,
        'optional_information' => $pick($optional),
    ];
}

function collect_warnings(array $c): array
{
    $warnings = [];
    if ($c['income_monthly'] === null) {
        $warnings[] = 'Penghasilan bulanan belum diisi, sehingga dicatat sebagai belum diketahui (bukan nol).';
    }
    if ($c['official_check'] === 'yes' && in_array($c['status_source'], ['kabar_tidak_resmi', 'lainnya', 'unknown'], true)) {
        $warnings[] = 'Anda menyatakan sudah mengecek secara resmi, tetapi sumber informasinya belum jelas. '
            . 'Periksa kembali jawaban tersebut.';
    }
    if ($c['previously_received'] === 'no' && ($c['assistance_types'] !== [] || $c['last_received_period'] !== null)) {
        $warnings[] = 'Anda menjawab belum pernah menerima bantuan, tetapi mengisi rincian bantuan.';
    }
    if ($c['previously_received'] === 'no' && $c['current_status'] === 'receiving') {
        $warnings[] = "Jawaban 'belum pernah menerima' bertentangan dengan 'masih menerima'.";
    }
    if ($c['desil'] !== null && $c['desil_source'] === 'unknown') {
        $warnings[] = 'Asal angka desil belum diisi, sehingga diperlakukan sebagai belum terkonfirmasi.';
    }
    return $warnings;
}

function recommendation_catalog(): array
{
    static $catalog = null;
    if ($catalog !== null) {
        return $catalog;
    }
    $catalog = [
        'check' => [
            'id' => 'check_official_status', 'priority' => 1,
            'title' => 'Cek status melalui kanal resmi',
            'detail' => 'Buka cekbansos.kemensos.go.id atau aplikasi Cek Bansos. Masukkan NIK hanya di kanal resmi, '
                . 'jangan di BantuData. Catat tanggal dan hasilnya.',
            'source_ids' => ['cekbansos'],
        ],
        'clarify' => [
            'id' => 'clarify_status', 'priority' => 2,
            'title' => 'Minta penjelasan tentang perubahan status',
            'detail' => 'Datangi desa/kelurahan atau Dinas Sosial dan tanyakan status serta alasannya. Pusat layanan '
                . '021-171 juga disebut menerima usul dan sanggah.',
            'source_ids' => ['cekbansos', 'infopublik-pengaduan'],
        ],
        'update' => [
            'id' => 'ask_data_update', 'priority' => 3,
            'title' => 'Tanyakan prosedur pemutakhiran data',
            'detail' => 'Data dapat diperbarui lewat desa/kelurahan, Dinas Sosial, atau aplikasi Cek Bansos dengan '
                . 'menyampaikan kondisi yang sebenarnya.',
            'source_ids' => ['cekbansos'],
        ],
        'documents' => [
            'id' => 'review_documents', 'priority' => 3,
            'title' => 'Periksa dokumen kependudukan',
            'detail' => 'Cocokkan KTP dan Kartu Keluarga dengan kondisi sebenarnya sebelum bertanya kepada petugas.',
            'source_ids' => [],
        ],
        'gather' => [
            'id' => 'gather_information', 'priority' => 4,
            'title' => 'Lengkapi informasi yang masih kosong',
            'detail' => 'Cukup cari informasi yang relevan: riwayat bantuan, status terkini, dan sumbernya.',
            'source_ids' => [],
        ],
        'report' => [
            'id' => 'make_report', 'priority' => 5,
            'title' => 'Buat ringkasan atau surat permohonan',
            'detail' => 'Tinjau dan ubah isinya, unduh, lalu bawa saat bertanya kepada petugas.',
            'source_ids' => [],
        ],
    ];
    return $catalog;
}

function recommend_next_steps(array $c, array $findings): array
{
    $byCode = [
        'OFFICIAL_STATUS_UNCONFIRMED' => ['check'],
        'ASSISTANCE_STATUS_CHANGE' => ['clarify'],
        'FAMILY_DATA_REVIEW' => ['update'],
        'EMPLOYMENT_INCOME_UPDATE' => ['update'],
        'ECONOMIC_CONDITION_TO_REPORT' => ['update'],
        'ADMIN_DATA_CLARIFICATION' => ['documents'],
        'CURRENT_STATUS_UNKNOWN' => ['check', 'gather'],
        'HISTORY_UNKNOWN' => ['gather'],
        'DESIL_UNCONFIRMED' => ['check'],
        'NO_ISSUE_IDENTIFIED' => ['check'],
    ];
    $catalog = recommendation_catalog();
    $picked = [];
    foreach ($findings as $finding) {
        foreach ($byCode[$finding['code']] ?? [] as $key) {
            $picked[$catalog[$key]['id']] = $catalog[$key];
        }
    }
    $picked[$catalog['report']['id']] = $catalog['report'];
    $list = array_values($picked);
    usort($list, static fn($a, $b) => $a['priority'] <=> $b['priority']);
    return $list;
}

function analyze(array $c): array
{
    $findings = detect_issues($c);
    return [
        'findings' => $findings,
        'recommendations' => recommend_next_steps($c, $findings),
        'completeness' => check_completeness($c),
        'warnings' => collect_warnings($c),
        'rule_version' => RULE_VERSION,
        'disclaimer' => DISCLAIMER,
    ];
}
