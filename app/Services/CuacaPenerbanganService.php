<?php

namespace App\Services;

use App\Models\CuacaPenerbangan;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class CuacaPenerbanganService
{
    private const CACHE_TTL_SECONDS = 300;

    /**
     * Daftar kode ICAO bandara di Sulawesi Tengah.
     *
     * @var array<int, string>
     */
    public const SULTENG_ICAOS = ['WAFF', 'WAFW', 'WAFO', 'WAMP', 'WAMI', 'WAFU'];

    /**
     * Alias kode ICAO historis/alternatif untuk bandara Sulawesi Tengah di API BMKG.
     *
     * @var array<string, string>
     */
    private const ICAO_ALIASES = [
        'WAFW' => 'WAMW',
        'WAMP' => 'WAFP',
        'WAMI' => 'WAFI',
    ];

    /**
     * Ambil 5 data pengamatan cuaca penerbangan terbaru.
     */
    public function getTerbaru(): Collection
    {
        return CuacaPenerbangan::orderBy('waktu_pengamatan', 'desc')
            ->take(5)
            ->get();
    }

    /**
     * Ambil laporan METAR, SPECI, dan TAF dari Aviation API resmi BMKG untuk 1 kode ICAO.
     *
     * @return array{metar: array<int, mixed>, speci: array<int, mixed>, taf: array<int, mixed>}
     */
    public function getOfficialWeather(string $icao): array
    {
        $normalized = strtoupper(trim($icao));
        $bulk = $this->getOfficialWeatherBulk([$normalized]);

        return $bulk[$normalized] ?? ['metar' => [], 'speci' => [], 'taf' => []];
    }

    /**
     * Ambil laporan METAR, SPECI, dan TAF secara massal (comma-separated ICAO) dengan caching 5 menit.
     *
     * @param  array<int, string>  $icaos
     * @return array<string, array{metar: array<int, mixed>, speci: array<int, mixed>, taf: array<int, mixed>}>
     */
    public function getOfficialWeatherBulk(array $icaos, bool $fresh = false): array
    {
        $token = config('services.bmkg.aviation_token');

        if (! $token) {
            throw new RuntimeException('Token Aviation API BMKG belum dikonfigurasi.');
        }

        $requestedIcaos = array_values(array_unique(array_filter(
            array_map(static fn (string $code): string => strtoupper(trim($code)), $icaos),
            static fn (string $code): bool => preg_match('/^[A-Z]{4}$/', $code) === 1,
        )));

        if ($requestedIcaos === []) {
            return [];
        }

        $cacheKey = 'bmkg_aviation:bulk:'.implode(',', $requestedIcaos);
        $staleKey = $cacheKey.':stale';

        if (! $fresh) {
            $cached = Cache::get($cacheKey);
            if (is_array($cached)) {
                return $cached;
            }
        }

        // Sertakan alias (mis. WAMW untuk WAFW Luwuk) saat query ke API BMKG
        $queryIcaos = $requestedIcaos;
        foreach ($requestedIcaos as $code) {
            if (isset(self::ICAO_ALIASES[$code]) && ! in_array(self::ICAO_ALIASES[$code], $queryIcaos, true)) {
                $queryIcaos[] = self::ICAO_ALIASES[$code];
            }
        }

        $icaoParam = implode(',', $queryIcaos);
        $baseUrl = rtrim((string) config('services.bmkg.aviation_url', 'https://web-aviation.bmkg.go.id/api/v1'), '/');
        $nowUtc = now('UTC');
        $metarQuery = [
            'from' => $nowUtc->copy()->subHours(24)->format('Y-m-d H:i:s'),
            'to' => $nowUtc->copy()->addMinutes(5)->format('Y-m-d H:i:s'),
            'format' => 'json',
        ];

        $rawByType = [
            'metar' => [],
            'speci' => [],
            'taf' => [],
        ];
        $metarFailed = false;
        $lastError = null;

        foreach (['metar', 'speci', 'taf'] as $type) {
            try {
                $params = $type === 'metar' ? $metarQuery : ['format' => 'json'];
                $response = Http::withToken($token)
                    ->acceptJson()
                    ->connectTimeout(5)
                    ->timeout(12)
                    ->retry(1, 300, static fn (\Exception $exception): bool => $exception instanceof ConnectionException)
                    ->get("{$baseUrl}/{$type}/{$icaoParam}", $params);

                if ($response->successful()) {
                    $json = $response->json();
                    $rawByType[$type] = is_array($json) ? $json : [];
                } elseif ($type === 'metar') {
                    $metarFailed = true;
                    $lastError = "HTTP {$response->status()}";
                }
            } catch (\Throwable $exception) {
                if ($type === 'metar') {
                    $metarFailed = true;
                    $lastError = $exception->getMessage();
                }
            }
        }

        if ($metarFailed) {
            $stale = Cache::get($staleKey);
            if (is_array($stale)) {
                return $stale;
            }

            throw new RuntimeException('Data Aviation API BMKG tidak tersedia untuk '.$icaoParam.($lastError ? " ({$lastError})" : '.'));
        }

        $result = [];
        foreach ($requestedIcaos as $code) {
            $alias = self::ICAO_ALIASES[$code] ?? null;
            $result[$code] = [
                'metar' => $this->extractReports($rawByType['metar'], $code, $alias),
                'speci' => $this->extractReports($rawByType['speci'], $code, $alias),
                'taf' => $this->extractReports($rawByType['taf'], $code, $alias),
            ];
        }

        Cache::put($cacheKey, $result, now()->addSeconds(self::CACHE_TTL_SECONDS));
        Cache::put($staleKey, $result, now()->addHours(12));

        return $result;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<int, mixed>
     */
    private function extractReports(array $payload, string $icao, ?string $alias = null): array
    {
        $items = $payload[$icao] ?? null;

        if ((! is_array($items) || $items === []) && $alias !== null) {
            $items = $payload[$alias] ?? [];
        }

        return is_array($items) ? array_values($items) : [];
    }
}
