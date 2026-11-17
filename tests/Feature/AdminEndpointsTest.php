<?php

use App\Models\AdminActivityLog;
use App\Models\Profil;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

it('requires authentication for admin endpoints', function () {
    $this->getJson('/api/admin/dashboard')->assertUnauthorized();
});

it('serves the admin SPA shell separately from the API fallback', function () {
    $this->get('/admin')->assertOk()->assertViewIs('app');
});

it('allows an authenticated admin to access the dashboard', function () {
    $admin = User::factory()->create(['is_admin' => true]);
    $token = $admin->createToken('admin-panel', ['admin'])->plainTextToken;

    $this->withToken($token)
        ->getJson('/api/admin/dashboard')
        ->assertOk()
        ->assertJsonPath('status', 'success');

    expect(AdminActivityLog::where('user_id', $admin->id)->where('path', 'api/admin/dashboard')->exists())->toBeTrue();
});

it('exposes integration health to an authenticated admin', function () {
    $admin = User::factory()->create(['is_admin' => true]);
    $token = $admin->createToken('admin-panel', ['admin'])->plainTextToken;

    $this->withToken($token)
        ->getJson('/api/admin/system/health')
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonStructure(['data' => ['integrations', 'checked_at']]);
});

it('stores admin images with a generated filename', function () {
    Storage::fake('public');
    $admin = User::factory()->create(['is_admin' => true]);
    $token = $admin->createToken('admin-panel', ['admin'])->plainTextToken;

    $response = $this->withToken($token)->post('/api/admin/upload-image', [
        'image' => UploadedFile::fake()->image('editor-image.png'),
    ]);

    $response->assertOk()->assertJsonPath('status', 'success');
    expect(Storage::disk('public')->allFiles('berita_images'))->toHaveCount(1);
});

it('allows an authenticated admin to update the station profile', function () {
    $admin = User::factory()->create(['is_admin' => true]);
    $token = $admin->createToken('admin-panel', ['admin'])->plainTextToken;

    $payload = [
        'nama_stasiun' => 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri',
        'nama_lengkap' => 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu',
        'kelas' => 'Kelas I',
        'kode_wmo' => '97180',
        'alamat' => 'Komplek Bandara Mutiara Palu',
        'telepon' => '+62 851-7756-8820',
        'email' => 'stamet.mutiarapalu@bmkg.go.id',
        'website' => 'https://stamet-palu.bmkg.go.id',
        'latitude' => -0.918133,
        'longitude' => 119.909978,
        'visi' => 'Visi stasiun',
        'misi' => "Misi pertama\nMisi kedua",
        'tugas_pokok' => 'Tugas pokok stasiun',
        'fungsi' => "Fungsi pertama\nFungsi kedua",
        'jam_operasional' => '24 Jam',
        'sosial_media' => ['instagram' => 'https://www.instagram.com/cuaca_sulteng/'],
    ];

    $this->withToken($token)
        ->patchJson('/api/admin/profil', $payload)
        ->assertOk()
        ->assertJsonPath('data.nama_stasiun', $payload['nama_stasiun']);

    expect(Profil::query()->value('nama_stasiun'))->toBe($payload['nama_stasiun']);
    $this->getJson('/api/profil')->assertOk()->assertJsonPath('data.visi', 'Visi stasiun');
});
