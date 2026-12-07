<?php

namespace App\Models;

use App\Enums\AdminRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'is_admin',
        'role',
        'phone',
        'position',
        'is_active',
        'must_change_password',
        'password_changed_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'is_active' => 'boolean',
            'must_change_password' => 'boolean',
            'password_changed_at' => 'datetime',
        ];
    }

    public function adminRole(): AdminRole
    {
        return AdminRole::tryFrom((string) $this->role) ?? AdminRole::SuperAdmin;
    }

    public function hasAnyAdminRole(string ...$roles): bool
    {
        if (! $this->is_admin) {
            return false;
        }

        return in_array($this->adminRole()->value, $roles, true);
    }

    /**
     * @return array<int, string>
     */
    public function adminPermissions(): array
    {
        if (! $this->is_admin) {
            return [];
        }

        return $this->adminRole()->permissions();
    }

    /**
     * @return array<string, mixed>
     */
    public function toAdminArray(): array
    {
        $role = $this->adminRole();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $role->value,
            'role_label' => $role->label(),
            'phone' => $this->phone,
            'position' => $this->position,
            'is_active' => (bool) ($this->is_active ?? true),
            'must_change_password' => (bool) ($this->must_change_password ?? false),
            'password_changed_at' => $this->password_changed_at?->toISOString(),
            'permissions' => $role->permissions(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
