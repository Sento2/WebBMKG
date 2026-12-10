<?php

namespace App\Http\Resources;

use App\Services\GoogleDriveService;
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
        $coverUrl = $this->coverUrl();
        $driveThumbUrl = GoogleDriveService::thumbnailUrl($this->dokumen_drive_id, $this->dokumen_url);

        return [
            'id' => $this->id,
            'judul' => $this->judul,
            'ringkasan' => $this->ringkasan ?: $this->summaryFromContent(),
            'kategori' => $this->kategori,
            'sub_kategori' => $this->sub_kategori,
            'sub_kategori_label' => $this->subKategoriLabel(),
            'tahun_dokumen' => $this->tahun_dokumen ?: ($this->published_at?->format('Y') ?? $this->created_at?->format('Y')),
            'slug' => $this->slug,
            'gambar_sampul' => $this->gambar_sampul ?: $this->thumbnail,
            'gambar_sampul_url' => $coverUrl,
            'thumbnail' => $this->gambar_sampul ?: $this->thumbnail,
            'thumbnail_url' => $coverUrl ?: $driveThumbUrl,
            'dokumen_url' => $this->dokumen_url,
            'dokumen_drive_id' => $this->dokumen_drive_id,
            'dokumen_nama' => $this->dokumen_nama,
            'dokumen_preview_url' => GoogleDriveService::previewUrl($this->dokumen_drive_id, $this->dokumen_url),
            'dokumen_download_url' => GoogleDriveService::downloadUrl($this->dokumen_drive_id, $this->dokumen_url),
            'dokumen_thumbnail_url' => $driveThumbUrl,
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
