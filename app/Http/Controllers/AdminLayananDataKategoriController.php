<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLayananDataKategoriRequest;
use App\Http\Requests\UpdateLayananDataKategoriRequest;
use App\Http\Resources\LayananDataKategoriResource;
use App\Services\LayananDataKategoriService;
use Illuminate\Http\JsonResponse;

class AdminLayananDataKategoriController extends Controller
{
    public function __construct(
        private LayananDataKategoriService $kategoriService,
    ) {}

    public function index(): JsonResponse
    {
        return LayananDataKategoriResource::collection($this->kategoriService->getAll())
            ->additional(['status' => 'success'])
            ->response();
    }

    public function store(StoreLayananDataKategoriRequest $request): JsonResponse
    {
        return (new LayananDataKategoriResource($this->kategoriService->create($request->validated())))
            ->additional(['status' => 'success'])
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateLayananDataKategoriRequest $request, int $id): JsonResponse
    {
        $kategori = $this->kategoriService->update($id, $request->validated());

        if (! $kategori) {
            return response()->json(['status' => 'error', 'message' => 'Kategori tidak ditemukan.'], 404);
        }

        return (new LayananDataKategoriResource($kategori))
            ->additional(['status' => 'success'])
            ->response();
    }

    public function destroy(int $id): JsonResponse
    {
        if (! $this->kategoriService->delete($id)) {
            return response()->json(['status' => 'error', 'message' => 'Kategori tidak ditemukan.'], 404);
        }

        return response()->json(['status' => 'success', 'message' => 'Kategori berhasil dihapus.']);
    }
}
