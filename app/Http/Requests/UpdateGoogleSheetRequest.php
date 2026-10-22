<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateGoogleSheetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'status' => ['required', 'string', Rule::in(config('services.google_sheets.statuses', []))],
            'catatan' => ['nullable', 'string', 'max:1000', 'not_regex:/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F<>]/u'],
            'kode_billing' => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z0-9-]*$/'],
            'token_versi' => ['required', 'string', 'size:64'],
            'tanggal_billing' => ['prohibited'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'kode_billing.regex' => 'Kode billing hanya boleh berisi huruf, angka, dan tanda hubung.',
            'tanggal_billing.prohibited' => 'Tanggal billing diisi otomatis oleh server.',
            'token_versi.required' => 'Versi data diperlukan. Muat ulang data.',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $allowed = ['status', 'catatan', 'kode_billing', 'token_versi', 'tanggal_billing'];
            foreach (array_keys($this->all()) as $key) {
                if (! in_array($key, $allowed, true)) {
                    $validator->errors()->add($key, 'Kolom ini tidak diizinkan untuk diubah.');
                }
            }
        });
    }
}
