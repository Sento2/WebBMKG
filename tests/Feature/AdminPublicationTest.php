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

it('supports peraturan category with required sub-categories and filtering', function () {
    $token = publicationAdminToken();

    // Missing sub_kategori for peraturan is rejected
    $this->withToken($token)->postJson('/api/admin/berita', [
        'judul' => 'Peraturan Tanpa Sub Kategori',
        'kategori' => 'peraturan',
        'isi' => '<p>Isi peraturan</p>',
        'status' => 'published',
    ])->assertStatus(422)->assertJsonValidationErrors('sub_kategori');

    // Invalid sub_kategori is rejected
    $this->withToken($token)->postJson('/api/admin/berita', [
        'judul' => 'Peraturan Sub Tidak Valid',
        'kategori' => 'peraturan',
        'sub_kategori' => 'lainnya',
        'isi' => '<p>Isi peraturan</p>',
        'status' => 'published',
    ])->assertStatus(422)->assertJsonValidationErrors('sub_kategori');

    // Valid peraturan publications
    $createdPenerbangan = $this->withToken($token)->postJson('/api/admin/berita', [
        'judul' => 'Peraturan Penerbangan BMKG',
        'kategori' => 'peraturan',
        'sub_kategori' => 'penerbangan',
        'isi' => '<p>Aturan meteorologi penerbangan</p>',
        'status' => 'published',
    ])
        ->assertCreated()
        ->assertJsonPath('data.kategori', 'peraturan')
        ->assertJsonPath('data.sub_kategori', 'penerbangan')
        ->assertJsonPath('data.sub_kategori_label', 'Penerbangan');

    $this->withToken($token)->postJson('/api/admin/berita', [
        'judul' => 'Peraturan PKS BMKG',
        'kategori' => 'peraturan',
        'sub_kategori' => 'pks',
        'isi' => '<p>Aturan kerja sama PKS</p>',
        'status' => 'published',
    ])
        ->assertCreated()
        ->assertJsonPath('data.sub_kategori_label', 'PKS');

    // Public filtering by kategori & sub_kategori
    $this->getJson('/api/berita?kategori=peraturan')
        ->assertOk()
        ->assertJsonCount(2, 'data');

    $this->getJson('/api/berita?kategori=peraturan&sub_kategori=pks')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.sub_kategori', 'pks');

    // Admin filtering by sub_kategori
    $this->withToken($token)->getJson('/api/admin/berita?kategori=peraturan&sub_kategori=penerbangan')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.sub_kategori', 'penerbangan');

    // Changing category away from peraturan clears sub_kategori
    $id = $createdPenerbangan->json('data.id');
    $this->withToken($token)->putJson("/api/admin/berita/{$id}", [
        'judul' => 'Berita Umum',
        'kategori' => 'berita',
        'isi' => '<p>Diubah menjadi berita</p>',
        'status' => 'published',
    ])
        ->assertOk()
        ->assertJsonPath('data.kategori', 'berita')
        ->assertJsonPath('data.sub_kategori', null)
        ->assertJsonPath('data.sub_kategori_label', null);
});

test('example', function () {
    $response = $this->get('/');

    $response->assertStatus(200);
});
