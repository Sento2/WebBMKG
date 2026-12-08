<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;

uses(RefreshDatabase::class);

it('returns real cached Palu district weather snapshots in the beranda endpoint', function () {
    Cache::forever('bmkg.palu.regions', [
        ['adm4' => '72.71.03.1002', 'desa' => 'Birobuli Utara', 'kecamatan' => 'Palu Selatan'],
        ['adm4' => '72.71.01.1001', 'desa' => 'Besusu Barat', 'kecamatan' => 'Palu Timur'],
    ]);

    $nowLocal = now('Asia/Makassar')->format('Y-m-d H:00:00');

    Cache::forever('bmkg.palu.forecast.72.71.03.1002', [
        'data' => [[
            'cuaca' => [[
                [
                    't' => 31,
                    'hu' => 72,
                    'wd' => 'NW',
                    'ws' => 11.4,
                    'tcc' => 40,
                    'tp' => 0,
                    'weather_desc' => 'Cerah Berawan',
                    'local_datetime' => $nowLocal,
                ],
            ]],
        ]],
    ]);

    Cache::forever('bmkg.palu.forecast.72.71.01.1001', [
        'data' => [[
            'cuaca' => [[
                [
                    't' => 30,
                    'hu' => 78,
                    'wd' => 'SE',
                    'ws' => 6.2,
                    'tcc' => 55,
                    'tp' => 0.4,
                    'weather_desc' => 'Berawan',
                    'local_datetime' => $nowLocal,
                ],
            ]],
        ]],
    ]);

    $response = $this->getJson('/api/beranda');

    $response->assertOk()
        ->assertJsonCount(2, 'data.cuaca_kecamatan_palu')
        ->assertJsonPath('data.cuaca_kecamatan_palu.0.kecamatan', 'Palu Selatan')
        ->assertJsonPath('data.cuaca_kecamatan_palu.0.suhu', 31)
        ->assertJsonPath('data.cuaca_kecamatan_palu.0.kelembapan', 72)
        ->assertJsonPath('data.cuaca_kecamatan_palu.0.arah_angin', 'Barat Laut')
        ->assertJsonPath('data.cuaca_kecamatan_palu.1.kecamatan', 'Palu Timur')
        ->assertJsonPath('data.cuaca_kecamatan_palu.1.arah_angin', 'Tenggara');

    $all = $this->getJson('/api/prakiraan-cuaca-map/all')
        ->assertOk()
        ->assertJsonCount(2, 'data.regions');

    expect($all->json('data.forecasts')['72.71.03.1002']['data'][0]['cuaca'][0][0]['t'])->toBe(31);
});
