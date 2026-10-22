<?php

namespace App\Http\Controllers;

use App\Models\Berita;
use App\Models\KritikMasukan;
use App\Models\LayananDataBmkg;
use App\Models\PeringatanDini;
use App\Services\BmkgPeringatanDiniScraperService;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    public function __construct(
        private BmkgPeringatanDiniScraperService $scraperService,
    ) {}

    /**
     * Ringkasan statistik untuk dashboard admin.
     */
    public function index(): JsonResponse
    {
        $peringatan = PeringatanDini::find(1);

        return response()->json([
            'status' => 'success',
            'data' => [
                'total_berita' => Berita::count(),
                'berita_published' => Berita::where('status', 'published')->count(),
                'berita_draft' => Berita::where('status', 'draft')->count(),
                'data_menunggu' => LayananDataBmkg::where('status_permohonan', 'menunggu')->count(),
                'data_diproses' => LayananDataBmkg::where('status_permohonan', 'diproses')->count(),
                'data_selesai' => LayananDataBmkg::where('status_permohonan', 'selesai')->count(),
                'data_total' => LayananDataBmkg::count(),
                'masukan_baru' => KritikMasukan::where('status', 'baru')->count(),
                'peringatan_dini' => [
                    'aktif' => $peringatan?->tampilkan_di_web ?? false,
                    'level' => $peringatan?->level_bahaya,
                    'judul' => $peringatan?->judul_peringatan,
                    'terakhir_update' => $peringatan?->updated_at,
                ],
            ],
        ], 200);
    }

    /**
     * Trigger pengecekan peringatan dini BMKG secara manual dari admin panel.
     */
    public function triggerCekPeringatan(): JsonResponse
    {
        $hasil = $this->scraperService->cekDanUpdatePeringatan();

        return response()->json([
            'status' => 'success',
            'data' => [
                'ditemukan' => $hasil['ditemukan'],
                'pesan' => $hasil['pesan'],
            ],
        ], 200);
    }
}
