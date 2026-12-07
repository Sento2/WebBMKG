<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class ResetPasswordAdmin extends Command
{
    protected $signature = 'app:reset-password-admin
                            {email? : Email akun admin yang akan direset}
                            {--no-force-change : Tidak memaksa admin mengganti password saat login berikutnya}';

    protected $description = 'Mereset password akun admin dari server dan mencabut semua sesi login aktif';

    public function handle(): int
    {
        $email = strtolower(trim((string) ($this->argument('email') ?: $this->ask('Email admin yang akan direset'))));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Format email tidak valid.');

            return self::FAILURE;
        }

        $user = User::query()
            ->where('email', $email)
            ->where('is_admin', true)
            ->first();

        if (! $user) {
            $this->error('Akun admin dengan email tersebut tidak ditemukan.');

            return self::FAILURE;
        }

        $password = (string) $this->secret('Password baru (minimal 8 karakter, huruf & angka)');
        $confirmation = (string) $this->secret('Konfirmasi password baru');

        if ($password === '' || $password !== $confirmation) {
            $this->error('Password kosong atau konfirmasi password tidak cocok.');

            return self::FAILURE;
        }

        if (strlen($password) < 8 || ! preg_match('/[A-Za-z]/', $password) || ! preg_match('/\d/', $password)) {
            $this->error('Password minimal 8 karakter dan wajib mengandung huruf serta angka.');

            return self::FAILURE;
        }

        $mustChange = ! (bool) $this->option('no-force-change');

        $user->update([
            'password' => Hash::make($password),
            'is_active' => true,
            'must_change_password' => $mustChange,
            'password_changed_at' => $mustChange ? null : now(),
        ]);

        $user->tokens()->delete();

        $this->info("Password admin {$user->email} ({$user->adminRole()->label()}) berhasil direset dan seluruh sesi lama dicabut.");

        if ($mustChange) {
            $this->line('Admin wajib mengganti password secara mandiri saat login berikutnya.');
        }

        return self::SUCCESS;
    }
}
