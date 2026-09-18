<?php

it('returns the default Sulawesi Tengah fire danger map', function () {
    $this->getJson('/api/karhutla')
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('data.area', 'Sulawesi Tengah')
        ->assertJsonPath('data.index', 'fwi')
        ->assertJsonPath('data.day', 0)
        ->assertJsonPath('data.map_url', 'https://dataweb.bmkg.go.id/cuaca/spartan/29_sulteng_fwi_00.png');
});

it('supports a valid index and forecast day', function () {
    $this->getJson('/api/karhutla?index=isi&day=3')
        ->assertOk()
        ->assertJsonPath('data.index', 'isi')
        ->assertJsonPath('data.day', 3)
        ->assertJsonPath('data.forecast_label', 'Prediksi H+3')
        ->assertJsonPath('data.map_url', 'https://dataweb.bmkg.go.id/cuaca/spartan/29_sulteng_isi_03.png');
});

it('rejects unsupported Spartan filters', function () {
    $this->getJson('/api/karhutla?index=invalid&day=8')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['index', 'day']);
});
