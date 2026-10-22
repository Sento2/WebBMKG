<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('profils')->where('id', 1)->update([
            'nama_stasiun' => 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu',
            'nama_lengkap' => 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu',
            'kelas' => 'Kelas I',
            'alamat' => '3WM4+F47, Jl. Abdurahman Saleh, Biroboli, Komplek Bandara Mutiara Palu, Birobuli Utara, Kec. Palu Selatan, Kota Palu, Sulawesi Tengah 94111',
            'telepon' => '+62 851-7756-8820',
            'email' => 'stamet.mutiarapalu@bmkg.go.id',
            'sosial_media' => json_encode([
                'instagram' => 'https://www.instagram.com/cuaca_sulteng/',
                'tiktok' => 'https://www.tiktok.com/@cuaca_sulteng',
            ], JSON_THROW_ON_ERROR),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Contact data is intentionally not restored because the previous values were obsolete.
    }
};
