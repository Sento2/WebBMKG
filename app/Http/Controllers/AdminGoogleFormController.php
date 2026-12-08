<?php

namespace App\Http\Controllers;

use App\Exceptions\GoogleSheetsException;
use App\Http\Requests\UpdateGoogleSheetRequest;
use App\Services\GoogleSheetsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Response;
use Illuminate\Validation\Rule;

class AdminGoogleFormController extends Controller
{
    public function config(GoogleSheetsService $googleSheetsService): JsonResponse
    {
        return response()->json(['status' => 'success', 'data' => $googleSheetsService->adminConfiguration()]);
    }

    public function diagnostics(GoogleSheetsService $googleSheetsService): JsonResponse
    {
        try {
            return response()->json(['status' => 'success', 'data' => $googleSheetsService->diagnosticsConfiguration()]);
        } catch (GoogleSheetsException $exception) {
            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], $exception->status);
        }
    }

    public function inbox(Request $request, GoogleSheetsService $googleSheetsService): JsonResponse
    {
        $validated = $request->validate([
            'layanan' => ['nullable', 'string', Rule::in(array_keys((array) config('services.google_sheets.services', [])))],
            'status' => ['nullable', 'string', Rule::in(config('services.google_sheets.statuses', []))],
            'q' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'refresh' => ['nullable', 'boolean'],
            'cache_only' => ['nullable', 'boolean'],
        ]);

        try {
            return response()->json([
                'status' => 'success',
                'data' => $googleSheetsService->inbox(
                    $validated['layanan'] ?? null,
                    $validated['status'] ?? null,
                    $validated['q'] ?? null,
                    (int) ($validated['page'] ?? 1),
                    (bool) ($validated['refresh'] ?? false),
                    (bool) ($validated['cache_only'] ?? false),
                ),
            ]);
        } catch (GoogleSheetsException $exception) {
            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], $exception->status);
        }
    }

    public function index(string $tab, GoogleSheetsService $googleSheetsService): JsonResponse
    {
        try {
            return response()->json(['status' => 'success', 'data' => $googleSheetsService->rows($tab)]);
        } catch (GoogleSheetsException $exception) {
            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], $exception->status);
        }
    }

    public function detail(string $layanan, string $row_key, GoogleSheetsService $googleSheetsService): JsonResponse
    {
        try {
            return response()->json(['status' => 'success', 'data' => $googleSheetsService->detail($layanan, $row_key)]);
        } catch (GoogleSheetsException $exception) {
            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], $exception->status);
        }
    }

    public function update(UpdateGoogleSheetRequest $request, string $layanan, string $row_key, GoogleSheetsService $googleSheetsService): JsonResponse
    {
        try {
            $data = $googleSheetsService->update($layanan, $row_key, $request->validated(), $request->user());

            return response()->json(['status' => 'success', 'message' => 'Permohonan berhasil disimpan.', 'data' => $data]);
        } catch (GoogleSheetsException $exception) {
            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], $exception->status);
        }
    }

    public function export(Request $request, GoogleSheetsService $googleSheetsService): mixed
    {
        $validated = $request->validate([
            'layanan' => ['nullable', 'string', Rule::in(array_keys((array) config('services.google_sheets.services', [])))],
            'status' => ['nullable', 'string', Rule::in(config('services.google_sheets.statuses', []))],
            'dari' => ['nullable', 'date_format:Y-m-d'],
            'sampai' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:dari'],
        ]);

        try {
            $rows = $googleSheetsService->exportRows($validated['layanan'] ?? null, $validated['status'] ?? null, $validated['dari'] ?? null, $validated['sampai'] ?? null);
        } catch (GoogleSheetsException $exception) {
            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], $exception->status);
        }

        return Response::streamDownload(function () use ($rows): void {
            $handle = fopen('php://output', 'wb');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Kode tiket', 'Layanan', 'Waktu masuk', 'Nama', 'Email', 'WhatsApp', 'Status', 'Catatan', 'Kode Billing', 'Tanggal Billing', 'Diubah Oleh', 'Diubah Pada']);
            foreach ($rows as $row) {
                fputcsv($handle, array_map([$this, 'neutraliseCsv'], [$row['ticket_code'], $row['layanan_label'], $row['waktu_masuk'], $row['nama'], $row['email'], $row['whatsapp'], $row['status'], $row['catatan'], $row['kode_billing'], $row['tanggal_billing'], $row['diubah_oleh'], $row['diubah_pada']]));
            }
            fclose($handle);
        }, 'permohonan-gform.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function neutraliseCsv(mixed $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@]/', $value) === 1 ? "'".$value : $value;
    }
}
