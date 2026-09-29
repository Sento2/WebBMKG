<?php

namespace App\Services;

use App\Models\CuacaPenerbangan;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class CuacaPenerbanganService
{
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
     * Ambil laporan METAR, SPECI, dan TAF dari Aviation API resmi BMKG.
     *
     * @return array{metar: array<int, mixed>, speci: array<int, mixed>, taf: array<int, mixed>}
     */
    public function getOfficialWeather(string $icao): array
    {
        $token = config('services.bmkg.aviation_token');

        if (! $token) {
            throw new RuntimeException('Token Aviation API BMKG belum dikonfigurasi.');
        }

        $reports = [];

        foreach (['metar', 'speci', 'taf'] as $type) {
            try {
                $reports[$type] = Http::withToken($token)
                    ->acceptJson()
                    ->connectTimeout(3)
                    ->timeout(10)
                    ->retry(2, 300, function (\Exception $exception): bool {
                        return $exception instanceof ConnectionException;
                    })
                    ->get(config('services.bmkg.aviation_url').'/'.$type.'/'.$icao)
                    ->throw()
                    ->json($icao, []);
            } catch (\Throwable $exception) {
                throw new RuntimeException('Data Aviation API BMKG tidak tersedia untuk '.$icao.'.', 0, $exception);
            }
        }

        return $reports;
    }
}
