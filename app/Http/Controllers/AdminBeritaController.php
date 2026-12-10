<?php

namespace App\Http\Controllers;

use App\Exceptions\GoogleDriveException;
use App\Http\Requests\StoreBeritaRequest;
use App\Http\Requests\UpdateBeritaRequest;
use App\Http\Resources\BeritaResource;
use App\Services\BeritaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBeritaController extends Controller
{
    public function __construct(
        private BeritaService $beritaService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return BeritaResource::collection($this->beritaService->getAdminList($request->only(['q', 'kategori', 'sub_kategori', 'status', 'per_page'])))
            ->response();
    }

    public function store(StoreBeritaRequest $request): JsonResponse
    {
        try {
            $berita = $this->beritaService->create($request->validated() + [
                'thumbnail' => $request->file('thumbnail'),
                'file_pdf' => $request->file('file_pdf'),
            ]);
        } catch (GoogleDriveException $exception) {
            return response()->json([
                'status' => 'error',
                'message' => $exception->getMessage(),
            ], $exception->statusCode);
        }

        return (new BeritaResource($berita))
            ->additional(['status' => 'success', 'message' => 'Berita berhasil ditambahkan'])
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateBeritaRequest $request, int $id): JsonResponse
    {
        try {
            $berita = $this->beritaService->update($id, $request->validated() + [
                'thumbnail' => $request->file('thumbnail'),
                'file_pdf' => $request->file('file_pdf'),
            ]);
        } catch (GoogleDriveException $exception) {
            return response()->json([
                'status' => 'error',
                'message' => $exception->getMessage(),
            ], $exception->statusCode);
        }

        if (! $berita) {
            return response()->json([
                'status' => 'error',
                'message' => 'Berita tidak ditemukan',
            ], 404);
        }

        return (new BeritaResource($berita))
            ->additional(['status' => 'success', 'message' => 'Berita berhasil diperbarui'])
            ->response();
    }

    public function destroy(int $id): JsonResponse
    {
        if (! $this->beritaService->delete($id)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Berita tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Berita berhasil dihapus',
        ]);
    }
}
