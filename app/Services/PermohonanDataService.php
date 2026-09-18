<?php

namespace App\Services;

use App\Enums\KategoriPemohon;
use App\Models\LayananDataBmkg;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PermohonanDataService
{
    public function getAll(): LengthAwarePaginator
    {
        return LayananDataBmkg::latest()->paginate(25);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{kode_tiket: string, permohonan: LayananDataBmkg}
     */
    public function create(array $data): array
    {
        $pathFile = $data['file_ktp_surat']->store('berkas_data_bmkg', 'local');
        $kartuMahasiswaPath = ($data['file_kartu_mahasiswa'] ?? null)?->store('berkas_data_bmkg', 'local');
        $suratPermohonanPath = ($data['file_surat_permohonan'] ?? null)?->store('berkas_data_bmkg', 'local');
        $kategori = $data['kategori_pemohon'];
        $gratis = $kategori !== KategoriPemohon::Umum->value;

        do {
            $kodeTiket = 'DATA-BMKG-'.strtoupper(Str::random(8));
        } while (LayananDataBmkg::where('kode_tiket', $kodeTiket)->exists());

        $permohonan = LayananDataBmkg::create([
            'kode_tiket' => $kodeTiket,
            'nomor_formulir' => 'FORM-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
            'nama_lengkap' => $data['nama_lengkap'],
            'kategori_pemohon' => $kategori,
            'nama_institusi' => $data['nama_institusi'] ?? null,
            'jabatan' => $data['jabatan'] ?? null,
            'nama_penandatangan' => $data['nama_penandatangan'] ?? null,
            'jabatan_penandatangan' => $data['jabatan_penandatangan'] ?? null,
            'nomor_identitas' => $data['nomor_identitas'] ?? null,
            'alamat' => $data['alamat'] ?? null,
            'email_whatsapp' => $data['email_whatsapp'],
            'nomor_telepon' => $data['nomor_telepon'],
            'nomor_fax' => $data['nomor_fax'] ?? null,
            'email' => $data['email'],
            'asal_instansi_universitas' => $data['asal_instansi_universitas'],
            'keperluan_data' => $data['keperluan_data'],
            'jenis_data' => $data['jenis_data'],
            'periode' => $data['periode'],
            'lokasi_wilayah' => $data['lokasi_wilayah'],
            'tanggal_pengambilan' => $data['tanggal_pengambilan'],
            'tujuan_penggunaan' => $data['tujuan_penggunaan'],
            'kegiatan' => $data['kegiatan'] ?? null,
            'deskripsi_kegiatan' => $data['deskripsi_kegiatan'] ?? null,
            'nomor_surat' => $data['nomor_surat'] ?? null,
            'tanggal_surat' => $data['tanggal_surat'] ?? null,
            'lampiran' => $data['lampiran'] ?? null,
            'perihal' => $data['perihal'] ?? null,
            'tujuan_surat' => $data['tujuan_surat'] ?? null,
            'file_ktp_surat' => $pathFile,
            'file_kartu_mahasiswa' => $kartuMahasiswaPath,
            'file_surat_permohonan' => $suratPermohonanPath,
            'tarif' => $gratis ? 0 : null,
            'gratis' => $gratis,
            'status_permohonan' => 'menunggu',
        ]);

        return ['kode_tiket' => $kodeTiket, 'permohonan' => $permohonan];
    }

    public function updateStatus(int $id, string $status): ?LayananDataBmkg
    {
        $permohonan = LayananDataBmkg::find($id);

        if (! $permohonan) {
            return null;
        }

        $currentStatus = $permohonan->status_permohonan->value;
        $allowedStatuses = [
            'menunggu' => ['menunggu', 'diproses'],
            'diproses' => ['diproses', 'selesai'],
            'selesai' => ['selesai'],
        ];

        if (! in_array($status, $allowedStatuses[$currentStatus], true)) {
            throw ValidationException::withMessages([
                'status_permohonan' => 'Transisi status permohonan tidak valid.',
            ]);
        }

        $permohonan->update(['status_permohonan' => $status]);

        return $permohonan->refresh();
    }

    public function storeReply(int $id, UploadedFile $file): ?LayananDataBmkg
    {
        $permohonan = LayananDataBmkg::find($id);

        if (! $permohonan) {
            return null;
        }

        $oldPath = $permohonan->file_balasan_admin;
        $newPath = $file->store('balasan_permohonan', 'local');

        DB::transaction(function () use ($permohonan, $newPath): void {
            $permohonan->update(['file_balasan_admin' => $newPath]);
        });

        if ($oldPath) {
            Storage::disk('local')->delete($oldPath);
        }

        return $permohonan->refresh();
    }

    /** @return array{0: string, 1: string} */
    public function getReplyDownload(int $id): array
    {
        $permohonan = LayananDataBmkg::findOrFail($id);

        if (! $permohonan->file_balasan_admin) {
            throw (new ModelNotFoundException)->setModel(LayananDataBmkg::class, [$id]);
        }

        return $this->downloadDetails($permohonan->file_balasan_admin);
    }

    /** @return array{0: string, 1: string} */
    public function getOriginalDocumentDownload(int $id): array
    {
        $permohonan = LayananDataBmkg::findOrFail($id);

        if (! $permohonan->file_ktp_surat) {
            throw (new ModelNotFoundException)->setModel(LayananDataBmkg::class, [$id]);
        }

        return $this->downloadDetails($permohonan->file_ktp_surat);
    }

    /** @return array{0: string, 1: string} */
    private function downloadDetails(string $path): array
    {
        return [$path, pathinfo($path, PATHINFO_BASENAME)];
    }
}
