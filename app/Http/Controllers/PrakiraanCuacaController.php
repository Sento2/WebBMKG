<?php

namespace App\Http\Controllers;

use App\Http\Resources\PrakiraanCuacaResource;
use App\Services\PrakiraanCuacaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class PrakiraanCuacaController extends Controller
{
    public function __construct(
        private PrakiraanCuacaService $prakiraanCuacaService,
    ) {}

    /**
     * Menampilkan data prakiraan cuaca dengan filter wilayah opsional.
     *
     * Input/Update/Delete di-handle otomatis oleh Command.
     */
    public function index(Request $request): JsonResponse
    {
        $cuaca = $this->prakiraanCuacaService->search($request->query('wilayah'));

        return PrakiraanCuacaResource::collection($cuaca)
            ->response()
            ->setStatusCode(200);
    }

    public function map(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'adm4' => ['nullable', 'regex:/^72(?:\.\d{2}){2}\.\d{4}$/'],
        ]);

        try {
            $forecast = $this->prakiraanCuacaService->getCachedForecast($validated['adm4'] ?? '72.71.03.1002');

            if ($forecast === null) {
                return response()->json(['status' => 'error', 'message' => 'Cache prakiraan BMKG belum tersedia.'], 503);
            }

            return response()->json([
                'status' => 'success',
                'data' => $forecast,
            ]);
        } catch (RuntimeException $exception) {
            report($exception);

            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], 502);
        }
    }

    public function mapAll(): JsonResponse
    {
        $bundle = $this->prakiraanCuacaService->getAllCachedPaluForecasts();

        if ($bundle === null) {
            return response()->json(['status' => 'error', 'message' => 'Cache prakiraan BMKG belum tersedia.'], 503);
        }

        return response()->json([
            'status' => 'success',
            'data' => $bundle,
        ]);
    }

    public function regions(): JsonResponse
    {
        try {
            $regions = $this->prakiraanCuacaService->getCachedPaluRegions();

            if ($regions === null) {
                return response()->json(['status' => 'error', 'message' => 'Cache wilayah BMKG belum tersedia.'], 503);
            }

            return response()->json([
                'status' => 'success',
                'data' => $regions,
            ]);
        } catch (RuntimeException $exception) {
            report($exception);

            return response()->json(['status' => 'error', 'message' => $exception->getMessage()], 502);
        }
    }
}
