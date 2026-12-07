<?php

namespace App\Console\Commands;

use App\Enums\AdminRole;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class BuatAdmin extends Command
{
    protected $signature = 'app:buat-admin {--must-change-password : Wajibkan admin mengganti password saat login pertama}';

    protected $description = 'Membuat akun admin secara interaktif tanpa menimpa akun yang sudah ada';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->ask('Email admin')));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Format email tidak valid.');

            return self::FAILURE;
        }

        if (User::where('email', $email)->exists()) {
            $this->error('Email tersebut sudah terdaftar. Tidak ada akun yang diubah.');

            return self::FAILURE;
        }

        $name = trim((string) $this->ask('Nama admin', 'Admin BMKG'));
        $role = $this->choice(
            'Role admin',
            AdminRole::values(),
            0,
        );
        $position = trim((string) $this->ask('Jabatan / Unit (opsional)', ''));
        $phone = trim((string) $this->ask('Nomor HP (opsional)', ''));
        $password = (string) $this->secret('Password (minimal 8 karakter, huruf & angka)');
        $confirmation = (string) $this->secret('Konfirmasi password');

        if ($password === '' || $password !== $confirmation) {
            $this->error('Password kosong atau konfirmasi password tidak cocok.');

            return self::FAILURE;
        }

        if (strlen($password) < 8 || ! preg_match('/[A-Za-z]/', $password) || ! preg_match('/\d/', $password)) {
            $this->error('Password minimal 8 karakter dan wajib mengandung huruf serta angka.');

            return self::FAILURE;
        }

        $user = User::create([
            'name' => $name !== '' ? $name : 'Admin BMKG',
            'email' => $email,
            'password' => Hash::make($password),
            'is_admin' => true,
            'role' => $role,
            'position' => $position !== '' ? $position : null,
            'phone' => $phone !== '' ? $phone : null,
            'is_active' => true,
            'must_change_password' => (bool) $this->option('must-change-password'),
            'email_verified_at' => now(),
        ]);

        $this->info("Akun admin berhasil dibuat ({$user->email} - {$user->adminRole()->label()}).");

        return self::SUCCESS;
    }
}
