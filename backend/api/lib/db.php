<?php
declare(strict_types=1);

function db_connect(bool $withDatabase = true): PDO
{
    $c = cfg('db');
    $dsn = sprintf('mysql:host=%s;port=%d;%scharset=utf8mb4', $c['host'], $c['port'], $withDatabase ? 'dbname=' . $c['name'] . ';' : '');
    return new PDO($dsn, $c['user'], $c['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 3,
    ]);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = db_connect();
    }
    return $pdo;
}

function storage_ready(): bool
{
    if (!cfg('allow_case_storage')) {
        return false;
    }
    try {
        db()->query('SELECT 1 FROM cases LIMIT 1');
        return true;
    } catch (Throwable) {
        return false;
    }
}

function purge_expired(): int
{
    $statement = db()->prepare('DELETE FROM cases WHERE retention_expires_at <= ?');
    $statement->execute([utc_now()]);
    return $statement->rowCount();
}
