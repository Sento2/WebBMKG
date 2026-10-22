<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreKritikMasukanRequest;
use App\Models\KritikMasukan;
use Illuminate\Http\JsonResponse;

class KritikMasukanController extends Controller
{
    public function store(StoreKritikMasukanRequest $request): JsonResponse
    {
        KritikMasukan::create($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Kritik dan masukan berhasil dikirim.',
        ], 201);
    }
}
