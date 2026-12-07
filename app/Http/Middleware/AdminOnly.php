<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminOnly
{
    /**
     * Routes accessible even while an admin is required to change their password.
     *
     * @var array<int, string>
     */
    private const ALLOWED_DURING_PASSWORD_RESET = [
        'admin.me',
        'admin.logout',
        'admin.account.profile',
        'admin.account.password',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $token = $user?->currentAccessToken();

        if (! $user?->is_admin || ($token && ! $token->can('admin'))) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses khusus admin diperlukan.',
            ], 403);
        }

        if ($user->is_active === false) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun admin Anda tidak aktif. Hubungi Teknisi atau Kepala Stasiun.',
            ], 403);
        }

        if ($user->must_change_password && ! in_array((string) $request->route()?->getName(), self::ALLOWED_DURING_PASSWORD_RESET, true)) {
            return response()->json([
                'status' => 'error',
                'code' => 'PASSWORD_CHANGE_REQUIRED',
                'message' => 'Anda wajib mengganti password terlebih dahulu sebelum mengakses fitur lain.',
            ], 403);
        }

        return $next($request);
    }
}
