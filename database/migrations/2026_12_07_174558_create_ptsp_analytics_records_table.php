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
        Schema::create('ptsp_analytics_records', function (Blueprint $table) {
            $table->id();
            $table->string('source', 30)->default('manual')->index();
            $table->string('source_key', 120)->nullable()->unique();
            $table->string('ticket_code', 60)->nullable()->index();
            $table->date('request_date')->index();
            $table->unsignedSmallInteger('year')->index();
            $table->unsignedTinyInteger('month')->index();
            $table->unsignedTinyInteger('quarter')->index();
            $table->string('service_key', 50)->index();
            $table->string('service_label', 100);
            $table->string('applicant_name', 160)->nullable();
            $table->string('organization', 160)->nullable();
            $table->string('applicant_segment', 60)->default('Umum')->index();
            $table->string('status', 40)->default('Baru')->index();
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedBigInteger('unit_price')->default(0);
            $table->unsignedBigInteger('pnbp_amount')->default(0);
            $table->boolean('is_estimated_amount')->default(false);
            $table->string('billing_code', 60)->nullable();
            $table->date('completed_at')->nullable();
            $table->unsignedSmallInteger('lead_time_days')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('imported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ptsp_analytics_records');
    }
};
