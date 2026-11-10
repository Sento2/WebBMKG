<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('struktur_organisasi') || Schema::hasColumn('struktur_organisasi', 'peran')) {
            return;
        }

        Schema::table('struktur_organisasi', function (Blueprint $table): void {
            $table->string('peran', 20)->default('anggota')->after('unit')->index();
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('struktur_organisasi') || ! Schema::hasColumn('struktur_organisasi', 'peran')) {
            return;
        }

        Schema::table('struktur_organisasi', function (Blueprint $table): void {
            $table->dropColumn('peran');
        });
    }
};
