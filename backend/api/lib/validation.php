<?php
declare(strict_types=1);

const ENUMS = [
    'answer' => ['yes', 'no', 'unknown'],
    'residence' => ['milik_sendiri', 'sewa', 'menumpang', 'lainnya', 'unknown'],
    'employment' => ['tetap', 'tidak_tetap', 'informal', 'menganggur', 'lainnya', 'unknown'],
    'housing' => ['layak', 'rusak_ringan', 'rusak_berat', 'unknown'],
    'assistance' => ['pkh', 'bpnt_sembako', 'pbi_jk', 'blt', 'lainnya'],
    'current_status' => ['receiving', 'not_receiving', 'unknown'],
    'status_source' => [
        'cek_bansos_web', 'cek_bansos_app', 'desa_kelurahan', 'dinas_sosial', 'pendamping_sosial',
        'bank_atau_pos', 'kabar_tidak_resmi', 'lainnya', 'unknown',
    ],
    'desil_source' => ['pengecekan_resmi', 'perkiraan', 'unknown'],
    'document' => [
        'kartu_keluarga', 'ktp', 'foto_rumah', 'keterangan_penghasilan', 'bukti_pernah_menerima',
        'tangkapan_layar_status', 'lainnya',
    ],
    'document_type' => ['ringkasan', 'surat_permohonan'],
];

const CASE_FIELDS = [
    'province', 'regency', 'household_size', 'previously_received', 'current_status', 'official_check',
    'district', 'village', 'residence_status', 'employment_type', 'employment_status', 'income_monthly',
    'expenses_monthly', 'dependent_count', 'housing_condition', 'economic_notes', 'assistance_types',
    'last_received_period', 'status_source', 'official_check_result', 'status_checked_on',
    'family_members_changed', 'job_or_income_changed', 'admin_data_issue', 'change_notes', 'desil',
    'desil_source', 'has_supporting_documents', 'documents',
];

function add_error(array &$errors, string $field, string $message): void
{
    $errors[] = ['field' => $field, 'message' => $message];
}

function is_blank(mixed $value): bool
{
    return $value === null || (is_string($value) && trim($value) === '');
}

function v_text(mixed $value, string $field, int $max, array &$errors, bool $required = false, int $min = 0): ?string
{
    if (is_blank($value)) {
        if ($required) {
            add_error($errors, $field, 'Wajib diisi.');
        }
        return null;
    }
    if (!is_string($value)) {
        add_error($errors, $field, 'Harus berupa teks.');
        return null;
    }
    $value = trim($value);
    if (mb_strlen($value) > $max) {
        add_error($errors, $field, "Maksimal $max huruf.");
        return null;
    }
    if (mb_strlen($value) < $min) {
        add_error($errors, $field, "Minimal $min huruf.");
        return null;
    }
    if (contains_id_number($value)) {
        add_error($errors, $field, ID_NUMBER_MESSAGE);
        return null;
    }
    return $value;
}

function v_int(mixed $value, string $field, int $min, int $max, array &$errors, bool $required = false): ?int
{
    if (is_blank($value)) {
        if ($required) {
            add_error($errors, $field, 'Wajib diisi.');
        }
        return null;
    }
    if (is_float($value) && floor($value) === $value) {
        $value = (int) $value;
    }
    if (is_string($value) && preg_match('/^\d{1,12}$/', trim($value)) === 1) {
        $value = (int) trim($value);
    }
    if (!is_int($value) || $value < $min || $value > $max) {
        add_error($errors, $field, "Isi angka $min sampai $max.");
        return null;
    }
    return $value;
}

function v_enum(mixed $value, string $field, string $set, ?string $default, array &$errors): ?string
{
    if (is_blank($value)) {
        if ($default === null) {
            add_error($errors, $field, 'Pilih salah satu jawaban.');
        }
        return $default;
    }
    if (!is_string($value) || !in_array($value, ENUMS[$set], true)) {
        add_error($errors, $field, 'Pilihan tidak dikenal.');
        return $default;
    }
    return $value;
}

function v_enum_list(mixed $value, string $field, string $set, int $maxItems, array &$errors): array
{
    if ($value === null) {
        return [];
    }
    if (!is_array($value) || !array_is_list($value)) {
        add_error($errors, $field, 'Harus berupa daftar.');
        return [];
    }
    if (count($value) > $maxItems) {
        add_error($errors, $field, "Maksimal $maxItems pilihan.");
        return [];
    }
    $clean = [];
    foreach ($value as $item) {
        if (!is_string($item) || !in_array($item, ENUMS[$set], true)) {
            add_error($errors, $field, 'Pilihan tidak dikenal.');
            return [];
        }
        $clean[$item] = true;
    }
    return array_keys($clean);
}

function valid_ymd(string $value): bool
{
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) !== 1) {
        return false;
    }
    return checkdate((int) $m[2], (int) $m[3], (int) $m[1]);
}

function validate_case(mixed $input): array
{
    $errors = [];
    if (!is_array($input) || ($input !== [] && array_is_list($input))) {
        add_error($errors, 'case', 'Isian harus berupa objek.');
        return [[], $errors];
    }
    foreach (array_keys($input) as $key) {
        if (!in_array((string) $key, CASE_FIELDS, true)) {
            add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
        }
    }
    $in = static fn(string $key) => $input[$key] ?? null;

    $c = [];
    $c['province'] = v_text($in('province'), 'province', 60, $errors, true, 2);
    $c['regency'] = v_text($in('regency'), 'regency', 80, $errors, true, 2);
    $c['household_size'] = v_int($in('household_size'), 'household_size', 1, 30, $errors, true);
    $c['previously_received'] = v_enum($in('previously_received'), 'previously_received', 'answer', null, $errors);
    $c['current_status'] = v_enum($in('current_status'), 'current_status', 'current_status', null, $errors);
    $c['official_check'] = v_enum($in('official_check'), 'official_check', 'answer', null, $errors);

    $c['district'] = v_text($in('district'), 'district', 80, $errors);
    $c['village'] = v_text($in('village'), 'village', 80, $errors);
    $c['residence_status'] = v_enum($in('residence_status'), 'residence_status', 'residence', 'unknown', $errors);
    $c['employment_type'] = v_text($in('employment_type'), 'employment_type', 100, $errors);
    $c['employment_status'] = v_enum($in('employment_status'), 'employment_status', 'employment', 'unknown', $errors);
    $c['income_monthly'] = v_int($in('income_monthly'), 'income_monthly', 0, 1_000_000_000, $errors);
    $c['expenses_monthly'] = v_int($in('expenses_monthly'), 'expenses_monthly', 0, 1_000_000_000, $errors);
    $c['dependent_count'] = v_int($in('dependent_count'), 'dependent_count', 0, 30, $errors);
    $c['housing_condition'] = v_enum($in('housing_condition'), 'housing_condition', 'housing', 'unknown', $errors);
    $c['economic_notes'] = v_text($in('economic_notes'), 'economic_notes', 600, $errors);

    $c['assistance_types'] = v_enum_list($in('assistance_types'), 'assistance_types', 'assistance', 5, $errors);
    $period = $in('last_received_period');
    $c['last_received_period'] = null;
    if (!is_blank($period)) {
        if (!is_string($period) || preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $period) !== 1) {
            add_error($errors, 'last_received_period', 'Pilih bulan dengan format TTTT-BB.');
        } elseif ($period < '2000-01' || $period > date('Y-m')) {
            add_error($errors, 'last_received_period', 'Periode harus antara tahun 2000 dan bulan ini.');
        } else {
            $c['last_received_period'] = $period;
        }
    }
    $c['status_source'] = v_enum($in('status_source'), 'status_source', 'status_source', 'unknown', $errors);
    $c['official_check_result'] = v_text($in('official_check_result'), 'official_check_result', 500, $errors);
    $checked = $in('status_checked_on');
    $c['status_checked_on'] = null;
    if (!is_blank($checked)) {
        if (!is_string($checked) || !valid_ymd($checked)) {
            add_error($errors, 'status_checked_on', 'Tanggal tidak valid.');
        } elseif ($checked < '2000-01-01' || $checked > today()) {
            add_error($errors, 'status_checked_on', 'Tanggal pengecekan tidak boleh di masa depan.');
        } else {
            $c['status_checked_on'] = $checked;
        }
    }

    $c['family_members_changed'] = v_enum($in('family_members_changed'), 'family_members_changed', 'answer', 'unknown', $errors);
    $c['job_or_income_changed'] = v_enum($in('job_or_income_changed'), 'job_or_income_changed', 'answer', 'unknown', $errors);
    $c['admin_data_issue'] = v_enum($in('admin_data_issue'), 'admin_data_issue', 'answer', 'unknown', $errors);
    $c['change_notes'] = v_text($in('change_notes'), 'change_notes', 600, $errors);
    $c['desil'] = v_int($in('desil'), 'desil', 1, 10, $errors);
    $c['desil_source'] = v_enum($in('desil_source'), 'desil_source', 'desil_source', 'unknown', $errors);
    $c['has_supporting_documents'] = v_enum($in('has_supporting_documents'), 'has_supporting_documents', 'answer', 'unknown', $errors);
    $c['documents'] = v_enum_list($in('documents'), 'documents', 'document', 7, $errors);

    if ($c['dependent_count'] !== null && $c['household_size'] !== null && $c['dependent_count'] > $c['household_size']) {
        add_error($errors, 'dependent_count', 'Jumlah tanggungan tidak boleh melebihi jumlah anggota keluarga.');
    }
    return [$c, $errors];
}

function validate_reference(mixed $value, array &$errors, string $field = 'reference'): ?string
{
    if (!is_string($value) || preg_match('/^BD-\d{8}-[A-Z2-9]{6}$/', $value) !== 1) {
        add_error($errors, $field, 'Format referensi tidak valid.');
        return null;
    }
    return $value;
}

function validate_document_type(mixed $value, array &$errors, string $field = 'document_type'): ?string
{
    if (!is_string($value) || !in_array($value, ENUMS['document_type'], true)) {
        add_error($errors, $field, 'Jenis dokumen tidak dikenal.');
        return null;
    }
    return $value;
}

function validate_draft(mixed $input): array
{
    $errors = [];
    if (!is_array($input) || ($input !== [] && array_is_list($input))) {
        return [[], [['field' => '', 'message' => 'Isian harus berupa objek.']]];
    }
    foreach (array_keys($input) as $key) {
        if (!in_array((string) $key, ['document_type', 'reference', 'sections'], true)) {
            add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
        }
    }
    $draft = [
        'document_type' => validate_document_type($input['document_type'] ?? null, $errors),
        'reference' => validate_reference($input['reference'] ?? null, $errors),
        'sections' => [],
    ];
    $sections = $input['sections'] ?? null;
    if (!is_array($sections) || !array_is_list($sections) || count($sections) < 1 || count($sections) > 20) {
        add_error($errors, 'sections', 'Isi 1 sampai 20 bagian.');
        return [$draft, $errors];
    }
    foreach ($sections as $i => $section) {
        if (!is_array($section) || array_is_list($section) || array_diff(array_keys($section), ['heading', 'body']) !== []) {
            add_error($errors, "sections.$i", 'Bagian tidak valid.');
            continue;
        }
        $parts = [];
        foreach (['heading' => 120, 'body' => 5000] as $name => $max) {
            $text = $section[$name] ?? null;
            if (!is_string($text)) {
                add_error($errors, "sections.$i.$name", 'Harus berupa teks.');
                continue;
            }
            $text = trim($text);
            if (mb_strlen($text) > $max) {
                add_error($errors, "sections.$i.$name", "Maksimal $max huruf.");
            } elseif (contains_id_number($text)) {
                add_error($errors, "sections.$i.$name", ID_NUMBER_MESSAGE);
            }
            $parts[$name] = $text;
        }
        $draft['sections'][] = $parts + ['heading' => '', 'body' => ''];
    }
    return [$draft, $errors];
}

function fail_if_invalid(array $errors): void
{
    if ($errors !== []) {
        throw new HttpError(422, 'Periksa kembali isian Anda.', $errors);
    }
}
