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
        Schema::table('beritas', function (Blueprint $table): void {
            $table->text('ringkasan')->nullable()->after('judul');
            $table->longText('isi')->nullable()->after('konten');
            $table->string('gambar_sampul')->nullable()->after('thumbnail');
            $table->string('penulis')->nullable()->after('published_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('beritas', function (Blueprint $table): void {
            $table->dropColumn(['ringkasan', 'isi', 'gambar_sampul', 'penulis']);
        });
    }
};
