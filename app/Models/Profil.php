<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Profil extends Model
{
    public const DEFAULT_ESKM_URL = 'https://eskm.bmkg.go.id/survey/437231/0/2/2026-12/2026/0';

    protected $fillable = [
        'nama_stasiun',
        'nama_lengkap',
        'kelas',
        'kode_wmo',
        'alamat',
        'telepon',
        'fax',
        'email',
        'website',
        'latitude',
        'longitude',
        'visi',
        'misi',
        'tugas_pokok',
        'fungsi',
        'sejarah_singkat',
        'foto_kantor',
        'struktur_organisasi',
        'jam_operasional',
        'sosial_media',
        'eskm_url',
        'eskm_periode',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sosial_media' => 'array',
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
        ];
    }
}
