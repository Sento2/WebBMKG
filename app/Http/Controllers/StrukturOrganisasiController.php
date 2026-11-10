<?php

namespace App\Http\Controllers;

use App\Services\StrukturOrganisasiService;
use Illuminate\Http\JsonResponse;

class StrukturOrganisasiController extends Controller
{
    public function __construct(private StrukturOrganisasiService $service) {}

    public function index(): JsonResponse
    {
        return response()->json(['status' => 'success', 'data' => $this->service->publicTree()]);
    }
}
