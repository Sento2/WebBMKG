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
            $table->string('nomor_formulir')->nullable()->after('kode_tiket');
            $table->string('nomor_telepon')->nullable()->after('email_whatsapp');
            $table->string('nomor_fax')->nullable()->after('nomor_telepon');
            $table->string('email')->nullable()->after('nomor_fax');
            $table->string('jabatan')->nullable()->after('nama_institusi');
            $table->text('jenis_data')->nullable()->after('keperluan_data');
            $table->string('periode')->nullable()->after('jenis_data');
            $table->string('lokasi_wilayah')->nullable()->after('periode');
            $table->date('tanggal_pengambilan')->nullable()->after('lokasi_wilayah');
            $table->string('lampiran')->nullable()->after('nomor_surat');
            $table->string('perihal')->nullable()->after('lampiran');
            $table->string('tujuan_surat')->nullable()->after('perihal');
            $table->text('kegiatan')->nullable()->after('tujuan_penggunaan');
            $table->text('deskripsi_kegiatan')->nullable()->after('kegiatan');
            $table->string('nama_penandatangan')->nullable()->after('jabatan');
            $table->string('jabatan_penandatangan')->nullable()->after('nama_penandatangan');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('layanan_data_bmkgs', function (Blueprint $table): void {
            $table->dropColumn([
                'nomor_formulir', 'nomor_telepon', 'nomor_fax', 'email', 'jabatan',
                'jenis_data', 'periode', 'lokasi_wilayah', 'tanggal_pengambilan',
                'lampiran', 'perihal', 'tujuan_surat', 'kegiatan', 'deskripsi_kegiatan',
                'nama_penandatangan', 'jabatan_penandatangan',
            ]);
        });
    }
};
