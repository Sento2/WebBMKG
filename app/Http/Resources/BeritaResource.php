<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class BeritaResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'judul' => $this->judul,
            'ringkasan' => $this->ringkasan ?: $this->summaryFromContent(),
            'kategori' => $this->kategori,
            'sub_kategori' => $this->sub_kategori,
            'sub_kategori_label' => $this->subKategoriLabel(),
            'slug' => $this->slug,
            'gambar_sampul' => $this->gambar_sampul ?: $this->thumbnail,
            'gambar_sampul_url' => $this->coverUrl(),
            'thumbnail' => $this->gambar_sampul ?: $this->thumbnail,
            'thumbnail_url' => $this->coverUrl(),
            'isi' => $this->isi ?: $this->konten,
            'konten' => $this->isi ?: $this->konten,
            'status' => $this->status,
            'published_at' => $this->published_at,
            'penulis' => $this->penulis ?: 'Admin BMKG',
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }

    private function coverUrl(): ?string
    {
        $path = $this->gambar_sampul ?: $this->thumbnail;

        return $path ? Storage::disk(config('filesystems.publikasi_disk', 'public'))->url($path) : null;
    }

    private function summaryFromContent(): string
    {
        return str($this->isi ?: $this->konten ?: '')->stripTags()->squish()->limit(240)->toString();
    }
}
