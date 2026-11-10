<?php

namespace App\Models;

use Database\Factories\StrukturOrganisasiFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StrukturOrganisasi extends Model
{
    /** @use HasFactory<StrukturOrganisasiFactory> */
    use HasFactory;

    protected $table = 'struktur_organisasi';

    protected $fillable = [
        'nama',
        'jabatan',
        'unit',
        'peran',
        'kategori',
        'parent_id',
        'urutan',
        'foto_path',
        'tampil',
    ];

    protected function casts(): array
    {
        return [
            'tampil' => 'boolean',
            'urutan' => 'integer',
            'parent_id' => 'integer',
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('urutan')->orderBy('nama');
    }
}
