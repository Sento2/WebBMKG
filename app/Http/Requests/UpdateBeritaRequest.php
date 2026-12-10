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
        $isPeraturan = $this->input('kategori') === 'peraturan';
        $existing = Berita::find($this->route('id'));
        $keepingExistingDoc = $existing !== null
            && filled($existing->dokumen_url)
            && ! $this->boolean('hapus_dokumen');
        $hasDocument = $this->hasFile('file_pdf')
            || filled($this->input('dokumen_url'))
            || $keepingExistingDoc;

        return [
            'judul' => ['required', 'string', 'max:255'],
            'ringkasan' => ['nullable', 'string', 'max:1000'],
            'kategori' => ['required', Rule::in(Berita::KATEGORI_LIST)],
            'sub_kategori' => [
                'nullable',
                Rule::requiredIf(fn (): bool => $isPeraturan),
                Rule::in(array_keys(Berita::SUB_KATEGORI_PERATURAN)),
            ],
            'tahun_dokumen' => ['nullable', 'string', 'max:20'],
            'isi' => [
                'nullable',
                'string',
                'max:200000',
                Rule::requiredIf(fn (): bool => ! ($isPeraturan && $hasDocument) && blank($this->input('konten'))),
            ],
            'konten' => [
                'nullable',
                'string',
                'max:200000',
                Rule::requiredIf(fn (): bool => ! ($isPeraturan && $hasDocument) && blank($this->input('isi'))),
            ],
            'gambar_sampul' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'extensions:jpeg,jpg,png,webp', 'max:2048'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'extensions:jpeg,jpg,png,webp', 'max:2048'],
            'file_pdf' => ['nullable', 'file', 'mimes:pdf', 'extensions:pdf', 'max:20480'],
            'dokumen_url' => ['nullable', 'url', 'max:2048'],
            'status' => ['required', Rule::in([StatusBerita::Draft->value, StatusBerita::Published->value, 'terbit'])],
            'penulis' => ['nullable', 'string', 'max:255'],
            'hapus_gambar_sampul' => ['nullable', 'boolean'],
            'hapus_dokumen' => ['nullable', 'boolean'],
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
            'isi.required' => 'Isi publikasi wajib diisi.',
            'konten.required' => 'Isi publikasi wajib diisi.',
            'gambar_sampul.image' => 'Gambar sampul harus berupa gambar yang valid.',
            'gambar_sampul.mimes' => 'Gambar sampul hanya boleh JPG, PNG, atau WEBP.',
            'gambar_sampul.max' => 'Ukuran gambar sampul maksimal 2 MB.',
            'file_pdf.file' => 'Dokumen peraturan harus berupa file yang valid.',
            'file_pdf.mimes' => 'Dokumen peraturan harus berformat PDF.',
            'file_pdf.extensions' => 'Dokumen peraturan harus berekstensi .pdf.',
            'file_pdf.max' => 'Ukuran file PDF maksimal 20 MB.',
            'dokumen_url.url' => 'Tautan dokumen Google Drive harus berupa URL yang valid.',
            'status.required' => 'Status wajib dipilih.',
        ];
    }
}
