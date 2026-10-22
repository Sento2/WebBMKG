<?php

namespace App\Http\Controllers;

use App\Exceptions\GoogleSheetsException;
use App\Models\KritikMasukan;
use App\Services\GoogleSheetsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminKritikMasukanController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => KritikMasukan::query()->latest()->get(),
        ]);
    }

    public function sheet(Request $request, GoogleSheetsService $googleSheetsService): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $googleSheetsService->kritikRows($request->boolean('refresh')),
            ]);
        } catch (GoogleSheetsException $exception) {
            return response()->json([
                'status' => 'error',
                'message' => $exception->getMessage(),
            ], $exception->status);
        }
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $masukan = KritikMasukan::findOrFail($id);
        $masukan->update(['status' => $request->validate([
            'status' => ['required', 'in:baru,dibaca,ditindaklanjuti'],
        ])['status']]);

        return response()->json(['status' => 'success', 'data' => $masukan]);
    }
}
