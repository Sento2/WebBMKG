<?php

namespace App\Models;

use App\Enums\StatusBerita;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Berita extends Model
{
    use HasFactory;

    /**
     * @var array<int, string>
     */
    public const KATEGORI_LIST = ['berita', 'kegiatan', 'edukasi', 'peraturan'];

    /**
     * @var array<string, string>
     */
    public const SUB_KATEGORI_PERATURAN = [
        'penerbangan' => 'Penerbangan',
        'maritim' => 'Maritim',
        'publik' => 'Publik',
        'pks' => 'PKS',
    ];

    protected $fillable = [
        'judul',
        'ringkasan',
        'kategori',
        'sub_kategori',
        'tahun_dokumen',
        'slug',
        'thumbnail',
        'gambar_sampul',
        'dokumen_url',
        'dokumen_drive_id',
        'dokumen_nama',
        'konten',
        'isi',
        'status',
        'published_at',
        'penulis',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => StatusBerita::class,
            'published_at' => 'datetime',
        ];
    }

    public function subKategoriLabel(): ?string
    {
        if ($this->kategori !== 'peraturan' || ! $this->sub_kategori) {
            return null;
        }

        return self::SUB_KATEGORI_PERATURAN[$this->sub_kategori] ?? ucfirst($this->sub_kategori);
    }
}
