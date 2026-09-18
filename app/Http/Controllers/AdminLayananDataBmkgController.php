<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBalasanPermohonanRequest;
use App\Http\Requests\UpdateStatusPermohonanRequest;
use App\Http\Resources\LayananDataBmkgResource;
use App\Services\PermohonanDataService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminLayananDataBmkgController extends Controller
{
    public function __construct(
        private PermohonanDataService $permohonanService,
    ) {}

    /**
     * Menampilkan semua permohonan layanan untuk admin.
     */
    public function index(): JsonResponse
    {
        $permohonan = $this->permohonanService->getAll();

        return LayananDataBmkgResource::collection($permohonan)
            ->response()
            ->setStatusCode(200);
    }

    /**
     * Admin mengubah status permohonan (menunggu → diproses → selesai).
     */
    public function updateStatus(UpdateStatusPermohonanRequest $request, int $id): JsonResponse
    {
        $permohonan = $this->permohonanService->updateStatus(
            $id,
            $request->validated()['status_permohonan']
        );

        if (! $permohonan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Permohonan tidak ditemukan.',
            ], 404);
        }

        return (new LayananDataBmkgResource($permohonan))
            ->additional(['status' => 'success', 'message' => 'Status permohonan berhasil diupdate.'])
            ->response()
            ->setStatusCode(200);
    }

    public function storeReply(StoreBalasanPermohonanRequest $request, int $id): JsonResponse
    {
        $permohonan = $this->permohonanService->storeReply(
            $id,
            $request->file('file_balasan_admin'),
        );

        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan tidak ditemukan.'], 404);
        }

        return (new LayananDataBmkgResource($permohonan))
            ->additional(['status' => 'success', 'message' => 'File balasan berhasil diunggah.'])
            ->response();
    }

    public function downloadReply(int $id): BinaryFileResponse
    {
        [$path, $filename] = $this->permohonanService->getReplyDownload($id);

        return response()->download(Storage::disk('local')->path($path), $filename);
    }

    public function downloadOriginalDocument(int $id): BinaryFileResponse
    {
        [$path, $filename] = $this->permohonanService->getOriginalDocumentDownload($id);

        return response()->download(Storage::disk('local')->path($path), $filename);
    }
}
