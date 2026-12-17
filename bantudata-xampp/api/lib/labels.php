<?php
declare(strict_types=1);

const LBL_ANSWER = ['yes' => 'Ya', 'no' => 'Tidak', 'unknown' => 'Belum diketahui'];
const LBL_CURRENT_STATUS = ['receiving' => 'Masih menerima', 'not_receiving' => 'Tidak menerima', 'unknown' => 'Belum diketahui'];
const LBL_EMPLOYMENT = [
    'tetap' => 'Tetap',
    'tidak_tetap' => 'Tidak tetap',
    'informal' => 'Informal',
    'menganggur' => 'Menganggur',
    'lainnya' => 'Lainnya',
    'unknown' => 'Belum diketahui',
];
const LBL_HOUSING = [
    'layak' => 'Layak huni',
    'rusak_ringan' => 'Rusak ringan',
    'rusak_berat' => 'Rusak berat',
    'unknown' => 'Belum diketahui',
];
const LBL_RESIDENCE = [
    'milik_sendiri' => 'Milik sendiri',
    'sewa' => 'Sewa atau kontrak',
    'menumpang' => 'Menumpang',
    'lainnya' => 'Lainnya',
    'unknown' => 'Belum diketahui',
];
const LBL_ASSISTANCE = [
    'pkh' => 'PKH',
    'bpnt_sembako' => 'BPNT / Program Sembako',
    'pbi_jk' => 'PBI Jaminan Kesehatan',
    'blt' => 'Bantuan Langsung Tunai',
    'lainnya' => 'Bantuan lainnya',
];
const LBL_STATUS_SOURCE = [
    'cek_bansos_web' => 'Situs Cek Bansos',
    'cek_bansos_app' => 'Aplikasi Cek Bansos',
    'desa_kelurahan' => 'Pemerintah desa/kelurahan',
    'dinas_sosial' => 'Dinas Sosial',
    'pendamping_sosial' => 'Pendamping sosial',
    'bank_atau_pos' => 'Bank penyalur atau kantor pos',
    'kabar_tidak_resmi' => 'Kabar tidak resmi',
    'lainnya' => 'Lainnya',
    'unknown' => 'Belum diketahui',
];
const LBL_DESIL_SOURCE = ['pengecekan_resmi' => 'hasil pengecekan resmi', 'perkiraan' => 'perkiraan', 'unknown' => 'asal belum diketahui'];
const LBL_DOCUMENTS = [
    'kartu_keluarga' => 'Kartu Keluarga',
    'ktp' => 'KTP',
    'foto_rumah' => 'Foto kondisi rumah',
    'keterangan_penghasilan' => 'Keterangan penghasilan atau pekerjaan',
    'bukti_pernah_menerima' => 'Bukti pernah menerima bantuan',
    'tangkapan_layar_status' => 'Tangkapan layar hasil cek status',
    'lainnya' => 'Dokumen lainnya',
];

function rupiah(?int $value): string
{
    return $value === null ? 'Belum diketahui' : 'Rp' . number_format($value, 0, ',', '.');
}

function assistance_names(array $types): string
{
    $names = array_map(static fn($t) => LBL_ASSISTANCE[$t], $types);
    return $names === [] ? 'Jenis belum disebutkan' : implode(', ', $names);
}
