<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['email'])
            ->where('is_admin', true)
            ->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau password admin tidak valid.',
            ], 401);
        }

        if ($user->is_active === false) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun admin Anda dinonaktifkan. Hubungi Teknisi atau Kepala Stasiun.',
            ], 403);
        }

        $user->tokens()->where('name', 'admin-panel')->delete();
        $token = $user->createToken('admin-panel', ['admin'])->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login admin berhasil.',
            'token' => $token,
            'user' => $user->toAdminArray(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Logout admin berhasil.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $request->user()->toAdminArray(),
        ]);
    }
}
