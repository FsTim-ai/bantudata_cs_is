<?php
declare(strict_types=1);

$env = static function (string $key, string $default): string {
    $value = getenv($key);
    return $value !== false && $value !== '' ? $value : $default;
};

return [
    'timezone' => 'Asia/Jakarta',

    'db' => [
        'host' => $env('BANTUDATA_DB_HOST', '127.0.0.1'),
        'port' => (int) $env('BANTUDATA_DB_PORT', '3306'),
        'name' => $env('BANTUDATA_DB_NAME', 'bantudata'),
        'user' => $env('BANTUDATA_DB_USER', 'root'),
        'pass' => $env('BANTUDATA_DB_PASS', ''),
    ],

    'allow_case_storage' => true,
    'data_retention_days' => 30,

    'ai_enabled' => true,
    'gemini_api_key' => $env('BANTUDATA_GEMINI_API_KEY', ''),
    'ai_model' => $env('BANTUDATA_AI_MODEL', ''),

    'rate_limit_per_minute' => (int) $env('BANTUDATA_RATE_LIMIT', '60'),
    'ai_rate_limit_per_minute' => 10,
];
