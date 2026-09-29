<?php

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

it('proxies official BMKG aviation reports by ICAO', function () {
    config()->set('services.bmkg.aviation_token', 'test-token');

    Http::fake([
        'web-aviation.bmkg.go.id/api/v1/metar/WAFF' => Http::response(['WAFF' => [['data_text' => 'METAR WAFF 210300Z 31007KT 9999 FEW020 35/24 Q1011 NOSIG=']]]),
        'web-aviation.bmkg.go.id/api/v1/speci/WAFF' => Http::response(['WAFF' => []]),
        'web-aviation.bmkg.go.id/api/v1/taf/WAFF' => Http::response(['WAFF' => [['data_text' => 'TAF WAFF']]]),
    ]);

    $this->getJson('/api/cuaca-penerbangan/official?icao=WAFF')
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('data.metar.0.data_text', 'METAR WAFF 210300Z 31007KT 9999 FEW020 35/24 Q1011 NOSIG=')
        ->assertJsonPath('data.taf.0.data_text', 'TAF WAFF');

    Http::assertSentCount(3);
    Http::assertSent(fn (Request $request): bool => $request->hasHeader('Authorization', 'Bearer test-token'));
});

it('rejects an invalid airport ICAO code', function () {
    $this->getJson('/api/cuaca-penerbangan/official?icao=WA')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['icao']);
});
