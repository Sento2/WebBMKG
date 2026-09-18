<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LayananDataBmkgResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kode_tiket' => $this->kode_tiket,
            'nomor_formulir' => $this->nomor_formulir,
            'nama_lengkap' => $this->nama_lengkap,
            'kategori_pemohon' => $this->kategori_pemohon,
            'nama_institusi' => $this->nama_institusi,
            'jabatan' => $this->jabatan,
            'nama_penandatangan' => $this->nama_penandatangan,
            'jabatan_penandatangan' => $this->jabatan_penandatangan,
            'nomor_identitas' => $this->nomor_identitas,
            'alamat' => $this->alamat,
            'email_whatsapp' => $this->email_whatsapp,
            'nomor_telepon' => $this->nomor_telepon,
            'nomor_fax' => $this->nomor_fax,
            'email' => $this->email,
            'asal_instansi_universitas' => $this->asal_instansi_universitas,
            'keperluan_data' => $this->keperluan_data,
            'jenis_data' => $this->jenis_data,
            'periode' => $this->periode,
            'lokasi_wilayah' => $this->lokasi_wilayah,
            'tanggal_pengambilan' => $this->tanggal_pengambilan,
            'tujuan_penggunaan' => $this->tujuan_penggunaan,
            'kegiatan' => $this->kegiatan,
            'deskripsi_kegiatan' => $this->deskripsi_kegiatan,
            'nomor_surat' => $this->nomor_surat,
            'tanggal_surat' => $this->tanggal_surat,
            'lampiran' => $this->lampiran,
            'perihal' => $this->perihal,
            'tujuan_surat' => $this->tujuan_surat,
            'tarif' => $this->tarif,
            'gratis' => $this->gratis,
            'status_permohonan' => $this->status_permohonan,
            'has_file_balasan_admin' => (bool) $this->file_balasan_admin,
            'has_file_kartu_mahasiswa' => (bool) $this->file_kartu_mahasiswa,
            'has_file_surat_permohonan' => (bool) $this->file_surat_permohonan,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
