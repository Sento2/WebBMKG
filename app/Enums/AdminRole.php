<?php

namespace App\Enums;

enum AdminRole: string
{
    case SuperAdmin = 'super_admin';
    case Operasional = 'operasional';
    case Layanan = 'layanan';

    public function label(): string
    {
        return match ($this) {
            self::SuperAdmin => 'Admin',
            self::Operasional => 'Operator Operasional',
            self::Layanan => 'Operator Layanan',
        };
    }

    /**
     * @return array<int, string>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::SuperAdmin => [
                'dashboard',
                'publikasi',
                'profil',
                'struktur-organisasi',
                'ptsp',
                'ptsp-gform',
                'masukan',
                'analitik-bi',
                'peringatan',
                'cuaca',
                'system',
                'akun',
                'manajemen-akun',
            ],
            self::Operasional => [
                'dashboard',
                'publikasi',
                'profil',
                'struktur-organisasi',
                'akun',
            ],
            self::Layanan => [
                'dashboard',
                'ptsp',
                'ptsp-gform',
                'masukan',
                'analitik-bi',
                'akun',
            ],
        };
    }

    /**
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_map(
            static fn (self $role): string => $role->value,
            self::cases(),
        );
    }
}
