<?php

namespace App\Http\Controllers;

use App\Enums\AdminRole;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AdminUserController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::query()
            ->where('is_admin', true)
            ->orderByRaw("CASE role WHEN 'super_admin' THEN 1 WHEN 'operasional' THEN 2 WHEN 'layanan' THEN 3 ELSE 4 END")
            ->orderBy('name')
            ->get()
            ->map(static fn (User $user): array => $user->toAdminArray())
            ->values();

        return response()->json([
            'status' => 'success',
            'data' => $users,
            'roles' => array_map(
                static fn (AdminRole $role): array => [
                    'value' => $role->value,
                    'label' => $role->label(),
                    'permissions' => $role->permissions(),
                ],
                AdminRole::cases(),
            ),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')],
            'role' => ['required', 'string', Rule::in(AdminRole::values())],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]*$/'],
            'position' => ['nullable', 'string', 'max:120'],
            'password' => ['nullable', 'string', Password::min(8)->letters()->numbers()],
        ], [
            'email.unique' => 'Email tersebut sudah terdaftar.',
            'phone.regex' => 'Format nomor HP hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
        ]);

        $temporaryPassword = isset($validated['password']) && $validated['password'] !== ''
            ? $validated['password']
            : $this->generateTemporaryPassword();

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($temporaryPassword),
            'is_admin' => true,
            'role' => $validated['role'],
            'phone' => isset($validated['phone']) && trim((string) $validated['phone']) !== '' ? trim((string) $validated['phone']) : null,
            'position' => isset($validated['position']) && trim((string) $validated['position']) !== '' ? trim((string) $validated['position']) : null,
            'is_active' => true,
            'must_change_password' => true,
            'email_verified_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Akun admin baru berhasil dibuat.',
            'data' => $user->fresh()->toAdminArray(),
            'temporary_password' => $temporaryPassword,
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if (! $user->is_admin) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun admin tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['sometimes', 'required', 'string', Rule::in(AdminRole::values())],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]*$/'],
            'position' => ['nullable', 'string', 'max:120'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'email.unique' => 'Email tersebut sudah digunakan akun lain.',
            'phone.regex' => 'Format nomor HP hanya boleh berisi angka, spasi, tanda +, -, atau tanda kurung.',
        ]);

        $actingUser = $request->user();
        $nextRole = $validated['role'] ?? $user->adminRole()->value;
        $nextIsActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : (bool) $user->is_active;

        if ($actingUser->id === $user->id && ! $nextIsActive) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
            ], 422);
        }

        if ($actingUser->id === $user->id && $nextRole !== AdminRole::SuperAdmin->value) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak dapat menurunkan role akun Anda sendiri.',
            ], 422);
        }

        $wasSuperAdminActive = $user->adminRole() === AdminRole::SuperAdmin && $user->is_active;
        $remainsSuperAdminActive = $nextRole === AdminRole::SuperAdmin->value && $nextIsActive;

        if ($wasSuperAdminActive && ! $remainsSuperAdminActive) {
            $otherActiveSuperAdmins = User::query()
                ->where('is_admin', true)
                ->where('is_active', true)
                ->where('role', AdminRole::SuperAdmin->value)
                ->where('id', '!=', $user->id)
                ->count();

            if ($otherActiveSuperAdmins === 0) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Harus ada minimal satu akun Teknisi / Kepala Stasiun yang aktif.',
                ], 422);
            }
        }

        $updates = [];

        if (array_key_exists('name', $validated)) {
            $updates['name'] = trim($validated['name']);
        }

        if (array_key_exists('email', $validated)) {
            $updates['email'] = strtolower(trim($validated['email']));
        }

        if (array_key_exists('role', $validated)) {
            $updates['role'] = $validated['role'];
        }

        if (array_key_exists('phone', $validated)) {
            $updates['phone'] = $validated['phone'] !== null && trim((string) $validated['phone']) !== '' ? trim((string) $validated['phone']) : null;
        }

        if (array_key_exists('position', $validated)) {
            $updates['position'] = $validated['position'] !== null && trim((string) $validated['position']) !== '' ? trim((string) $validated['position']) : null;
        }

        if (array_key_exists('is_active', $validated)) {
            $updates['is_active'] = $nextIsActive;
        }

        $user->update($updates);

        if (! $nextIsActive) {
            $user->tokens()->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Data akun admin berhasil diperbarui.',
            'data' => $user->fresh()->toAdminArray(),
        ]);
    }

    public function resetPassword(Request $request, User $user): JsonResponse
    {
        if (! $user->is_admin) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun admin tidak ditemukan.',
            ], 404);
        }

        if ($request->user()->id === $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gunakan menu Akun Saya untuk mengganti password Anda sendiri.',
            ], 422);
        }

        $temporaryPassword = $this->generateTemporaryPassword();

        $user->update([
            'password' => Hash::make($temporaryPassword),
            'must_change_password' => true,
            'password_changed_at' => null,
        ]);

        $user->tokens()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Password sementara berhasil dibuat. Pengguna wajib mengganti password saat login berikutnya.',
            'data' => $user->fresh()->toAdminArray(),
            'temporary_password' => $temporaryPassword,
        ]);
    }

    private function generateTemporaryPassword(): string
    {
        $upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        $lower = 'abcdefghijkmnopqrstuvwxyz';
        $digits = '23456789';
        $all = $upper.$lower.$digits;

        $chars = [
            $upper[random_int(0, strlen($upper) - 1)],
            $upper[random_int(0, strlen($upper) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
        ];

        for ($i = count($chars); $i < 12; $i++) {
            $chars[] = $all[random_int(0, strlen($all) - 1)];
        }

        shuffle($chars);

        return implode('', $chars);
    }
}
