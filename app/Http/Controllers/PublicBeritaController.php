<?php

namespace App\Http\Controllers;

use App\Http\Resources\BeritaResource;
use App\Models\Berita;
use Illuminate\Http\JsonResponse;

class PublicBeritaController extends Controller
{
    public function index(): JsonResponse
    {
        $berita = Berita::query()
            ->where('status', 'published')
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
