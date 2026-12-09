<?php

namespace App\Services;

use App\Models\PtspAnalyticsRecord;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use RuntimeException;
use ZipArchive;

class PtspAnalyticsService
{
    /**
     * Katalog layanan PTSP beserta tarif dasar sesuai PP No. 47 Tahun 2018 & Perka BMKG No. 12 Tahun 2019.
     *
     * @var array<string, array{label: string, unit_price: int, unit: string, default_segment: string, aliases: array<int, string>}>
     */
    public const SERVICE_CATALOG = [
        'data-akademik' => [
            'label' => 'Data Akademik',
            'unit_price' => 0,
            'unit' => 'pengajuan',
            'default_segment' => 'Akademik / Mahasiswa',
            'aliases' => ['data akademik', 'akademik', 'mahasiswa', 'skripsi', 'tesis', 'penelitian', 'nol rupiah', 'rp 0', 'gratis'],
        ],
        'klimatologi' => [
            'label' => 'Klaim Asuransi',
            'unit_price' => 175000,
            'unit' => 'lokasi/hari',
            'default_segment' => 'Asuransi',
            'aliases' => ['klaim asuransi', 'asuransi', 'klimatologi', 'klaim'],
        ],
        'cuaca-pelayaran' => [
            'label' => 'Cuaca Pelayaran',
            'unit_price' => 250000,
            'unit' => 'rute/hari',
            'default_segment' => 'Pelayaran & Logistik',
            'aliases' => ['cuaca pelayaran', 'pelayaran', 'maritim', 'kapal', 'rute'],
        ],
        'cuaca-pelabuhan' => [
            'label' => 'Cuaca Pelabuhan',
            'unit_price' => 225000,
            'unit' => 'lokasi/hari',
            'default_segment' => 'Pelayaran & Logistik',
            'aliases' => ['cuaca pelabuhan', 'pelabuhan', 'bongkar muat', 'logistik'],
        ],
        'analisis-hujan' => [
            'label' => 'Analisis Hujan',
            'unit_price' => 65000,
            'unit' => 'buku',
            'default_segment' => 'Perusahaan / Swasta',
            'aliases' => ['analisis hujan', 'curah hujan', 'hujan', 'buku iklim', 'publikasi iklim'],
        ],
        'jasa-konsultasi' => [
            'label' => 'Jasa Konsultasi',
            'unit_price' => 3750000,
            'unit' => 'proyek',
            'default_segment' => 'Perusahaan / Swasta',
            'aliases' => ['jasa konsultasi', 'konsultasi', 'proyek', 'industri'],
        ],
    ];

    /**
     * @var array<int, string>
     */
    public const STATUSES = ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim', 'Ditolak'];

    /**
     * @var array<int, string>
     */
    public const SEGMENTS = [
        'Akademik / Mahasiswa',
        'Asuransi',
        'Pelayaran & Logistik',
        'Perusahaan / Swasta',
        'Pemerintah / Instansi',
        'Umum',
    ];

    /**
     * @var array<int, string>
     */
    private const MONTH_LABELS = [
        1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr',
        5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu',
        9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
    ];

    /**
     * @var array<int, string>
     */
    private const MONTH_FULL_LABELS = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
    ];

    /**
     * @var array<string, int>
     */
    private const INDONESIAN_MONTHS = [
        'januari' => 1, 'jan' => 1,
        'februari' => 2, 'feb' => 2,
        'maret' => 3, 'mar' => 3,
        'april' => 4, 'apr' => 4,
        'mei' => 5, 'may' => 5,
        'juni' => 6, 'jun' => 6,
        'juli' => 7, 'jul' => 7,
        'agustus' => 8, 'agu' => 8, 'ags' => 8, 'aug' => 8,
        'september' => 9, 'sep' => 9, 'sept' => 9,
        'oktober' => 10, 'okt' => 10, 'oct' => 10,
        'november' => 11, 'nov' => 11, 'nop' => 11,
        'desember' => 12, 'des' => 12, 'dec' => 12,
    ];

    /**
     * @return array<int, array<string, mixed>>
     */
    public function catalog(): array
    {
        $items = [];

        foreach (self::SERVICE_CATALOG as $key => $meta) {
            $items[] = [
                'key' => $key,
                'label' => $meta['label'],
                'unit_price' => $meta['unit_price'],
                'unit' => $meta['unit'],
                'default_segment' => $meta['default_segment'],
            ];
        }

        return $items;
    }

    /**
     * Bangun ringkasan OLAP / Business Intelligence berdasarkan filter.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function summary(array $filters = []): array
    {
        $records = $this->applyFilters(PtspAnalyticsRecord::query(), $filters)->get();
        $availableYears = PtspAnalyticsRecord::query()
            ->select('year')
            ->distinct()
            ->orderByDesc('year')
            ->pluck('year')
            ->map(static fn (mixed $year): int => (int) $year)
            ->values()
            ->all();

        $currentYear = (int) now('Asia/Makassar')->year;

        if (! in_array($currentYear, $availableYears, true)) {
            $availableYears[] = $currentYear;
        }

        rsort($availableYears);

        $trendFilters = $filters;
        unset($trendFilters['month']);
        $trendRecords = ! empty($filters['month'])
            ? $this->applyFilters(PtspAnalyticsRecord::query(), $trendFilters)->get()
            : $records;

        $kpis = $this->computeKpis($records, $filters);
        $monthlyTrend = $this->computeMonthlyTrend($trendRecords, $filters);
        $byService = $this->computeByService($records);
        $bySegment = $this->computeBySegment($records);
        $funnel = $this->computeFunnel($records);
        $seasonality = $this->computeSeasonality($records);
        $insights = $this->buildInsights($kpis, $byService, $funnel, $seasonality);

        $months = [];
        foreach (self::MONTH_FULL_LABELS as $number => $fullLabel) {
            $months[] = [
                'value' => $number,
                'label' => $fullLabel,
                'short' => self::MONTH_LABELS[$number],
            ];
        }

        return [
            'filters' => [
                'year' => isset($filters['year']) && $filters['year'] !== '' ? (int) $filters['year'] : null,
                'month' => isset($filters['month']) && $filters['month'] !== '' ? (int) $filters['month'] : null,
                'service' => $filters['service'] ?? null,
                'source' => $filters['source'] ?? null,
                'status' => $filters['status'] ?? null,
            ],
            'available_years' => $availableYears,
            'months' => $months,
            'catalog' => $this->catalog(),
            'segments' => self::SEGMENTS,
            'statuses' => self::STATUSES,
            'kpis' => $kpis,
            'monthly_trend' => $monthlyTrend,
            'by_service' => $byService,
            'by_segment' => $bySegment,
            'funnel' => $funnel,
            'seasonality' => $seasonality,
            'insights' => $insights,
            'sources_breakdown' => [
                'google_sheet' => $records->where('source', 'google_sheet')->count(),
                'csv_import' => $records->where('source', 'csv_import')->count(),
                'manual' => $records->where('source', 'manual')->count(),
            ],
        ];
    }

    /**
     * Daftar transaksi analitik terfilter dengan pagination untuk drill-down.
     *
     * @param  array<string, mixed>  $filters
     */
    public function records(array $filters = [], int $perPage = 15): LengthAwarePaginator
    {
        $query = $this->applyFilters(PtspAnalyticsRecord::query(), $filters);

        if (! empty($filters['q'])) {
            $term = '%'.trim((string) $filters['q']).'%';
            $query->where(function (Builder $builder) use ($term): void {
                $builder->where('ticket_code', 'like', $term)
                    ->orWhere('applicant_name', 'like', $term)
                    ->orWhere('organization', 'like', $term)
                    ->orWhere('service_label', 'like', $term)
                    ->orWhere('billing_code', 'like', $term)
                    ->orWhere('notes', 'like', $term);
            });
        }

        return $query
            ->orderByDesc('request_date')
            ->orderByDesc('id')
            ->paginate(max(5, min(100, $perPage)));
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Collection<int, PtspAnalyticsRecord>
     */
    public function exportRecords(array $filters = []): Collection
    {
        return $this->applyFilters(PtspAnalyticsRecord::query(), $filters)
            ->orderByDesc('request_date')
            ->orderByDesc('id')
            ->get();
    }

    /**
     * Buat catatan transaksi analitik secara manual (misal layanan walk-in / offline / arsip satuan).
     *
     * @param  array<string, mixed>  $payload
     */
    public function createManualRecord(array $payload, ?User $actor = null): PtspAnalyticsRecord
    {
        $attributes = $this->prepareAttributes($payload, 'manual', null, $actor);

        return PtspAnalyticsRecord::create($attributes);
    }

    /**
     * Perbarui catatan analitik (misal melengkapi nominal PNBP riil dari Simponi atau tanggal selesai).
     *
     * @param  array<string, mixed>  $payload
     */
    public function updateRecord(PtspAnalyticsRecord $record, array $payload): PtspAnalyticsRecord
    {
        $merged = [
            'request_date' => $payload['request_date'] ?? $record->request_date?->format('Y-m-d'),
            'service_key' => $payload['service_key'] ?? $record->service_key,
            'ticket_code' => array_key_exists('ticket_code', $payload) ? $payload['ticket_code'] : $record->ticket_code,
            'applicant_name' => array_key_exists('applicant_name', $payload) ? $payload['applicant_name'] : $record->applicant_name,
            'organization' => array_key_exists('organization', $payload) ? $payload['organization'] : $record->organization,
            'applicant_segment' => $payload['applicant_segment'] ?? $record->applicant_segment,
            'status' => $payload['status'] ?? $record->status,
            'quantity' => $payload['quantity'] ?? $record->quantity,
            'pnbp_amount' => array_key_exists('pnbp_amount', $payload) ? $payload['pnbp_amount'] : $record->pnbp_amount,
            'is_estimated_amount' => array_key_exists('pnbp_amount', $payload) ? false : $record->is_estimated_amount,
            'billing_code' => array_key_exists('billing_code', $payload) ? $payload['billing_code'] : $record->billing_code,
            'completed_at' => array_key_exists('completed_at', $payload) ? $payload['completed_at'] : $record->completed_at?->format('Y-m-d'),
            'notes' => array_key_exists('notes', $payload) ? $payload['notes'] : $record->notes,
        ];

        $attributes = $this->prepareAttributes($merged, $record->source, $record->source_key, null);
        unset($attributes['source'], $attributes['source_key'], $attributes['imported_by']);

        $record->update($attributes);

        return $record->fresh();
    }

    /**
     * ETL: Import file Excel (.xlsx) atau CSV rekapan staf layanan BMKG.
     * Mendukung file .xlsx langsung (termasuk baris judul di baris 1), maupun CSV koma (,) / titik koma (;).
     *
     * @return array{total_rows: int, inserted: int, updated: int, skipped: int, errors: array<int, string>}
     */
    public function importCsv(UploadedFile $file, ?User $actor = null): array
    {
        $allRows = $this->extractTabularRows($file);

        if (count($allRows) < 2) {
            throw new RuntimeException('File harus memiliki baris header dan minimal 1 baris data.');
        }

        [$headerRowIndex, $columnMap] = $this->detectHeaderRow($allRows);

        if ($headerRowIndex === null || $columnMap['date'] === null || $columnMap['service'] === null) {
            throw new RuntimeException('Header file wajib memiliki minimal kolom tanggal (mis. "tanggal" / "tanggal terima surat") dan layanan (mis. "layanan" / "jenis data").');
        }

        $inserted = 0;
        $updated = 0;
        $skipped = 0;
        $totalRows = 0;
        $errors = [];

        for ($rowIndex = $headerRowIndex + 1; $rowIndex < count($allRows); $rowIndex++) {
            $rowNumber = $rowIndex + 1;
            $cells = $allRows[$rowIndex];

            if (count(array_filter($cells, static fn (mixed $cell): bool => trim((string) $cell) !== '')) === 0) {
                continue;
            }

            $rawDate = $this->cellValue($cells, $columnMap['date']);
            $rawService = $this->cellValue($cells, $columnMap['service']);
            $applicantName = $this->cellValue($cells, $columnMap['applicant']);

            // Lewati baris total/ringkasan kosong di bagian bawah Excel
            if ($rawDate === '' && $rawService === '' && $applicantName === '') {
                continue;
            }

            $totalRows++;

            try {
                $parsedDate = $this->parseDate($rawDate);

                if ($parsedDate === null) {
                    throw new RuntimeException("Tanggal \"{$rawDate}\" tidak valid.");
                }

                if ($rawService === '') {
                    throw new RuntimeException('Nama layanan / jenis data kosong.');
                }

                $organization = $this->cellValue($cells, $columnMap['organization']);
                $ticketCode = $this->cellValue($cells, $columnMap['ticket']);
                $rawStatus = $this->cellValue($cells, $columnMap['status']);
                $rawQuantity = $this->cellValue($cells, $columnMap['quantity']);
                $rawAmount = $this->cellValue($cells, $columnMap['amount']);
                $rawSegment = $this->cellValue($cells, $columnMap['segment']);
                $billingCode = $this->cellValue($cells, $columnMap['billing_code']);
                $rawCompleted = $this->cellValue($cells, $columnMap['completed_at']);
                $rawNotes = $this->cellValue($cells, $columnMap['notes']);
                $period = $this->cellValue($cells, $columnMap['period']);
                $location = $this->cellValue($cells, $columnMap['location']);

                $parsedAmount = $this->parseCurrency($rawAmount);
                $serviceKey = $this->resolveServiceKeyForImport($rawService, $parsedAmount);

                $quantity = max(1, (int) ($this->parseCurrency($rawQuantity) ?? 1));
                if ($rawQuantity === '' && $parsedAmount !== null && $parsedAmount > 0 && $serviceKey === 'klimatologi' && $parsedAmount % 175000 === 0) {
                    $quantity = max(1, (int) ($parsedAmount / 175000));
                }

                $completedAt = $rawCompleted !== '' ? $this->parseDate($rawCompleted) : null;

                $noteParts = [];
                $cleanedService = preg_replace('/\s+/', ' ', trim($rawService)) ?? trim($rawService);
                if ($cleanedService !== '' && mb_strtolower($cleanedService) !== mb_strtolower(self::SERVICE_CATALOG[$serviceKey]['label'] ?? '')) {
                    $noteParts[] = "Jenis data: {$cleanedService}";
                }
                if ($period !== '') {
                    $noteParts[] = "Periode: {$period}";
                }
                if ($location !== '') {
                    $noteParts[] = "Lokasi: {$location}";
                }
                if ($rawNotes !== '') {
                    $noteParts[] = $rawNotes;
                }
                $combinedNotes = implode(' | ', $noteParts);

                $fingerprint = implode('|', [
                    $parsedDate->format('Y-m-d'),
                    $serviceKey,
                    mb_strtolower($ticketCode !== '' ? $ticketCode : ($applicantName !== '' ? $applicantName : "row-{$rowNumber}")),
                    mb_strtolower($organization),
                    (string) ($parsedAmount ?? ''),
                ]);
                $sourceKey = 'csv:'.sha1($fingerprint);

                $attributes = $this->prepareAttributes([
                    'request_date' => $parsedDate->format('Y-m-d'),
                    'service_key' => $serviceKey,
                    'service_label_override' => $serviceKey === 'lainnya' ? $cleanedService : null,
                    'ticket_code' => $ticketCode !== '' ? $ticketCode : null,
                    'applicant_name' => $applicantName !== '' ? $applicantName : null,
                    'organization' => $organization !== '' ? $organization : null,
                    'applicant_segment' => $rawSegment !== '' ? $rawSegment : null,
                    'status' => $rawStatus !== '' ? $rawStatus : 'Data dikirim',
                    'quantity' => $quantity,
                    'pnbp_amount' => $parsedAmount,
                    'is_estimated_amount' => $parsedAmount === null && $serviceKey !== 'data-akademik',
                    'billing_code' => $billingCode !== '' ? $billingCode : null,
                    'completed_at' => $completedAt?->format('Y-m-d'),
                    'notes' => $combinedNotes !== '' ? $combinedNotes : null,
                ], 'csv_import', $sourceKey, $actor);

                $existing = PtspAnalyticsRecord::where('source_key', $sourceKey)->first();

                if ($existing) {
                    $existing->update($attributes);
                    $updated++;
                } else {
                    PtspAnalyticsRecord::create($attributes);
                    $inserted++;
                }
            } catch (RuntimeException $exception) {
                $skipped++;
                if (count($errors) < 10) {
                    $errors[] = "Baris {$rowNumber}: {$exception->getMessage()}";
                }
            }
        }

        return [
            'total_rows' => $totalRows,
            'inserted' => $inserted,
            'updated' => $updated,
            'skipped' => $skipped,
            'errors' => $errors,
        ];
    }

    /**
     * ETL: Sinkronkan seluruh data permohonan berjalan dari Google Sheets ke tabel fakta BI.
     *
     * @return array{total_rows: int, inserted: int, updated: int, skipped: int}
     */
    public function syncFromGoogleSheets(GoogleSheetsService $googleSheetsService, ?User $actor = null): array
    {
        $rows = $googleSheetsService->exportRows();
        $inserted = 0;
        $updated = 0;
        $skipped = 0;

        foreach ($rows as $row) {
            $requestDate = $this->parseDate((string) ($row['waktu_masuk'] ?? ''), true);

            if ($requestDate === null) {
                $skipped++;

                continue;
            }

            $serviceKey = $this->normaliseServiceKey((string) ($row['layanan'] ?? $row['layanan_label'] ?? ''));
            $sourceKey = 'gsheet:'.$serviceKey.':'.((string) ($row['key'] ?? sha1(($row['ticket_code'] ?? '').'|'.($row['waktu_masuk'] ?? ''))));
            $existing = PtspAnalyticsRecord::where('source_key', $sourceKey)->first();

            $status = $this->normaliseStatus((string) ($row['status'] ?? 'Baru'));
            $completedAt = null;

            if (in_array($status, ['Data dikirim', 'Lunas'], true) && ! empty($row['diubah_pada'])) {
                $completedAt = $this->parseDate((string) $row['diubah_pada'], true)?->format('Y-m-d');
            }

            // Pertahankan nominal riil jika admin sudah pernah menginputnya secara manual di modul BI
            $preservedAmount = ($existing && ! $existing->is_estimated_amount) ? $existing->pnbp_amount : null;
            $preservedQuantity = $existing ? $existing->quantity : 1;

            $attributes = $this->prepareAttributes([
                'request_date' => $requestDate->format('Y-m-d'),
                'service_key' => $serviceKey,
                'ticket_code' => $row['ticket_code'] ?? null,
                'applicant_name' => $row['nama'] ?? null,
                'organization' => $existing?->organization,
                'applicant_segment' => $existing?->applicant_segment,
                'status' => $status,
                'quantity' => $preservedQuantity,
                'pnbp_amount' => $preservedAmount,
                'is_estimated_amount' => $preservedAmount === null && $serviceKey !== 'data-akademik',
                'billing_code' => ($row['kode_billing'] ?? '') !== '' ? $row['kode_billing'] : null,
                'completed_at' => $completedAt ?? $existing?->completed_at?->format('Y-m-d'),
                'notes' => ($row['catatan'] ?? '') !== '' ? $row['catatan'] : null,
            ], 'google_sheet', $sourceKey, $actor);

            if ($existing) {
                $existing->update($attributes);
                $updated++;
            } else {
                PtspAnalyticsRecord::create($attributes);
                $inserted++;
            }
        }

        return [
            'total_rows' => count($rows),
            'inserted' => $inserted,
            'updated' => $updated,
            'skipped' => $skipped,
        ];
    }

    /**
     * Hasilkan isi file template CSV siap dibuka di Microsoft Excel.
     */
    public function templateCsv(): string
    {
        $handle = fopen('php://temp', 'r+b');

        if ($handle === false) {
            throw new RuntimeException('Gagal membuat template CSV.');
        }

        fwrite($handle, "\xEF\xBB\xBF");
        fputcsv($handle, [
            'tanggal',
            'layanan',
            'nama_pemohon',
            'instansi',
            'segmen_pemohon',
            'status',
            'jumlah_unit',
            'nominal_pnbp',
            'kode_billing',
            'tanggal_selesai',
            'kode_tiket',
            'catatan',
        ]);

        $examples = [
            ['2025-01-15', 'Data Akademik', 'Ahmad Pratama', 'Universitas Tadulako', 'Akademik / Mahasiswa', 'Data dikirim', '1', '0', '', '2025-01-16', 'PTSP-202501', 'Skripsi curah hujan Kota Palu'],
            ['2025-02-10', 'Klaim Asuransi', 'Siti Rahma', 'PT Asuransi Nusantara', 'Asuransi', 'Data dikirim', '2', '350000', '820250210001234', '2025-02-12', 'PTSP-202502', '2 hari kejadian hujan lebat'],
            ['2025-03-04', 'Cuaca Pelayaran', 'Capt. Budi Santoso', 'PT Pelayaran Sulteng', 'Pelayaran & Logistik', 'Lunas', '1', '250000', '820250304005678', '2025-03-05', 'PTSP-202503', 'Rute Teluk Palu - Makassar'],
        ];

        foreach ($examples as $row) {
            fputcsv($handle, $row);
        }

        rewind($handle);
        $content = (string) stream_get_contents($handle);
        fclose($handle);

        return $content;
    }

    /**
     * @param  Builder<PtspAnalyticsRecord>  $query
     * @param  array<string, mixed>  $filters
     * @return Builder<PtspAnalyticsRecord>
     */
    private function applyFilters(Builder $query, array $filters): Builder
    {
        if (! empty($filters['year'])) {
            $query->where('year', (int) $filters['year']);
        }

        if (! empty($filters['month'])) {
            $query->where('month', (int) $filters['month']);
        }

        if (! empty($filters['from'])) {
            $query->whereDate('request_date', '>=', $filters['from']);
        }

        if (! empty($filters['to'])) {
            $query->whereDate('request_date', '<=', $filters['to']);
        }

        if (! empty($filters['service'])) {
            $query->where('service_key', (string) $filters['service']);
        }

        if (! empty($filters['source'])) {
            $query->where('source', (string) $filters['source']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', (string) $filters['status']);
        }

        return $query;
    }

    /**
     * @param  Collection<int, PtspAnalyticsRecord>  $records
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    private function computeKpis(Collection $records, array $filters): array
    {
        $total = $records->count();
        $freeCount = $records->where('service_key', 'data-akademik')->count();
        $paidServiceCount = $total - $freeCount;

        $realizedRecords = $records->whereIn('status', ['Lunas', 'Data dikirim']);
        $realizedPnbp = (int) $realizedRecords->sum('pnbp_amount');
        $estimatedRealizedCount = $realizedRecords->where('is_estimated_amount', true)->count();
        $actualRealizedCount = $realizedRecords->where('is_estimated_amount', false)->count();

        $pendingRecords = $records->where('status', 'Billing dikirim');
        $pendingPnbp = (int) $pendingRecords->sum('pnbp_amount');
        $pendingBillingCount = $pendingRecords->count();

        $completedCount = $records->where('status', 'Data dikirim')->count();
        $rejectedCount = $records->where('status', 'Ditolak')->count();
        $completionRate = $total > 0 ? round(($completedCount / $total) * 100, 1) : 0.0;
        $rejectionRate = $total > 0 ? round(($rejectedCount / $total) * 100, 1) : 0.0;

        $leadTimes = $records->pluck('lead_time_days')->filter(static fn (mixed $days): bool => $days !== null);
        $avgLeadTime = $leadTimes->isNotEmpty() ? round((float) $leadTimes->avg(), 1) : null;

        // Perbandingan dengan tahun sebelumnya (YoY) bila filter tahun aktif
        $yoy = null;
        if (! empty($filters['year'])) {
            $prevFilters = [...$filters, 'year' => (int) $filters['year'] - 1];
            $prevRecords = $this->applyFilters(PtspAnalyticsRecord::query(), $prevFilters)->get();
            $prevTotal = $prevRecords->count();
            $prevPnbp = (int) $prevRecords->whereIn('status', ['Lunas', 'Data dikirim'])->sum('pnbp_amount');

            $yoy = [
                'previous_year' => (int) $filters['year'] - 1,
                'previous_requests' => $prevTotal,
                'requests_growth_pct' => $prevTotal > 0 ? round((($total - $prevTotal) / $prevTotal) * 100, 1) : null,
                'previous_pnbp' => $prevPnbp,
                'pnbp_growth_pct' => $prevPnbp > 0 ? round((($realizedPnbp - $prevPnbp) / $prevPnbp) * 100, 1) : null,
            ];
        }

        return [
            'total_requests' => $total,
            'paid_service_requests' => $paidServiceCount,
            'free_service_requests' => $freeCount,
            'realized_pnbp' => $realizedPnbp,
            'estimated_realized_count' => $estimatedRealizedCount,
            'actual_realized_count' => $actualRealizedCount,
            'pending_pnbp' => $pendingPnbp,
            'pending_billing_count' => $pendingBillingCount,
            'completed_count' => $completedCount,
            'completion_rate' => $completionRate,
            'rejected_count' => $rejectedCount,
            'rejection_rate' => $rejectionRate,
            'avg_lead_time_days' => $avgLeadTime,
            'yoy' => $yoy,
        ];
    }

    /**
     * @param  Collection<int, PtspAnalyticsRecord>  $records
     * @param  array<string, mixed>  $filters
     * @return array<int, array<string, mixed>>
     */
    private function computeMonthlyTrend(Collection $records, array $filters): array
    {
        $selectedMonth = ! empty($filters['month']) ? (int) $filters['month'] : null;
        $yearLabel = ! empty($filters['year']) ? (int) $filters['year'] : null;
        $buckets = [];

        for ($month = 1; $month <= 12; $month++) {
            $monthRecords = $records->where('month', $month);
            $buckets[] = [
                'period' => $yearLabel !== null ? sprintf('%04d-%02d', $yearLabel, $month) : sprintf('all-%02d', $month),
                'month' => $month,
                'label' => self::MONTH_LABELS[$month],
                'full_label' => self::MONTH_FULL_LABELS[$month].($yearLabel !== null ? " {$yearLabel}" : ' (Semua Tahun)'),
                'is_selected' => $selectedMonth !== null && $selectedMonth === $month,
                'requests' => $monthRecords->count(),
                'paid_requests' => $monthRecords->where('service_key', '!=', 'data-akademik')->count(),
                'free_requests' => $monthRecords->where('service_key', 'data-akademik')->count(),
                'realized_pnbp' => (int) $monthRecords->whereIn('status', ['Lunas', 'Data dikirim'])->sum('pnbp_amount'),
                'pending_pnbp' => (int) $monthRecords->where('status', 'Billing dikirim')->sum('pnbp_amount'),
            ];
        }

        return $buckets;
    }

    /**
     * @param  Collection<int, PtspAnalyticsRecord>  $records
     * @return array<int, array<string, mixed>>
     */
    private function computeByService(Collection $records): array
    {
        $totalRequests = $records->count();
        $totalRealizedPnbp = (int) $records->whereIn('status', ['Lunas', 'Data dikirim'])->sum('pnbp_amount');
        $result = [];

        foreach (self::SERVICE_CATALOG as $key => $meta) {
            $subset = $records->where('service_key', $key);
            $count = $subset->count();
            $realizedSubset = $subset->whereIn('status', ['Lunas', 'Data dikirim']);
            $realizedPnbp = (int) $realizedSubset->sum('pnbp_amount');
            $pendingPnbp = (int) $subset->where('status', 'Billing dikirim')->sum('pnbp_amount');
            $completed = $subset->where('status', 'Data dikirim')->count();

            $result[] = [
                'service_key' => $key,
                'service_label' => $meta['label'],
                'unit_price' => $meta['unit_price'],
                'unit' => $meta['unit'],
                'requests' => $count,
                'share_requests_pct' => $totalRequests > 0 ? round(($count / $totalRequests) * 100, 1) : 0.0,
                'completed' => $completed,
                'realized_pnbp' => $realizedPnbp,
                'share_pnbp_pct' => $totalRealizedPnbp > 0 ? round(($realizedPnbp / $totalRealizedPnbp) * 100, 1) : 0.0,
                'pending_pnbp' => $pendingPnbp,
                'avg_pnbp' => $realizedSubset->count() > 0 ? (int) round($realizedPnbp / $realizedSubset->count()) : 0,
            ];
        }

        $otherSubset = $records->whereNotIn('service_key', array_keys(self::SERVICE_CATALOG));

        if ($otherSubset->isNotEmpty()) {
            $count = $otherSubset->count();
            $realizedSubset = $otherSubset->whereIn('status', ['Lunas', 'Data dikirim']);
            $realizedPnbp = (int) $realizedSubset->sum('pnbp_amount');

            $result[] = [
                'service_key' => 'lainnya',
                'service_label' => 'Layanan Lainnya',
                'unit_price' => 0,
                'unit' => 'unit',
                'requests' => $count,
                'share_requests_pct' => $totalRequests > 0 ? round(($count / $totalRequests) * 100, 1) : 0.0,
                'completed' => $otherSubset->where('status', 'Data dikirim')->count(),
                'realized_pnbp' => $realizedPnbp,
                'share_pnbp_pct' => $totalRealizedPnbp > 0 ? round(($realizedPnbp / $totalRealizedPnbp) * 100, 1) : 0.0,
                'pending_pnbp' => (int) $otherSubset->where('status', 'Billing dikirim')->sum('pnbp_amount'),
                'avg_pnbp' => $realizedSubset->count() > 0 ? (int) round($realizedPnbp / $realizedSubset->count()) : 0,
            ];
        }

        usort($result, static fn (array $a, array $b): int => [$b['requests'], $b['realized_pnbp']] <=> [$a['requests'], $a['realized_pnbp']]);

        return $result;
    }

    /**
     * @param  Collection<int, PtspAnalyticsRecord>  $records
     * @return array<int, array<string, mixed>>
     */
    private function computeBySegment(Collection $records): array
    {
        $total = $records->count();

        return $records
            ->groupBy('applicant_segment')
            ->map(static function (Collection $subset, string $segment) use ($total): array {
                $count = $subset->count();

                return [
                    'segment' => $segment,
                    'requests' => $count,
                    'share_pct' => $total > 0 ? round(($count / $total) * 100, 1) : 0.0,
                    'realized_pnbp' => (int) $subset->whereIn('status', ['Lunas', 'Data dikirim'])->sum('pnbp_amount'),
                ];
            })
            ->sortByDesc('requests')
            ->values()
            ->all();
    }

    /**
     * @param  Collection<int, PtspAnalyticsRecord>  $records
     * @return array<string, mixed>
     */
    private function computeFunnel(Collection $records): array
    {
        $total = $records->count();
        $paidRecords = $records->where('service_key', '!=', 'data-akademik');
        $paidTotal = $paidRecords->count();

        $stageIndex = [
            'Baru' => 1,
            'Diverifikasi' => 2,
            'Billing dikirim' => 3,
            'Lunas' => 4,
            'Data dikirim' => 5,
        ];

        $reached = static function (Collection $items, int $minStage) use ($stageIndex): int {
            return $items->filter(static fn (PtspAnalyticsRecord $r): bool => ($stageIndex[$r->status] ?? 0) >= $minStage)->count();
        };

        $stages = [
            ['key' => 'masuk', 'label' => 'Permohonan Masuk', 'count' => $total, 'pct' => $total > 0 ? 100.0 : 0.0],
            ['key' => 'diverifikasi', 'label' => 'Lolos Verifikasi', 'count' => $reached($records, 2), 'pct' => $total > 0 ? round(($reached($records, 2) / $total) * 100, 1) : 0.0],
            ['key' => 'billing', 'label' => 'Billing PNBP Dikirim', 'count' => $reached($paidRecords, 3), 'pct' => $paidTotal > 0 ? round(($reached($paidRecords, 3) / $paidTotal) * 100, 1) : 0.0, 'scope' => 'Layanan berbayar'],
            ['key' => 'lunas', 'label' => 'Pembayaran Lunas', 'count' => $reached($paidRecords, 4), 'pct' => $paidTotal > 0 ? round(($reached($paidRecords, 4) / $paidTotal) * 100, 1) : 0.0, 'scope' => 'Layanan berbayar'],
            ['key' => 'selesai', 'label' => 'Data Dikirim (Selesai)', 'count' => $records->where('status', 'Data dikirim')->count(), 'pct' => $total > 0 ? round(($records->where('status', 'Data dikirim')->count() / $total) * 100, 1) : 0.0],
        ];

        return [
            'stages' => $stages,
            'status_counts' => collect(self::STATUSES)
                ->mapWithKeys(static fn (string $status): array => [$status => $records->where('status', $status)->count()])
                ->all(),
        ];
    }

    /**
     * @param  Collection<int, PtspAnalyticsRecord>  $records
     * @return array<string, mixed>
     */
    private function computeSeasonality(Collection $records): array
    {
        $byMonth = [];

        for ($month = 1; $month <= 12; $month++) {
            $subset = $records->where('month', $month);
            $byMonth[$month] = [
                'month' => $month,
                'label' => self::MONTH_LABELS[$month],
                'requests' => $subset->count(),
                'realized_pnbp' => (int) $subset->whereIn('status', ['Lunas', 'Data dikirim'])->sum('pnbp_amount'),
            ];
        }

        $peakByRequests = collect($byMonth)->sortByDesc('requests')->first();
        $peakByPnbp = collect($byMonth)->sortByDesc('realized_pnbp')->first();

        $byQuarter = [];

        for ($q = 1; $q <= 4; $q++) {
            $subset = $records->where('quarter', $q);
            $byQuarter[] = [
                'quarter' => "Q{$q}",
                'label' => match ($q) {
                    1 => 'Q1 (Jan–Mar)',
                    2 => 'Q2 (Apr–Jun)',
                    3 => 'Q3 (Jul–Sep)',
                    default => 'Q4 (Okt–Des)',
                },
                'requests' => $subset->count(),
                'realized_pnbp' => (int) $subset->whereIn('status', ['Lunas', 'Data dikirim'])->sum('pnbp_amount'),
            ];
        }

        return [
            'peak_month_label' => ($peakByRequests['requests'] ?? 0) > 0 ? $peakByRequests['label'] : null,
            'peak_month_requests' => $peakByRequests['requests'] ?? 0,
            'peak_pnbp_month_label' => ($peakByPnbp['realized_pnbp'] ?? 0) > 0 ? $peakByPnbp['label'] : null,
            'peak_pnbp_amount' => $peakByPnbp['realized_pnbp'] ?? 0,
            'by_quarter' => $byQuarter,
        ];
    }

    /**
     * Hasilkan insight diagnostik & preskriptif otomatis untuk mendukung keputusan Kepala Stasiun.
     *
     * @param  array<string, mixed>  $kpis
     * @param  array<int, array<string, mixed>>  $byService
     * @param  array<string, mixed>  $funnel
     * @param  array<string, mixed>  $seasonality
     * @return array<int, array{tone: string, title: string, detail: string}>
     */
    private function buildInsights(array $kpis, array $byService, array $funnel, array $seasonality): array
    {
        if ($kpis['total_requests'] === 0) {
            return [[
                'tone' => 'info',
                'title' => 'Belum ada data analitik untuk filter ini',
                'detail' => 'Gunakan tombol "Sinkron Google Sheet" untuk menarik data berjalan atau "Import Rekap Excel (CSV)" untuk memasukkan data historis layanan.',
            ]];
        }

        $insights = [];
        $topVolume = collect($byService)->sortByDesc('requests')->first();
        $topRevenue = collect($byService)->sortByDesc('realized_pnbp')->first();

        if ($topVolume && $topVolume['requests'] > 0) {
            if ($topRevenue && $topRevenue['realized_pnbp'] > 0 && $topVolume['service_key'] !== $topRevenue['service_key']) {
                $insights[] = [
                    'tone' => 'blue',
                    'title' => 'Pola Volume vs Kontribusi PNBP',
                    'detail' => sprintf(
                        'Produk paling banyak diminta adalah %s (%d permohonan / %s%%), sedangkan penyumbang PNBP terbesar adalah %s (%s atau %s%% dari total realisasi).',
                        $topVolume['service_label'],
                        $topVolume['requests'],
                        $topVolume['share_requests_pct'],
                        $topRevenue['service_label'],
                        $this->formatRupiah($topRevenue['realized_pnbp']),
                        $topRevenue['share_pnbp_pct'],
                    ),
                ];
            } else {
                $insights[] = [
                    'tone' => 'blue',
                    'title' => 'Produk Layanan Paling Diminati',
                    'detail' => sprintf(
                        '%s mendominasi permintaan dengan %d permohonan (%s%% dari total).',
                        $topVolume['service_label'],
                        $topVolume['requests'],
                        $topVolume['share_requests_pct'],
                    ),
                ];
            }
        }

        if ($kpis['pending_billing_count'] > 0) {
            $insights[] = [
                'tone' => 'amber',
                'title' => 'Potensi PNBP Menunggu Pembayaran',
                'detail' => sprintf(
                    'Terdapat %d permohonan berstatus "Billing dikirim" dengan potensi PNBP %s. Tindak lanjut pengingat ke pemohon sebelum kode billing Simponi kedaluwarsa.',
                    $kpis['pending_billing_count'],
                    $this->formatRupiah($kpis['pending_pnbp']),
                ),
            ];
        }

        if ($seasonality['peak_month_label'] !== null) {
            $insights[] = [
                'tone' => 'emerald',
                'title' => 'Pola Musiman Permintaan',
                'detail' => sprintf(
                    'Puncak permintaan terjadi pada bulan %s (%d permohonan). Disarankan menyiapkan template olahan data dan jadwal piket PTSP lebih awal menjelang periode tersebut.',
                    $seasonality['peak_month_label'],
                    $seasonality['peak_month_requests'],
                ),
            ];
        }

        if ($kpis['rejection_rate'] >= 15.0) {
            $insights[] = [
                'tone' => 'red',
                'title' => 'Rasio Penolakan Perlu Evaluasi',
                'detail' => sprintf(
                    'Rasio penolakan mencapai %s%% (%d permohonan). Evaluasi kelengkapan panduan syarat berkas di halaman PTSP agar pemohon tidak salah unggah dokumen.',
                    $kpis['rejection_rate'],
                    $kpis['rejected_count'],
                ),
            ];
        } elseif ($kpis['estimated_realized_count'] > 0) {
            $insights[] = [
                'tone' => 'info',
                'title' => 'Kualitas Data Nominal PNBP',
                'detail' => sprintf(
                    '%d dari %d transaksi terealisasi masih memakai estimasi tarif dasar PP 47/2018. Petugas layanan dapat klik "Edit" pada tabel di bawah untuk mengisi nominal riil sesuai setoran Simponi.',
                    $kpis['estimated_realized_count'],
                    $kpis['estimated_realized_count'] + $kpis['actual_realized_count'],
                ),
            ];
        }

        return $insights;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function prepareAttributes(array $payload, string $source, ?string $sourceKey, ?User $actor): array
    {
        $requestDate = $this->parseDate((string) ($payload['request_date'] ?? ''));

        if ($requestDate === null) {
            throw new RuntimeException('Tanggal permohonan tidak valid.');
        }

        $serviceKey = $this->normaliseServiceKey((string) ($payload['service_key'] ?? ''));
        $catalogMeta = self::SERVICE_CATALOG[$serviceKey] ?? null;
        $serviceLabel = $catalogMeta['label'] ?? trim((string) ($payload['service_label_override'] ?? 'Layanan Lainnya'));
        $unitPrice = $catalogMeta['unit_price'] ?? 0;

        $quantity = max(1, (int) ($payload['quantity'] ?? 1));
        $status = $this->normaliseStatus((string) ($payload['status'] ?? 'Baru'));
        $organization = isset($payload['organization']) && trim((string) $payload['organization']) !== ''
            ? trim((string) $payload['organization'])
            : null;
        $applicantName = isset($payload['applicant_name']) && trim((string) $payload['applicant_name']) !== ''
            ? trim((string) $payload['applicant_name'])
            : null;

        $segment = isset($payload['applicant_segment']) && trim((string) $payload['applicant_segment']) !== ''
            ? $this->normaliseSegment((string) $payload['applicant_segment'])
            : $this->detectSegment($serviceKey, $organization);

        $explicitAmount = array_key_exists('pnbp_amount', $payload) && $payload['pnbp_amount'] !== null && $payload['pnbp_amount'] !== ''
            ? max(0, (int) $payload['pnbp_amount'])
            : null;

        if ($serviceKey === 'data-akademik') {
            $pnbpAmount = 0;
            $isEstimated = false;
        } elseif ($explicitAmount !== null) {
            $pnbpAmount = $explicitAmount;
            $isEstimated = (bool) ($payload['is_estimated_amount'] ?? false);
        } else {
            $pnbpAmount = $unitPrice * $quantity;
            $isEstimated = true;
        }

        $completedAt = ! empty($payload['completed_at']) ? $this->parseDate((string) $payload['completed_at']) : null;
        $leadTimeDays = null;

        if ($completedAt !== null) {
            $diff = $requestDate->diffInDays($completedAt, false);
            $leadTimeDays = $diff >= 0 ? (int) $diff : 0;
        }

        return [
            'source' => $source,
            'source_key' => $sourceKey,
            'ticket_code' => isset($payload['ticket_code']) && trim((string) $payload['ticket_code']) !== '' ? trim((string) $payload['ticket_code']) : null,
            'request_date' => $requestDate->format('Y-m-d'),
            'year' => (int) $requestDate->year,
            'month' => (int) $requestDate->month,
            'quarter' => (int) ceil($requestDate->month / 3),
            'service_key' => $serviceKey,
            'service_label' => $serviceLabel,
            'applicant_name' => $applicantName,
            'organization' => $organization,
            'applicant_segment' => $segment,
            'status' => $status,
            'quantity' => $quantity,
            'unit_price' => $unitPrice,
            'pnbp_amount' => $pnbpAmount,
            'is_estimated_amount' => $isEstimated,
            'billing_code' => isset($payload['billing_code']) && trim((string) $payload['billing_code']) !== '' ? trim((string) $payload['billing_code']) : null,
            'completed_at' => $completedAt?->format('Y-m-d'),
            'lead_time_days' => $leadTimeDays,
            'notes' => isset($payload['notes']) && trim((string) $payload['notes']) !== '' ? trim((string) $payload['notes']) : null,
            'imported_by' => $actor?->id,
        ];
    }

    /**
     * Ekstrak seluruh baris dari file Excel (.xlsx) atau CSV.
     *
     * @return array<int, array<int, string>>
     */
    private function extractTabularRows(UploadedFile $file): array
    {
        $realPath = $file->getRealPath();

        if ($realPath === false) {
            throw new RuntimeException('File tidak dapat dibaca.');
        }

        $extension = mb_strtolower($file->getClientOriginalExtension());
        $headerBytes = file_get_contents($realPath, false, null, 0, 4);
        $isZip = $headerBytes === "PK\x03\x04";

        if ($extension === 'xlsx' || $isZip) {
            return $this->parseXlsxRows($realPath);
        }

        $rawContent = file_get_contents($realPath);

        if ($rawContent === false || trim($rawContent) === '') {
            throw new RuntimeException('File CSV kosong atau tidak dapat dibaca.');
        }

        $rawContent = preg_replace('/^\xEF\xBB\xBF/', '', $rawContent) ?? $rawContent;
        $lines = preg_split('/\r\n|\n|\r/', $rawContent) ?: [];
        $nonEmptyLines = array_values(array_filter($lines, static fn (string $line): bool => trim($line) !== ''));

        if ($nonEmptyLines === []) {
            return [];
        }

        $sampleLine = $nonEmptyLines[min(1, count($nonEmptyLines) - 1)];
        $delimiter = $this->detectDelimiter($nonEmptyLines[0]."\n".$sampleLine);

        return array_map(
            static fn (string $line): array => array_map(
                static fn (mixed $cell): string => trim((string) $cell),
                str_getcsv($line, $delimiter),
            ),
            $nonEmptyLines,
        );
    }

    /**
     * Baca sheet pertama dari file Excel (.xlsx) secara native tanpa dependensi eksternal.
     *
     * @return array<int, array<int, string>>
     */
    private function parseXlsxRows(string $filePath): array
    {
        $zip = new ZipArchive;

        if ($zip->open($filePath) !== true) {
            throw new RuntimeException('File Excel (.xlsx) tidak valid atau rusak.');
        }

        try {
            $sharedStrings = [];
            $sharedXmlRaw = $zip->getFromName('xl/sharedStrings.xml');

            if ($sharedXmlRaw !== false) {
                $sharedXml = simplexml_load_string($sharedXmlRaw, 'SimpleXMLElement', LIBXML_NONET);

                if ($sharedXml !== false) {
                    foreach ($sharedXml->si as $si) {
                        if (isset($si->t)) {
                            $sharedStrings[] = (string) $si->t;
                        } elseif (isset($si->r)) {
                            $text = '';
                            foreach ($si->r as $run) {
                                $text .= (string) $run->t;
                            }
                            $sharedStrings[] = $text;
                        } else {
                            $sharedStrings[] = '';
                        }
                    }
                }
            }

            $sheetTarget = $this->resolveFirstWorksheetPath($zip);
            $sheetXmlRaw = $zip->getFromName($sheetTarget);

            if ($sheetXmlRaw === false) {
                throw new RuntimeException('Worksheet tidak ditemukan di dalam file Excel (.xlsx).');
            }

            $sheetXml = simplexml_load_string($sheetXmlRaw, 'SimpleXMLElement', LIBXML_NONET);

            if ($sheetXml === false || ! isset($sheetXml->sheetData)) {
                throw new RuntimeException('Struktur XML file Excel (.xlsx) tidak dapat dibaca.');
            }

            $rows = [];

            foreach ($sheetXml->sheetData->row as $row) {
                $cells = [];
                $maxCol = -1;

                foreach ($row->c as $cell) {
                    $ref = (string) $cell['r'];
                    $colLetters = preg_replace('/[^A-Z]/', '', strtoupper($ref)) ?? '';
                    $colIndex = $colLetters !== '' ? $this->excelColumnToIndex($colLetters) : ($maxCol + 1);
                    $type = (string) $cell['t'];
                    $value = '';

                    if ($type === 's') {
                        $value = $sharedStrings[(int) $cell->v] ?? '';
                    } elseif ($type === 'inlineStr') {
                        if (isset($cell->is->t)) {
                            $value = (string) $cell->is->t;
                        } elseif (isset($cell->is->r)) {
                            foreach ($cell->is->r as $run) {
                                $value .= (string) $run->t;
                            }
                        }
                    } elseif (isset($cell->v)) {
                        $value = (string) $cell->v;
                    }

                    $cells[$colIndex] = trim($value);
                    if ($colIndex > $maxCol) {
                        $maxCol = $colIndex;
                    }
                }

                if ($maxCol >= 0) {
                    $denseRow = [];
                    for ($i = 0; $i <= $maxCol; $i++) {
                        $denseRow[] = $cells[$i] ?? '';
                    }
                    $rows[] = $denseRow;
                }
            }

            return $rows;
        } finally {
            $zip->close();
        }
    }

    private function resolveFirstWorksheetPath(ZipArchive $zip): string
    {
        $wbRaw = $zip->getFromName('xl/workbook.xml');
        $relsRaw = $zip->getFromName('xl/_rels/workbook.xml.rels');

        if ($wbRaw !== false && $relsRaw !== false) {
            $wbXml = simplexml_load_string($wbRaw, 'SimpleXMLElement', LIBXML_NONET);
            $relsXml = simplexml_load_string($relsRaw, 'SimpleXMLElement', LIBXML_NONET);

            if ($wbXml !== false && $relsXml !== false && isset($wbXml->sheets->sheet[0])) {
                $rels = [];
                foreach ($relsXml->Relationship as $rel) {
                    $rels[(string) $rel['Id']] = (string) $rel['Target'];
                }

                $rid = (string) $wbXml->sheets->sheet[0]
                    ->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships')['id'];

                if ($rid !== '' && isset($rels[$rid])) {
                    $target = ltrim($rels[$rid], '/');

                    return str_starts_with($target, 'xl/') ? $target : 'xl/'.$target;
                }
            }
        }

        return 'xl/worksheets/sheet1.xml';
    }

    private function excelColumnToIndex(string $letters): int
    {
        $index = 0;
        $length = strlen($letters);

        for ($i = 0; $i < $length; $i++) {
            $index = $index * 26 + (ord($letters[$i]) - ord('A') + 1);
        }

        return max(0, $index - 1);
    }

    /**
     * Cari baris header di 10 baris pertama agar baris judul Excel (mis. "DAFTAR PERMINTAAN PELAYANAN JASA") otomatis dilewati.
     *
     * @param  array<int, array<int, string>>  $rows
     * @return array{0: ?int, 1: array<string, ?int>}
     */
    private function detectHeaderRow(array $rows): array
    {
        $limit = min(10, count($rows));

        for ($i = 0; $i < $limit; $i++) {
            $headers = array_map(
                fn (mixed $header): string => $this->normaliseHeader((string) $header),
                $rows[$i],
            );
            $map = $this->mapCsvHeaders($headers);

            if ($map['date'] !== null && $map['service'] !== null) {
                return [$i, $map];
            }
        }

        return [null, $this->mapCsvHeaders([])];
    }

    private function resolveServiceKeyForImport(string $rawService, ?int $parsedAmount): string
    {
        $normalized = preg_replace('/\s+/', ' ', mb_strtolower(trim($rawService))) ?? mb_strtolower(trim($rawService));

        if ($parsedAmount !== null && $parsedAmount === 0) {
            return 'data-akademik';
        }

        if ($parsedAmount !== null && $parsedAmount >= 3_000_000) {
            return 'jasa-konsultasi';
        }

        if ($parsedAmount !== null && $parsedAmount > 0) {
            if (str_contains($normalized, 'pelayar') || str_contains($normalized, 'maritim') || str_contains($normalized, 'kapal')) {
                return 'cuaca-pelayaran';
            }
            if (str_contains($normalized, 'pelabuh')) {
                return 'cuaca-pelabuhan';
            }
            if (str_contains($normalized, 'konsultasi')) {
                return 'jasa-konsultasi';
            }
            if (str_contains($normalized, 'hujan')) {
                return 'analisis-hujan';
            }
            if (str_contains($normalized, 'cuaca') || str_contains($normalized, 'klimatologi') || str_contains($normalized, 'asuransi')) {
                return 'klimatologi';
            }
        }

        return $this->normaliseServiceKey($normalized);
    }

    private function detectDelimiter(string $headerLine): string
    {
        return substr_count($headerLine, ';') > substr_count($headerLine, ',') ? ';' : ',';
    }

    private function normaliseHeader(string $header): string
    {
        return trim(preg_replace('/[^a-z0-9]+/', '_', mb_strtolower($header)) ?? '', '_');
    }

    /**
     * @param  array<int, string>  $headers
     * @return array<string, ?int>
     */
    private function mapCsvHeaders(array $headers): array
    {
        $patterns = [
            'date' => ['tanggal', 'tgl', 'tanggal_permohonan', 'tanggal_terima_surat', 'tgl_terima_surat', 'tanggal_terima', 'tgl_terima', 'waktu_masuk', 'timestamp', 'date'],
            'service' => ['layanan', 'jenis_layanan', 'jenis_data', 'jenis_permintaan', 'produk', 'produk_data', 'service', 'service_key'],
            'applicant' => ['nama', 'nama_pemohon', 'pemohon', 'applicant_name', 'name'],
            'organization' => ['instansi', 'nama_perusahaan_instansi', 'perusahaan_instansi', 'nama_perusahaan', 'nama_instansi', 'perusahaan', 'universitas', 'asal_instansi', 'organization', 'lembaga'],
            'segment' => ['segmen', 'segmen_pemohon', 'kategori_pemohon', 'segment'],
            'status' => ['status', 'status_permohonan'],
            'quantity' => ['jumlah', 'jumlah_unit', 'qty', 'quantity', 'hari', 'unit'],
            'amount' => ['nominal', 'nominal_pnbp', 'pnbp', 'tarif', 'biaya', 'harga', 'total', 'revenue', 'pnbp_amount'],
            'billing_code' => ['kode_billing', 'billing', 'billing_code', 'simponi'],
            'completed_at' => ['tanggal_selesai', 'tgl_selesai', 'tanggal_pengambilan', 'tgl_pengambilan', 'tanggal_ambil', 'selesai', 'completed_at'],
            'ticket' => ['kode_tiket', 'tiket', 'no_tiket', 'ticket_code', 'nota_dinas', 'no_nota_dinas', 'nomor_nota_dinas', 'nomor'],
            'notes' => ['catatan', 'keterangan', 'ket', 'notes', 'deskripsi'],
            'period' => ['periode', 'periode_data'],
            'location' => ['lokasi_wilayah', 'lokasi', 'wilayah'],
        ];

        $map = [];

        foreach ($patterns as $field => $candidates) {
            $map[$field] = null;

            foreach ($headers as $index => $header) {
                if (in_array($header, $candidates, true)) {
                    $map[$field] = $index;
                    break;
                }
            }
        }

        return $map;
    }

    /**
     * @param  array<int, mixed>  $cells
     */
    private function cellValue(array $cells, ?int $index): string
    {
        if ($index === null || ! array_key_exists($index, $cells)) {
            return '';
        }

        return trim((string) $cells[$index]);
    }

    private function normaliseServiceKey(string $raw): string
    {
        $normalized = mb_strtolower(trim($raw));

        if (isset(self::SERVICE_CATALOG[$normalized])) {
            return $normalized;
        }

        foreach (self::SERVICE_CATALOG as $key => $meta) {
            if ($normalized === mb_strtolower($meta['label'])) {
                return $key;
            }

            foreach ($meta['aliases'] as $alias) {
                if (str_contains($normalized, $alias)) {
                    return $key;
                }
            }
        }

        return 'lainnya';
    }

    private function normaliseStatus(string $raw): string
    {
        $normalized = mb_strtolower(trim($raw));

        if ($normalized === '') {
            return 'Baru';
        }

        return match (true) {
            str_contains($normalized, 'kirim') && str_contains($normalized, 'data'),
            str_contains($normalized, 'selesai'),
            str_contains($normalized, 'done'),
            str_contains($normalized, 'terkirim') => 'Data dikirim',
            str_contains($normalized, 'lunas'),
            str_contains($normalized, 'bayar'),
            str_contains($normalized, 'paid') => 'Lunas',
            str_contains($normalized, 'billing') => 'Billing dikirim',
            str_contains($normalized, 'verif'),
            str_contains($normalized, 'proses') => 'Diverifikasi',
            str_contains($normalized, 'tolak'),
            str_contains($normalized, 'batal'),
            str_contains($normalized, 'reject') => 'Ditolak',
            default => 'Baru',
        };
    }

    private function normaliseSegment(string $raw): string
    {
        $normalized = mb_strtolower(trim($raw));

        return match (true) {
            str_contains($normalized, 'akademik'),
            str_contains($normalized, 'mahasiswa'),
            str_contains($normalized, 'kampus'),
            str_contains($normalized, 'univ') => 'Akademik / Mahasiswa',
            str_contains($normalized, 'asuransi') => 'Asuransi',
            str_contains($normalized, 'pelayar'),
            str_contains($normalized, 'pelabuh'),
            str_contains($normalized, 'logistik'),
            str_contains($normalized, 'maritim') => 'Pelayaran & Logistik',
            str_contains($normalized, 'pemerintah'),
            str_contains($normalized, 'instansi'),
            str_contains($normalized, 'dinas'),
            str_contains($normalized, 'kementerian') => 'Pemerintah / Instansi',
            str_contains($normalized, 'swasta'),
            str_contains($normalized, 'perusahaan'),
            str_contains($normalized, 'pt '),
            str_contains($normalized, 'cv ') => 'Perusahaan / Swasta',
            default => 'Umum',
        };
    }

    private function detectSegment(string $serviceKey, ?string $organization): string
    {
        if ($organization !== null) {
            $normalized = mb_strtolower($organization);

            if (preg_match('/univ|kampus|mahasiswa|institut|politeknik|fakultas|sekolah|untad|stmkg|uindatokarama/i', $normalized)) {
                return 'Akademik / Mahasiswa';
            }

            if (preg_match('/asuransi|insurance|jasindo|jasaraharja/i', $normalized)) {
                return 'Asuransi';
            }

            if (preg_match('/pelayaran|pelabuhan|pelni|pelindo|syahbandar|ksop|kapal|logistik/i', $normalized)) {
                return 'Pelayaran & Logistik';
            }

            if (preg_match('/dinas|pemda|pemkot|pemprov|kementerian|bmkg|bpbd|bps|polri|polres|tni|bappeda|pupr|balai/i', $normalized)) {
                return 'Pemerintah / Instansi';
            }

            if (preg_match('/\b(pt|cv|tbk|persero|corp|contractor|konsultan|indomaret)\b/i', $normalized)) {
                return 'Perusahaan / Swasta';
            }
        }

        return self::SERVICE_CATALOG[$serviceKey]['default_segment'] ?? 'Umum';
    }

    private function parseDate(string $value, bool $preferMonthFirst = false): ?CarbonImmutable
    {
        $value = trim($value);

        if ($value === '') {
            return null;
        }

        // Angka serial tanggal Excel (mis. 46035 => 2026-01-13)
        if (is_numeric($value)) {
            $serial = (float) $value;
            if ($serial >= 36526 && $serial <= 73050) {
                return CarbonImmutable::create(1899, 12, 30, 0, 0, 0, 'Asia/Makassar')
                    ->addDays((int) floor($serial));
            }
        }

        // Ganti nama bulan Indonesia ke angka (mis. "12 Januari 2025", typo tahun "26 Maret 026", atau typo bulan "06 Agusts 2026")
        if (preg_match('/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{3,4})/', $value, $matches)) {
            $monthWord = mb_strtolower($matches[2]);
            $month = self::INDONESIAN_MONTHS[$monthWord]
                ?? self::INDONESIAN_MONTHS[substr($monthWord, 0, 3)]
                ?? null;
            $yearRaw = $matches[3];
            $year = strlen($yearRaw) === 3 && str_starts_with($yearRaw, '0')
                ? 2000 + (int) substr($yearRaw, 1)
                : (int) $yearRaw;

            if ($month !== null && $year >= 2000 && $year <= 2100 && checkdate($month, (int) $matches[1], $year)) {
                return CarbonImmutable::create($year, $month, (int) $matches[1], 0, 0, 0, 'Asia/Makassar');
            }
        }

        $dayFirstFormats = [
            'd/m/Y H:i:s',
            'd/m/Y H:i',
            'd/m/Y',
            'd-m-Y H:i:s',
            'd-m-Y H:i',
            'd-m-Y',
        ];

        $monthFirstFormats = [
            'm/d/Y H:i:s',
            'm/d/Y H:i',
            'm/d/Y',
            'm-d-Y H:i:s',
            'm-d-Y H:i',
            'm-d-Y',
        ];

        $formats = [
            'Y-m-d H:i:s',
            'Y-m-d H:i',
            'Y-m-d',
            ...($preferMonthFirst ? $monthFirstFormats : $dayFirstFormats),
            ...($preferMonthFirst ? $dayFirstFormats : $monthFirstFormats),
        ];

        foreach ($formats as $format) {
            try {
                $parsed = CarbonImmutable::createFromFormat('!'.$format, $value, 'Asia/Makassar');
                $errors = CarbonImmutable::getLastErrors();
                $hasErrors = is_array($errors) && (($errors['warning_count'] ?? 0) > 0 || ($errors['error_count'] ?? 0) > 0);

                if ($parsed !== false && ! $hasErrors && $parsed->year >= 2000 && $parsed->year <= 2100) {
                    return $parsed;
                }
            } catch (\Throwable) {
                // Lanjut coba format lain
            }
        }

        try {
            $parsed = CarbonImmutable::parse($value, 'Asia/Makassar');

            return ($parsed->year >= 2000 && $parsed->year <= 2100) ? $parsed : null;
        } catch (\Throwable) {
            return null;
        }
    }

    private function parseCurrency(string $value): ?int
    {
        $value = trim($value);

        if ($value === '' || $value === '-') {
            return null;
        }

        // Hapus ",00" atau ".00" di akhir jika format desimal mata uang
        $clean = preg_replace('/[,.]00$/', '', $value) ?? $value;
        $digits = preg_replace('/[^0-9]/', '', $clean) ?? '';

        return $digits === '' ? null : (int) $digits;
    }

    private function formatRupiah(int $amount): string
    {
        return 'Rp '.number_format($amount, 0, ',', '.');
    }
}
