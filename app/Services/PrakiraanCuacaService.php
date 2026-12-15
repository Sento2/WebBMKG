<?php

namespace App\Services;

use App\Models\PrakiraanCuaca;
use Carbon\CarbonImmutable;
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
     * Ambil seluruh daftar kelurahan Palu beserta cache prakiraan cuacanya dalam 1 request.
     *
     * @return array{regions: array<int, array{adm4: string, desa: string, kecamatan: string}>, forecasts: array<string, array<string, mixed>>}|null
     */
    public function getAllCachedPaluForecasts(): ?array
    {
        $regions = $this->getCachedPaluRegions();

        if (! is_array($regions) || $regions === []) {
            return null;
        }

        $forecasts = [];

        foreach ($regions as $region) {
            $adm4 = (string) ($region['adm4'] ?? '');

            if ($adm4 === '') {
                continue;
            }

            $cached = $this->getCachedForecast($adm4);

            if (is_array($cached)) {
                $forecasts[$adm4] = $cached;
            }
        }

        if ($forecasts === []) {
            return null;
        }

        return [
            'regions' => $regions,
            'forecasts' => $forecasts,
        ];
    }

    /**
     * Ambil snapshot cuaca terkini per kecamatan di Kota Palu dari cache resmi BMKG.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getPaluDistrictSnapshots(): array
    {
        $regions = $this->getCachedPaluRegions();

        if (! is_array($regions) || $regions === []) {
            return [];
        }

        $groupedByDistrict = [];

        foreach ($regions as $region) {
            $district = trim((string) ($region['kecamatan'] ?? ''));
            $adm4 = trim((string) ($region['adm4'] ?? ''));

            if ($district === '' || $adm4 === '') {
                continue;
            }

            if (! isset($groupedByDistrict[$district]) || $adm4 === self::DEFAULT_ADM4) {
                $groupedByDistrict[$district] = $region;
            }
        }

        ksort($groupedByDistrict);
        $now = CarbonImmutable::now('Asia/Makassar');
        $snapshots = [];

        foreach ($groupedByDistrict as $district => $region) {
            $forecast = $this->getCachedForecast($region['adm4']);

            if (! is_array($forecast)) {
                continue;
            }

            $slot = $this->findClosestForecastSlot($forecast, $now);

            if ($slot === null) {
                continue;
            }

            $snapshots[] = [
                'adm4' => $region['adm4'],
                'kecamatan' => $district,
                'desa' => $region['desa'] ?? null,
                'suhu' => isset($slot['t']) && is_numeric($slot['t']) ? (float) $slot['t'] : null,
                'kondisi' => $slot['weather_desc'] ?? null,
                'kelembapan' => isset($slot['hu']) && is_numeric($slot['hu']) ? (int) round((float) $slot['hu']) : null,
                'arah_angin' => $this->translateWindDirection((string) ($slot['wd'] ?? '')),
                'kecepatan_angin_kmh' => isset($slot['ws']) && is_numeric($slot['ws']) ? round((float) $slot['ws'], 1) : null,
                'tutupan_awan' => isset($slot['tcc']) && is_numeric($slot['tcc']) ? (int) round((float) $slot['tcc']) : null,
                'curah_hujan' => isset($slot['tp']) && is_numeric($slot['tp']) ? round((float) $slot['tp'], 1) : null,
                'jarak_pandang' => isset($slot['vs_text']) && trim((string) $slot['vs_text']) !== '' ? trim((string) $slot['vs_text']) : null,
                'local_datetime' => $slot['local_datetime'] ?? null,
                'sumber' => 'Prakiraan BMKG',
            ];
        }

        return $snapshots;
    }

    /**
     * @param  array<string, mixed>  $forecast
     * @return array<string, mixed>|null
     */
    private function findClosestForecastSlot(array $forecast, CarbonImmutable $now): ?array
    {
        $days = data_get($forecast, 'data.0.cuaca', []);

        if (! is_array($days)) {
            return null;
        }

        $bestSlot = null;
        $bestDiff = null;

        foreach ($days as $daySlots) {
            if (! is_array($daySlots)) {
                continue;
            }

            foreach ($daySlots as $slot) {
                if (! is_array($slot)) {
                    continue;
                }

                $localTime = (string) ($slot['local_datetime'] ?? '');

                if ($localTime === '') {
                    continue;
                }

                try {
                    $slotTime = CarbonImmutable::parse($localTime, 'Asia/Makassar');
                } catch (\Throwable) {
                    continue;
                }

                $diff = abs($now->getTimestamp() - $slotTime->getTimestamp());

                if ($bestDiff === null || $diff < $bestDiff) {
                    $bestDiff = $diff;
                    $bestSlot = $slot;
                }
            }
        }

        return $bestSlot;
    }

    private function translateWindDirection(string $code): ?string
    {
        $normalized = strtoupper(trim($code));

        return match ($normalized) {
            'N' => 'Utara',
            'NE' => 'Timur Laut',
            'E' => 'Timur',
            'SE' => 'Tenggara',
            'S' => 'Selatan',
            'SW' => 'Barat Daya',
            'W' => 'Barat',
            'NW' => 'Barat Laut',
            'VARIABLE', 'VRB' => 'Variabel',
            '' => null,
            default => $normalized,
        };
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
        $failedRegions = [];

        foreach ($regions as $index => $region) {
            if ($index > 0) {
                usleep(350_000);
            }

            try {
                $payload = $this->getPublicForecast($region['adm4']);
                if (is_array($payload) && ! empty(data_get($payload, 'data.0.cuaca'))) {
                    Cache::forever(self::PALU_FORECAST_CACHE_PREFIX.$region['adm4'], $payload);
                    $success++;
                } else {
                    $failedRegions[] = $region;
                }
            } catch (RuntimeException $exception) {
                report($exception);
                $failedRegions[] = $region;
            }
        }

        // Coba ulang sekali lagi untuk kelurahan yang sempat terkena limit/timeout BMKG.
        if ($failedRegions !== []) {
            sleep(2);
            foreach ($failedRegions as $index => $region) {
                if ($index > 0) {
                    usleep(500_000);
                }

                try {
                    $payload = $this->getPublicForecast($region['adm4']);
                    if (is_array($payload) && ! empty(data_get($payload, 'data.0.cuaca'))) {
                        Cache::forever(self::PALU_FORECAST_CACHE_PREFIX.$region['adm4'], $payload);
                        $success++;
                    }
                } catch (RuntimeException $exception) {
                    report($exception);
                }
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
