<?php

namespace App\Services;

use App\Enums\StatusBerita;
use App\Models\Berita;
use App\Models\PeringatanDini;
use App\Models\PrakiraanCuaca;
use Illuminate\Database\Eloquent\Collection;

class BerandaService
{
    public function __construct(
        private PrakiraanCuacaService $prakiraanCuacaService,
    ) {}

    /**
     * Kumpulkan seluruh data yang dibutuhkan halaman beranda.
     *
     * @return array{
     *     peringatan: ?PeringatanDini,
     *     berita_terbaru: Collection,
     *     cuaca_hari_ini: Collection,
     *     cuaca_kecamatan_palu: array<int, array<string, mixed>>
     * }
     */
    public function getData(): array
    {
        $peringatan = PeringatanDini::where('tampilkan_di_web', true)->first();

        $beritaTerbaru = Berita::where('status', StatusBerita::Published)
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->orderBy('published_at', 'desc')
            ->take(3)
            ->get();

        $cuacaHariIni = PrakiraanCuaca::whereDate('waktu_prakiraan', today())->get();

        return [
            'peringatan' => $peringatan,
            'berita_terbaru' => $beritaTerbaru,
            'cuaca_hari_ini' => $cuacaHariIni,
            'cuaca_kecamatan_palu' => $this->prakiraanCuacaService->getPaluDistrictSnapshots(),
        ];
    }
}
