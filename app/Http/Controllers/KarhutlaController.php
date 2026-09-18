<?php

namespace App\Http\Controllers;

use App\Services\SpartanKarhutlaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KarhutlaController extends Controller
{
    public function __construct(
        private SpartanKarhutlaService $spartanKarhutlaService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'index' => ['sometimes', 'string', Rule::in(['ffmc', 'dmc', 'dc', 'bui', 'isi', 'fwi'])],
            'day' => ['sometimes', 'integer', 'between:0,7'],
        ]);

        return response()->json([
            'status' => 'success',
            'data' => $this->spartanKarhutlaService->getSulawesiTengahData(
                $validated['index'] ?? 'fwi',
                $validated['day'] ?? 0,
            ),
        ]);
    }
}
