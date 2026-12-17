<?php
declare(strict_types=1);

mb_internal_encoding('UTF-8');

foreach (['helpers', 'labels', 'sources', 'validation', 'engine', 'report', 'pdf', 'knowledge', 'assistant', 'db', 'cases'] as $file) {
    require __DIR__ . '/lib/' . $file . '.php';
}

date_default_timezone_set((string) cfg('timezone'));
