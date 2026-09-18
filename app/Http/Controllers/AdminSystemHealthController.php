<?php

namespace App\Http\Controllers;

use App\Models\IntegrationSyncStatus;
use Illuminate\Http\JsonResponse;

class AdminSystemHealthController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => [
                'integrations' => IntegrationSyncStatus::query()
                    ->orderBy('source')
                    ->orderBy('operation')
                    ->get(),
                'checked_at' => now(),
            ],
        ]);
    }
}
