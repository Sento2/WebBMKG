<?php

namespace App\Services;

use App\Models\CuacaPenerbangan;
use Carbon\Carbon;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AviationObservationScraperService
{
    private const CACHE_KEY = 'aviation_observation.palu.latest';

    /**
     * Fetch, parse, and persist the latest Palu observation.
     *
     * @return array<string, mixed>
     */
    public function fetchAndPersist(): array
    {
        $response = Http::withHeaders([
            'User-Agent' => config('services.bmkg.aviation_observation.user_agent'),
        ])
            ->accept('text/html')
            ->connectTimeout(10)
            ->timeout(10)
            ->retry(1, 300, fn (\Exception $exception): bool => $exception instanceof ConnectionException)
            ->get(config('services.bmkg.aviation_observation.url'));

        $response->throw();

        $observation = $this->parseHtml($response->body());
        $model = CuacaPenerbangan::updateOrCreate(
            ['nama_bandara' => $observation['nama_bandara']],
            $this->toDatabaseAttributes($observation),
        );

        $payload = $model->fresh()->toArray();
        Cache::forever(self::CACHE_KEY, $payload);

        return $payload;
    }

    /**
     * Parse the observation table and return only the configured Palu row.
     *
     * @return array<string, mixed>
     */
    public function parseHtml(string $html, ?Carbon $retrievedAt = null): array
    {
        $previous = libxml_use_internal_errors(true);
        $document = new \DOMDocument;
        $loaded = $document->loadHTML('<?xml encoding="UTF-8">'.$html);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        if (! $loaded) {
            throw new RuntimeException('HTML observasi Aviation BMKG tidak dapat diparsing.');
        }

        $xpath = new \DOMXPath($document);
        $keywords = config('services.bmkg.aviation_observation.airport_keywords', ['palu', 'mutiara']);
        $matchedRow = null;

        foreach ($xpath->query('//tr') as $row) {
            $cells = [];
            foreach ($xpath->query('./th|./td', $row) as $cell) {
                $cells[] = $this->cleanText($cell->textContent);
            }

            $rowText = mb_strtolower(implode(' ', $cells));
            $matchesAirport = collect($keywords)->every(fn (string $keyword): bool => str_contains($rowText, mb_strtolower($keyword)));

            if ($matchesAirport && count($cells) >= 10) {
                $matchedRow = array_slice($cells, 0, 10);
                break;
            }
        }

        if ($matchedRow === null) {
            throw new RuntimeException('Baris observasi Mutiara/Palu tidak ditemukan atau struktur tabel berubah.');
        }

        $retrievedAt ??= $this->extractRetrievedAt($html);
        $timezone = config('services.bmkg.aviation_observation.timezone', 'Asia/Makassar');
        $observationTime = $this->parseObservationTime($matchedRow[2], $retrievedAt, $timezone);
        $temperature = $this->parseFloat($matchedRow[7]);
        $dewPoint = $this->parseFloat($matchedRow[8]);

        return [
            'nama_bandara' => $matchedRow[1],
            'waktu_pengamatan' => $observationTime,
            'arah_angin' => $this->normalizeWindDirection($matchedRow[3], $matchedRow[4]),
            'kecepatan_angin_kmh' => $this->normalizeWindSpeed($matchedRow[3], $matchedRow[4]),
            'jarak_pandang' => $this->normalizeVisibility($matchedRow[5]),
            'kondisi_cuaca' => $matchedRow[6] !== '' ? $matchedRow[6] : null,
            'suhu' => $temperature,
            'titik_embun' => $dewPoint,
            'tekanan_udara' => $this->parseFloat($matchedRow[9]),
            'kelembapan_relatif' => $this->calculateRelativeHumidity($temperature, $dewPoint),
            'kelembapan_perkiraan' => true,
            'sumber' => 'BMKG Aviation',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function latest(): array
    {
        $observation = CuacaPenerbangan::query()
            ->where('nama_bandara', 'like', '%Mutiara%')
            ->where('nama_bandara', 'like', '%Palu%')
            ->latest('waktu_pengamatan')
            ->first();

        return $observation?->toArray() ?? Cache::get(self::CACHE_KEY, []);
    }

    private function cleanText(string $text): string
    {
        return trim(preg_replace('/\s+/u', ' ', html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
    }

    private function extractRetrievedAt(string $html): Carbon
    {
        $text = $this->cleanText(strip_tags($html));

        if (preg_match('/Waktu:\s*[^\d]*(\d{1,2}\s+\w+\s+\d{4})\s+(\d{2}:\d{2})\s+UTC/i', $text, $matches)) {
            return Carbon::createFromFormat('j F Y H:i', $matches[1].' '.$matches[2], 'UTC')
                ->setTimezone(config('services.bmkg.aviation_observation.timezone', 'Asia/Makassar'));
        }

        return now(config('services.bmkg.aviation_observation.timezone', 'Asia/Makassar'));
    }

    private function parseObservationTime(string $value, Carbon $retrievedAt, string $defaultTimezone): Carbon
    {
        if (! preg_match('/(\d{1,2}):(\d{2})\s*(WIB|WITA|WIT)?/i', $value, $matches)) {
            throw new RuntimeException('Waktu pengamatan Palu tidak valid.');
        }

        $timezone = match (strtoupper($matches[3] ?? 'WITA')) {
            'WIB' => 'Asia/Jakarta',
            'WIT' => 'Asia/Jayapura',
            default => $defaultTimezone,
        };

        return $retrievedAt->copy()->setTimezone($timezone)->setTime((int) $matches[1], (int) $matches[2]);
    }

    private function normalizeWindDirection(string $direction, string $speed): ?string
    {
        if (mb_strtolower(trim($direction)) === 'tenang' || mb_strtolower(trim($speed)) === 'tenang') {
            return null;
        }

        return $direction !== '' ? $direction : null;
    }

    private function normalizeWindSpeed(string $direction, string $speed): ?float
    {
        if (mb_strtolower(trim($direction)) === 'tenang' || mb_strtolower(trim($speed)) === 'tenang') {
            return 0.0;
        }

        return $this->parseFloat($speed);
    }

    private function normalizeVisibility(string $value): ?float
    {
        $value = trim($value);

        if ($value === '') {
            return null;
        }

        if (str_starts_with($value, '>=')) {
            return 10000.0;
        }

        $kilometers = $this->parseFloat($value);

        return $kilometers === null ? null : $kilometers * 1000;
    }

    private function parseFloat(string $value): ?float
    {
        $normalized = str_replace(',', '.', trim($value));
        $normalized = preg_replace('/[^0-9.\-]/', '', $normalized) ?? '';

        return $normalized === '' || ! is_numeric($normalized) ? null : (float) $normalized;
    }

    private function calculateRelativeHumidity(?float $temperature, ?float $dewPoint): ?float
    {
        if ($temperature === null || $dewPoint === null) {
            return null;
        }

        $a = 17.625;
        $b = 243.04;
        $actualVaporPressure = exp(($a * $dewPoint) / ($b + $dewPoint));
        $saturationVaporPressure = exp(($a * $temperature) / ($b + $temperature));

        return round(100 * ($actualVaporPressure / $saturationVaporPressure), 2);
    }

    /**
     * @param  array<string, mixed>  $observation
     * @return array<string, mixed>
     */
    private function toDatabaseAttributes(array $observation): array
    {
        return [
            'waktu_pengamatan' => $observation['waktu_pengamatan'],
            'arah_angin' => $observation['arah_angin'],
            'kecepatan_angin_kmh' => $observation['kecepatan_angin_kmh'],
            'arah_kecepatan_angin' => trim(implode(', ', array_filter([
                $observation['arah_angin'],
                $observation['kecepatan_angin_kmh'] !== null ? $observation['kecepatan_angin_kmh'].' km/jam' : null,
            ]))) ?: 'Tenang',
            'jarak_pandang' => $observation['jarak_pandang'],
            'kondisi_cuaca' => $observation['kondisi_cuaca'],
            'suhu' => $observation['suhu'],
            'titik_embun' => $observation['titik_embun'],
            'tekanan_udara' => $observation['tekanan_udara'],
            'kelembapan_relatif' => $observation['kelembapan_relatif'],
            'kelembapan_perkiraan' => $observation['kelembapan_perkiraan'],
            'sumber' => $observation['sumber'],
        ];
    }
}
