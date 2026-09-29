<?php

namespace App\Http\Requests;

use App\Enums\StatusBerita;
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
            'kategori' => ['required', Rule::in(['berita', 'kegiatan', 'edukasi'])],
            'konten' => ['required', 'string', 'max:200000'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpeg,png,jpg', 'extensions:jpeg,jpg,png', 'max:2048'],
            'status' => ['required', Rule::enum(StatusBerita::class)],
        ];
    }
}
