<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreKritikMasukanRequest extends FormRequest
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
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:150'],
            'jenis' => ['required', 'in:kritik,saran,pertanyaan'],
            'pesan' => ['required', 'string', 'min:10', 'max:3000'],
        ];
    }
}
