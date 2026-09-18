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
        Schema::table('layanan_data_bmkgs', function (Blueprint $table): void {
            $table->string('kategori_pemohon')->default('umum')->after('nama_lengkap');
            $table->string('nama_institusi')->nullable()->after('kategori_pemohon');
            $table->string('nomor_identitas')->nullable()->after('nama_institusi');
            $table->text('alamat')->nullable()->after('nomor_identitas');
            $table->text('tujuan_penggunaan')->nullable()->after('keperluan_data');
            $table->string('nomor_surat')->nullable()->after('tujuan_penggunaan');
            $table->date('tanggal_surat')->nullable()->after('nomor_surat');
            $table->string('file_kartu_mahasiswa')->nullable()->after('file_ktp_surat');
            $table->string('file_surat_permohonan')->nullable()->after('file_kartu_mahasiswa');
            $table->unsignedInteger('tarif')->default(0)->after('file_surat_permohonan');
            $table->boolean('gratis')->default(false)->after('tarif');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('layanan_data_bmkgs', function (Blueprint $table): void {
            $table->dropColumn([
                'kategori_pemohon', 'nama_institusi', 'nomor_identitas', 'alamat',
                'tujuan_penggunaan', 'nomor_surat', 'tanggal_surat', 'file_kartu_mahasiswa',
                'file_surat_permohonan', 'tarif', 'gratis',
            ]);
        });
    }
};
