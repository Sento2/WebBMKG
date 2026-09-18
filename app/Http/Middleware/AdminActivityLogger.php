<?php

namespace App\Http\Middleware;

use App\Models\AdminActivityLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminActivityLogger
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        AdminActivityLog::create([
            'user_id' => $request->user()?->id,
            'method' => $request->method(),
            'route' => $request->route()?->getName(),
            'path' => $request->path(),
            'status_code' => $response->getStatusCode(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'metadata' => ['route_parameters' => $request->route()?->parameters()],
        ]);

        return $response;
    }
}
