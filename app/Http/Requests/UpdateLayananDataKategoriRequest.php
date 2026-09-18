<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLayananDataKategoriRequest extends FormRequest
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
            'slug' => ['sometimes', 'string', 'max:100', 'alpha_dash', Rule::unique('layanan_data_kategoris', 'slug')->ignore($this->route('id'))],
            'nama' => ['sometimes', 'string', 'max:255'],
            'deskripsi' => ['sometimes', 'string'],
            'contoh_data' => ['sometimes', 'array', 'min:1'],
            'contoh_data.*' => ['required', 'string', 'max:255'],
            'format' => ['sometimes', 'array', 'min:1'],
            'format.*' => ['required', 'string', 'max:50'],
            'status' => ['sometimes', 'string', 'max:255'],
            'endpoint' => ['nullable', 'string', 'max:255'],
        ];
    }
}
