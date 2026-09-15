<?php

namespace App\Services;

use App\Models\LayananDataBmkg;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class LayananDataBmkgService
{
    /**
     * Ambil semua permohonan PTSP, terbaru di atas.
     */
    public function getAll(): Collection
    {
        return LayananDataBmkg::orderBy('created_at', 'desc')->get();
    }

    /**
     * Submit permohonan PTSP baru.
     *
     * @param  array{nama_lengkap: string, email_whatsapp: string, asal_instansi_universitas: string, keperluan_data: string, file_ktp_surat: UploadedFile}  $data
     * @return array{kode_tiket: string, permohonan: LayananDataBmkg}
     */
    public function submitPermohonan(array $data): array
    {
        $file = $data['file_ktp_surat'];
        $namaFile = time().'_'.$file->getClientOriginalName();
        $pathFile = $file->storeAs('berkas_data_bmkg', $namaFile, 'public');

        $kodeTiket = 'DATA-BMKG-'.strtoupper(Str::random(5));

        $permohonan = LayananDataBmkg::create([
            'kode_tiket' => $kodeTiket,
            'nama_lengkap' => $data['nama_lengkap'],
            'email_whatsapp' => $data['email_whatsapp'],
            'asal_instansi_universitas' => $data['asal_instansi_universitas'],
            'keperluan_data' => $data['keperluan_data'],
            'file_ktp_surat' => $pathFile,
            'status_permohonan' => 'menunggu',
        ]);

        return [
            'kode_tiket' => $kodeTiket,
            'permohonan' => $permohonan,
        ];
    }

    /**
     * Update status permohonan PTSP oleh admin.
     */
    public function updateStatus(int $id, string $status): ?LayananDataBmkg
    {
        $permohonan = LayananDataBmkg::find($id);

        if (! $permohonan) {
            return null;
        }

        $permohonan->status_permohonan = $status;
        $permohonan->save();

        return $permohonan;
    }
}
