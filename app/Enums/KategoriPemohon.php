<?php

namespace App\Enums;

enum KategoriPemohon: string
{
    case Mahasiswa = 'mahasiswa';
    case Instansi = 'instansi';
    case Perusahaan = 'perusahaan';
    case PerguruanTinggi = 'perguruan_tinggi';
    case Sekolah = 'sekolah';
    case Umum = 'umum';

    public function isFree(): bool
    {
        return $this !== self::Umum;
    }
}
