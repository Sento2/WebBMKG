<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('struktur_organisasi')) {
            return;
        }

        Schema::create('struktur_organisasi', function (Blueprint $table): void {
            $table->id();
            $table->string('nama', 120);
            $table->string('jabatan', 160);
            $table->string('unit', 160)->nullable();
            $table->foreignId('parent_id')->nullable()->constrained('struktur_organisasi')->restrictOnDelete();
            $table->unsignedInteger('urutan')->default(0);
            $table->string('foto_path')->nullable();
            $table->boolean('tampil')->default(true);
            $table->timestamps();
            $table->index(['parent_id', 'urutan']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('struktur_organisasi');
    }
};
