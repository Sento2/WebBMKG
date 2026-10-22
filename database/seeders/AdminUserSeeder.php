<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = trim((string) env('ADMIN_EMAIL', ''));
        $password = (string) env('ADMIN_PASSWORD', '');

        if ($email === '') {
            throw new \RuntimeException('ADMIN_EMAIL harus diisi di file .env sebelum menjalankan seeder admin.');
        }

        if (User::where('email', $email)->exists()) {
            return;
        }

        if ($password === '') {
            throw new \RuntimeException('ADMIN_PASSWORD harus diisi di file .env sebelum menjalankan seeder admin.');
        }

        User::create([
            'name' => env('ADMIN_NAME', 'Admin BMKG'),
            'email' => $email,
            'password' => Hash::make($password),
            'is_admin' => true,
            'email_verified_at' => now(),
        ]);
    }
}
