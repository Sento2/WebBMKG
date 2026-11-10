<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('struktur_organisasi') || Schema::hasColumn('struktur_organisasi', 'kategori')) {
            return;
        }

        Schema::table('struktur_organisasi', function (Blueprint $table): void {
            $table->string('kategori', 32)->default('jabatan_fungsional')->after('peran')->index();
        });

        DB::table('struktur_organisasi')
            ->where('jabatan', 'like', '%Kepala Stasiun%')
            ->update(['kategori' => 'kepala_stasiun']);
        DB::table('struktur_organisasi')
            ->where(function ($query): void {
                $query->where('jabatan', 'like', '%Kepala Tata Usaha%')
                    ->orWhere('jabatan', 'like', '%Kepala Sub Bagian Tata Usaha%');
            })
            ->update(['kategori' => 'kepala_tata_usaha']);
    }

    public function down(): void
    {
        if (! Schema::hasTable('struktur_organisasi') || ! Schema::hasColumn('struktur_organisasi', 'kategori')) {
            return;
        }

        Schema::table('struktur_organisasi', function (Blueprint $table): void {
            $table->dropColumn('kategori');
        });
    }
};
