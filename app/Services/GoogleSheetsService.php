<?php

namespace App\Services;

use App\Exceptions\GoogleSheetsException;
use App\Exceptions\GoogleSheetsTabException;
use Carbon\CarbonImmutable;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class GoogleSheetsService
{
    private const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';

    private const SHEETS_API_URL = 'https://sheets.googleapis.com/v4/spreadsheets';

    private const READ_CACHE_SECONDS = 1800;

    private const METADATA_CACHE_SECONDS = 3600;

    /** @return array<int, string> */
    public function tabTitles(?string $spreadsheetId = null): array
    {
        return collect($this->metadata($this->accessToken(), $spreadsheetId))
            ->map(fn (array $tab): string => (string) data_get($tab, 'properties.title'))
            ->filter()
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    public function rows(string $tab, bool $fresh = false): array
    {
        $sheet = $this->readRows($tab, $fresh);
        unset($sheet['_internal_rows']);

        return $sheet;
    }

    /** @return array<string, mixed> */
    public function kritikRows(bool $fresh = false): array
    {
        $sheet = $this->readRows('kritik-masukan', $fresh, $this->kritikSpreadsheetId());
        unset($sheet['_internal_rows']);

        return $sheet;
    }

    /** @return array<string, mixed> */
    public function adminConfiguration(): array
    {
        $metadataError = null;
        $metadata = [];
        try {
            $metadata = $this->metadata($this->accessToken());
        } catch (GoogleSheetsException $exception) {
            $metadataError = $exception->getMessage();
        }

        $availableTabs = $this->availableTabs($metadata);
        $tabs = [];
        foreach ((array) config('services.google_sheets.services', []) as $key => $service) {
            $tabs[] = $this->adminTabConfiguration((string) $key, $service, $availableTabs);
        }

        $kritik = config('services.google_sheets.kritik', []);
        if (trim((string) ($kritik['gid'] ?? '')) !== '') {
            $tabs[] = $this->adminTabConfiguration('kritik-masukan', $kritik, $availableTabs);
        }

        return [
            'tabs' => $tabs,
            'available_tabs' => array_column($availableTabs, 'title'),
            'metadata_error' => $metadataError,
            'show_diagnostics' => (bool) config('services.google_sheets.show_diagnostics', false),
            'templates' => config('services.google_sheets.contact_templates', []),
        ];
    }

    /** @return array<string, mixed> */
    public function diagnosticsConfiguration(): array
    {
        if (! (bool) config('services.google_sheets.show_diagnostics', false)) {
            throw new GoogleSheetsException('Not found', 404);
        }

        $metadata = [];
        $metadataError = null;
        try {
            $metadata = $this->metadata($this->accessToken());
        } catch (GoogleSheetsException $exception) {
            $metadataError = $exception->getMessage();
        }

        $tabs = [];
        foreach ((array) config('services.google_sheets.services', []) as $key => $service) {
            $tab = $this->adminTabConfiguration((string) $key, $service, $this->availableTabs($metadata));
            $tab['missing_columns'] = $this->missingColumns((string) $key);
            $tabs[] = $tab;
        }

        return [
            'diagnostics' => $this->diagnostics(),
            'tabs' => $tabs,
            'log_tab' => config('services.google_sheets.log_tab', 'Log Perubahan'),
            'log_exists' => collect($this->availableTabs($metadata))->contains('title', config('services.google_sheets.log_tab', 'Log Perubahan')),
            'write_scope' => self::SHEETS_SCOPE,
            'templates' => config('services.google_sheets.contact_templates', []),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function inbox(?string $layanan = null, ?string $status = null, ?string $query = null, int $page = 1, bool $fresh = false, bool $cacheOnly = false): array
    {
        $cacheKey = $this->inboxCacheKey($layanan);
        $cached = Cache::get($cacheKey);
        if (! $fresh && is_array($cached)) {
            $payload = $this->paginateInbox($cached['rows'] ?? [], $status, $query, $page);

            return [...$payload, 'cached_at' => $cached['cached_at'] ?? null, 'from_cache' => true];
        }

        if ($cacheOnly) {
            $payload = $this->paginateInbox([], $status, $query, $page);

            return [...$payload, 'cached_at' => null, 'from_cache' => true, 'cache_empty' => true];
        }
        try {
            $aggregate = $this->fetchInboxRows($layanan, $fresh);
            $rows = $aggregate['rows'];
            $payload = $this->paginateInbox($rows, $status, $query, $page);
            $payload['cached_at'] = now('Asia/Makassar')->format('Y-m-d H:i:s');
            Cache::put($cacheKey, ['rows' => $rows, 'cached_at' => $payload['cached_at']], now()->addSeconds(self::READ_CACHE_SECONDS));

            return [...$payload, 'from_cache' => $aggregate['from_cache']];
        } catch (GoogleSheetsException $exception) {
            if (is_array($cached)) {
                $payload = $this->paginateInbox($cached['rows'] ?? [], $status, $query, $page);

                return [...$payload, 'cached_at' => $cached['cached_at'] ?? null, 'from_cache' => true, 'warning' => 'Google tidak dapat diakses. Menampilkan data terakhir dari cache.'];
            }

            throw $exception;
        }
    }

    /**
     * Segarkan cache Google Sheets di latar belakang (dipanggil scheduler) agar panel admin
     * selalu membaca dari cache tanpa menunggu Google.
     *
     * @return array{inbox_rows: int, kritik_rows: int|null, errors: array<int, string>}
     */
    public function warmCaches(): array
    {
        $errors = [];
        $inboxRows = 0;
        $kritikRows = null;

        try {
            $inboxRows = (int) ($this->inbox(null, null, null, 1, true)['meta']['total'] ?? 0);
        } catch (GoogleSheetsException $exception) {
            $errors[] = 'Kotak masuk: '.$exception->getMessage();
        }

        if (trim((string) config('services.google_sheets.kritik.gid', '')) !== '') {
            try {
                $kritikRows = count($this->kritikRows(true)['rows'] ?? []);
            } catch (GoogleSheetsException $exception) {
                $errors[] = 'Kritik & masukan: '.$exception->getMessage();
            }
        }

        return ['inbox_rows' => $inboxRows, 'kritik_rows' => $kritikRows, 'errors' => $errors];
    }

    /** @return array<string, mixed> */
    public function detail(string $layanan, string $rowKey): array
    {
        $sheet = $this->readRows($layanan, true);
        $row = collect($sheet['_internal_rows'])->firstWhere('key', $rowKey);
        if ($row === null) {
            throw new GoogleSheetsException('Permohonan tidak ditemukan. Muat ulang data.', 404);
        }

        return [
            'key' => $row['key'],
            'ticket_code' => $this->ticketCode($row['key']),
            'layanan' => $layanan,
            'layanan_label' => $sheet['label'],
            'title' => $sheet['title'],
            'waktu_masuk' => $row['waktu_masuk'],
            'age_days' => $row['age_days'],
            'answers' => $row['answers'],
            'nama' => $row['nama'],
            'email' => $row['email'] !== '' ? $row['email'] : null,
            'whatsapp' => $row['whatsapp'] !== '' ? $row['whatsapp'] : null,
            'status' => $row['status'],
            'catatan' => $row['catatan'],
            'kode_billing' => $row['kode_billing'],
            'tanggal_billing' => $row['tanggal_billing'],
            'diubah_oleh' => $row['diubah_oleh'],
            'diubah_pada' => $row['diubah_pada'],
            'edit_url' => ($row['edit_url'] ?? '') !== '' ? $row['edit_url'] : null,
            'token_versi' => $row['token_versi'],
            'editable' => $sheet['editable'],
            'read_only_message' => $sheet['read_only_message'],
            'log_warning' => $this->logWarning($this->logTabMetadata()),
            'history' => $this->readHistory($layanan, $this->ticketCode($row['key'])),
        ];
    }

    /**
     * @param  array{status: string, catatan: string, kode_billing: string}  $payload
     * @return array<string, mixed>
     */
    public function update(string $layanan, string $rowKey, array $payload, object $admin): array
    {
        $sheet = $this->readRows($layanan, true);
        if (! $sheet['editable']) {
            throw new GoogleSheetsException($sheet['read_only_message'], 422);
        }

        $row = collect($sheet['_internal_rows'])->firstWhere('key', $rowKey);
        if ($row === null) {
            throw new GoogleSheetsException('Permohonan tidak ditemukan. Muat ulang data.', 409);
        }
        if (! hash_equals($row['token_versi'], (string) ($payload['token_versi'] ?? ''))) {
            throw new GoogleSheetsException('Data berubah, muat ulang', 409);
        }

        $status = trim($payload['status']);
        $catatan = trim((string) ($payload['catatan'] ?? ''));
        $kodeBilling = trim((string) ($payload['kode_billing'] ?? ''));
        $previousBilling = $row['kode_billing'];
        $now = CarbonImmutable::now('Asia/Makassar');
        $tanggalBilling = $row['tanggal_billing'];
        if ($kodeBilling === '' || in_array($status, ['Baru', 'Diverifikasi'], true)) {
            $tanggalBilling = '';
        } elseif ($kodeBilling !== $previousBilling) {
            $tanggalBilling = $now->format('Y-m-d');
        }

        $diubahOleh = trim((string) ($admin->name ?: $admin->email));
        $diubahPada = $now->format('Y-m-d H:i');
        $values = [
            'status' => $status,
            'catatan' => $catatan,
            'kode_billing' => $kodeBilling,
            'tanggal_billing' => $tanggalBilling,
            'diubah_oleh' => $diubahOleh,
            'diubah_pada' => $diubahPada,
        ];

        $data = [];
        foreach ($values as $column => $value) {
            $columnIndex = $sheet['column_indexes'][$column];
            $data[] = [
                'range' => "'{$sheet['escaped_title']}'!{$this->columnLetter($columnIndex + 1)}{$row['row_number']}",
                'majorDimension' => 'ROWS',
                'values' => [[$value]],
            ];
        }

        $this->writeBatch($data, 'menulis data permohonan');
        try {
            $logWarning = $this->appendHistory($layanan, $this->ticketCode($rowKey), $row['status'], $status, $kodeBilling !== $previousBilling, $diubahOleh);
        } catch (GoogleSheetsException) {
            $logWarning = 'Perubahan tersimpan, tetapi riwayat belum dapat ditulis ke tab Log Perubahan.';
        }
        $this->forgetCaches($layanan);

        return ['data' => $this->detail($layanan, $rowKey), 'log_warning' => $logWarning];
    }

    /** @return array<int, array<string, mixed>> */
    public function exportRows(?string $layanan = null, ?string $status = null, ?string $from = null, ?string $until = null): array
    {
        $rows = $this->fetchInboxRows($layanan, false)['rows'];

        return array_values(array_filter($rows, function (array $row) use ($status, $from, $until): bool {
            if ($status !== null && $status !== '' && $row['status'] !== $status) {
                return false;
            }
            $date = $this->parseDate($row['waktu_masuk']);
            if ($from !== null && $date !== null && $date->lt(CarbonImmutable::parse($from, 'Asia/Makassar')->startOfDay())) {
                return false;
            }
            if ($until !== null && $date !== null && $date->gt(CarbonImmutable::parse($until, 'Asia/Makassar')->endOfDay())) {
                return false;
            }

            return true;
        }));
    }

    /** @return array{rows: array<int, array<string, mixed>>, from_cache: bool} */
    private function fetchInboxRows(?string $layanan, bool $fresh): array
    {
        $tabs = $layanan !== null && $layanan !== '' ? [$layanan] : array_keys((array) config('services.google_sheets.services', []));
        $rows = [];
        $fromCache = false;
        foreach ($tabs as $tab) {
            $sheet = $this->readRows((string) $tab, $fresh);
            $fromCache = $fromCache || (bool) ($sheet['from_cache'] ?? false);
            foreach ($sheet['rows'] as $row) {
                $rows[] = [...$row, 'layanan' => $tab, 'layanan_label' => $sheet['label'], 'sheet_title' => $sheet['title'], 'read_only_message' => $sheet['read_only_message'], 'editable' => $sheet['editable']];
            }
        }

        usort($rows, function (array $left, array $right): int {
            return ($this->parseDate($right['waktu_masuk'])?->getTimestamp() ?? 0) <=> ($this->parseDate($left['waktu_masuk'])?->getTimestamp() ?? 0);
        });

        return ['rows' => $rows, 'from_cache' => $fromCache];
    }

    /** @return array<string, mixed> */
    private function paginateInbox(array $rows, ?string $status, ?string $query, int $page): array
    {
        $summary = ['statuses' => array_fill_keys(config('services.google_sheets.statuses', []), 0), 'layanan' => []];
        foreach ($rows as $row) {
            $summary['statuses'][$row['status']] = ($summary['statuses'][$row['status']] ?? 0) + 1;
            $summary['layanan'][$row['layanan']] = ($summary['layanan'][$row['layanan']] ?? 0) + 1;
        }

        $filtered = array_values(array_filter($rows, function (array $row) use ($status, $query): bool {
            if ($status !== null && $status !== '' && $row['status'] !== $status) {
                return false;
            }
            if ($query === null || trim($query) === '') {
                return true;
            }
            $haystack = mb_strtolower(implode(' ', [$row['ticket_code'], $row['layanan_label'], $row['nama'], $row['email'], $row['whatsapp']]));

            return str_contains($haystack, mb_strtolower(trim($query)));
        }));
        $page = max(1, $page);
        $perPage = 25;

        return [
            'items' => array_slice($filtered, ($page - 1) * $perPage, $perPage),
            'summary' => $summary,
            'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => count($filtered), 'last_page' => max(1, (int) ceil(count($filtered) / $perPage))],
        ];
    }

    /** @return array<string, mixed> */
    private function readRows(string $tab, bool $fresh = false, ?string $spreadsheetId = null): array
    {
        $spreadsheetId ??= $this->spreadsheetId();
        $cacheKey = $this->cacheKey($tab, $spreadsheetId);
        $cached = Cache::get($cacheKey);
        if (! $fresh && is_array($cached)) {
            return $cached;
        }

        try {
            $tabConfig = $this->resolveTab($tab, $spreadsheetId);

            $response = $this->request(
                fn (): Response => Http::withToken($this->accessToken())->acceptJson()->connectTimeout(5)->timeout(20)->retry(2, 300)->get(self::SHEETS_API_URL.'/'.rawurlencode($spreadsheetId).'/values/'.rawurlencode("'{$tabConfig['escaped_title']}'"), ['majorDimension' => 'ROWS', 'valueRenderOption' => 'FORMATTED_VALUE']),
                "membaca tab {$tabConfig['title']}",
            );

            $sheet = $this->normaliseRows($tab, $tabConfig, (array) $response->json('values', []));
            Cache::put($cacheKey, $sheet, now()->addSeconds(self::READ_CACHE_SECONDS));

            return $sheet;
        } catch (GoogleSheetsException $exception) {
            if (is_array($cached)) {
                return [...$cached, 'from_cache' => true, 'cache_warning' => 'Google tidak dapat diakses. Menampilkan data terakhir dari cache.'];
            }
            throw $exception;
        }
    }

    /** @return array<string, mixed> */
    private function normaliseRows(string $tab, array $tabConfig, array $rawRows): array
    {
        $headers = array_map(static fn (mixed $header): string => trim((string) $header), (array) ($rawRows[0] ?? []));
        $indexes = [];
        foreach (array_keys(config('services.google_sheets.columns', [])) as $column) {
            $indexes[$column] = $this->findConfiguredHeader($headers, $column);
        }
        $missing = array_values(array_filter(['status', 'catatan', 'kode_billing', 'tanggal_billing', 'diubah_oleh', 'diubah_pada'], fn (string $column): bool => $indexes[$column] === null));
        $keyOccurrences = [];
        $rows = [];
        foreach (array_slice($rawRows, 1) as $index => $rawRow) {
            $cells = array_map(static fn (mixed $value): string => (string) $value, array_pad((array) $rawRow, count($headers), ''));
            $get = static fn (string $column): string => $indexes[$column] === null ? '' : (string) ($cells[$indexes[$column]] ?? '');
            $timestamp = $get('timestamp');
            $email = $get('email');
            $name = $get('name');
            $identity = $email !== '' ? $email : $name;
            $baseKey = $identity === '' ? null : $timestamp.$identity;
            $occurrence = $baseKey === null ? 0 : ($keyOccurrences[$baseKey] ?? 0) + 1;
            if ($baseKey !== null) {
                $keyOccurrences[$baseKey] = $occurrence;
            }
            $key = $baseKey === null ? null : sha1($baseKey.($occurrence > 1 ? '#'.$occurrence : ''));
            $answers = [];
            foreach ($headers as $headerIndex => $header) {
                $answers[$header !== '' ? $header : 'Kolom '.($headerIndex + 1)] = $cells[$headerIndex] ?? '';
            }
            $emailValue = $get('email');
            if ($emailValue === '') {
                foreach ($headers as $headerIndex => $header) {
                    if (preg_match('/e[-\s]?mail|surel/i', $header) === 1 && filter_var($cells[$headerIndex] ?? '', FILTER_VALIDATE_EMAIL)) {
                        $emailValue = (string) ($cells[$headerIndex] ?? '');
                        break;
                    }
                }
            }
            $whatsappValue = $get('whatsapp');
            if ($whatsappValue === '') {
                foreach ($headers as $headerIndex => $header) {
                    if (preg_match('/whats?app|nomor wa|no wa|telepon|no hp|phone/i', $header) === 1 && trim((string) ($cells[$headerIndex] ?? '')) !== '') {
                        $whatsappValue = (string) ($cells[$headerIndex] ?? '');
                        break;
                    }
                }
            }
            $row = [
                'key' => $key,
                'ticket_code' => $this->ticketCode($key),
                'cells' => $cells,
                'answers' => $answers,
                'waktu_masuk' => $timestamp,
                'nama' => $get('name'),
                'email' => $emailValue,
                'whatsapp' => $whatsappValue,
                'status' => $get('status') !== '' ? $get('status') : 'Baru',
                'catatan' => $get('catatan'),
                'kode_billing' => $get('kode_billing'),
                'tanggal_billing' => $get('tanggal_billing'),
                'diubah_oleh' => $get('diubah_oleh'),
                'diubah_pada' => $get('diubah_pada'),
                'edit_url' => trim($get('edit_url')),
                'age_days' => $this->ageDays($timestamp),
                'token_versi' => $this->tokenVersion($get('status') !== '' ? $get('status') : 'Baru', $get('catatan'), $get('kode_billing'), $get('tanggal_billing'), $get('diubah_oleh'), $get('diubah_pada')),
                'row_number' => $index + 2,
            ];
            $rows[] = $row;
        }

        return [
            'tab' => $tab, 'label' => $tabConfig['label'], 'title' => $tabConfig['title'], 'escaped_title' => $tabConfig['escaped_title'],
            'headers' => $headers, 'rows' => array_map(fn (array $row): array => $this->publicRow($row), $rows),
            'column_indexes' => $indexes, 'missing_columns' => $missing, 'editable' => $missing === [],
            'read_only_message' => $missing === [] ? null : "Kolom {$this->columnLabel($missing[0])} belum ada di tab {$tabConfig['title']}",
            '_internal_rows' => $rows,
        ];
    }

    /** @return array<string, mixed> */
    private function publicRow(array $row): array
    {
        unset($row['row_number']);

        return $row;
    }

    /** @return array{title: string, escaped_title: string, gid: string, label: string} */
    private function resolveTab(string $tab, ?string $spreadsheetId = null): array
    {
        $config = config("services.google_sheets.services.{$tab}");
        if ($tab === 'kritik-masukan') {
            $config = config('services.google_sheets.kritik');
        }
        if (! is_array($config)) {
            throw new GoogleSheetsTabException;
        }
        $gid = trim((string) ($config['gid'] ?? ''));
        if ($gid === '') {
            throw new GoogleSheetsTabException("GID untuk tab {$tab} belum dikonfigurasi.");
        }
        $match = $this->findMetadataTab($gid, true, $spreadsheetId);
        if ($match === null) {
            throw new GoogleSheetsTabException(sprintf('Tab untuk layanan %s tidak ditemukan di Google Sheet. Tab yang tersedia: [%s].', $config['label'] ?? $tab, implode(', ', $this->tabTitles($spreadsheetId))));
        }
        $title = $match['title'];

        return ['title' => $title, 'escaped_title' => $this->escapeTitle($title), 'gid' => $gid, 'label' => (string) ($config['label'] ?? $tab)];
    }

    /** @return array<int, array{gid: string, title: string}> */
    private function availableTabs(array $metadata): array
    {
        return collect($metadata)->map(fn (array $tab): array => ['gid' => (string) data_get($tab, 'properties.sheetId'), 'title' => (string) data_get($tab, 'properties.title')])->filter(fn (array $tab): bool => $tab['title'] !== '')->values()->all();
    }

    /** @return array<string, mixed> */
    private function adminTabConfiguration(string $key, array $service, array $availableTabs): array
    {
        $gid = trim((string) ($service['gid'] ?? ''));
        $match = collect($availableTabs)->firstWhere('gid', $gid);
        $configuredSheetUrl = trim((string) ($service['sheet_url'] ?? ''));
        $spreadsheetId = $this->spreadsheetIdOrNull();
        $sheetUrl = $this->validUrl($configuredSheetUrl) ? $configuredSheetUrl : ($gid !== '' && $spreadsheetId !== null ? "https://docs.google.com/spreadsheets/d/{$spreadsheetId}/edit?gid=".rawurlencode($gid) : '');
        $specificFormUrl = trim((string) ($service['form_url'] ?? ''));
        $fallbackFormUrl = trim((string) config('services.google_sheets.public.fallback_form_url', ''));
        $formUrl = $this->validUrl($specificFormUrl) ? $specificFormUrl : ($this->validUrl($fallbackFormUrl) ? $fallbackFormUrl : '');

        return ['key' => $key, 'label' => (string) ($service['label'] ?? $key), 'gid' => $gid, 'title' => $match['title'] ?? '', 'form_url' => $formUrl, 'sheet_url' => $sheetUrl, 'sheet_url_source' => $this->validUrl($configuredSheetUrl) ? 'configured' : ($sheetUrl !== '' ? 'built' : 'empty'), 'form_url_source' => $this->validUrl($specificFormUrl) ? 'specific' : ($formUrl !== '' ? 'fallback' : 'empty'), 'enabled' => $gid !== '', 'status' => $gid === '' ? 'missing_gid' : ($match === null ? 'gid_not_found' : 'ready')];
    }

    /** @return array<int, array{key: string, configured: bool, domain: string, length: int}> */
    private function diagnostics(): array
    {
        $keys = ['VITE_PTSP_MODE', 'VITE_PTSP_GFORM_URL', 'VITE_PTSP_SHEET_URL', 'GOOGLE_SHEETS_CREDENTIALS', 'GOOGLE_PTSP_SHEET_ID', 'GOOGLE_KRITIK_GID'];
        foreach (array_keys((array) config('services.google_sheets.services', [])) as $key) {
            $suffix = strtoupper(str_replace('-', '_', (string) $key));
            $keys[] = 'GOOGLE_PTSP_GID_'.$suffix;
        }

        return array_map(function (string $key): array {
            $value = trim((string) $this->diagnosticValue($key));
            $url = filter_var($value, FILTER_VALIDATE_URL) ? parse_url($value) : [];

            return ['key' => $key, 'configured' => $value !== '', 'domain' => is_array($url) ? (string) ($url['host'] ?? '') : '', 'length' => strlen($value)];
        }, $keys);
    }

    private function diagnosticValue(string $key): mixed
    {
        if ($key === 'GOOGLE_SHEETS_CREDENTIALS') {
            return config('services.google_sheets.credentials');
        }
        if ($key === 'GOOGLE_PTSP_SHEET_ID') {
            return config('services.google_sheets.spreadsheet_id');
        }
        if ($key === 'GOOGLE_KRITIK_GID') {
            return data_get(config('services.google_sheets.kritik'), 'gid');
        }
        $suffix = str_replace('GOOGLE_PTSP_GID_', '', $key);
        foreach ((array) config('services.google_sheets.services', []) as $serviceKey => $service) {
            if (strtoupper(str_replace('-', '_', (string) $serviceKey)) === $suffix) {
                return $service['gid'] ?? '';
            }
        }

        return config('services.google_sheets.public.'.Str::snake(str_replace('VITE_', '', $key)));
    }

    private function findConfiguredHeader(array $headers, string $column): ?int
    {
        $needles = array_map(static fn (mixed $needle): string => mb_strtolower(trim((string) $needle)), (array) config("services.google_sheets.columns.{$column}", []));
        foreach ($headers as $index => $header) {
            $normalised = mb_strtolower(trim((string) $header));
            foreach ($needles as $needle) {
                if ($needle !== '' && str_contains($normalised, $needle)) {
                    return (int) $index;
                }
            }
        }

        return null;
    }

    private function missingColumns(string $tab): array
    {
        try {
            return $this->readRows($tab)['missing_columns'];
        } catch (GoogleSheetsException) {
            return ['Tidak dapat diperiksa'];
        }
    }

    private function tokenVersion(string ...$values): string
    {
        return hash('sha256', implode("\x1F", $values));
    }

    private function ticketCode(?string $key): ?string
    {
        return $key === null ? null : 'PTSP-'.strtoupper(substr($key, 0, 6));
    }

    private function columnLabel(string $column): string
    {
        return match ($column) {
            'status' => 'Status', 'catatan' => 'Catatan', 'kode_billing' => 'Kode Billing', 'tanggal_billing' => 'Tanggal Billing', 'diubah_oleh' => 'Diubah Oleh', 'diubah_pada' => 'Diubah Pada', default => $column
        };
    }

    private function ageDays(string $value): ?int
    {
        $date = $this->parseDate($value);
        $today = CarbonImmutable::now('Asia/Makassar')->startOfDay();

        return $date === null ? null : max(0, $date->startOfDay()->diffInDays($today, false));
    }

    private function parseDate(string $value): ?CarbonImmutable
    {
        if (trim($value) === '') {
            return null;
        }
        try {
            return CarbonImmutable::parse($value, 'Asia/Makassar');
        } catch (Throwable) {
            return null;
        }
    }

    private function writeBatch(array $data, string $operation): void
    {
        $this->request(fn (): Response => Http::withToken($this->accessToken())->acceptJson()->connectTimeout(5)->timeout(25)->retry(2, 300)->post(self::SHEETS_API_URL.'/'.rawurlencode($this->spreadsheetId()).'/values:batchUpdate', ['valueInputOption' => 'RAW', 'data' => $data]), $operation);
    }

    private function appendHistory(string $layanan, string $ticket, string $from, string $to, bool $billingChanged, string $adminName): ?string
    {
        $meta = $this->logTabMetadata();
        if ($meta === null) {
            return 'Tab Log Perubahan tidak ditemukan.';
        }
        $response = $this->request(fn (): Response => Http::withToken($this->accessToken())->acceptJson()->connectTimeout(5)->timeout(20)->retry(2, 300)->get(self::SHEETS_API_URL.'/'.rawurlencode($this->spreadsheetId()).'/values/'.rawurlencode("'{$meta['escaped_title']}'"), ['majorDimension' => 'ROWS', 'valueRenderOption' => 'FORMATTED_VALUE']), 'membaca Log Perubahan');
        $raw = (array) $response->json('values', []);
        $headers = array_map(static fn (mixed $header): string => trim((string) $header), (array) ($raw[0] ?? []));
        $indexes = [];
        foreach (['waktu', 'admin', 'layanan', 'kode_tiket', 'dari', 'ke', 'catatan_singkat'] as $column) {
            $indexes[$column] = $this->findLogHeader($headers, $column);
        }
        if (in_array(null, $indexes, true)) {
            return 'Kolom Log Perubahan belum lengkap.';
        }
        $values = array_fill(0, count($headers), '');
        $values[$indexes['waktu']] = CarbonImmutable::now('Asia/Makassar')->format('Y-m-d H:i');
        $values[$indexes['admin']] = $adminName;
        $values[$indexes['layanan']] = (string) config("services.google_sheets.services.{$layanan}.label", $layanan);
        $values[$indexes['kode_tiket']] = $ticket;
        $values[$indexes['dari']] = $from;
        $values[$indexes['ke']] = $to;
        $values[$indexes['catatan_singkat']] = $billingChanged ? 'Kode billing diisi/diganti.' : 'Status permohonan diperbarui.';
        $this->writeBatch([['range' => "'{$meta['escaped_title']}'!A".(count($raw) + 1), 'majorDimension' => 'ROWS', 'values' => [$values]]], 'menulis Log Perubahan');

        return null;
    }

    /** @return array<int, array<string, string>> */
    private function readHistory(string $layanan, string $ticket): array
    {
        $meta = $this->logTabMetadata();
        if ($meta === null) {
            return [];
        }
        try {
            $response = $this->request(fn (): Response => Http::withToken($this->accessToken())->acceptJson()->connectTimeout(5)->timeout(20)->retry(2, 300)->get(self::SHEETS_API_URL.'/'.rawurlencode($this->spreadsheetId()).'/values/'.rawurlencode("'{$meta['escaped_title']}'"), ['majorDimension' => 'ROWS', 'valueRenderOption' => 'FORMATTED_VALUE']), 'membaca riwayat');
        } catch (GoogleSheetsException) {
            return [];
        }
        $raw = (array) $response->json('values', []);
        $headers = array_map(static fn (mixed $header): string => trim((string) $header), (array) ($raw[0] ?? []));
        $result = [];
        foreach (array_slice($raw, 1) as $line) {
            $cells = array_map(static fn (mixed $value): string => (string) $value, array_pad((array) $line, count($headers), ''));
            $get = fn (string $column): string => ($index = $this->findLogHeader($headers, $column)) === null ? '' : ($cells[$index] ?? '');
            if ($get('layanan') === $layanan || $get('layanan') === (string) config("services.google_sheets.services.{$layanan}.label", '')) {
                if ($get('kode_tiket') === $ticket) {
                    $result[] = ['waktu' => $get('waktu'), 'admin' => $get('admin'), 'dari' => $get('dari'), 'ke' => $get('ke'), 'catatan_singkat' => $get('catatan_singkat')];
                }
            }
        }

        return array_slice(array_reverse($result), 0, 20);
    }

    private function findLogHeader(array $headers, string $column): ?int
    {
        return $this->findConfiguredHeaderFor($headers, $column, (array) config("services.google_sheets.log_columns.{$column}", [$column]));
    }

    private function findConfiguredHeaderFor(array $headers, string $column, array $needles): ?int
    {
        foreach ($headers as $index => $header) {
            foreach ($needles as $needle) {
                if (str_contains(mb_strtolower(trim((string) $header)), mb_strtolower((string) $needle))) {
                    return (int) $index;
                }
            }
        }

        return null;
    }

    /** @return array{title: string, escaped_title: string}|null */
    private function logTabMetadata(): ?array
    {
        $title = trim((string) config('services.google_sheets.log_tab', 'Log Perubahan'));
        foreach ($this->availableTabs($this->metadata($this->accessToken())) as $tab) {
            if ($tab['title'] === $title) {
                return ['title' => $title, 'escaped_title' => $this->escapeTitle($title)];
            }
        }

        return null;
    }

    private function forgetCaches(string $layanan): void
    {
        Cache::forget($this->cacheKey($layanan));
        Cache::forget($this->inboxCacheKey($layanan));
        Cache::forget($this->inboxCacheKey(null));
    }

    private function inboxCacheKey(?string $layanan): string
    {
        return 'google-sheets:inbox:'.($layanan ?: 'all');
    }

    /** @return array{title: string, gid: string}|null */
    private function findMetadataTab(string $gid, bool $retry, ?string $spreadsheetId = null): ?array
    {
        $match = collect($this->metadata($this->accessToken(), $spreadsheetId))->first(fn (array $tab): bool => (string) data_get($tab, 'properties.sheetId') === $gid);
        if ($match !== null) {
            return ['title' => (string) data_get($match, 'properties.title'), 'gid' => $gid];
        }
        if ($retry) {
            Cache::forget($this->metadataCacheKey($spreadsheetId));

            return $this->findMetadataTab($gid, false, $spreadsheetId);
        }

        return null;
    }

    /** @return array<int, array{properties: array{sheetId: int|string, title: string}}> */
    private function metadata(string $accessToken, ?string $spreadsheetId = null): array
    {
        $spreadsheetId ??= $this->spreadsheetId();

        return Cache::remember($this->metadataCacheKey($spreadsheetId), now()->addSeconds(self::METADATA_CACHE_SECONDS), function () use ($accessToken, $spreadsheetId): array {
            $response = $this->request(fn (): Response => Http::withToken($accessToken)->acceptJson()->connectTimeout(5)->timeout(20)->retry(2, 300)->get(self::SHEETS_API_URL.'/'.rawurlencode($spreadsheetId), ['fields' => 'sheets.properties(sheetId,title)']), 'metadata spreadsheet');

            return (array) $response->json('sheets', []);
        });
    }

    private function request(callable $request, string $operation): Response
    {
        try {
            return $this->send($request(), $operation);
        } catch (ConnectionException $exception) {
            throw new GoogleSheetsException('Tidak dapat menjangkau Google, coba lagi.', 503, $exception);
        }
    }

    private function send(Response $response, string $operation): Response
    {
        if ($response->successful()) {
            return $response;
        }
        if ($response->status() === 401) {
            throw new GoogleSheetsException('Token Google tidak valid atau sudah kedaluwarsa.', 401);
        }
        if ($response->status() === 403 && str_starts_with($operation, 'menulis')) {
            throw new GoogleSheetsException('Akses tulis belum diberikan pada Google Sheet (peran Editor / proteksi kolom)', 403);
        }
        if ($response->status() === 403) {
            throw new GoogleSheetsException('Sheet belum dibagikan ke akun layanan (service account).', 403);
        }
        if ($response->status() === 404) {
            throw new GoogleSheetsException('ID Sheet salah.', 404);
        }
        throw new GoogleSheetsException("Google Sheets gagal {$operation} (HTTP {$response->status()}).", 502);
    }

    private function accessToken(): string
    {
        $credentials = $this->credentials();
        $tokenCacheKey = 'google-sheets:access-token:'.sha1($credentials['client_email']);
        $cachedToken = Cache::get($tokenCacheKey);
        if (is_string($cachedToken) && $cachedToken !== '') {
            return $cachedToken;
        }

        $issuedAt = time();
        $header = $this->base64UrlEncode(json_encode(['alg' => 'RS256', 'typ' => 'JWT'], JSON_THROW_ON_ERROR));
        $claims = $this->base64UrlEncode(json_encode(['iss' => $credentials['client_email'], 'scope' => self::SHEETS_SCOPE, 'aud' => self::TOKEN_URL, 'iat' => $issuedAt, 'exp' => $issuedAt + 3600], JSON_THROW_ON_ERROR));
        $unsignedToken = $header.'.'.$claims;
        if (! openssl_sign($unsignedToken, $signature, $credentials['private_key'], OPENSSL_ALGO_SHA256)) {
            throw new GoogleSheetsException('Private key service account tidak dapat digunakan.', 500);
        }
        try {
            $response = Http::asForm()->acceptJson()->connectTimeout(5)->timeout(20)->retry(2, 300)->post(self::TOKEN_URL, ['grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $unsignedToken.'.'.$this->base64UrlEncode($signature)]);
        } catch (ConnectionException $exception) {
            throw new GoogleSheetsException('Tidak dapat menjangkau Google, coba lagi.', 503, $exception);
        }
        if ($response->failed()) {
            throw new GoogleSheetsException('Autentikasi service account ditolak. Periksa kredensial dan Google Sheets API.', 502);
        }
        $token = (string) $response->json('access_token');
        if ($token === '') {
            throw new GoogleSheetsException('Respons token Google tidak berisi access_token.', 502);
        }

        $expiresIn = (int) ($response->json('expires_in') ?? 3600);
        Cache::put($tokenCacheKey, $token, now()->addSeconds(max(60, $expiresIn - 300)));

        return $token;
    }

    /** @return array{client_email: string, private_key: string} */
    private function credentials(): array
    {
        $source = trim((string) config('services.google_sheets.credentials'));
        if ($source === '') {
            throw new GoogleSheetsException('GOOGLE_SHEETS_CREDENTIALS belum diatur.', 500);
        }
        $json = $source;
        if (! str_starts_with($source, '{')) {
            $path = collect(array_unique([$source, base_path($source)]))->first(fn (string $candidate): bool => is_file($candidate));
            if ($path === null) {
                throw new GoogleSheetsException('File kunci Google tidak ditemukan di server.', 500);
            }
            if (! is_readable($path) || ($json = file_get_contents($path)) === false) {
                throw new GoogleSheetsException('File kunci Google tidak dapat dibaca.', 500);
            }
        }
        try {
            $credentials = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (Throwable $exception) {
            throw new GoogleSheetsException('GOOGLE_SHEETS_CREDENTIALS bukan JSON service account yang valid.', 500, $exception);
        }
        $clientEmail = trim((string) ($credentials['client_email'] ?? ''));
        $privateKey = (string) ($credentials['private_key'] ?? '');
        if ($clientEmail === '' || $privateKey === '') {
            throw new GoogleSheetsException('Kredensial Google harus memiliki client_email dan private_key.', 500);
        }

        return ['client_email' => $clientEmail, 'private_key' => str_replace(['\\r\\n', '\\n', '\\r'], ["\r\n", "\n", "\r"], $privateKey)];
    }

    private function spreadsheetId(): string
    {
        $id = $this->spreadsheetIdOrNull();
        if ($id === null) {
            throw new GoogleSheetsException('GOOGLE_PTSP_SHEET_ID belum diatur.', 500);
        }

        return $id;
    }

    private function spreadsheetIdOrNull(): ?string
    {
        $id = trim((string) config('services.google_sheets.spreadsheet_id'));

        return $id === '' ? null : $id;
    }

    private function cacheKey(string $tab, ?string $spreadsheetId = null): string
    {
        return 'google-sheets:'.sha1(($spreadsheetId ?? $this->spreadsheetId()).':'.$tab);
    }

    private function metadataCacheKey(?string $spreadsheetId = null): string
    {
        return 'google-sheets:metadata:'.sha1($spreadsheetId ?? $this->spreadsheetId());
    }

    private function kritikSpreadsheetId(): string
    {
        $configuredId = trim((string) config('services.google_sheets.kritik.spreadsheet_id'));
        if ($configuredId !== '') {
            return $configuredId;
        }

        $sheetUrl = trim((string) config('services.google_sheets.kritik.sheet_url'));
        if (preg_match('#/spreadsheets/d/([^/]+)#', $sheetUrl, $matches) === 1) {
            return $matches[1];
        }

        throw new GoogleSheetsException('Spreadsheet Kritik & Masukan belum dikonfigurasi. Isi GOOGLE_KRITIK_SHEET_ID atau VITE_KRITIK_SHEET_TAB.', 500);
    }

    private function escapeTitle(string $title): string
    {
        return str_replace("'", "''", $title);
    }

    private function columnLetter(int $column): string
    {
        $letters = '';
        while ($column > 0) {
            $column--;
            $letters = chr(65 + ($column % 26)).$letters;
            $column = intdiv($column, 26);
        }

        return $letters;
    }

    private function validUrl(string $url): bool
    {
        return filter_var($url, FILTER_VALIDATE_URL) !== false;
    }

    private function logWarning(?array $metadata): ?string
    {
        return $metadata === null ? 'Tab Log Perubahan tidak ditemukan.' : null;
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }
}
