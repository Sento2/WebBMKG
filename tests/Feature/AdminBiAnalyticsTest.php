<?php

use App\Enums\AdminRole;
use App\Models\PtspAnalyticsRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;

uses(RefreshDatabase::class);

function biToken(string $role = 'super_admin'): string
{
    $user = User::factory()->admin($role)->create();

    return $user->createToken('admin-panel', ['admin'])->plainTextToken;
}

it('allows super admin and layanan to access BI analytics', function () {
    $this->withToken(biToken(AdminRole::SuperAdmin->value))
        ->getJson('/api/admin/bi/summary')
        ->assertOk();

    auth()->forgetGuards();

    $this->withToken(biToken(AdminRole::Layanan->value))
        ->getJson('/api/admin/bi/summary')
        ->assertOk();
});

it('forbids operasional admin from accessing BI analytics', function () {
    $this->withToken(biToken(AdminRole::Operasional->value))
        ->getJson('/api/admin/bi/summary')
        ->assertForbidden();
});

it('imports semicolon-delimited Indonesian Excel CSV idempotently and computes OLAP KPIs and insights', function () {
    $token = biToken(AdminRole::Layanan->value);

    $csv = implode("\n", [
        'tanggal;layanan;nama_pemohon;instansi;status;jumlah_unit;nominal_pnbp;tanggal_selesai;kode_tiket',
        '2025-01-10;Data Akademik;Rina Mahasiswa;Universitas Tadulako;Data dikirim;1;0;2025-01-11;PTSP-001',
        '15 Januari 2025;Skripsi Curah Hujan;Budi Mahasiswa;Universitas Tadulako;Data dikirim;1;0;2025-01-17;PTSP-002',
        '12/02/2025;Klaim Asuransi;Siti Rahma;PT Asuransi Nusantara;Data dikirim;2;Rp 350.000;2025-02-14;PTSP-003',
        '2025-03-05;Cuaca Pelayaran;Capt. Agus;PT Pelayaran Sulteng;Billing dikirim;1;250000;;PTSP-004',
        '2025-03-20;Jasa Konsultasi;Andi Proyek;PT Industri Palu;Lunas;1;3750000;2025-03-24;PTSP-005',
    ]);

    $file = UploadedFile::fake()->createWithContent('rekap-2025.csv', $csv);

    $this->withToken($token)
        ->post('/api/admin/bi/import-csv', ['file' => $file])
        ->assertOk()
        ->assertJsonPath('data.inserted', 5)
        ->assertJsonPath('data.updated', 0)
        ->assertJsonPath('data.skipped', 0);

    // Re-importing the exact same CSV updates existing rows without creating duplicates
    $fileAgain = UploadedFile::fake()->createWithContent('rekap-2025.csv', $csv);
    $this->withToken($token)
        ->post('/api/admin/bi/import-csv', ['file' => $fileAgain])
        ->assertOk()
        ->assertJsonPath('data.inserted', 0)
        ->assertJsonPath('data.updated', 5);

    expect(PtspAnalyticsRecord::count())->toBe(5);

    $summary = $this->withToken($token)
        ->getJson('/api/admin/bi/summary?year=2025')
        ->assertOk();

    $summary
        ->assertJsonPath('data.kpis.total_requests', 5)
        ->assertJsonPath('data.kpis.free_service_requests', 2)
        ->assertJsonPath('data.kpis.paid_service_requests', 3)
        ->assertJsonPath('data.kpis.realized_pnbp', 4100000)
        ->assertJsonPath('data.kpis.pending_pnbp', 250000)
        ->assertJsonPath('data.kpis.pending_billing_count', 1)
        ->assertJsonPath('data.kpis.completed_count', 3)
        ->assertJsonPath('data.kpis.completion_rate', 60)
        ->assertJsonPath('data.by_service.0.service_key', 'data-akademik')
        ->assertJsonPath('data.by_service.0.requests', 2);

    $insights = $summary->json('data.insights');
    expect($insights)->not->toBeEmpty()
        ->and(collect($insights)->pluck('title')->implode(' '))->toContain('Pola Volume vs Kontribusi PNBP');
});

it('supports creating, updating real PNBP nominal, deleting, and downloading BI CSV template and export', function () {
    $token = biToken(AdminRole::SuperAdmin->value);

    $created = $this->withToken($token)
        ->postJson('/api/admin/bi/records', [
            'request_date' => '2026-04-01',
            'service_key' => 'klimatologi',
            'applicant_name' => '=TestFormula',
            'organization' => 'PT Asuransi Jaya',
            'status' => 'Billing dikirim',
            'quantity' => 1,
            'pnbp_amount' => 175000,
        ])
        ->assertCreated()
        ->assertJsonPath('data.pnbp_amount', 175000)
        ->assertJsonPath('data.applicant_segment', 'Asuransi');

    $recordId = $created->json('data.id');

    $this->withToken($token)
        ->patchJson("/api/admin/bi/records/{$recordId}", [
            'status' => 'Data dikirim',
            'quantity' => 3,
            'pnbp_amount' => 525000,
            'completed_at' => '2026-04-04',
        ])
        ->assertOk()
        ->assertJsonPath('data.pnbp_amount', 525000)
        ->assertJsonPath('data.lead_time_days', 3)
        ->assertJsonPath('data.is_estimated_amount', false);

    $this->withToken($token)
        ->get('/api/admin/bi/template.csv')
        ->assertOk()
        ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    $export = $this->withToken($token)
        ->get('/api/admin/bi/export.csv')
        ->assertOk();

    expect($export->streamedContent())->toContain("'=TestFormula");

    $this->withToken($token)
        ->deleteJson("/api/admin/bi/records/{$recordId}")
        ->assertOk();

    expect(PtspAnalyticsRecord::count())->toBe(0);
});
