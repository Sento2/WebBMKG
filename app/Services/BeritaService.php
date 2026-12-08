<?php

namespace App\Services;

use App\Enums\StatusBerita;
use App\Models\Berita;
use DOMDocument;
use DOMElement;
use DOMNode;
use DOMXPath;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BeritaService
{
    public function getAll(): LengthAwarePaginator
    {
        return Berita::latest()->paginate(25);
    }

    /**
     * @param  array{q?: string|null, kategori?: string|null, sub_kategori?: string|null, status?: string|null, per_page?: int|null}  $filters
     */
    public function getAdminList(array $filters = []): LengthAwarePaginator
    {
        return Berita::query()
            ->when($filters['q'] ?? null, function ($query, string $search): void {
                $query->where(function ($query) use ($search): void {
                    $query->where('judul', 'like', "%{$search}%")
                        ->orWhere('ringkasan', 'like', "%{$search}%")
                        ->orWhere('isi', 'like', "%{$search}%")
                        ->orWhere('konten', 'like', "%{$search}%");
                });
            })
            ->when($filters['kategori'] ?? null, fn ($query, string $kategori) => $query->where('kategori', $kategori))
            ->when($filters['sub_kategori'] ?? null, fn ($query, string $subKategori) => $query->where('sub_kategori', $subKategori))
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status === 'terbit' ? StatusBerita::Published->value : $status))
            ->latest()
            ->paginate((int) ($filters['per_page'] ?? 10))
            ->withQueryString();
    }

    /**
     * @param  array{judul: string, kategori: string, sub_kategori?: string|null, ringkasan?: string|null, isi?: string|null, konten?: string|null, status: string, penulis?: string|null, gambar_sampul?: UploadedFile|null, thumbnail?: UploadedFile|null}  $data
     */
    public function create(array $data): Berita
    {
        $isi = $this->sanitizeContent((string) ($data['isi'] ?? $data['konten'] ?? ''));
        $cover = $this->storeCover($data['gambar_sampul'] ?? $data['thumbnail'] ?? null);
        $status = $this->normalizeStatus((string) $data['status']);
        $subKategori = $data['kategori'] === 'peraturan' ? ($data['sub_kategori'] ?? null) : null;

        return Berita::create([
            'judul' => $data['judul'],
            'ringkasan' => $this->summary($data['ringkasan'] ?? '', $isi),
            'kategori' => $data['kategori'],
            'sub_kategori' => $subKategori,
            'slug' => $this->uniqueSlug($data['judul']),
            'thumbnail' => $cover,
            'gambar_sampul' => $cover,
            'konten' => $isi,
            'isi' => $isi,
            'status' => $status,
            'published_at' => $status === StatusBerita::Published->value ? now() : null,
            'penulis' => $data['penulis'] ?? 'Admin BMKG',
        ]);
    }

    /**
     * @param  array{judul: string, kategori: string, sub_kategori?: string|null, ringkasan?: string|null, isi?: string|null, konten?: string|null, status: string, penulis?: string|null, gambar_sampul?: UploadedFile|null, thumbnail?: UploadedFile|null}  $data
     */
    public function update(int $id, array $data): ?Berita
    {
        $berita = Berita::find($id);

        if (! $berita) {
            return null;
        }

        $isi = $this->sanitizeContent((string) ($data['isi'] ?? $data['konten'] ?? $berita->isi ?? $berita->konten ?? ''));
        $status = $this->normalizeStatus((string) $data['status']);
        $newCover = $this->storeCover($data['gambar_sampul'] ?? $data['thumbnail'] ?? null);
        $oldCover = $berita->gambar_sampul ?: $berita->thumbnail;
        $removeCover = (bool) ($data['hapus_gambar_sampul'] ?? false);
        $subKategori = $data['kategori'] === 'peraturan' ? ($data['sub_kategori'] ?? null) : null;

        $berita->fill([
            'judul' => $data['judul'],
            'ringkasan' => $this->summary($data['ringkasan'] ?? '', $isi),
            'kategori' => $data['kategori'],
            'sub_kategori' => $subKategori,
            'slug' => $this->uniqueSlug($data['judul'], $berita->id),
            'konten' => $isi,
            'isi' => $isi,
            'status' => $status,
            'published_at' => $status === StatusBerita::Published->value ? ($berita->published_at ?? now()) : null,
            'penulis' => $data['penulis'] ?? $berita->penulis ?? 'Admin BMKG',
        ]);

        if ($newCover) {
            $berita->thumbnail = $newCover;
            $berita->gambar_sampul = $newCover;
        } elseif ($removeCover) {
            $berita->thumbnail = null;
            $berita->gambar_sampul = null;
        }

        $berita->save();

        if (($newCover || $removeCover) && $oldCover && $oldCover !== $newCover) {
            Storage::disk($this->disk())->delete($oldCover);
        }

        return $berita->refresh();
    }

    public function delete(int $id): ?Berita
    {
        $berita = Berita::find($id);

        if (! $berita) {
            return null;
        }

        $paths = array_unique(array_filter([$berita->gambar_sampul, $berita->thumbnail]));
        Storage::disk($this->disk())->delete($paths);
        $berita->delete();

        return $berita;
    }

    private function disk(): string
    {
        return (string) config('filesystems.publikasi_disk', 'public');
    }

    private function storeCover(?UploadedFile $file): ?string
    {
        if (! $file) {
            return null;
        }

        return $file->store('publikasi/'.now()->format('Y/m'), $this->disk());
    }

    private function normalizeStatus(string $status): string
    {
        return $status === 'terbit' ? StatusBerita::Published->value : $status;
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title) ?: 'publikasi';
        $slug = $base;
        $suffix = 2;

        while (Berita::query()->where('slug', $slug)->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))->exists()) {
            $slug = "{$base}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }

    private function summary(string $summary, string $content): string
    {
        $plainText = trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($content))) ?? '');

        return Str::limit(trim($summary) ?: $plainText, 240, '...');
    }

    private function sanitizeContent(string $content): string
    {
        $previous = libxml_use_internal_errors(true);
        $document = new DOMDocument('1.0', 'UTF-8');
        $document->loadHTML('<?xml encoding="UTF-8"><div id="root">'.$content.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = (new DOMXPath($document))->query('//div[@id="root"]')->item(0);

        if (! $root) {
            return '';
        }

        $this->sanitizeChildren($root, $document);

        $result = '';
        foreach (iterator_to_array($root->childNodes) as $child) {
            $result .= $document->saveHTML($child);
        }

        return trim($result);
    }

    private function sanitizeChildren(DOMNode $parent, DOMDocument $document): void
    {
        $allowed = ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'blockquote', 'br', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td'];
        $remove = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math'];

        foreach (iterator_to_array($parent->childNodes) as $child) {
            if (! $child instanceof DOMElement) {
                continue;
            }

            $tag = strtolower($child->tagName);

            if (in_array($tag, $remove, true)) {
                $parent->removeChild($child);

                continue;
            }

            if (! in_array($tag, $allowed, true)) {
                while ($child->firstChild) {
                    $parent->insertBefore($child->firstChild, $child);
                }
                $parent->removeChild($child);

                continue;
            }

            $this->sanitizeAttributes($child, $tag);
            $this->sanitizeChildren($child, $document);
        }
    }

    private function sanitizeAttributes(DOMElement $element, string $tag): void
    {
        $allowed = match ($tag) {
            'a' => ['href', 'target', 'rel'],
            'img' => ['src', 'alt', 'width'],
            default => [],
        };

        foreach (iterator_to_array($element->attributes) as $attribute) {
            $name = strtolower($attribute->name);

            if (str_starts_with($name, 'on') || ! in_array($name, $allowed, true)) {
                $element->removeAttributeNode($attribute);
            }
        }

        if ($tag === 'a') {
            $href = $element->getAttribute('href');
            if ($href === '' || preg_match('/^(javascript|data|vbscript):/i', trim($href))) {
                $element->removeAttribute('href');
            }
            $element->setAttribute('target', '_blank');
            $element->setAttribute('rel', 'noopener noreferrer');
        }

        if ($tag === 'img') {
            $src = $element->getAttribute('src');
            $path = parse_url($src, PHP_URL_PATH);
            if (! is_string($path) || ! str_starts_with($path, '/storage/')) {
                $element->parentNode?->removeChild($element);

                return;
            }

            $width = $element->getAttribute('width');
            if ($width !== '' && ! preg_match('/^(25|50|75|100)%$/', $width)) {
                $element->removeAttribute('width');
            }
        }
    }
}
