<?php

namespace App\Services;

use App\Models\PrakiraanCuaca;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class PrakiraanCuacaService
{
    private const DEFAULT_ADM4 = '72.71.03.1002';

    private const PALU_REGIONS_CACHE_KEY = 'bmkg.palu.regions';

    private const PALU_FORECAST_CACHE_PREFIX = 'bmkg.palu.forecast.';

    /** @return array<string, mixed> */
    public function getPublicForecast(string $adm4 = self::DEFAULT_ADM4): array
    {
        try {
            return Http::connectTimeout(3)
                ->timeout(10)
                ->retry(2, 300, fn (\Exception $exception): bool => $exception instanceof ConnectionException)
                ->get('https://api.bmkg.go.id/publik/prakiraan-cuaca', ['adm4' => $adm4])
                ->throw()
                ->json();
        } catch (\Throwable $exception) {
            throw new RuntimeException('Data prakiraan cuaca BMKG tidak dapat diambil.', 0, $exception);
        }
    }

    /** @return array<string, mixed> */
    public function getCachedForecast(string $adm4): ?array
    {
        return Cache::get(self::PALU_FORECAST_CACHE_PREFIX.$adm4);
    }

    /** @return array<int, array{adm4: string, desa: string, kecamatan: string}> */
    public function getCachedPaluRegions(): ?array
    {
        return Cache::get(self::PALU_REGIONS_CACHE_KEY);
    }

    /**
     * Mengambil dan menyimpan seluruh prakiraan Kota Palu untuk satu siklus cache.
     *
     * @return array{total: int, berhasil: int, gagal: int}
     */
    public function refreshPaluForecastCache(): array
    {
        $regions = $this->getPaluRegions();
        Cache::forever(self::PALU_REGIONS_CACHE_KEY, $regions);
        $success = 0;

        foreach ($regions as $region) {
            try {
                Cache::forever(
                    self::PALU_FORECAST_CACHE_PREFIX.$region['adm4'],
                    $this->getPublicForecast($region['adm4'])
                );
                $success++;
            } catch (RuntimeException $exception) {
                report($exception);
            }
        }

        return [
            'total' => count($regions),
            'berhasil' => $success,
            'gagal' => count($regions) - $success,
        ];
    }

    /**
     * Mengambil seluruh kode desa/kelurahan Kota Palu dari data wilayah terbaru.
     * Kode tersebut kemudian digunakan langsung pada endpoint prakiraan BMKG.
     *
     * @return array<int, array{adm4: string, desa: string, kecamatan: string}>
     */
    public function getPaluRegions(): array
    {
        try {
            $regencies = Http::timeout(10)->get('https://wilayah.id/api/districts/72.71.json')->throw()->json('data', []);
            $regions = [];

            foreach ($regencies as $district) {
                $villages = Http::timeout(10)
                    ->get('https://wilayah.id/api/villages/'.$district['code'].'.json')
                    ->throw()
                    ->json('data', []);

                foreach ($villages as $village) {
                    $regions[] = [
                        'adm4' => $village['code'],
                        'desa' => $village['name'],
                        'kecamatan' => $district['name'],
                    ];
                }
            }

            return $regions;
        } catch (\Throwable $exception) {
            throw new RuntimeException('Daftar kelurahan Kota Palu tidak dapat diambil.', 0, $exception);
        }
    }

    /**
     * Cari prakiraan cuaca dengan filter wilayah opsional.
     */
    public function search(?string $wilayah = null): LengthAwarePaginator
    {
        $query = PrakiraanCuaca::orderBy('waktu_prakiraan', 'desc');

        if ($wilayah) {
            $query->where('wilayah', 'like', '%'.$wilayah.'%');
        }

        return $query->paginate(50);
    }
}
