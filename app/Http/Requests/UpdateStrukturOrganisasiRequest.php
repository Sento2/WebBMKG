<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateStrukturOrganisasiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nama' => ['required', 'string', 'max:120'],
            'jabatan' => ['required', 'string', 'max:160'],
            'unit' => ['nullable', 'string', 'max:160'],
            'peran' => ['nullable', 'in:anggota,ketua_tim'],
            'kategori' => ['required', 'in:kepala_stasiun,kepala_tata_usaha,jabatan_fungsional,kelompok_ppnpn'],
            'parent_id' => ['nullable', 'integer', 'exists:struktur_organisasi,id'],
            'urutan' => ['nullable', 'integer', 'min:0'],
            'tampil' => ['nullable', 'boolean'],
            'hapus_foto' => ['nullable', 'boolean'],
            'foto' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'extensions:jpeg,jpg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'nama.required' => 'Nama wajib diisi.',
            'nama.max' => 'Nama maksimal 120 karakter.',
            'jabatan.required' => 'Jabatan wajib diisi.',
            'jabatan.max' => 'Jabatan maksimal 160 karakter.',
            'unit.max' => 'Unit maksimal 160 karakter.',
            'kategori.required' => 'Kategori jabatan wajib dipilih.',
            'kategori.in' => 'Kategori jabatan tidak valid.',
            'parent_id.exists' => 'Atasan yang dipilih tidak ditemukan.',
            'foto.image' => 'Foto harus berupa gambar yang valid.',
            'foto.mimes' => 'Foto hanya boleh JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 2 MB.',
        ];
    }
}
