<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('beritas', function (Blueprint $table): void {
            $table->string('tahun_dokumen', 20)->nullable()->after('sub_kategori');
            $table->string('dokumen_url', 2048)->nullable()->after('gambar_sampul');
            $table->string('dokumen_drive_id', 255)->nullable()->after('dokumen_url');
            $table->string('dokumen_nama', 255)->nullable()->after('dokumen_drive_id');
        });
    }

    public function down(): void
    {
        Schema::table('beritas', function (Blueprint $table): void {
            $table->dropColumn([
                'tahun_dokumen',
                'dokumen_url',
                'dokumen_drive_id',
                'dokumen_nama',
            ]);
        });
    }
};
