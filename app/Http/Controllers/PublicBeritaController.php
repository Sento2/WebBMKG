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
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->when($request->filled('kategori') && $request->kategori !== 'semua', fn ($query) => $query->where('kategori', $request->kategori))
            ->when($request->filled('exclude_kategori'), fn ($query) => $query->where('kategori', '!=', $request->string('exclude_kategori')->toString()))
            ->when($request->filled('sub_kategori') && $request->sub_kategori !== 'semua', fn ($query) => $query->where('sub_kategori', $request->sub_kategori))
            ->when($request->filled('q'), function ($query) use ($request): void {
                $query->where(function ($query) use ($request): void {
                    $search = '%'.$request->string('q')->toString().'%';
                    $query->where('judul', 'like', $search)
                        ->orWhere('ringkasan', 'like', $search)
                        ->orWhere('isi', 'like', $search)
                        ->orWhere('konten', 'like', $search);
                });
            })
            ->latest('published_at')
            ->paginate(12);

        return BeritaResource::collection($berita)->response();
    }

    public function show(string $slug): JsonResponse
    {
        $berita = Berita::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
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
