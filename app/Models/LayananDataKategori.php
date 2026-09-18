<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LayananDataKategori extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'nama',
        'deskripsi',
        'contoh_data',
        'format',
        'status',
        'endpoint',
    ];

    protected function casts(): array
    {
        return [
            'contoh_data' => 'array',
            'format' => 'array',
        ];
    }
}
