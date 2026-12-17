<?php
declare(strict_types=1);

const PDF_NOTICE = 'Dokumen ini adalah ringkasan mandiri yang dibuat warga dengan bantuan BantuData. Bukan dokumen '
    . 'resmi pemerintah, bukan keputusan kelayakan bantuan, dan belum dikirim ke instansi mana pun.';
const PDF_FOOTER = 'Dibuat mandiri. Bukan dokumen resmi pemerintah.';
const PDF_HIDDEN_LETTER_HEADINGS = ['Tujuan surat', 'Pembuka', 'Penutup'];

function pdf_widths(bool $bold): array
{
    static $tables = [];
    if (isset($tables[(int) $bold])) {
        return $tables[(int) $bold];
    }
    $regular = [
        278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
        556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
        278, 278, 584, 584, 584, 556, 1015,
        667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
        278, 278, 278, 469, 556, 333,
        556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
        334, 260, 334, 584,
    ];
    $boldWidths = [
        278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
        556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
        333, 333, 584, 584, 584, 611, 975,
        722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
        333, 278, 333, 584, 556, 333,
        556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500,
        389, 280, 389, 584,
    ];
    $source = $bold ? $boldWidths : $regular;
    $table = [];
    for ($code = 0; $code < 256; $code++) {
        $table[$code] = 556;
    }
    foreach ($source as $i => $width) {
        $table[32 + $i] = $width;
    }
    $table[0x91] = $bold ? 278 : 222;
    $table[0x92] = $bold ? 278 : 222;
    $table[0x93] = $bold ? 500 : 333;
    $table[0x94] = $bold ? 500 : 333;
    $table[0x95] = 350;
    $table[0x96] = 556;
    $table[0x97] = 1000;
    $table[0x85] = 1000;
    $tables[(int) $bold] = $table;
    return $table;
}

function pdf_encode(string $text): string
{
    $text = str_replace(["\r\n", "\r", "\t"], ["\n", "\n", ' '], $text);
    $text = preg_replace('/[^\P{C}\n]/u', '', $text) ?? $text;
    $converted = @mb_convert_encoding($text, 'Windows-1252', 'UTF-8');
    return is_string($converted) ? $converted : '?';
}

function pdf_escape(string $text): string
{
    return strtr($text, ['\\' => '\\\\', '(' => '\\(', ')' => '\\)']);
}

function pdf_text_width(string $text, bool $bold, float $size): float
{
    $table = pdf_widths($bold);
    $total = 0;
    for ($i = 0, $n = strlen($text); $i < $n; $i++) {
        $total += $table[ord($text[$i])];
    }
    return $total * $size / 1000;
}

function pdf_wrap(string $text, bool $bold, float $size, float $maxWidth): array
{
    $lines = [];
    $current = '';
    $currentWidth = 0.0;
    $spaceWidth = pdf_text_width(' ', $bold, $size);
    $table = pdf_widths($bold);
    foreach (explode(' ', $text) as $word) {
        $wordWidth = pdf_text_width($word, $bold, $size);
        if ($current !== '' && $currentWidth + $spaceWidth + $wordWidth > $maxWidth) {
            $lines[] = $current;
            $current = '';
            $currentWidth = 0.0;
        }
        if ($wordWidth > $maxWidth) {
            foreach (str_split($word) as $char) {
                $charWidth = $table[ord($char)] * $size / 1000;
                if ($current !== '' && $currentWidth + $charWidth > $maxWidth) {
                    $lines[] = $current;
                    $current = '';
                    $currentWidth = 0.0;
                }
                $current .= $char;
                $currentWidth += $charWidth;
            }
            continue;
        }
        if ($current === '') {
            $current = $word;
            $currentWidth = $wordWidth;
        } else {
            $current .= ' ' . $word;
            $currentWidth += $spaceWidth + $wordWidth;
        }
    }
    $lines[] = $current;
    return $lines;
}

final class PdfDocument
{
    private const WIDTH = 595.28;
    private const HEIGHT = 841.89;
    private const MARGIN_X = 56.69;
    private const MARGIN_TOP = 51.02;
    private const MARGIN_BOTTOM = 56.69;
    private const SAFETY = 0.97;

    private array $pages = [];
    private float $y = 0.0;

    public function __construct(private string $reference)
    {
        $this->newPage();
    }

    private function newPage(): void
    {
        $this->pages[] = '';
        $this->y = self::HEIGHT - self::MARGIN_TOP;
    }

    private function emit(string $ops): void
    {
        $this->pages[count($this->pages) - 1] .= $ops;
    }

    public function space(float $points): void
    {
        $this->y -= $points;
    }

    public function paragraph(string $text, bool $bold, float $size, float $leading, float $gray = 0.0, float $before = 0.0, float $after = 0.0): void
    {
        $this->y -= $before;
        $maxWidth = (self::WIDTH - 2 * self::MARGIN_X) * self::SAFETY;
        foreach (pdf_wrap(pdf_encode($text), $bold, $size, $maxWidth) as $line) {
            if ($this->y - $leading < self::MARGIN_BOTTOM) {
                $this->newPage();
            }
            $this->y -= $leading;
            $baseline = $this->y + $leading * 0.28;
            $this->emit(sprintf(
                "BT /%s %.2F Tf %.3F g %.2F %.2F Td (%s) Tj ET\n",
                $bold ? 'F2' : 'F1', $size, $gray, self::MARGIN_X, $baseline, pdf_escape($line)
            ));
        }
        $this->y -= $after;
    }

    public function output(string $title): string
    {
        $footer = pdf_encode(PDF_FOOTER . ' Ref. ' . $this->reference);
        $total = count($this->pages);
        foreach ($this->pages as $index => &$page) {
            $label = pdf_encode('Halaman ' . ($index + 1));
            $labelWidth = pdf_text_width($label, false, 7.5);
            $page .= sprintf(
                "BT /F1 7.5 Tf 0 g %.2F 28.35 Td (%s) Tj ET\nBT /F1 7.5 Tf 0 g %.2F 28.35 Td (%s) Tj ET\n",
                self::MARGIN_X, pdf_escape($footer),
                self::WIDTH - self::MARGIN_X - $labelWidth, pdf_escape($label)
            );
        }
        unset($page);

        $objects = [];
        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $kids = [];
        for ($i = 0; $i < $total; $i++) {
            $kids[] = (5 + $i * 2) . ' 0 R';
        }
        $objects[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . $total . ' >>';
        $objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        foreach ($this->pages as $i => $content) {
            $pageId = 5 + $i * 2;
            $contentId = $pageId + 1;
            $objects[$pageId] = sprintf(
                '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2F %.2F] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents %d 0 R >>',
                self::WIDTH, self::HEIGHT, $contentId
            );
            $objects[$contentId] = '<< /Length ' . strlen($content) . " >>\nstream\n" . $content . 'endstream';
        }
        $infoId = 5 + $total * 2;
        $objects[$infoId] = '<< /Title (' . pdf_escape(pdf_encode($title)) . ') /Author (BantuData \(dokumen mandiri\)) /Producer (BantuData) >>';

        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [];
        foreach ($objects as $id => $body) {
            $offsets[$id] = strlen($pdf);
            $pdf .= $id . " 0 obj\n" . $body . "\nendobj\n";
        }
        $xref = strlen($pdf);
        $count = $infoId + 1;
        $pdf .= "xref\n0 $count\n0000000000 65535 f \n";
        for ($id = 1; $id < $count; $id++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$id]);
        }
        $pdf .= "trailer\n<< /Size $count /Root 1 0 R /Info $infoId 0 R >>\nstartxref\n$xref\n%%EOF\n";
        return $pdf;
    }
}

function render_pdf(array $draft): string
{
    $title = REPORT_TITLES[$draft['document_type']];
    $doc = new PdfDocument($draft['reference']);
    $doc->paragraph($title, true, 14, 19, 0.0, 0, 4);
    $doc->paragraph('Referensi internal: ' . $draft['reference'] . '. Dibuat: ' . format_date(today()) . '.', false, 8.5, 12, 0.267);
    $doc->paragraph(PDF_NOTICE, false, 8.5, 12, 0.267);
    $doc->space(11.34);
    foreach ($draft['sections'] as $section) {
        if ($draft['document_type'] === 'surat_permohonan' && in_array($section['heading'], PDF_HIDDEN_LETTER_HEADINGS, true)) {
            $doc->space(11.34);
        } else {
            $doc->paragraph($section['heading'], true, 10.5, 14, 0.0, 10, 4);
        }
        foreach (explode("\n", $section['body']) as $line) {
            if (trim($line) === '') {
                $doc->space(8.5);
            } else {
                $doc->paragraph($line, false, 9.5, 14);
            }
        }
    }
    return $doc->output($title);
}
