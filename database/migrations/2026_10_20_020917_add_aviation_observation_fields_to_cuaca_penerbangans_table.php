<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('cuaca_penerbangans', function (Blueprint $table): void {
            $table->string('arah_angin')->nullable()->after('arah_kecepatan_angin');
            $table->decimal('kecepatan_angin_kmh', 8, 2)->nullable()->after('arah_angin');
            $table->decimal('kelembapan_relatif', 5, 2)->nullable()->after('tekanan_udara');
            $table->boolean('kelembapan_perkiraan')->default(false)->after('kelembapan_relatif');
            $table->string('sumber')->nullable()->after('kelembapan_perkiraan');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cuaca_penerbangans', function (Blueprint $table): void {
            $table->dropColumn(['arah_angin', 'kecepatan_angin_kmh', 'kelembapan_relatif', 'kelembapan_perkiraan', 'sumber']);
        });
    }
};
