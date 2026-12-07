<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AdminAccountController extends Controller
{
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]*$/'],
            'position' => ['nullable', 'string', 'max:120'],
        ], [
            'phone.regex' => 'Format nomor HP hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
        ]);

        $user->update([
            'name' => trim($validated['name']),
            'phone' => isset($validated['phone']) && trim((string) $validated['phone']) !== '' ? trim((string) $validated['phone']) : null,
            'position' => isset($validated['position']) && trim((string) $validated['position']) !== '' ? trim((string) $validated['position']) : null,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Data diri admin berhasil diperbarui.',
            'data' => $user->fresh()->toAdminArray(),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)->letters()->numbers()],
        ], [
            'password.confirmed' => 'Konfirmasi password baru tidak cocok.',
            'password.min' => 'Password baru minimal 8 karakter dan mengandung huruf serta angka.',
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Password saat ini tidak sesuai.',
                'errors' => [
                    'current_password' => ['Password saat ini tidak sesuai.'],
                ],
            ], 422);
        }

        if (Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Password baru tidak boleh sama dengan password saat ini.',
                'errors' => [
                    'password' => ['Password baru tidak boleh sama dengan password saat ini.'],
                ],
            ], 422);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
            'must_change_password' => false,
            'password_changed_at' => now(),
        ]);

        $user->tokens()->delete();
        $newToken = $user->createToken('admin-panel', ['admin'])->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Password berhasil diperbarui. Sesi perangkat lain telah dikeluarkan.',
            'token' => $newToken,
            'data' => $user->fresh()->toAdminArray(),
        ]);
    }
}
