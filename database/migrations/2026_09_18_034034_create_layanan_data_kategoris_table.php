<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('layanan_data_kategoris', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('nama');
            $table->text('deskripsi');
            $table->json('contoh_data');
            $table->json('format');
            $table->string('status');
            $table->string('endpoint')->nullable();
            $table->timestamps();
        });

        $now = now();
        DB::table('layanan_data_kategoris')->insert([
            ['slug' => 'meteorologi', 'nama' => 'Data Meteorologi', 'deskripsi' => 'Data pengamatan dan informasi cuaca wilayah Sulawesi Tengah.', 'contoh_data' => json_encode(['suhu udara', 'kelembapan udara', 'curah hujan', 'angin', 'jarak pandang']), 'format' => json_encode(['CSV', 'XLSX', 'PDF']), 'status' => 'tersedia melalui permohonan data', 'endpoint' => null, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'klimatologi', 'nama' => 'Data Klimatologi', 'deskripsi' => 'Data unsur iklim dan analisis klimatologi untuk kebutuhan penelitian atau perencanaan.', 'contoh_data' => json_encode(['curah hujan bulanan', 'suhu maksimum dan minimum', 'hari hujan', 'normal iklim']), 'format' => json_encode(['CSV', 'XLSX', 'PDF']), 'status' => 'tersedia melalui permohonan data', 'endpoint' => null, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'kualitas-udara', 'nama' => 'Data Kualitas Udara', 'deskripsi' => 'Informasi kualitas udara dan parameter pencemar yang tersedia dari pengamatan BMKG.', 'contoh_data' => json_encode(['PM10', 'PM2.5', 'ISPU', 'jarak pandang']), 'format' => json_encode(['CSV', 'XLSX', 'PDF']), 'status' => 'tersedia melalui permohonan data', 'endpoint' => null, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'maritim', 'nama' => 'Data Maritim', 'deskripsi' => 'Data cuaca dan kondisi perairan untuk kebutuhan pelayaran dan kegiatan pesisir.', 'contoh_data' => json_encode(['tinggi gelombang', 'arah dan kecepatan angin', 'cuaca perairan', 'pasang surut']), 'format' => json_encode(['CSV', 'XLSX', 'PDF']), 'status' => 'tersedia melalui permohonan data', 'endpoint' => null, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'penerbangan', 'nama' => 'Data Penerbangan', 'deskripsi' => 'Data meteorologi penerbangan untuk keselamatan dan operasional bandar udara.', 'contoh_data' => json_encode(['METAR', 'SPECI', 'TAF', 'angin', 'jarak pandang']), 'format' => json_encode(['CSV', 'XLSX', 'PDF']), 'status' => 'tersedia melalui permohonan data', 'endpoint' => null, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'citra-satelit', 'nama' => 'Citra Satelit', 'deskripsi' => 'Citra satelit untuk pemantauan awan dan kondisi atmosfer wilayah Sulawesi Tengah.', 'contoh_data' => json_encode(['citra awan', 'citra inframerah', 'citra uap air']), 'format' => json_encode(['PNG', 'JPG', 'GeoTIFF']), 'status' => 'tersedia sesuai periode dan sumber data', 'endpoint' => null, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'karhutla', 'nama' => 'Data Kebakaran Hutan dan Lahan', 'deskripsi' => 'Indeks dan peta tingkat bahaya kebakaran hutan dan lahan dari sistem Spartan BMKG.', 'contoh_data' => json_encode(['FFMC', 'DMC', 'DC', 'BUI', 'ISI', 'FWI']), 'format' => json_encode(['PNG', 'JSON']), 'status' => 'tersedia melalui API publik karhutla', 'endpoint' => '/api/karhutla', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('layanan_data_kategoris');
    }
};
