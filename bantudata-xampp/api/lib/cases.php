<?php
declare(strict_types=1);

const PROFILE_FIELDS = [
    'household_size', 'dependent_count', 'residence_status', 'employment_type', 'employment_status',
    'income_monthly', 'expenses_monthly', 'housing_condition', 'economic_notes', 'family_members_changed',
    'job_or_income_changed', 'admin_data_issue', 'change_notes', 'desil', 'desil_source',
    'has_supporting_documents', 'documents',
];
const PROFILE_INT_FIELDS = ['household_size', 'dependent_count', 'income_monthly', 'expenses_monthly', 'desil'];

function require_storage(): void
{
    if (!cfg('allow_case_storage')) {
        throw new HttpError(403, 'Penyimpanan kasus dinonaktifkan di server ini.');
    }
}

function new_access_token(): string
{
    return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
}

function hash_token(string $token): string
{
    return hash('sha256', $token);
}

function owned_case(string $id, ?string $token): array
{
    require_storage();
    if (!is_uuid($id)) {
        throw new HttpError(404, 'Kasus tidak ditemukan.');
    }
    $statement = db()->prepare('SELECT * FROM cases WHERE id = ?');
    $statement->execute([strtolower($id)]);
    $case = $statement->fetch();
    if ($case && strtotime($case['retention_expires_at'] . ' UTC') <= time()) {
        db()->prepare('DELETE FROM cases WHERE id = ?')->execute([$case['id']]);
        $case = false;
    }
    $token = substr((string) $token, 0, 100);
    if (!$case || !hash_equals($case['access_token_hash'], hash_token($token))) {
        throw new HttpError(404, 'Kasus tidak ditemukan.');
    }
    return $case;
}

function case_to_input(array $case): array
{
    $pdo = db();
    $profile = $pdo->prepare('SELECT * FROM household_profiles WHERE case_id = ?');
    $profile->execute([$case['id']]);
    $profile = $profile->fetch() ?: [];
    $histories = $pdo->prepare('SELECT * FROM assistance_histories WHERE case_id = ? ORDER BY position');
    $histories->execute([$case['id']]);
    $histories = $histories->fetchAll();
    $first = $histories[0] ?? [];

    $input = [
        'province' => $case['province'],
        'regency' => $case['regency'],
        'household_size' => 1,
        'previously_received' => $first['previously_received'] ?? 'unknown',
        'current_status' => $first['reported_current_status'] ?? 'unknown',
        'official_check' => $first['official_check'] ?? 'unknown',
        'district' => $case['district'],
        'village' => $case['village'],
    ];
    foreach (PROFILE_FIELDS as $name) {
        $value = $profile[$name] ?? null;
        if (in_array($name, PROFILE_INT_FIELDS, true) && $value !== null) {
            $value = (int) $value;
        }
        if ($name === 'documents') {
            $value = json_decode((string) $value, true) ?: [];
        }
        $input[$name] = $value;
    }
    $input['assistance_types'] = array_values(array_filter(array_column($histories, 'assistance_type')));
    $input['last_received_period'] = $first['last_received_period'] ?? null;
    $input['status_source'] = $first['status_source'] ?? 'unknown';
    $input['official_check_result'] = $first['official_check_result'] ?? null;
    $input['status_checked_on'] = $first['status_checked_at'] ?? null;

    $ordered = [];
    foreach (CASE_FIELDS as $name) {
        $ordered[$name] = $input[$name] ?? null;
    }
    return $ordered;
}

function case_detail(array $case): array
{
    return [
        'case_id' => $case['id'],
        'case_reference' => $case['case_reference'],
        'status' => $case['status'],
        'created_at' => iso($case['created_at']),
        'expires_at' => iso($case['retention_expires_at']),
        'case' => case_to_input($case),
    ];
}

function create_case(array $body): array
{
    require_storage();
    $errors = [];
    foreach (array_keys($body) as $key) {
        if (!in_array((string) $key, ['case', 'consent_to_store'], true)) {
            add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
        }
    }
    if (($body['consent_to_store'] ?? null) !== true) {
        add_error($errors, 'consent_to_store', 'Penyimpanan memerlukan persetujuan Anda.');
    }
    [$case, $caseErrors] = validate_case($body['case'] ?? null);
    fail_if_invalid(array_merge($errors, $caseErrors));

    $pdo = db();
    purge_expired();
    $id = uuid4();
    $token = new_access_token();
    $reference = new_reference();
    $now = utc_now();
    $expires = gmdate('Y-m-d H:i:s', time() + (int) cfg('data_retention_days') * 86400);

    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'INSERT INTO cases (id, case_reference, access_token_hash, status, province, regency, district, village,
                                created_at, updated_at, retention_expires_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $id, $reference, hash_token($token), 'draft', $case['province'], $case['regency'],
            $case['district'], $case['village'], $now, $now, $expires,
        ]);

        $values = [];
        foreach (PROFILE_FIELDS as $name) {
            $values[] = $name === 'documents' ? json_encode($case['documents']) : $case[$name];
        }
        $columns = implode(', ', PROFILE_FIELDS);
        $marks = implode(', ', array_fill(0, count(PROFILE_FIELDS) + 1, '?'));
        $pdo->prepare("INSERT INTO household_profiles (case_id, $columns) VALUES ($marks)")->execute([$id, ...$values]);

        $history = $pdo->prepare(
            'INSERT INTO assistance_histories (id, case_id, position, assistance_type, previously_received,
                last_received_period, reported_current_status, status_source, official_check,
                official_check_result, status_checked_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach (($case['assistance_types'] ?: [null]) as $position => $type) {
            $history->execute([
                uuid4(), $id, $position, $type, $case['previously_received'], $case['last_received_period'],
                $case['current_status'], $case['status_source'], $case['official_check'],
                $case['official_check_result'], $case['status_checked_on'],
            ]);
        }
        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }

    return [
        'case_id' => $id,
        'case_reference' => $reference,
        'access_token' => $token,
        'expires_at' => iso($expires),
    ];
}

function analyze_stored_case(array $case): array
{
    $result = analyze(case_to_input($case));
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $pdo->prepare('DELETE FROM case_findings WHERE case_id = ?')->execute([$case['id']]);
        $insert = $pdo->prepare(
            'INSERT INTO case_findings (id, case_id, rule_id, code, category, title, evidence_summary, explanation,
                certainty_status, recommended_action, rule_version, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($result['findings'] as $f) {
            $insert->execute([
                uuid4(), $case['id'], $f['rule_id'], $f['code'], $f['category'], $f['title'],
                json_encode($f['evidence'], JSON_UNESCAPED_UNICODE), $f['explanation'], $f['certainty'],
                $f['recommended_action'], $f['rule_version'], utc_now(),
            ]);
        }
        $pdo->prepare(
            "UPDATE cases SET status = IF(status = 'draft', 'analyzed', status), updated_at = ? WHERE id = ?"
        )->execute([utc_now(), $case['id']]);
        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }
    return $result;
}

function stored_findings(array $case): array
{
    $statement = db()->prepare('SELECT * FROM case_findings WHERE case_id = ? ORDER BY rule_id');
    $statement->execute([$case['id']]);
    return array_map(static fn($f) => [
        'rule_id' => $f['rule_id'],
        'code' => $f['code'],
        'category' => $f['category'],
        'title' => $f['title'],
        'explanation' => $f['explanation'],
        'evidence' => json_decode($f['evidence_summary'], true) ?: [],
        'certainty' => $f['certainty_status'],
        'recommended_action' => $f['recommended_action'],
        'rule_version' => $f['rule_version'],
        'checked_at' => iso($f['created_at']),
    ], $statement->fetchAll());
}

function create_stored_report(array $case, array $body): array
{
    $errors = [];
    foreach (array_keys($body) as $key) {
        if ((string) $key !== 'document_type') {
            add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
        }
    }
    $type = validate_document_type($body['document_type'] ?? null, $errors);
    fail_if_invalid($errors);

    $draft = build_draft(case_to_input($case), $type, $case['case_reference']);
    $reportId = uuid4();
    db()->prepare('INSERT INTO report_metadata (id, case_id, document_type, generated_at, expires_at) VALUES (?, ?, ?, ?, ?)')
        ->execute([$reportId, $case['id'], $type, utc_now(), $case['retention_expires_at']]);
    db()->prepare("UPDATE cases SET status = 'report_generated', updated_at = ? WHERE id = ?")->execute([utc_now(), $case['id']]);
    return ['report_id' => $reportId, 'draft' => $draft];
}

function stored_report_pdf(array $case, string $reportId): string
{
    if (!is_uuid($reportId)) {
        throw new HttpError(404, 'Laporan tidak ditemukan.');
    }
    $statement = db()->prepare('SELECT * FROM report_metadata WHERE id = ? AND case_id = ?');
    $statement->execute([strtolower($reportId), $case['id']]);
    $report = $statement->fetch();
    if (!$report) {
        throw new HttpError(404, 'Laporan tidak ditemukan.');
    }
    return render_pdf(build_draft(case_to_input($case), $report['document_type'], $case['case_reference']));
}

function close_case(array $case, array $body): array
{
    $errors = [];
    foreach (array_keys($body) as $key) {
        if ((string) $key !== 'status') {
            add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
        }
    }
    if (($body['status'] ?? null) !== 'closed') {
        add_error($errors, 'status', 'Status hanya boleh "closed".');
    }
    fail_if_invalid($errors);
    db()->prepare("UPDATE cases SET status = 'closed', updated_at = ? WHERE id = ?")->execute([utc_now(), $case['id']]);
    $case['status'] = 'closed';
    return case_detail($case);
}

function delete_case(array $case): void
{
    db()->prepare('DELETE FROM cases WHERE id = ?')->execute([$case['id']]);
}
