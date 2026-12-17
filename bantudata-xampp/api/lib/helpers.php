<?php
declare(strict_types=1);

const ID_NUMBER_MESSAGE = 'Jangan tuliskan NIK atau nomor KK (16 angka). Jika petugas memerlukannya, tunjukkan dokumen asli secara langsung.';
const ID_NUMBER_PATTERN = '/(?<!\d)\d(?:[ .\-]?\d){15}(?!\d)/';
const MAX_BODY_BYTES = 262144;

final class HttpError extends RuntimeException
{
    public function __construct(public int $status, string $message, public array $errors = [])
    {
        parent::__construct($message);
    }
}

function cfg(?string $key = null): mixed
{
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/../config.php';
        $local = __DIR__ . '/../config.local.php';
        if (is_file($local)) {
            $config = array_replace_recursive($config, require $local);
        }
    }
    return $key === null ? $config : ($config[$key] ?? null);
}

function contains_id_number(string $text): bool
{
    return preg_match(ID_NUMBER_PATTERN, $text) === 1;
}

function redact_id_numbers(string $text): string
{
    return preg_replace(ID_NUMBER_PATTERN, '[nomor identitas disembunyikan]', $text) ?? $text;
}

function uuid4(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
}

function is_uuid(string $value): bool
{
    return preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value) === 1;
}

function utc_now(): string
{
    return gmdate('Y-m-d H:i:s');
}

function iso(?string $utcDatetime): ?string
{
    if ($utcDatetime === null) {
        return null;
    }
    return str_replace(' ', 'T', $utcDatetime) . 'Z';
}

function iso_now(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

function format_date(string $ymd): string
{
    static $months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    [$year, $month, $day] = array_map('intval', explode('-', substr($ymd, 0, 10)));
    return $day . ' ' . $months[$month - 1] . ' ' . $year;
}

function today(): string
{
    return date('Y-m-d');
}

function json_response(int $status, mixed $data): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > MAX_BODY_BYTES) {
        throw new HttpError(413, 'Permintaan terlalu besar.');
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        throw new HttpError(422, 'Isi permintaan bukan JSON yang valid.', [['field' => '', 'message' => 'Kirim objek JSON.']]);
    }
    return $data;
}

function rate_limited(string $ip, string $bucket, int $limit): bool
{
    $dir = __DIR__ . '/../storage';
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        return false;
    }
    $file = $dir . '/rl_' . sha1($ip . '|' . $bucket);
    $handle = @fopen($file, 'c+');
    if ($handle === false) {
        return false;
    }
    flock($handle, LOCK_EX);
    $now = microtime(true);
    $hits = json_decode((string) stream_get_contents($handle), true);
    $hits = array_values(array_filter(
        is_array($hits) ? $hits : [],
        static fn($t) => (is_float($t) || is_int($t)) && $now - $t <= 60
    ));
    $blocked = count($hits) >= $limit;
    if (!$blocked) {
        $hits[] = $now;
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($hits));
    flock($handle, LOCK_UN);
    fclose($handle);

    if (random_int(1, 100) === 1) {
        foreach (glob($dir . '/rl_*') ?: [] as $old) {
            if (filemtime($old) < time() - 120) {
                @unlink($old);
            }
        }
    }
    return $blocked;
}

function client_ip(): string
{
    $remote = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (getenv('BANTUDATA_TRUST_PROXY') === '1') {
        $forwarded = trim(explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''))[0]);
        if ($forwarded !== '' && filter_var($forwarded, FILTER_VALIDATE_IP) !== false) {
            return $forwarded;
        }
    }
    return $remote;
}
