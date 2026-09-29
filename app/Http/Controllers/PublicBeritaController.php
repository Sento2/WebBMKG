<?php

namespace App\Http\Controllers;

use App\Http\Resources\BeritaResource;
use App\Models\Berita;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicBeritaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $berita = Berita::query()
            ->where('status', 'published')
            ->when($request->filled('kategori') && $request->kategori !== 'semua', fn ($query) => $query->where('kategori', $request->kategori))
            ->when($request->filled('q'), fn ($query) => $query->where('judul', 'like', '%'.$request->q.'%'))
            ->latest('published_at')
            ->paginate(12);

        return BeritaResource::collection($berita)->response();
    }

    public function show(string $slug): JsonResponse
    {
        $berita = Berita::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->first();

        if (! $berita) {
            return response()->json([
                'status' => 'error',
                'message' => 'Berita tidak ditemukan atau belum dipublikasikan',
            ], 404);
        }

        return (new BeritaResource($berita))->response();
    }
}
