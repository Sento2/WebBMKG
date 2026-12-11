<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('profils', function (Blueprint $table): void {
            $table->string('eskm_url', 500)->nullable()->after('sosial_media');
            $table->string('eskm_periode', 100)->nullable()->after('eskm_url');
        });
    }

    public function down(): void
    {
        Schema::table('profils', function (Blueprint $table): void {
            $table->dropColumn(['eskm_url', 'eskm_periode']);
        });
    }
};
