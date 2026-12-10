<?php

namespace App\Services;

use App\Exceptions\GoogleDriveException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class GoogleDriveService
{
    private const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';

    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';

    private const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

    private const FILES_API_URL = 'https://www.googleapis.com/drive/v3/files';

    /**
     * Upload a PDF file into the configured BMKG Google Drive folder and make it publicly viewable.
     *
     * @return array{id: string, name: string, url: string}
     */
    public function uploadPdf(UploadedFile $file, string $displayName, ?string $folderId = null): array
    {
        $targetFolderId = trim((string) ($folderId ?? config('services.google_drive.peraturan_folder_id')));

        if ($targetFolderId === '') {
            throw new GoogleDriveException(
                'GOOGLE_DRIVE_PERATURAN_FOLDER_ID belum diatur di .env. Atur ID folder Shared Drive BMKG terlebih dahulu.',
                500
            );
        }

        $token = $this->accessToken();
        $fileName = $this->buildPdfFilename($displayName, $file->getClientOriginalName());
        $binary = $file->get();

        if (! is_string($binary) || $binary === '') {
            throw new GoogleDriveException('File PDF tidak dapat dibaca atau kosong.', 422);
        }

        $boundary = 'webbmkg_drive_'.Str::random(24);
        $metadataJson = json_encode([
            'name' => $fileName,
            'mimeType' => 'application/pdf',
            'parents' => [$targetFolderId],
        ], JSON_THROW_ON_ERROR);

        $body = "--{$boundary}\r\n"
            ."Content-Type: application/json; charset=UTF-8\r\n\r\n"
            .$metadataJson."\r\n"
            ."--{$boundary}\r\n"
            ."Content-Type: application/pdf\r\n\r\n"
            .$binary."\r\n"
            ."--{$boundary}--";

        try {
            $response = Http::withToken($token)
                ->acceptJson()
                ->connectTimeout(10)
                ->timeout(60)
                ->withBody($body, "multipart/related; boundary={$boundary}")
                ->post(self::UPLOAD_URL.'?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink');
        } catch (ConnectionException $exception) {
            throw new GoogleDriveException('Tidak dapat terhubung ke Google Drive. Coba lagi beberapa saat.', 503, $exception);
        }

        if ($response->failed()) {
            $this->throwUploadError($response->status(), $response->body());
        }

        $fileId = trim((string) $response->json('id'));
        $uploadedName = trim((string) $response->json('name')) ?: $fileName;
        $webViewLink = trim((string) $response->json('webViewLink')) ?: "https://drive.google.com/file/d/{$fileId}/view";

        if ($fileId === '') {
            throw new GoogleDriveException('Google Drive tidak mengembalikan ID file setelah upload.', 502);
        }

        $this->ensurePublicReadPermission($token, $fileId);

        return [
            'id' => $fileId,
            'name' => $uploadedName,
            'url' => $webViewLink,
        ];
    }

    /**
     * Best-effort delete of a Google Drive file when a regulation PDF is replaced or removed.
     */
    public function deleteFile(string $fileId): void
    {
        $cleanId = trim($fileId);

        if ($cleanId === '') {
            return;
        }

        try {
            $token = $this->accessToken();
            Http::withToken($token)
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(15)
                ->delete(self::FILES_API_URL.'/'.rawurlencode($cleanId).'?supportsAllDrives=true');
        } catch (Throwable) {
            // Do not block deletion/update if the Drive file was already removed manually.
        }
    }

    public static function extractFileId(?string $url): ?string
    {
        $raw = trim((string) $url);

        if ($raw === '') {
            return null;
        }

        if (preg_match('#/file/d/([a-zA-Z0-9_-]{10,})#', $raw, $matches) === 1) {
            return $matches[1];
        }

        if (preg_match('#[?&]id=([a-zA-Z0-9_-]{10,})#', $raw, $matches) === 1) {
            return $matches[1];
        }

        if (preg_match('#/d/([a-zA-Z0-9_-]{10,})#', $raw, $matches) === 1) {
            return $matches[1];
        }

        return null;
    }

    public static function previewUrl(?string $driveId, ?string $fallbackUrl = null): ?string
    {
        $id = $driveId ?: self::extractFileId($fallbackUrl);

        if ($id) {
            return "https://drive.google.com/file/d/{$id}/preview";
        }

        return $fallbackUrl ?: null;
    }

    public static function downloadUrl(?string $driveId, ?string $fallbackUrl = null): ?string
    {
        $id = $driveId ?: self::extractFileId($fallbackUrl);

        if ($id) {
            return "https://drive.google.com/uc?export=download&id={$id}";
        }

        return $fallbackUrl ?: null;
    }

    public static function thumbnailUrl(?string $driveId, ?string $fallbackUrl = null): ?string
    {
        $id = $driveId ?: self::extractFileId($fallbackUrl);

        if ($id) {
            return "https://drive.google.com/thumbnail?id={$id}&sz=w800";
        }

        return null;
    }

    private function ensurePublicReadPermission(string $token, string $fileId): void
    {
        try {
            Http::withToken($token)
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(15)
                ->post(self::FILES_API_URL.'/'.rawurlencode($fileId).'/permissions?supportsAllDrives=true', [
                    'role' => 'reader',
                    'type' => 'anyone',
                ]);
        } catch (Throwable) {
            // If parent Shared Drive folder already inherits public viewing, continue gracefully.
        }
    }

    private function throwUploadError(int $status, string $body): never
    {
        if ($status === 401) {
            throw new GoogleDriveException('Token Google Drive tidak valid atau kedaluwarsa.', 401);
        }

        if ($status === 403 && str_contains($body, 'storageQuotaExceeded')) {
            throw new GoogleDriveException(
                'Service Account tidak memiliki kuota di My Drive biasa. Pastikan GOOGLE_DRIVE_PERATURAN_FOLDER_ID mengarah ke folder di Shared Drive (Drive Bersama) BMKG.',
                403
            );
        }

        if ($status === 403) {
            throw new GoogleDriveException(
                'Akses upload ke Google Drive ditolak. Pastikan Google Drive API aktif dan Service Account diberi peran Content Manager/Editor di folder tujuan.',
                403
            );
        }

        if ($status === 404) {
            throw new GoogleDriveException(
                'Folder Google Drive tidak ditemukan. Periksa GOOGLE_DRIVE_PERATURAN_FOLDER_ID dan pastikan sudah dibagikan ke Service Account.',
                404
            );
        }

        throw new GoogleDriveException("Gagal mengunggah PDF ke Google Drive (HTTP {$status}).", 502);
    }

    private function buildPdfFilename(string $displayName, string $originalName): string
    {
        $base = trim($displayName) !== '' ? $displayName : pathinfo($originalName, PATHINFO_FILENAME);
        $slug = Str::slug($base) ?: 'peraturan-bmkg';

        return Str::limit($slug, 100, '').'-'.now()->format('Ymd-His').'.pdf';
    }

    private function accessToken(): string
    {
        $credentials = $this->credentials();
        $tokenCacheKey = 'google-drive:access-token:'.sha1($credentials['client_email']);
        $cachedToken = Cache::get($tokenCacheKey);

        if (is_string($cachedToken) && $cachedToken !== '') {
            return $cachedToken;
        }

        $issuedAt = time();
        $header = $this->base64UrlEncode(json_encode(['alg' => 'RS256', 'typ' => 'JWT'], JSON_THROW_ON_ERROR));
        $claims = $this->base64UrlEncode(json_encode([
            'iss' => $credentials['client_email'],
            'scope' => self::DRIVE_SCOPE,
            'aud' => self::TOKEN_URL,
            'iat' => $issuedAt,
            'exp' => $issuedAt + 3600,
        ], JSON_THROW_ON_ERROR));

        $unsignedToken = $header.'.'.$claims;

        if (! openssl_sign($unsignedToken, $signature, $credentials['private_key'], OPENSSL_ALGO_SHA256)) {
            throw new GoogleDriveException('Private key service account Google tidak dapat digunakan.', 500);
        }

        try {
            $response = Http::asForm()
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(20)
                ->retry(2, 300)
                ->post(self::TOKEN_URL, [
                    'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                    'assertion' => $unsignedToken.'.'.$this->base64UrlEncode($signature),
                ]);
        } catch (ConnectionException $exception) {
            throw new GoogleDriveException('Tidak dapat menjangkau server autentikasi Google.', 503, $exception);
        }

        if ($response->failed()) {
            throw new GoogleDriveException('Autentikasi Service Account Google Drive ditolak. Periksa kredensial dan aktifkan Google Drive API.', 502);
        }

        $token = (string) $response->json('access_token');

        if ($token === '') {
            throw new GoogleDriveException('Respons token Google Drive tidak berisi access_token.', 502);
        }

        $expiresIn = (int) ($response->json('expires_in') ?? 3600);
        Cache::put($tokenCacheKey, $token, now()->addSeconds(max(60, $expiresIn - 300)));

        return $token;
    }

    /**
     * @return array{client_email: string, private_key: string}
     */
    private function credentials(): array
    {
        $source = trim((string) config('services.google_drive.credentials'));

        if ($source === '') {
            throw new GoogleDriveException('GOOGLE_DRIVE_CREDENTIALS / GOOGLE_SHEETS_CREDENTIALS belum diatur di .env.', 500);
        }

        $json = $source;

        if (! str_starts_with($source, '{')) {
            $path = collect(array_unique([$source, base_path($source)]))
                ->first(fn (string $candidate): bool => is_file($candidate));

            if ($path === null) {
                throw new GoogleDriveException('File kunci Service Account Google tidak ditemukan di server.', 500);
            }

            if (! is_readable($path) || ($json = file_get_contents($path)) === false) {
                throw new GoogleDriveException('File kunci Service Account Google tidak dapat dibaca.', 500);
            }
        }

        try {
            $credentials = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (Throwable $exception) {
            throw new GoogleDriveException('Kredensial Google bukan JSON service account yang valid.', 500, $exception);
        }

        $clientEmail = trim((string) ($credentials['client_email'] ?? ''));
        $privateKey = (string) ($credentials['private_key'] ?? '');

        if ($clientEmail === '' || $privateKey === '') {
            throw new GoogleDriveException('Kredensial Google harus memiliki client_email dan private_key.', 500);
        }

        return [
            'client_email' => $clientEmail,
            'private_key' => str_replace(['\\r\\n', '\\n', '\\r'], ["\r\n", "\n", "\r"], $privateKey),
        ];
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }
}
