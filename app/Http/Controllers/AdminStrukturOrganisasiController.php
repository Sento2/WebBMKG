<?php

namespace App\Http\Controllers;

use App\Http\Requests\DeleteStrukturOrganisasiRequest;
use App\Http\Requests\ReorderStrukturOrganisasiRequest;
use App\Http\Requests\StoreStrukturOrganisasiRequest;
use App\Http\Requests\UpdateStrukturOrganisasiRequest;
use App\Services\StrukturOrganisasiService;
use Illuminate\Http\JsonResponse;

class AdminStrukturOrganisasiController extends Controller
{
    public function __construct(private StrukturOrganisasiService $service) {}

    public function index(): JsonResponse
    {
        return response()->json(['status' => 'success', 'data' => $this->service->adminData()]);
    }

    public function store(StoreStrukturOrganisasiRequest $request): JsonResponse
    {
        $node = $this->service->create($request->validated(), $request->file('foto'));

        return response()->json(['status' => 'success', 'message' => 'Simpul struktur berhasil ditambahkan.', 'data' => $node], 201);
    }

    public function update(UpdateStrukturOrganisasiRequest $request, int $id): JsonResponse
    {
        $node = $this->service->update($id, $request->validated(), $request->file('foto'));

        if (! $node) {
            return response()->json(['status' => 'error', 'message' => 'Simpul struktur tidak ditemukan.'], 404);
        }

        return response()->json(['status' => 'success', 'message' => 'Simpul struktur berhasil diperbarui.', 'data' => $node]);
    }

    public function destroy(DeleteStrukturOrganisasiRequest $request, int $id): JsonResponse
    {
        $this->service->delete($id, $request->validated('move_children_to'));

        return response()->json(['status' => 'success', 'message' => 'Simpul struktur berhasil dihapus.']);
    }

    public function reorder(ReorderStrukturOrganisasiRequest $request): JsonResponse
    {
        $this->service->reorder($request->validated('items'));

        return response()->json(['status' => 'success', 'message' => 'Urutan struktur berhasil disimpan.']);
    }
}
