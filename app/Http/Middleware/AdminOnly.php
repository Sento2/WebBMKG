<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminOnly
{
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

        return $next($request);
    }
}
