<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PrakiraanCuaca extends Model
{
    use HasFactory;

    protected $fillable = [
        'wilayah',
        'waktu_prakiraan',
        'kondisi_cuaca',
        'suhu',
        'kelembapan',
        'kecepatan_angin',
        'arah_angin',
    ];

    protected function casts(): array
    {
        return [
            'waktu_prakiraan' => 'datetime',
        ];
    }
}
