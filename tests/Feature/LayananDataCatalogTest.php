<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('returns the public BMKG data service catalog', function () {
    $this->getJson('/api/layanan')
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('data.0.slug', 'meteorologi')
        ->assertJsonPath('data.1.slug', 'klimatologi')
        ->assertJsonPath('data.6.slug', 'karhutla')
        ->assertJsonPath('data.6.endpoint', '/api/karhutla');
});
