<?php

use App\Enums\AdminRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

function issueAdminToken(User $user): string
{
    return $user->createToken('admin-panel', ['admin'])->plainTextToken;
}

it('restricts operasional admin to publikasi, profil, and struktur organisasi endpoints', function () {
    $operasional = User::factory()->admin(AdminRole::Operasional->value)->create();
    $token = issueAdminToken($operasional);

    $this->withToken($token)->getJson('/api/admin/berita')->assertOk();
    $this->withToken($token)->getJson('/api/admin/struktur-organisasi')->assertOk();

    $this->withToken($token)->getJson('/api/admin/layanan')->assertForbidden();
    $this->withToken($token)->getJson('/api/admin/kritik-masukan')->assertForbidden();
    $this->withToken($token)->getJson('/api/admin/gform/config')->assertForbidden();
    $this->withToken($token)->getJson('/api/admin/users')->assertForbidden();
    $this->withToken($token)->getJson('/api/admin/system/health')->assertForbidden();
});

it('restricts layanan admin to permohonan and kritik masukan endpoints', function () {
    $layanan = User::factory()->admin(AdminRole::Layanan->value)->create();
    $token = issueAdminToken($layanan);

    $this->withToken($token)->getJson('/api/admin/layanan')->assertOk();
    $this->withToken($token)->getJson('/api/admin/kritik-masukan')->assertOk();

    $this->withToken($token)->getJson('/api/admin/berita')->assertForbidden();
    $this->withToken($token)->getJson('/api/admin/struktur-organisasi')->assertForbidden();
    $this->withToken($token)->patchJson('/api/admin/profil', [])->assertForbidden();
    $this->withToken($token)->getJson('/api/admin/users')->assertForbidden();
});

it('allows super admin to access all role areas and user management', function () {
    $superAdmin = User::factory()->admin(AdminRole::SuperAdmin->value)->create();
    $token = issueAdminToken($superAdmin);

    $this->withToken($token)->getJson('/api/admin/berita')->assertOk();
    $this->withToken($token)->getJson('/api/admin/layanan')->assertOk();
    $this->withToken($token)->getJson('/api/admin/kritik-masukan')->assertOk();
    $this->withToken($token)
        ->getJson('/api/admin/users')
        ->assertOk()
        ->assertJsonPath('roles.0.label', 'Admin')
        ->assertJsonPath('roles.1.label', 'Operator Operasional')
        ->assertJsonPath('roles.2.label', 'Operator Layanan');
    $this->withToken($token)->getJson('/api/admin/system/health')->assertOk();
});

it('blocks inactive admin accounts from logging in or calling protected endpoints', function () {
    $inactive = User::factory()->admin(AdminRole::Operasional->value)->create([
        'email' => 'nonaktif@bmkg.go.id',
        'password' => 'Password123',
        'is_active' => false,
    ]);

    $this->postJson('/api/admin/login', [
        'email' => 'nonaktif@bmkg.go.id',
        'password' => 'Password123',
    ])->assertForbidden();

    $token = issueAdminToken($inactive);
    $this->withToken($token)->getJson('/api/admin/me')->assertForbidden();
});

it('allows any admin to update their own profile and change their password', function () {
    $user = User::factory()->admin(AdminRole::Operasional->value)->create([
        'password' => 'OldPass123',
        'must_change_password' => true,
    ]);
    $oldToken = issueAdminToken($user);

    // Blocked from module endpoints while must_change_password is true
    $this->withToken($oldToken)
        ->getJson('/api/admin/berita')
        ->assertForbidden()
        ->assertJsonPath('code', 'PASSWORD_CHANGE_REQUIRED');

    // Profile update still works
    $this->withToken($oldToken)
        ->patchJson('/api/admin/account/profile', [
            'name' => 'Prakirawan Palu',
            'phone' => '0812-3456-7890',
            'position' => 'Prakirawan Muda',
        ])
        ->assertOk()
        ->assertJsonPath('data.name', 'Prakirawan Palu')
        ->assertJsonPath('data.phone', '0812-3456-7890')
        ->assertJsonPath('data.position', 'Prakirawan Muda');

    // Wrong current password rejected
    $this->withToken($oldToken)
        ->putJson('/api/admin/account/password', [
            'current_password' => 'WrongPass1',
            'password' => 'NewPass123',
            'password_confirmation' => 'NewPass123',
        ])
        ->assertStatus(422);

    // Valid password change clears must_change_password and rotates token
    $response = $this->withToken($oldToken)
        ->putJson('/api/admin/account/password', [
            'current_password' => 'OldPass123',
            'password' => 'NewPass123',
            'password_confirmation' => 'NewPass123',
        ])
        ->assertOk()
        ->assertJsonPath('data.must_change_password', false);

    $newToken = $response->json('token');
    expect($newToken)->not->toBeEmpty();

    $user->refresh();
    expect(Hash::check('NewPass123', $user->password))->toBeTrue()
        ->and($user->must_change_password)->toBeFalse()
        ->and($user->tokens()->count())->toBe(1);

    // New token can now access module endpoints
    $this->withToken($newToken)->getJson('/api/admin/berita')->assertOk();
});

it('allows super admin to create, edit, deactivate, and reset passwords of other admins safely', function () {
    $superAdmin = User::factory()->admin(AdminRole::SuperAdmin->value)->create();
    $token = issueAdminToken($superAdmin);

    $created = $this->withToken($token)
        ->postJson('/api/admin/users', [
            'name' => 'Petugas Layanan',
            'email' => 'layanan@bmkg.go.id',
            'role' => AdminRole::Layanan->value,
            'position' => 'Petugas PTSP',
            'phone' => '0852-1111-2222',
        ])
        ->assertCreated()
        ->assertJsonPath('data.role', AdminRole::Layanan->value)
        ->assertJsonPath('data.role_label', 'Operator Layanan')
        ->assertJsonPath('data.must_change_password', true);

    $temporaryPassword = $created->json('temporary_password');
    $createdUserId = $created->json('data.id');
    expect(strlen($temporaryPassword))->toBe(12);

    $createdUser = User::findOrFail($createdUserId);
    expect(Hash::check($temporaryPassword, $createdUser->password))->toBeTrue();

    // Update role & deactivate
    $this->withToken($token)
        ->patchJson("/api/admin/users/{$createdUserId}", [
            'role' => AdminRole::Operasional->value,
            'is_active' => false,
        ])
        ->assertOk()
        ->assertJsonPath('data.role', AdminRole::Operasional->value)
        ->assertJsonPath('data.role_label', 'Operator Operasional')
        ->assertJsonPath('data.is_active', false);

    // Reset password generates a new temp password & revokes sessions
    issueAdminToken($createdUser);
    $reset = $this->withToken($token)
        ->postJson("/api/admin/users/{$createdUserId}/reset-password")
        ->assertOk()
        ->assertJsonPath('data.must_change_password', true);

    $resetPassword = $reset->json('temporary_password');
    expect($resetPassword)->not->toBe($temporaryPassword)
        ->and($createdUser->fresh()->tokens()->count())->toBe(0);

    // Super admin cannot deactivate or demote themselves
    $this->withToken($token)
        ->patchJson("/api/admin/users/{$superAdmin->id}", ['is_active' => false])
        ->assertStatus(422);

    $this->withToken($token)
        ->patchJson("/api/admin/users/{$superAdmin->id}", ['role' => AdminRole::Operasional->value])
        ->assertStatus(422);
});

it('resets an admin password and revokes sessions via artisan command', function () {
    $admin = User::factory()->admin(AdminRole::SuperAdmin->value)->create([
        'email' => 'kepala@bmkg.go.id',
        'password' => 'OldSecret1',
        'is_active' => false,
    ]);
    issueAdminToken($admin);

    $this->artisan('app:reset-password-admin', ['email' => 'kepala@bmkg.go.id'])
        ->expectsQuestion('Password baru (minimal 8 karakter, huruf & angka)', 'BaruAman123')
        ->expectsQuestion('Konfirmasi password baru', 'BaruAman123')
        ->assertSuccessful();

    $admin->refresh();
    expect(Hash::check('BaruAman123', $admin->password))->toBeTrue()
        ->and($admin->is_active)->toBeTrue()
        ->and($admin->must_change_password)->toBeTrue()
        ->and($admin->tokens()->count())->toBe(0);
});
