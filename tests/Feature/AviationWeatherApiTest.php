<?php

use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function (): void {
    Cache::flush();
    config()->set('services.bmkg.aviation_url', 'https://web-aviation.bmkg.go.id/api/v1');
    config()->set('services.bmkg.aviation_token', 'test-bmkg-aviation-token');
    config()->set('services.bmkg.aviation_sigwx_url', 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php');
});

it('fetches bulk METAR and TAF for all 6 Sulteng airports using Bearer token and maps WAMW alias to WAFW', function (): void {
    Http::fake(function (HttpRequest $request) {
        expect($request->header('Authorization'))->toContain('Bearer test-bmkg-aviation-token');

        if (str_contains($request->url(), '/metar/')) {
            return Http::response([
                'WAFF' => [[
                    'icao_code' => 'WAFF',
                    'observed_time' => '2026-12-11 00:00:00',
                    'data_text' => 'METAR WAFF 110000Z 14008KT 9999 FEW020 31/23 Q1011 NOSIG=',
                ]],
                'WAMW' => [[
                    'icao_code' => 'WAMW',
                    'observed_time' => '2026-12-11 00:00:00',
                    'data_text' => 'METAR WAMW 110000Z 09006KT CAVOK 30/24 Q1012 NOSIG=',
                ]],
                'WAFO' => [],
                'WAMP' => [[
                    'icao_code' => 'WAMP',
                    'observed_time' => '2026-12-11 00:00:00',
                    'data_text' => 'METAR WAMP 110000Z 11005KT 8000 SCT018 29/23 Q1011=',
                ]],
                'WAMI' => [],
                'WAFU' => [],
            ], 200);
        }

        if (str_contains($request->url(), '/taf/')) {
            return Http::response([
                'WAFF' => [[
                    'icao_code' => 'WAFF',
                    'data_text' => 'TAF WAFF 102300Z 1100/1124 14008KT 9999 FEW020=',
                ]],
            ], 200);
        }

        // SPECI returns 404 when no special weather report exists; should not fail the whole request
        return Http::response(['message' => 'Not found'], 404);
    });

    $response = $this->getJson('/api/cuaca-penerbangan/official?icao=WAFF,WAFW,WAFO,WAMP,WAMI,WAFU');

    $response->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('sigwx_url', 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php')
        ->assertJsonPath('data.WAFF.metar.0.icao_code', 'WAFF')
        ->assertJsonPath('data.WAFF.taf.0.icao_code', 'WAFF')
        ->assertJsonPath('data.WAFW.metar.0.icao_code', 'WAMW')
        ->assertJsonPath('data.WAMP.metar.0.icao_code', 'WAMP')
        ->assertJsonPath('data.WAFO.metar', [])
        ->assertJsonPath('data.WAMI.metar', [])
        ->assertJsonPath('data.WAFU.metar', []);

    // Second request should be served from 5-minute cache without hitting BMKG API again
    $sentBefore = count(Http::recorded());
    $this->getJson('/api/cuaca-penerbangan/official?icao=WAFF,WAFW,WAFO,WAMP,WAMI,WAFU')->assertOk();
    expect(count(Http::recorded()))->toBe($sentBefore);
});

it('rejects invalid ICAO query strings', function (): void {
    $this->getJson('/api/cuaca-penerbangan/official?icao=INVALID123')
        ->assertUnprocessable();
});
