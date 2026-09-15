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
        Schema::create('prakiraan_cuacas', function (Blueprint $table) {
            $table->id();
            $table->string('wilayah');
            $table->dateTime('waktu_prakiraan');
            $table->string('kondisi_cuaca');
            $table->integer('suhu');
            $table->integer('kelembapan');
            $table->integer('kecepatan_angin');
            $table->string('arah_angin');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('prakiraan_cuacas');
    }
};
