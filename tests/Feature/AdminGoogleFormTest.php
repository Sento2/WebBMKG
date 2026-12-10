<?php

use App\Models\AdminActivityLog;
use App\Models\User;
use App\Services\GoogleDriveService;
use App\Services\GoogleSheetsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

const TEST_GOOGLE_PRIVATE_KEY = <<<'PEM'
-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA4b5r4bOoda3lGoIpl2L37izfv3LJ3fwj1KifF669qpoqcrNf
kT7ueykmtoPgcP1i2KRTCXzv2fXoZXNBaeIwGCwVKzoVUX86gPPvZrxYHbZYahTw
zsdGmJiXxoE/PJms2kme1rZyERr/9qgAcai4BZafKlsvyz5dzmzcqbj3itN19AiP
thXJAuz97zri5r/LoL6C6/CBE//aXkikZ25QwTedi11NnpztxJDxES2gbUKs7QLm
V9+h21DNI1JXcnnN0klmzuyV0K7r0DGClQZOeYjj2FxrjqYTYGx5SuykA3ru8U3E
P0wpYlysnzzgf5qohcQxdsQA6Gi9sqSpGkPJgQIDAQABAoIBAAdcSv52mgwvPbh/
7Lz+yTx6+lcu1hnuuBjdoCVYqV7EDNUFV/z/hy1dHcHm+iUY//V2Iy58pEHwOJIB
QG1kRoLtQgnxKIOKIVVVztUj2EAsw0R/NwxY90pvtEgwy+ftD1OlQaB43a6E2bp4
Rx5tnMVy4DD0fPIUsCCUUFwY17pvI7hW1PqK5G03v6i8D1+OS8NHLqi3liZGLuvz
7aDzLAKKZDOvcxk4CAi3P1OWQGfaoz+gYvvJzg6BnFeNzuo645q1+Yiv4FQdBW3M
o7tA//1spz/zg8FBOCi5TfXGXMyGT2mlcTy5ChrWLzVReacUYoNpda7RhS1Cy9QJ
KAo50IkCgYEA/AFfI5l0GgUg6whwYgE2zLTbVUliKGMKADHwyVHFQR3r0tcy2j9V
XxkjNSaln4muEaeSgNHv0vGdC3DbMbvA849JVkCY0JyRS4+ftOKuGX0hE06tgQqP
eirJYimP1/Qun35PbkZoWnSJYM7NY6X99wmt+qe7HjK4DgjyD5CtlEkCgYEA5VJ7
QsP6rzuX8fVOPen2ZVuEyFNDYcSVNYzYkoPEOxXSoP0i8a6pgmPu/o91RTzjFDVx
wtefHF841DOfeqXtsJLtlgKPXphcwZA+emcYwg+STuKxmhUJJWnf7WKV43MQeinb
eQJdroH4P9lHX26rjW8XcheI9BtrZoeKjBLtG3kCgYAkHFI0uLWBUQDRjQkFkiT3
Gmdfhj9xiBeTxZQ6VOROG2qCcOHRkke6c9CuuhX7kXAHCZsdqHeUI5kcXZSbQMs6
W2rn2CPNqNHNIQyCkATglCScLqcAGbJLkDwBO/FnwY64vhHFvIMRiydwXtHhmJSW
xKVQiJ5wilYDdNay0kl9OQKBgQCHLoUcyXx4We/rIQj7dHTcMQPoNzUMaB7xD1MH
o4dEsUuVvUMhJy4jgBd9lkGyC/9shUjHa+YOio9sf/XuDew835AQkvfC8pwTOp2p
+CZfF2DPAdFiHC5lELGBNVFYYBcBfLU081EYMuONd98cAZg9apRunDMOey9npFTm
161QOQKBgQC6rbvUnn9W+PL2vs/XRKfJM8Ycg8VCjPO5atbNsDEcRYlAliSl7RQ+
xGn5vE5+m2vmzjxzDjluaIs1gGRzeXt/ZXOiINCVoLBTcifZ1Vll+YstvZIDppRd
NqOiUbDMXYynccGqJ7PDWevvLSMfAxNqCtzCleBMz0mIV3Bo7QrkVA==
-----END RSA PRIVATE KEY-----
PEM;

beforeEach(function (): void {
    config()->set('services.google_sheets.credentials', json_encode(['client_email' => 'test-service-account@example.iam.gserviceaccount.com', 'private_key' => TEST_GOOGLE_PRIVATE_KEY], JSON_THROW_ON_ERROR));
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

        return ($request->data()['valueInputOption'] ?? null) === 'RAW'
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
    $this->app['auth']->forgetGuards();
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

it('returns immediately without hitting Google Sheets when cache_only is requested and cache is empty', function (): void {
    Http::fake();

    $this->withToken(googleAdminToken())
        ->getJson('/api/admin/gform/inbox?status=Baru&cache_only=1')
        ->assertOk()
        ->assertJsonPath('data.meta.total', 0)
        ->assertJsonPath('data.cache_empty', true);

    Http::assertNothingSent();
});

it('reuses the cached Google access token across sheet reads', function (): void {
    fakeGoogleSheet([completeHeaders(), completeRow()]);
    $service = app(GoogleSheetsService::class);

    $service->inbox(fresh: true);
    $service->inbox(fresh: true);

    $tokenRequests = collect(Http::recorded())
        ->filter(fn (array $pair): bool => $pair[0]->url() === 'https://oauth2.googleapis.com/token')
        ->count();
    expect($tokenRequests)->toBe(1);
});

it('warms the admin Google Sheets cache so the inbox is served from cache', function (): void {
    config()->set('services.google_sheets.kritik.gid', '');
    fakeGoogleSheet([completeHeaders(), completeRow()]);

    $this->artisan('app:warm-admin-cache')->assertSuccessful();

    Http::fake();
    $this->withToken(googleAdminToken())
        ->getJson('/api/admin/gform/inbox?status=Baru&cache_only=1')
        ->assertOk()
        ->assertJsonPath('data.meta.total', 1);
    Http::assertNothingSent();
});

it('exposes the optional Link Edit column in submission detail for applicant revisions', function (): void {
    $timestamp = '2026-10-21 08:00:00';
    $headers = [...completeHeaders(), 'Link Edit'];
    $row = [...completeRow($timestamp, 'Baru'), 'https://docs.google.com/forms/d/e/test-form/viewform?edit2=abc123'];
    fakeGoogleSheet([$headers, $row]);

    $rowKey = sha1($timestamp.'pemohon@example.com');
    $this->withToken(googleAdminToken())
        ->getJson("/api/admin/gform/data-akademik/{$rowKey}")
        ->assertOk()
        ->assertJsonPath('data.edit_url', 'https://docs.google.com/forms/d/e/test-form/viewform?edit2=abc123');
});

it('proxies private Google Drive applicant files for authenticated admins only', function (): void {
    $fileId = '1AbCdEfGhIjKlMnOpQrStUvWxYz';

    // Guest is rejected
    $this->getJson("/api/admin/gform/drive-file/{$fileId}")->assertUnauthorized();

    $driveMock = Mockery::mock(GoogleDriveService::class);
    $driveMock->shouldReceive('fetchFile')
        ->once()
        ->with($fileId)
        ->andReturn([
            'name' => 'ktp-pemohon.jpg',
            'mime_type' => 'image/jpeg',
            'content' => 'fake-jpeg-bytes',
        ]);
    $this->app->instance(GoogleDriveService::class, $driveMock);

    $response = $this->withToken(googleAdminToken())
        ->get("/api/admin/gform/drive-file/{$fileId}");

    $response->assertOk()
        ->assertHeader('Content-Type', 'image/jpeg')
        ->assertHeader('X-Content-Type-Options', 'nosniff');
    expect($response->getContent())->toBe('fake-jpeg-bytes');
});
