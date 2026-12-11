<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('allows an admin to login and receive a sanctum token', function () {
    User::factory()->create([
        'email' => 'admin@example.com',
        'password' => 'secret-password',
        'is_admin' => true,
    ]);

    $response = $this->postJson('/api/admin/login', [
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $response
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);
});

it('rejects a non-admin user from the admin login', function () {
    User::factory()->create([
        'email' => 'user@example.com',
        'password' => 'secret-password',
        'is_admin' => false,
    ]);

    $this->postJson('/api/admin/login', [
        'email' => 'user@example.com',
        'password' => 'secret-password',
    ])->assertUnauthorized();
});

it('allows the same admin account to stay logged in on multiple devices simultaneously', function () {
    User::factory()->create([
        'email' => 'multi@example.com',
        'password' => 'secret-password',
        'is_admin' => true,
    ]);

    $firstToken = $this->postJson('/api/admin/login', [
        'email' => 'multi@example.com',
        'password' => 'secret-password',
    ])->assertOk()->json('token');

    $secondToken = $this->postJson('/api/admin/login', [
        'email' => 'multi@example.com',
        'password' => 'secret-password',
    ])->assertOk()->json('token');

    $this->withToken($firstToken)->getJson('/api/admin/me')->assertOk();
    $this->withToken($secondToken)->getJson('/api/admin/me')->assertOk();
});
