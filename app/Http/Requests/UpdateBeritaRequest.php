<?php

namespace App\Http\Requests;

use App\Enums\StatusBerita;
use App\Models\Berita;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBeritaRequest extends FormRequest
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
            'judul' => ['required', 'string', 'max:255'],
            'ringkasan' => ['nullable', 'string', 'max:1000'],
            'kategori' => ['required', Rule::in(Berita::KATEGORI_LIST)],
            'sub_kategori' => [
                'nullable',
                Rule::requiredIf(fn (): bool => $this->input('kategori') === 'peraturan'),
                Rule::in(array_keys(Berita::SUB_KATEGORI_PERATURAN)),
            ],
            'isi' => ['nullable', 'string', 'max:200000', 'required_without:konten'],
            'konten' => ['nullable', 'string', 'max:200000', 'required_without:isi'],
            'gambar_sampul' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'extensions:jpeg,jpg,png,webp', 'max:2048'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'extensions:jpeg,jpg,png,webp', 'max:2048'],
            'status' => ['required', Rule::in([StatusBerita::Draft->value, StatusBerita::Published->value, 'terbit'])],
            'penulis' => ['nullable', 'string', 'max:255'],
            'hapus_gambar_sampul' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul wajib diisi.',
            'kategori.required' => 'Kategori wajib dipilih.',
            'kategori.in' => 'Kategori tidak valid.',
            'sub_kategori.required' => 'Sub kategori peraturan wajib dipilih.',
            'sub_kategori.in' => 'Sub kategori peraturan tidak valid.',
            'isi.required_without' => 'Isi publikasi wajib diisi.',
            'konten.required_without' => 'Isi publikasi wajib diisi.',
            'gambar_sampul.image' => 'Gambar sampul harus berupa gambar yang valid.',
            'gambar_sampul.mimes' => 'Gambar sampul hanya boleh JPG, PNG, atau WEBP.',
            'gambar_sampul.max' => 'Ukuran gambar sampul maksimal 2 MB.',
            'status.required' => 'Status wajib dipilih.',
        ];
    }
}
