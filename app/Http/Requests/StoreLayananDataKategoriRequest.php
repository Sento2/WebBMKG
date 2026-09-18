<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreLayananDataKategoriRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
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
            'slug' => ['required', 'string', 'max:100', 'alpha_dash', 'unique:layanan_data_kategoris,slug'],
            'nama' => ['required', 'string', 'max:255'],
            'deskripsi' => ['required', 'string'],
            'contoh_data' => ['required', 'array', 'min:1'],
            'contoh_data.*' => ['required', 'string', 'max:255'],
            'format' => ['required', 'array', 'min:1'],
            'format.*' => ['required', 'string', 'max:50'],
            'status' => ['required', 'string', 'max:255'],
            'endpoint' => ['nullable', 'string', 'max:255'],
        ];
    }
}
