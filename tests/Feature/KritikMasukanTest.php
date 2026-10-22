<?php

use App\Models\KritikMasukan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('stores public feedback', function () {
    $this->postJson('/api/kritik-masukan', [
        'nama_lengkap' => 'Pengunjung BMKG',
        'email' => 'pengunjung@example.com',
        'jenis' => 'saran',
        'pesan' => 'Mohon tambahkan informasi prakiraan untuk wilayah pesisir.',
    ])->assertCreated()->assertJsonPath('status', 'success');

    expect(KritikMasukan::first()->status)->toBe('baru');
});

it('allows an authenticated admin to review and update feedback', function () {
    $admin = User::factory()->create(['is_admin' => true]);
    $token = $admin->createToken('admin-panel', ['admin'])->plainTextToken;
    $feedback = KritikMasukan::create([
        'nama_lengkap' => 'Pengunjung BMKG',
        'jenis' => 'kritik',
        'pesan' => 'Mohon perbaiki kecepatan halaman layanan.',
    ]);

    $this->withToken($token)->getJson('/api/admin/kritik-masukan')
        ->assertOk()->assertJsonPath('data.0.id', $feedback->id);

    $this->withToken($token)->patchJson("/api/admin/kritik-masukan/{$feedback->id}/status", ['status' => 'ditindaklanjuti'])
        ->assertOk()->assertJsonPath('data.status', 'ditindaklanjuti');
});
