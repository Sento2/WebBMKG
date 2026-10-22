<?php

use App\Models\User;
use AppModels\AdminActivityLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
    openssl_pkey_export($key, $privateKey);
    config()->set('services.google_sheets.credentials', json_encode(['client_email' => 'test-service-account@example.iam.gserviceaccount.com', 'private_key' => $privateKey], JSON_THROW_ON_ERROR));
    config()->set('services.google_sheets.spreadsheet_id', 'test-spreadsheet');
    config()->set('services.google_sheets.services', ['data-akademik' => ['label' => 'Data Akademik', 'form_url' => '', 'sheet_url' => '', 'gid' => '123456789']]);
    config()->set('services.google_sheets.statuses', ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim', 'Ditolak']);
    config()->set('services.google_sheets.log_tab', 'Log Perubahan');
    Cache::flush();
});

function googleAdminToken(bool $isAdmin = true): string
{
    $user = User::factory()->create(['is_admin' => $isAdmin]);

    return $user->createToken('test-admin', ['admin'])->plainTextToken;
}

function fakeGoogleSheet(array $values, array $logValues = [['Waktu', 'Admin', 'Layanan', 'Kode Tiket', 'Dari', 'Ke', 'Catatan Singkat']]): void
{
    Http::fake(function (HttpRequest $request) use ($values, $logValues) {
        if ($request->url() === 'https://oauth2.googleapis.com/token') {
            return Http::response(['access_token' => 'test-access-token'], 200);
        }
        if (str_contains($request->url(), '/values:batchUpdate')) {
            return Http::response(['responses' => [['updatedCells' => 1]]], 200);
        }
        if (str_contains($request->url(), 'Log%20Perubahan') || str_contains($request->url(), 'Log%27Perubahan')) {
            return Http::response(['values' => $logValues], 200);
        }
        if (str_contains($request->url(), '/values/')) {
            return Http::response(['values' => $values], 200);
        }

        return Http::response(['sheets' => [
            ['properties' => ['sheetId' => 123456789, 'title' => 'Form Data Akademik']],
            ['properties' => ['sheetId' => 987654321, 'title' => 'Log Perubahan']],
        ]], 200);
    });
}

function completeHeaders(): array
{
    return ['Timestamp', 'Email', 'Nama', 'WhatsApp', 'Status', 'Catatan', 'Kode Billing', 'Tanggal Billing', 'Diubah Oleh', 'Diubah Pada'];
}

function completeRow(string $timestamp = '2026-10-21 08:00:00', string $status = ''): array
{
    return [$timestamp, 'pemohon@example.com', 'Pemohon', '081234567890', $status, '', '', '', '', ''];
}

it('aggregates rows and uses a stable ticket key independent of row number', function (): void {
    $timestamp = '2026-10-21 08:00:00';
    fakeGoogleSheet([completeHeaders(), completeRow($timestamp)]);
    $response = $this->withToken(googleAdminToken())->getJson('/api/admin/gform/inbox');
    $response->assertOk()->assertJsonPath('data.items.0.ticket_code', 'PTSP-'.strtoupper(substr(sha1($timestamp.'pemohon@example.com'), 0, 6)))->assertJsonPath('data.items.0.status', 'Baru')->assertJsonPath('data.summary.statuses.Baru', 1);
});

it('rejects a sheet without the six editable columns as read-only', function (): void {
    $timestamp = '2026-10-21 08:00:00';
    fakeGoogleSheet([['Timestamp', 'Email', 'Nama'], [$timestamp, 'pemohon@example.com', 'Pemohon']]);
    $this->withToken(googleAdminToken())->patchJson('/api/admin/gform/data-akademik/'.sha1($timestamp.'pemohon@example.com'), ['status' => 'Diverifikasi', 'catatan' => '', 'kode_billing' => '', 'token_versi' => str_repeat('a', 64)])->assertStatus(422)->assertJsonPath('message', 'Kolom Status belum ada di tab Form Data Akademik');
});

it('rejects invalid status, billing code, and client supplied billing date', function (): void {
    $this->withToken(googleAdminToken())->patchJson('/api/admin/gform/data-akademik/'.str_repeat('a', 40), ['status' => 'Selesai', 'catatan' => '', 'kode_billing' => 'BILL/001', 'tanggal_billing' => '2026-01-01', 'token_versi' => str_repeat('a', 64)])->assertUnprocessable()->assertJsonValidationErrors(['status', 'kode_billing', 'tanggal_billing']);
});

it('writes only the six allowed cells using RAW and fills billing date automatically', function (): void {
    $timestamp = '2026-10-21 08:00:00';
    fakeGoogleSheet([completeHeaders(), completeRow($timestamp)]);
    $rowKey = sha1($timestamp.'pemohon@example.com');
    $token = hash('sha256', implode("\x1F", ['Baru', '', '', '', '', '']));
    $this->withToken(googleAdminToken())->patchJson('/api/admin/gform/data-akademik/'.$rowKey, ['status' => 'Billing dikirim', 'catatan' => 'Silakan lakukan pembayaran.', 'kode_billing' => 'BILL-001', 'token_versi' => $token])->assertOk();
    Http::assertSent(function (HttpRequest $request): bool {
        if (! str_contains($request->url(), '/values:batchUpdate')) {
            return false;
        }
        $ranges = array_column($request->data()['data'] ?? [], 'range');
        $values = array_column($request->data()['data'] ?? [], 'values');

        return $request->data('valueInputOption') === 'RAW'
            && count($ranges) === 6
            && $ranges === ["'Form Data Akademik'!E2", "'Form Data Akademik'!F2", "'Form Data Akademik'!G2", "'Form Data Akademik'!H2", "'Form Data Akademik'!I2", "'Form Data Akademik'!J2"]
            && $values[2][0][0] === 'BILL-001'
            && preg_match('/^\d{4}-\d{2}-\d{2}$/', $values[3][0][0]) === 1;
    });

    Http::assertSent(function (HttpRequest $request): bool {
        if (! str_contains($request->url(), '/values:batchUpdate')) {
            return false;
        }

        return str_contains((string) ($request->data()['data'][0]['range'] ?? ''), 'Log%20Perubahan')
            || str_contains((string) ($request->data()['data'][0]['range'] ?? ''), 'Log Perubahan');
    });
});

it('returns conflict without writing when the token is stale', function (): void {
    $timestamp = '2026-10-21 08:00:00';
    fakeGoogleSheet([completeHeaders(), completeRow($timestamp, 'Lunas')]);
    $this->withToken(googleAdminToken())->patchJson('/api/admin/gform/data-akademik/'.sha1($timestamp.'pemohon@example.com'), ['status' => 'Data dikirim', 'catatan' => '', 'kode_billing' => '', 'token_versi' => str_repeat('a', 64)])->assertStatus(409)->assertJsonPath('message', 'Data berubah, muat ulang');
    Http::assertNotSent(fn (HttpRequest $request): bool => str_contains($request->url(), '/values:batchUpdate'));
});

it('rejects a non-admin and records activity without applicant data', function (): void {
    $this->withToken(googleAdminToken(false))->getJson('/api/admin/gform/inbox')->assertForbidden();
    $timestamp = '2026-10-21 08:00:00';
    fakeGoogleSheet([completeHeaders(), completeRow($timestamp)]);
    $admin = User::factory()->create(['is_admin' => true]);
    $token = $admin->createToken('test-admin', ['admin'])->plainTextToken;
    $this->withToken($token)->getJson('/api/admin/gform/inbox')->assertOk();
    $activity = AdminActivityLog::query()->where('user_id', $admin->id)->latest('id')->first();
    expect($activity)->not->toBeNull()->and($activity->metadata)->not->toHaveKey('email')->and($activity->metadata)->not->toHaveKey('nama');
});

it('neutralises formula prefixes in CSV exports', function (): void {
    $timestamp = '2026-10-21 08:00:00';
    $row = completeRow($timestamp);
    $row[2] = '=HYPERLINK("https://example.com")';
    fakeGoogleSheet([completeHeaders(), $row]);
    $response = $this->withToken(googleAdminToken())->get('/api/admin/gform/export.csv');
    $response->assertOk();
    expect($response->streamedContent())->toContain("'=HYPERLINK");
});
