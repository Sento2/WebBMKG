<?php

use App\Models\StrukturOrganisasi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function strukturAdminToken(bool $admin = true): string
{
    return User::factory()->create(['is_admin' => $admin])
        ->createToken('struktur-test', $admin ? ['admin'] : [])
        ->plainTextToken;
}

function strukturPayload(array $overrides = []): array
{
    return array_merge([
        'nama' => 'Nama Uji',
        'jabatan' => 'Jabatan Uji',
        'unit' => 'Unit Uji',
        'kategori' => 'jabatan_fungsional',
        'tampil' => true,
        'urutan' => 0,
    ], $overrides);
}

it('returns a sorted public tree and hides inactive nodes', function () {
    $root = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Root Z']));
    StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Anak B', 'parent_id' => $root->id, 'urutan' => 2]));
    StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Anak A', 'parent_id' => $root->id, 'urutan' => 1]));
    StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Rahasia', 'tampil' => false, 'parent_id' => $root->id]));

    $this->getJson('/api/struktur-organisasi')
        ->assertOk()
        ->assertJsonPath('data.0.nama', 'Root Z')
        ->assertJsonPath('data.0.children.0.nama', 'Anak A')
        ->assertJsonPath('data.0.children.1.nama', 'Anak B')
        ->assertJsonMissing(['nama' => 'Rahasia']);
});

it('assigns new nodes by category and requires reassignment before deleting a node with children', function () {
    $token = strukturAdminToken();
    $root = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Root', 'kategori' => 'kepala_stasiun']));
    $child = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Child', 'kategori' => 'jabatan_fungsional', 'parent_id' => $root->id]));

    $created = $this->withToken($token)->postJson('/api/admin/struktur-organisasi', strukturPayload([
        'nama' => 'Functional New',
        'kategori' => 'jabatan_fungsional',
    ]));

    $created->assertCreated()->assertJsonPath('data.parent_id', $root->id);

    $this->withToken($token)->deleteJson('/api/admin/struktur-organisasi/'.$root->id)
        ->assertStatus(422)
        ->assertJsonValidationErrors('id');
});

it('persists reorder and clears the public cache after changes', function () {
    $token = strukturAdminToken();
    $first = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Pertama', 'urutan' => 0]));
    $second = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Kedua', 'urutan' => 1]));

    $this->getJson('/api/struktur-organisasi')->assertJsonPath('data.0.nama', 'Pertama');
    $this->withToken($token)->patchJson('/api/admin/struktur-organisasi/reorder', [
        'items' => [
            ['id' => $first->id, 'parent_id' => null, 'urutan' => 2],
            ['id' => $second->id, 'parent_id' => null, 'urutan' => 0],
        ],
    ])->assertOk();
    $this->getJson('/api/struktur-organisasi')->assertJsonPath('data.0.nama', 'Kedua');

    $this->withToken($token)->postJson('/api/admin/struktur-organisasi', strukturPayload(['nama' => 'Baru']))->assertCreated();
    $this->getJson('/api/struktur-organisasi')->assertJsonFragment(['nama' => 'Baru']);
});

it('protects management endpoints from non-admin users', function () {
    $this->withToken(strukturAdminToken(false))->getJson('/api/admin/struktur-organisasi')->assertForbidden();
});

it('persists the functional role and exposes the category publicly', function () {
    $token = strukturAdminToken();
    $root = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Root', 'kategori' => 'kepala_stasiun']));

    $created = $this->withToken($token)->postJson('/api/admin/struktur-organisasi', strukturPayload([
        'nama' => 'Ketua Fungsional',
        'kategori' => 'jabatan_fungsional',
        'peran' => 'ketua_tim',
    ]));

    $created->assertCreated()
        ->assertJsonPath('data.parent_id', $root->id)
        ->assertJsonPath('data.kategori', 'jabatan_fungsional')
        ->assertJsonPath('data.peran', 'ketua_tim');
    $this->getJson('/api/struktur-organisasi')->assertJsonFragment(['peran' => 'ketua_tim', 'kategori' => 'jabatan_fungsional']);
});

it('validates, transforms, and replaces organization photos', function () {
    Storage::fake('public');
    $token = strukturAdminToken();

    $created = $this->withToken($token)->post('/api/admin/struktur-organisasi', strukturPayload([
        'foto' => UploadedFile::fake()->image('portrait.jpg', 600, 800),
    ]));
    $created->assertCreated();
    $path = StrukturOrganisasi::query()->firstOrFail()->foto_path;
    expect($path)->toEndWith('.webp');
    Storage::disk('public')->assertExists($path);

    $this->withToken($token)->put('/api/admin/struktur-organisasi/'.StrukturOrganisasi::query()->first()->id, strukturPayload([
        'foto' => UploadedFile::fake()->image('new.png', 800, 600),
    ]))->assertOk();
    $newPath = StrukturOrganisasi::query()->firstOrFail()->foto_path;
    Storage::disk('public')->assertMissing($path);
    Storage::disk('public')->assertExists($newPath);

    $this->withToken($token)->post('/api/admin/struktur-organisasi', strukturPayload([
        'foto' => UploadedFile::fake()->create('not-an-image.jpg', 10, 'text/plain'),
    ]))->assertStatus(422)->assertJsonValidationErrors('foto');
});

it('supports creating and exposing kelompok_ppnpn members', function () {
    $token = strukturAdminToken();
    $root = StrukturOrganisasi::query()->create(strukturPayload(['nama' => 'Kepala Stasiun', 'kategori' => 'kepala_stasiun']));

    $created = $this->withToken($token)->postJson('/api/admin/struktur-organisasi', strukturPayload([
        'nama' => 'Saripudin',
        'jabatan' => 'Driver / Administrasi TU',
        'kategori' => 'kelompok_ppnpn',
    ]));

    $created->assertCreated()
        ->assertJsonPath('data.parent_id', $root->id)
        ->assertJsonPath('data.kategori', 'kelompok_ppnpn')
        ->assertJsonPath('data.peran', 'anggota');

    $this->getJson('/api/struktur-organisasi')
        ->assertOk()
        ->assertJsonFragment(['nama' => 'Saripudin', 'kategori' => 'kelompok_ppnpn']);
});
