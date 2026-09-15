<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLayananDataBmkgRequest;
use App\Services\LayananDataBmkgService;
use Illuminate\Http\JsonResponse;

class LayananDataBmkgController extends Controller
{
    public function __construct(
        private LayananDataBmkgService $layananDataBmkgService,
    ) {}

    /**
     * Memproses form pengajuan data PTSP dari masyarakat.
     */
    public function store(StoreLayananDataBmkgRequest $request): JsonResponse
    {
        $result = $this->layananDataBmkgService->submitPermohonan(
            $request->validated() + ['file_ktp_surat' => $request->file('file_ktp_surat')]
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Permohonan berhasil dikirim!',
            'data' => [
                'kode_tiket' => $result['kode_tiket'],
            ],
        ], 201);
    }
}
