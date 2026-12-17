<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

ini_set('display_errors', '0');

function guard(string $method, string $route): void
{
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    header('X-Frame-Options: DENY');
    header('Cache-Control: no-store');

    if (in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
        $length = $_SERVER['CONTENT_LENGTH'] ?? null;
        if ($length === null || !ctype_digit((string) $length)) {
            throw new HttpError(411, 'Ukuran permintaan tidak diketahui.');
        }
        if ((int) $length > MAX_BODY_BYTES) {
            throw new HttpError(413, 'Permintaan terlalu besar.');
        }
        $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
        if ((int) $length > 0 && $type !== 'application/json') {
            throw new HttpError(415, 'Hanya data JSON yang diterima. Unggah dokumen tidak didukung.');
        }
    }

    $isAi = str_starts_with($route, 'assistant');
    $limit = (int) cfg($isAi ? 'ai_rate_limit_per_minute' : 'rate_limit_per_minute');
    if (rate_limited($_SERVER['REMOTE_ADDR'] ?? 'unknown', $isAi ? 'ai' : 'api', $limit)) {
        throw new HttpError(429, 'Terlalu banyak permintaan. Coba lagi sebentar.');
    }
}

function case_token(): ?string
{
    return $_SERVER['HTTP_X_CASE_TOKEN'] ?? null;
}

function dispatch(string $method, string $route): void
{
    $id = '([0-9a-fA-F-]{36})';

    if ($route === 'health' && $method === 'GET') {
        json_response(200, ['status' => 'ok', 'ai' => ai_available(), 'storage' => storage_ready()]);
    }

    if ($route === 'analyze' && $method === 'POST') {
        [$case, $errors] = validate_case(read_json_body());
        fail_if_invalid($errors);
        json_response(200, analyze($case));
    }

    if ($route === 'reports/draft' && $method === 'POST') {
        $body = read_json_body();
        $errors = [];
        foreach (array_keys($body) as $key) {
            if (!in_array((string) $key, ['case', 'document_type', 'reference'], true)) {
                add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
            }
        }
        [$case, $caseErrors] = validate_case($body['case'] ?? null);
        $type = validate_document_type($body['document_type'] ?? null, $errors);
        $reference = null;
        if (($body['reference'] ?? null) !== null) {
            $reference = validate_reference($body['reference'], $errors);
        }
        fail_if_invalid(array_merge($errors, $caseErrors));
        json_response(200, build_draft($case, $type, $reference));
    }

    if ($route === 'reports/pdf' && $method === 'POST') {
        [$draft, $errors] = validate_draft(read_json_body());
        fail_if_invalid($errors);
        $pdf = render_pdf($draft);
        http_response_code(200);
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="bantudata-' . $draft['reference'] . '.pdf"');
        header('Content-Length: ' . strlen($pdf));
        echo $pdf;
        exit;
    }

    if ($route === 'assistant/chat' && $method === 'POST') {
        $body = read_json_body();
        $errors = [];
        foreach (array_keys($body) as $key) {
            if ((string) $key !== 'question') {
                add_error($errors, (string) $key, 'Kolom ini tidak dikenal.');
            }
        }
        $question = $body['question'] ?? null;
        if (!is_string($question) || mb_strlen($question) < 3 || mb_strlen($question) > 800) {
            add_error($errors, 'question', 'Tulis pertanyaan 3 sampai 800 huruf.');
        }
        fail_if_invalid($errors);
        json_response(200, answer_question($question));
    }

    if ($route === 'sources' && $method === 'GET') {
        json_response(200, array_values(all_sources()));
    }

    if ($route === 'cases' && $method === 'POST') {
        json_response(201, create_case(read_json_body()));
    }

    if (preg_match("~^cases/$id\$~", $route, $m) === 1) {
        $case = owned_case($m[1], case_token());
        if ($method === 'GET') {
            json_response(200, case_detail($case));
        }
        if ($method === 'PATCH') {
            json_response(200, close_case($case, read_json_body()));
        }
        if ($method === 'DELETE') {
            delete_case($case);
            http_response_code(204);
            exit;
        }
        throw new HttpError(405, 'Metode tidak didukung.');
    }

    if (preg_match("~^cases/$id/(analyze|findings|recommendations|reports)\$~", $route, $m) === 1) {
        $case = owned_case($m[1], case_token());
        $action = $m[2];
        if ($action === 'analyze' && $method === 'POST') {
            json_response(200, analyze_stored_case($case));
        }
        if ($action === 'findings' && $method === 'GET') {
            json_response(200, stored_findings($case));
        }
        if ($action === 'recommendations' && $method === 'GET') {
            json_response(200, analyze(case_to_input($case))['recommendations']);
        }
        if ($action === 'reports' && $method === 'POST') {
            json_response(201, create_stored_report($case, read_json_body()));
        }
        throw new HttpError(405, 'Metode tidak didukung.');
    }

    if (preg_match("~^cases/$id/reports/([0-9a-fA-F-]{36})\$~", $route, $m) === 1 && $method === 'GET') {
        $case = owned_case($m[1], case_token());
        $pdf = stored_report_pdf($case, $m[2]);
        http_response_code(200);
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="bantudata-' . $case['case_reference'] . '.pdf"');
        header('Content-Length: ' . strlen($pdf));
        echo $pdf;
        exit;
    }

    throw new HttpError(404, 'Alamat tidak ditemukan.');
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $route = trim((string) ($_GET['r'] ?? ''), '/');
    if ($method === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
    guard($method, $route);
    dispatch($method, $route);
} catch (HttpError $error) {
    json_response($error->status, ['detail' => $error->getMessage(), 'errors' => $error->errors]);
} catch (PDOException $error) {
    error_log('BantuData database error: ' . get_class($error) . ' ' . $error->getCode());
    json_response(503, ['detail' => 'Database belum siap. Buka install.php untuk menyiapkannya.', 'errors' => []]);
} catch (Throwable $error) {
    error_log('BantuData unhandled error: ' . get_class($error));
    json_response(500, ['detail' => 'Terjadi kesalahan di server. Coba lagi.', 'errors' => []]);
}
