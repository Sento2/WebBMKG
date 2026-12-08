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
            $table->string('kategori', 50)->default('berita')->change();

            if (! Schema::hasColumn('beritas', 'sub_kategori')) {
                $table->string('sub_kategori', 50)->nullable()->after('kategori');
            }

            $table->index(['kategori', 'sub_kategori'], 'beritas_kategori_sub_kategori_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('beritas', function (Blueprint $table): void {
            $table->dropIndex('beritas_kategori_sub_kategori_index');

            if (Schema::hasColumn('beritas', 'sub_kategori')) {
                $table->dropColumn('sub_kategori');
            }
        });
    }
};
