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
            $table->integer('jarak_pandang')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cuaca_penerbangans', function (Blueprint $table): void {
            $table->integer('jarak_pandang')->nullable(false)->change();
        });
    }
};
