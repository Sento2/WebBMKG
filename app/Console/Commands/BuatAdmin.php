<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

#[Signature('app:buat-admin')]
#[Description('Membuat akun admin secara interaktif tanpa menimpa akun yang sudah ada')]
class BuatAdmin extends Command
{
    public function handle(): int
    {
        $email = trim((string) $this->ask('Email admin'));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Format email tidak valid.');

            return self::FAILURE;
        }

        if (User::where('email', $email)->exists()) {
            $this->error('Email tersebut sudah terdaftar. Tidak ada akun yang diubah.');

            return self::FAILURE;
        }

        $name = trim((string) $this->ask('Nama admin', 'Admin BMKG'));
        $password = (string) $this->secret('Password');
        $confirmation = (string) $this->secret('Konfirmasi password');

        if ($password === '' || $password !== $confirmation) {
            $this->error('Password kosong atau konfirmasi password tidak cocok.');

            return self::FAILURE;
        }

        User::create([
            'name' => $name !== '' ? $name : 'Admin BMKG',
            'email' => $email,
            'password' => Hash::make($password),
            'is_admin' => true,
            'email_verified_at' => now(),
        ]);

        $this->info('Akun admin berhasil dibuat.');

        return self::SUCCESS;
    }
}
