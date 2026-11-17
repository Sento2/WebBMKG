<?php

use App\Models\Berita;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function publicationAdminToken(): string
{
    return User::factory()->create(['is_admin' => true])
        ->createToken('admin-panel', ['admin'])
        ->plainTextToken;
}

it('allows an admin to create, update, and delete a publication', function () {
    Storage::fake('public');
    $token = publicationAdminToken();

    $created = $this->withToken($token)->post('/api/admin/berita', [
        'judul' => 'Publikasi Uji BMKG',
        'kategori' => 'berita',
        'ringkasan' => '',
        'isi' => '<p>Aman <script>alert(1)</script><img src="https://evil.example/x.png" onerror="alert(1)"></p>',
        'status' => 'draft',
        'gambar_sampul' => UploadedFile::fake()->image('cover.jpg'),
    ]);

    $created->assertCreated();
    $publication = Berita::firstOrFail();
    expect($publication->slug)->toBe('publikasi-uji-bmkg')
        ->and($publication->isi)->not->toContain('<script>')
        ->and($publication->isi)->not->toContain('evil.example')
        ->and(Storage::disk('public')->allFiles('publikasi'))->toHaveCount(1);

    $this->withToken($token)->put('/api/admin/berita/'.$publication->id, [
        'judul' => 'Publikasi Uji BMKG Diperbarui',
        'kategori' => 'kegiatan',
        'isi' => '<p>Konten baru</p>',
        'status' => 'published',
    ])->assertOk();

    $this->withToken($token)->deleteJson('/api/admin/berita/'.$publication->id)->assertOk();
    expect(Berita::find($publication->id))->toBeNull()
        ->and(Storage::disk('public')->allFiles('publikasi'))->toBeEmpty();
});

it('rejects non-admin users from publication management', function () {
    $user = User::factory()->create(['is_admin' => false]);
    $token = $user->createToken('user-token')->plainTextToken;

    $this->withToken($token)->getJson('/api/admin/berita')->assertForbidden();
});

it('validates publication cover uploads', function () {
    $token = publicationAdminToken();

    $payload = [
        'judul' => 'Upload Tidak Valid',
        'kategori' => 'berita',
        'isi' => '<p>Isi</p>',
        'status' => 'draft',
    ];

    $this->withToken($token)->post('/api/admin/berita', $payload + [
        'gambar_sampul' => UploadedFile::fake()->create('cover.txt', 10, 'text/plain'),
    ])->assertStatus(422)->assertJsonValidationErrors('gambar_sampul');

    $this->withToken($token)->post('/api/admin/berita', $payload + [
        'gambar_sampul' => UploadedFile::fake()->create('large.jpg', 3000, 'image/jpeg'),
    ])->assertStatus(422)->assertJsonValidationErrors('gambar_sampul');
});

it('does not expose drafts publicly and keeps slugs unique', function () {
    $token = publicationAdminToken();
    $payload = ['judul' => 'Judul Sama', 'kategori' => 'berita', 'isi' => '<p>Isi</p>', 'status' => 'draft'];

    $this->withToken($token)->postJson('/api/admin/berita', $payload)->assertCreated();
    $this->withToken($token)->postJson('/api/admin/berita', array_replace($payload, ['status' => 'published']))->assertCreated();

    expect(Berita::orderBy('id')->pluck('slug')->all())->toBe(['judul-sama', 'judul-sama-2']);
    $this->getJson('/api/berita')->assertOk()->assertJsonCount(1, 'data');
});
test('example', function () {
    $response = $this->get('/');

    $response->assertStatus(200);
});
