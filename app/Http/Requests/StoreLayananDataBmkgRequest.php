<?php

namespace App\Http\Requests;

use App\Enums\KategoriPemohon;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLayananDataBmkgRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nama_lengkap' => 'required|string|max:255',
            'kategori_pemohon' => ['required', Rule::enum(KategoriPemohon::class)],
            'email_whatsapp' => 'required|string|max:100|regex:/^[0-9+()\-\s@.]+$/',
            'nomor_telepon' => ['required', 'string', 'max:30', 'regex:/^[0-9+()\-\s]+$/'],
            'nomor_fax' => ['nullable', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255'],
            'asal_instansi_universitas' => 'required|string|max:255',
            'nama_institusi' => ['required', 'string', 'max:255'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'nomor_identitas' => ['nullable', 'string', 'max:100'],
            'alamat' => ['nullable', 'string', 'max:2000'],
            'keperluan_data' => 'required|string|max:5000',
            'jenis_data' => ['required', 'string', 'max:5000'],
            'periode' => ['required', 'string', 'max:255'],
            'lokasi_wilayah' => ['required', 'string', 'max:255'],
            'tanggal_pengambilan' => ['required', 'date'],
            'tujuan_penggunaan' => ['required', 'string', 'max:5000'],
            'kegiatan' => ['nullable', 'string', 'max:5000'],
            'deskripsi_kegiatan' => ['nullable', 'string', 'max:5000'],
            'nomor_surat' => ['nullable', 'string', 'max:100'],
            'tanggal_surat' => ['nullable', 'date'],
            'lampiran' => ['nullable', 'string', 'max:255'],
            'perihal' => ['nullable', 'string', 'max:255'],
            'tujuan_surat' => ['nullable', 'string', 'max:255'],
            'nama_penandatangan' => ['nullable', 'string', 'max:255'],
            'jabatan_penandatangan' => ['nullable', 'string', 'max:255'],
            'file_ktp_surat' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'extensions:pdf,jpg,jpeg,png', 'max:5120'],
            'file_kartu_mahasiswa' => [
                'nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'extensions:pdf,jpg,jpeg,png', 'max:5120',
                Rule::requiredIf(fn (): bool => $this->input('kategori_pemohon') === KategoriPemohon::Mahasiswa->value),
            ],
            'file_surat_permohonan' => [
                'nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'extensions:pdf,jpg,jpeg,png', 'max:5120',
                Rule::requiredIf(fn (): bool => in_array($this->input('kategori_pemohon'), [
                    KategoriPemohon::Instansi->value,
                    KategoriPemohon::Perusahaan->value,
                    KategoriPemohon::PerguruanTinggi->value,
                    KategoriPemohon::Sekolah->value,
                ], true)),
            ],
        ];
    }
}
