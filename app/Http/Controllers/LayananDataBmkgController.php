<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLayananDataBmkgRequest;
use App\Http\Resources\LayananDataKategoriResource;
use App\Services\LayananDataKategoriService;
use App\Services\PermohonanDataService;
use Illuminate\Http\JsonResponse;

class LayananDataBmkgController extends Controller
{
    public function __construct(
        private LayananDataKategoriService $kategoriService,
        private PermohonanDataService $permohonanService,
    ) {}

    /**
     * Mengambil katalog kategori layanan data untuk halaman publik.
     */
    public function index(): JsonResponse
    {
        return LayananDataKategoriResource::collection($this->kategoriService->getAll())
            ->additional(['status' => 'success'])
            ->response();
    }

    /**
     * Memproses formulir permohonan layanan data.
     */
    public function store(StoreLayananDataBmkgRequest $request): JsonResponse
    {
        $result = $this->permohonanService->create(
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
