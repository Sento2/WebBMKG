<?php

namespace App\Models;

use App\Enums\KategoriPemohon;
use App\Enums\StatusPermohonan;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LayananDataBmkg extends Model
{
    use HasFactory;

    protected $fillable = [
        'kode_tiket',
        'nomor_formulir',
        'nama_lengkap',
        'kategori_pemohon',
        'nama_institusi',
        'jabatan',
        'nama_penandatangan',
        'jabatan_penandatangan',
        'nomor_identitas',
        'alamat',
        'email_whatsapp',
        'nomor_telepon',
        'nomor_fax',
        'email',
        'asal_instansi_universitas',
        'keperluan_data',
        'jenis_data',
        'periode',
        'lokasi_wilayah',
        'tanggal_pengambilan',
        'tujuan_penggunaan',
        'kegiatan',
        'deskripsi_kegiatan',
        'nomor_surat',
        'tanggal_surat',
        'lampiran',
        'perihal',
        'tujuan_surat',
        'file_ktp_surat',
        'file_kartu_mahasiswa',
        'file_surat_permohonan',
        'tarif',
        'gratis',
        'status_permohonan',
        'file_balasan_admin',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status_permohonan' => StatusPermohonan::class,
            'kategori_pemohon' => KategoriPemohon::class,
            'tanggal_surat' => 'date',
            'tanggal_pengambilan' => 'date',
            'gratis' => 'boolean',
        ];
    }
}
