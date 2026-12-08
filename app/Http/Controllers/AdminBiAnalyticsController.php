<?php

namespace App\Http\Controllers;

use App\Exceptions\GoogleSheetsException;
use App\Models\PtspAnalyticsRecord;
use App\Services\GoogleSheetsService;
use App\Services\PtspAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Response;
use Illuminate\Validation\Rule;
use RuntimeException;

class AdminBiAnalyticsController extends Controller
{
    public function __construct(
        private PtspAnalyticsService $analyticsService,
    ) {}

    public function summary(Request $request): JsonResponse
    {
        $filters = $this->validateFilters($request);

        return response()->json([
            'status' => 'success',
            'data' => $this->analyticsService->summary($filters),
        ]);
    }

    public function records(Request $request): JsonResponse
    {
        $filters = $this->validateFilters($request);
        $perPage = (int) $request->integer('per_page', 15);
        $paginator = $this->analyticsService->records($filters, $perPage);

        return response()->json([
            'status' => 'success',
            'data' => $paginator->items(),
            'meta' => [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'request_date' => ['required', 'date'],
            'service_key' => ['required', 'string', Rule::in([...array_keys(PtspAnalyticsService::SERVICE_CATALOG), 'lainnya'])],
            'ticket_code' => ['nullable', 'string', 'max:60'],
            'applicant_name' => ['nullable', 'string', 'max:160'],
            'organization' => ['nullable', 'string', 'max:160'],
            'applicant_segment' => ['nullable', 'string', Rule::in(PtspAnalyticsService::SEGMENTS)],
            'status' => ['required', 'string', Rule::in(PtspAnalyticsService::STATUSES)],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:10000'],
            'pnbp_amount' => ['nullable', 'integer', 'min:0'],
            'billing_code' => ['nullable', 'string', 'max:60'],
            'completed_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $record = $this->analyticsService->createManualRecord($validated, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Data transaksi layanan berhasil ditambahkan.',
            'data' => $record,
        ], 201);
    }

    public function update(Request $request, PtspAnalyticsRecord $record): JsonResponse
    {
        $validated = $request->validate([
            'request_date' => ['sometimes', 'required', 'date'],
            'service_key' => ['sometimes', 'required', 'string', Rule::in([...array_keys(PtspAnalyticsService::SERVICE_CATALOG), 'lainnya'])],
            'ticket_code' => ['nullable', 'string', 'max:60'],
            'applicant_name' => ['nullable', 'string', 'max:160'],
            'organization' => ['nullable', 'string', 'max:160'],
            'applicant_segment' => ['nullable', 'string', Rule::in(PtspAnalyticsService::SEGMENTS)],
            'status' => ['sometimes', 'required', 'string', Rule::in(PtspAnalyticsService::STATUSES)],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            'pnbp_amount' => ['nullable', 'integer', 'min:0'],
            'billing_code' => ['nullable', 'string', 'max:60'],
            'completed_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $updated = $this->analyticsService->updateRecord($record, $validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Data transaksi layanan berhasil diperbarui.',
            'data' => $updated,
        ]);
    }

    public function destroy(PtspAnalyticsRecord $record): JsonResponse
    {
        $record->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Data transaksi layanan berhasil dihapus.',
        ]);
    }

    public function importCsv(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:5120'],
        ], [
            'file.mimes' => 'Format file harus CSV (.csv). Di Excel, pilih File → Save As → CSV (Comma delimited).',
            'file.max' => 'Ukuran file CSV maksimal 5 MB.',
        ]);

        try {
            $result = $this->analyticsService->importCsv($validated['file'], $request->user());

            return response()->json([
                'status' => 'success',
                'message' => sprintf(
                    'Import selesai: %d ditambah, %d diperbarui, %d dilewati.',
                    $result['inserted'],
                    $result['updated'],
                    $result['skipped'],
                ),
                'data' => $result,
            ]);
        } catch (RuntimeException $exception) {
            return response()->json([
                'status' => 'error',
                'message' => $exception->getMessage(),
            ], 422);
        }
    }

    public function syncGoogleSheets(Request $request, GoogleSheetsService $googleSheetsService): JsonResponse
    {
        try {
            $result = $this->analyticsService->syncFromGoogleSheets($googleSheetsService, $request->user());

            return response()->json([
                'status' => 'success',
                'message' => sprintf(
                    'Sinkronisasi Google Sheet selesai: %d baru, %d diperbarui.',
                    $result['inserted'],
                    $result['updated'],
                ),
                'data' => $result,
            ]);
        } catch (GoogleSheetsException $exception) {
            return response()->json([
                'status' => 'error',
                'message' => $exception->getMessage(),
            ], $exception->status);
        }
    }

    public function templateCsv(): mixed
    {
        $content = $this->analyticsService->templateCsv();

        return Response::make($content, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="template-rekap-layanan-bmkg.csv"',
        ]);
    }

    public function exportCsv(Request $request): mixed
    {
        $filters = $this->validateFilters($request);
        $records = $this->analyticsService->exportRecords($filters);

        return Response::streamDownload(function () use ($records): void {
            $handle = fopen('php://output', 'wb');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, [
                'Tanggal',
                'Kode Tiket',
                'Layanan',
                'Nama Pemohon',
                'Instansi',
                'Segmen Pemohon',
                'Status',
                'Jumlah Unit',
                'Nominal PNBP (Rp)',
                'Status Nominal',
                'Kode Billing',
                'Tanggal Selesai',
                'Lead Time (Hari)',
                'Sumber Data',
                'Catatan',
            ]);

            foreach ($records as $row) {
                fputcsv($handle, array_map([$this, 'neutraliseCsv'], [
                    $row->request_date?->format('Y-m-d'),
                    $row->ticket_code,
                    $row->service_label,
                    $row->applicant_name,
                    $row->organization,
                    $row->applicant_segment,
                    $row->status,
                    $row->quantity,
                    $row->pnbp_amount,
                    $row->is_estimated_amount ? 'Estimasi Tarif Dasar' : 'Nominal Riil',
                    $row->billing_code,
                    $row->completed_at?->format('Y-m-d'),
                    $row->lead_time_days,
                    $row->source,
                    $row->notes,
                ]));
            }

            fclose($handle);
        }, 'laporan-bi-layanan-bmkg.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateFilters(Request $request): array
    {
        return $request->validate([
            'year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'month' => ['nullable', 'integer', 'min:1', 'max:12'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'service' => ['nullable', 'string', Rule::in([...array_keys(PtspAnalyticsService::SERVICE_CATALOG), 'lainnya'])],
            'source' => ['nullable', 'string', Rule::in(['google_sheet', 'csv_import', 'manual'])],
            'status' => ['nullable', 'string', Rule::in(PtspAnalyticsService::STATUSES)],
            'q' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);
    }

    private function neutraliseCsv(mixed $value): string
    {
        $text = (string) ($value ?? '');

        return preg_match('/^[=+\-@]/', $text) === 1 ? "'".$text : $text;
    }
}
