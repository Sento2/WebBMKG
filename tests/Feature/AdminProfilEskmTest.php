<?php

use App\Models\Profil;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('allows admin to update e-SKM survey URL and exposes it publicly via profil API', function (): void {
    $admin = User::factory()->create(['is_admin' => true, 'role' => 'super_admin']);
    $token = $admin->createToken('admin-panel', ['admin'])->plainTextToken;

    $newUrl = 'https://eskm.bmkg.go.id/survey/437231/0/1/2027-06/2027/0';

    $this->withToken($token)->patchJson('/api/admin/profil', [
        'nama_stasiun' => 'Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu',
        'alamat' => 'Jl. Abdurahman Saleh, Palu',
        'visi' => 'Visi BMKG',
        'misi' => 'Misi BMKG',
        'tugas_pokok' => 'Tugas Pokok BMKG',
        'fungsi' => 'Fungsi BMKG',
        'eskm_url' => $newUrl,
        'eskm_periode' => 'Semester I 2027',
    ])
        ->assertOk()
        ->assertJsonPath('data.eskm_url', $newUrl)
        ->assertJsonPath('data.eskm_periode', 'Semester I 2027');

    $this->getJson('/api/profil')
        ->assertOk()
        ->assertJsonPath('data.eskm_url', $newUrl)
        ->assertJsonPath('data.eskm_periode', 'Semester I 2027');

    // Rejects invalid URL
    $this->withToken($token)->patchJson('/api/admin/profil', [
        'nama_stasiun' => 'Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu',
        'alamat' => 'Jl. Abdurahman Saleh, Palu',
        'visi' => 'Visi BMKG',
        'misi' => 'Misi BMKG',
        'tugas_pokok' => 'Tugas Pokok BMKG',
        'fungsi' => 'Fungsi BMKG',
        'eskm_url' => 'bukan-url',
    ])->assertStatus(422)->assertJsonValidationErrors('eskm_url');

    // Falls back to default e-SKM URL when left blank
    Profil::first()->update(['eskm_url' => null, 'eskm_periode' => null]);

    $this->getJson('/api/profil')
        ->assertOk()
        ->assertJsonPath('data.eskm_url', Profil::DEFAULT_ESKM_URL)
        ->assertJsonPath('data.eskm_periode', 'Semester II 2026');
});
