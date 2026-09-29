<?php

namespace App\Services;

use App\Enums\StatusBerita;
use App\Models\Berita;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BeritaService
{
    /**
     * Ambil semua berita, diurutkan dari terbaru.
     */
    public function getAll(): LengthAwarePaginator
    {
        return Berita::latest()->paginate(25);
    }

    /**
     * Simpan berita baru beserta thumbnail.
     *
     * @param  array{judul: string, kategori: string, konten: string, status: string, thumbnail?: UploadedFile|null}  $data
     */
    public function create(array $data): Berita
    {
        $pathThumbnail = null;
        if (isset($data['thumbnail'])) {
            $pathThumbnail = $data['thumbnail']->store('berita_thumbnails', 'public');
        }

        return Berita::create([
            'judul' => $data['judul'],
            'kategori' => $data['kategori'],
            'slug' => Str::slug($data['judul']).'-'.time(),
            'thumbnail' => $pathThumbnail,
            'konten' => $this->sanitizeContent($data['konten']),
            'status' => $data['status'],
            'published_at' => $data['status'] === StatusBerita::Published->value ? now() : null,
        ]);
    }

    /**
     * Perbarui berita beserta thumbnail jika file baru dikirim.
     *
     * @param  array{judul: string, kategori: string, konten: string, status: string, thumbnail?: UploadedFile|null}  $data
     */
    public function update(int $id, array $data): ?Berita
    {
        $berita = Berita::find($id);

        if (! $berita) {
            return null;
        }

        if (isset($data['thumbnail'])) {
            if ($berita->thumbnail) {
                Storage::disk('public')->delete($berita->thumbnail);
            }

            $berita->thumbnail = $data['thumbnail']->store('berita_thumbnails', 'public');
        }

        $berita->judul = $data['judul'];
        $berita->kategori = $data['kategori'];
        $berita->slug = Str::slug($data['judul']).'-'.$berita->id;
        $berita->konten = $this->sanitizeContent($data['konten']);
        $berita->status = $data['status'];
        $berita->published_at = $data['status'] === StatusBerita::Published->value
            ? ($berita->published_at ?? now())
            : null;
        $berita->save();

        return $berita->refresh();
    }

    private function sanitizeContent(string $content): string
    {
        $content = strip_tags($content, '<p><br><strong><em><u><ul><ol><li><a><h2><h3><blockquote>');
        $content = preg_replace('/\s+on[a-z]+\s*=\s*(["\']).*?\1/i', '', $content) ?? $content;
        $content = preg_replace('/(href|src)\s*=\s*(["\'])\s*(javascript|data):.*?\2/i', '$1=$2#$2', $content) ?? $content;

        return $content;
    }

    /**
     * Hapus berita beserta file thumbnail dari storage.
     */
    public function delete(int $id): ?Berita
    {
        $berita = Berita::find($id);

        if (! $berita) {
            return null;
        }

        if ($berita->thumbnail) {
            Storage::disk('public')->delete($berita->thumbnail);
        }

        $berita->delete();

        return $berita;
    }
}
