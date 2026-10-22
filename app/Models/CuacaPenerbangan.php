<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CuacaPenerbangan extends Model
{
    protected $fillable = [
        'nama_bandara', 'waktu_pengamatan', 'arah_kecepatan_angin',
        'arah_angin', 'kecepatan_angin_kmh', 'jarak_pandang', 'kondisi_cuaca', 'suhu', 'titik_embun', 'tekanan_udara',
        'kelembapan_relatif', 'kelembapan_perkiraan', 'sumber',
    ];

    protected function casts(): array
    {
        return [
            'waktu_pengamatan' => 'datetime',
            'kecepatan_angin_kmh' => 'float',
            'jarak_pandang' => 'float',
            'suhu' => 'float',
            'titik_embun' => 'float',
            'tekanan_udara' => 'float',
            'kelembapan_relatif' => 'float',
            'kelembapan_perkiraan' => 'boolean',
        ];
    }
}
