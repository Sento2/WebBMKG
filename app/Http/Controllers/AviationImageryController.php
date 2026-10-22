<?php

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class AviationImageryController extends Controller
{
    public function show(string $product): Response
    {
        $sources = config("services.bmkg.aviation_imagery.{$product}");

        abort_unless(is_array($sources) && isset($sources['urls'], $sources['content_type']), 404);

        try {
            $payload = Cache::remember(
                "aviation-imagery.{$product}",
                now()->addMinutes(10),
                function () use ($sources): array {
                    foreach ($sources['urls'] as $url) {
                        try {
                            $response = Http::withHeaders([
                                'User-Agent' => config('services.bmkg.aviation_observation.user_agent'),
                            ])
                                ->connectTimeout(10)
                                ->timeout(10)
                                ->retry(1, 300)
                                ->get($url);

                            if ($response->successful()) {
                                $contentType = strtolower((string) $response->header('Content-Type', ''));
                                $body = $response->body();

                                if (! str_starts_with($contentType, 'image/') || strlen($body) < 5 * 1024) {
                                    Log::warning('Sumber citra Aviation BMKG mengembalikan konten tidak valid.', [
                                        'url' => $url,
                                        'content_type' => $contentType,
                                        'size' => strlen($body),
                                    ]);

                                    continue;
                                }

                                return [
                                    'body' => $body,
                                    'content_type' => $contentType ?: $sources['content_type'],
                                ];
                            }
                        } catch (Throwable $exception) {
                            Log::warning('Sumber citra Aviation BMKG gagal.', ['url' => $url, 'message' => $exception->getMessage()]);
                        }
                    }

                    throw new \RuntimeException('Semua sumber citra Aviation BMKG tidak tersedia.');
                },
            );

            return response($payload['body'], 200, [
                'Content-Type' => $payload['content_type'],
                'Cache-Control' => 'public, max-age=600',
            ]);
        } catch (Throwable $exception) {
            Log::error('Proxy citra Aviation BMKG gagal.', ['product' => $product, 'message' => $exception->getMessage()]);

            return response('', 503, ['Content-Type' => 'text/plain']);
        }
    }
}
