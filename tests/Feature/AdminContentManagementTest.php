<?php

use App\Models\Berita;
use App\Models\LayananDataBmkg;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function adminToken(): string
{
    return User::factory()->create(['is_admin' => true])
        ->createToken('admin-panel', ['admin'])
        ->plainTextToken;
}

it('allows an admin to edit an existing news article', function () {
    $berita = Berita::create([
        'judul' => 'Judul Lama',
        'slug' => 'judul-lama-1',
        'konten' => 'Konten lama',
        'status' => 'draft',
        'published_at' => null,
    ]);

    $this->withToken(adminToken())
        ->putJson('/api/admin/berita/'.$berita->id, [
            'judul' => 'Judul Baru',
            'konten' => 'Konten baru',
            'kategori' => 'berita',
            'status' => 'published',
        ])
        ->assertOk()
        ->assertJsonPath('data.judul', 'Judul Baru');

    expect($berita->refresh()->status->value)->toBe('published');
});

it('allows an admin to upload a reply file for a request', function () {
    Storage::fake('local');
    $permohonan = LayananDataBmkg::create([
        'kode_tiket' => 'DATA-BMKG-TEST1',
        'nama_lengkap' => 'Pemohon',
        'email_whatsapp' => '08123456789',
        'asal_instansi_universitas' => 'Universitas',
        'keperluan_data' => 'Penelitian',
        'file_ktp_surat' => 'berkas/test.pdf',
    ]);

    $response = $this->withToken(adminToken())->post('/api/admin/layanan/'.$permohonan->id.'/reply', [
        'file_balasan_admin' => UploadedFile::fake()->create('balasan.pdf', 100, 'application/pdf'),
    ]);

    $response->assertOk()->assertJsonPath('status', 'success');
    expect(Storage::disk('local')->allFiles('balasan_permohonan'))->toHaveCount(1);
});

it('allows an admin to create a service category', function () {
    $token = adminToken();

    $this->withToken($token)->postJson('/api/admin/layanan-kategori', [
        'slug' => 'geofisika',
        'nama' => 'Data Geofisika',
        'deskripsi' => 'Data geofisika.',
        'contoh_data' => ['gempa bumi'],
        'format' => ['JSON'],
        'status' => 'tersedia melalui permohonan data',
    ])->assertCreated();

});
