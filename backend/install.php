<?php
declare(strict_types=1);

require __DIR__ . '/api/bootstrap.php';

$cli = PHP_SAPI === 'cli';
$remote = $_SERVER['REMOTE_ADDR'] ?? '';
if (!$cli && !in_array($remote, ['127.0.0.1', '::1'], true)) {
    http_response_code(403);
    exit('Installer hanya dapat dibuka dari komputer ini (localhost).');
}

$log = [];
$ok = true;

try {
    $db = cfg('db');
    if (preg_match('/^[A-Za-z0-9_]+$/', $db['name']) !== 1) {
        throw new RuntimeException('Nama database hanya boleh huruf, angka, dan garis bawah.');
    }
    $server = db_connect(false);
    $server->exec('CREATE DATABASE IF NOT EXISTS `' . $db['name'] . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    $log[] = "Database '{$db['name']}' siap.";

    $pdo = db_connect();
    $sql = (string) file_get_contents(__DIR__ . '/sql/schema.sql');
    $sql = preg_replace('/^\s*--.*$/m', '', $sql) ?? $sql;
    $count = 0;
    foreach (preg_split('/;\s*(?:\r?\n|$)/', $sql) ?: [] as $statement) {
        if (trim($statement) !== '') {
            $pdo->exec($statement);
            $count++;
        }
    }
    $log[] = "$count perintah skema dijalankan.";

    $upsert = $pdo->prepare(
        'INSERT INTO official_sources (id, title, publisher, url, publication_date, last_verified_at, note)
         VALUES (:id, :title, :publisher, :url, :publication_date, :last_verified_at, :note)
         ON DUPLICATE KEY UPDATE title = VALUES(title), publisher = VALUES(publisher), url = VALUES(url),
            publication_date = VALUES(publication_date), last_verified_at = VALUES(last_verified_at), note = VALUES(note)'
    );
    foreach (all_sources() as $source) {
        $upsert->execute($source);
    }
    $log[] = count(all_sources()) . ' sumber resmi disimpan.';
} catch (Throwable $error) {
    $ok = false;
    $log[] = 'Gagal: ' . $error->getMessage();
    $log[] = 'Pastikan MySQL di XAMPP sudah berjalan dan data koneksi di api/config.php (atau api/config.local.php) benar.';
}

if ($cli) {
    echo implode(PHP_EOL, $log), PHP_EOL;
    exit($ok ? 0 : 1);
}

header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pasang BantuData</title>
  <style>
    body { font: 16px/1.6 system-ui, sans-serif; max-width: 40rem; margin: 3rem auto; padding: 0 1rem; color: #172b4d; }
    .ok { color: #1c6b48; } .bad { color: #b0322e; }
    li { margin: .25rem 0; } a { color: #2864c7; }
  </style>
</head>
<body>
  <h1>Pasang BantuData</h1>
  <p class="<?= $ok ? 'ok' : 'bad' ?>"><strong><?= $ok ? 'Selesai.' : 'Belum berhasil.' ?></strong></p>
  <ul>
    <?php foreach ($log as $line): ?>
      <li><?= htmlspecialchars($line, ENT_QUOTES, 'UTF-8') ?></li>
    <?php endforeach; ?>
  </ul>
  <?php if ($ok): ?>
    <p><a href="index.html">Buka BantuData</a></p>
    <p>Setelah terpasang, berkas <code>install.php</code> boleh dihapus.</p>
  <?php endif; ?>
</body>
</html>
