<?php

use App\Models\AdminActivityLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

it('requires authentication for admin endpoints', function () {
    $this->getJson('/api/admin/dashboard')->assertUnauthorized();
});

it('does not expose an admin page through the public web fallback', function () {
    $this->get('/admin')->assertNotFound();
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
