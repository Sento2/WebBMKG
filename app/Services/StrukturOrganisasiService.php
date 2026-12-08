<?php

namespace App\Services;

use App\Models\StrukturOrganisasi;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class StrukturOrganisasiService
{
    private const CACHE_KEY = 'struktur-organisasi.public';

    private const MAX_DEPTH = 6;

    /** @return array<int, array<string, mixed>> */
    public function publicTree(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addMinutes(10), function (): array {
            $nodes = StrukturOrganisasi::query()->where('tampil', true)->orderBy('urutan')->orderBy('nama')->get();

            return $this->buildTree($nodes, false);
        });
    }

    /** @return array{items: array<int, array<string, mixed>>, tree: array<int, array<string, mixed>>, warnings: array<int, string>} */
    public function adminData(): array
    {
        $nodes = StrukturOrganisasi::query()->orderBy('urutan')->orderBy('nama')->get();
        $nodesById = $nodes->keyBy('id');
        $roots = $nodes->whereNull('parent_id')->where('tampil', true)->count();

        return [
            'items' => $nodes->values()->map(fn (StrukturOrganisasi $node): array => $this->adminItem($node, $nodesById))->all(),
            'tree' => $this->buildTree($nodes, true),
            'warnings' => $roots > 1 ? ['Terdapat beberapa simpul akar aktif. Pastikan struktur ini memang diinginkan.'] : [],
        ];
    }

    /** @param array<string, mixed> $data */
    public function create(array $data, ?UploadedFile $photo = null): StrukturOrganisasi
    {
        $category = $this->normalizeCategory($data['kategori'] ?? null, $data['jabatan'] ?? null);
        $parentId = $this->parentIdForCategory($category);
        $this->assertParentIsValid($parentId);
        $newPath = null;

        try {
            $node = DB::transaction(function () use ($data, $photo, $category, $parentId, &$newPath): StrukturOrganisasi {
                $newPath = $photo ? $this->storePhoto($photo) : null;
                $node = StrukturOrganisasi::query()->create([
                    'nama' => trim((string) $data['nama']),
                    'jabatan' => trim((string) $data['jabatan']),
                    'unit' => $this->nullableText($data['unit'] ?? null),
                    'peran' => $category === 'jabatan_fungsional' ? ($data['peran'] ?? 'anggota') : 'anggota',
                    'kategori' => $category,
                    'parent_id' => $parentId,
                    'urutan' => (int) ($data['urutan'] ?? 0),
                    'foto_path' => $newPath,
                    'tampil' => (bool) ($data['tampil'] ?? true),
                ]);
                $this->validateTreeDepths();

                return $node->refresh();
            });
        } catch (Throwable $exception) {
            if ($newPath) {
                $this->disk()->delete($newPath);
            }
            throw $exception;
        }

        $this->clearCache();

        return $node;
    }

    /** @param array<string, mixed> $data */
    public function update(int $id, array $data, ?UploadedFile $photo = null): ?StrukturOrganisasi
    {
        $node = StrukturOrganisasi::query()->find($id);

        if (! $node) {
            return null;
        }

        $category = $this->normalizeCategory($data['kategori'] ?? $node->kategori, $data['jabatan'] ?? $node->jabatan);
        $parentId = $this->parentIdForCategory($category, $node->id);
        $this->assertParentIsValid($parentId, $node->id);
        $newPath = null;
        $oldPath = $node->foto_path;

        try {
            $node = DB::transaction(function () use ($node, $data, $photo, $category, $parentId, &$newPath): StrukturOrganisasi {
                $newPath = $photo ? $this->storePhoto($photo) : null;
                $node->fill([
                    'nama' => trim((string) $data['nama']),
                    'jabatan' => trim((string) $data['jabatan']),
                    'unit' => $this->nullableText($data['unit'] ?? null),
                    'peran' => $category === 'jabatan_fungsional' ? ($data['peran'] ?? $node->peran ?? 'anggota') : 'anggota',
                    'kategori' => $category,
                    'parent_id' => $parentId,
                    'urutan' => (int) ($data['urutan'] ?? $node->urutan),
                    'tampil' => (bool) ($data['tampil'] ?? $node->tampil),
                ]);

                if ($newPath) {
                    $node->foto_path = $newPath;
                } elseif ((bool) ($data['hapus_foto'] ?? false)) {
                    $node->foto_path = null;
                }

                $node->save();
                $this->validateTreeDepths();

                return $node->refresh();
            });
        } catch (Throwable $exception) {
            if ($newPath) {
                $this->disk()->delete($newPath);
            }
            throw $exception;
        }

        if (($newPath || (bool) ($data['hapus_foto'] ?? false)) && $oldPath && $oldPath !== $node->foto_path) {
            $this->disk()->delete($oldPath);
        }

        $this->clearCache();

        return $node;
    }

    public function delete(int $id, ?int $moveChildrenTo = null): bool
    {
        $deletedPath = null;

        DB::transaction(function () use ($id, $moveChildrenTo, &$deletedPath): void {
            $node = StrukturOrganisasi::query()->lockForUpdate()->find($id);

            if (! $node) {
                throw ValidationException::withMessages(['id' => 'Simpul struktur organisasi tidak ditemukan.']);
            }

            $children = StrukturOrganisasi::query()->where('parent_id', $node->id)->get();
            if ($children->isNotEmpty() && $moveChildrenTo === null) {
                throw ValidationException::withMessages(['id' => 'Simpul ini masih memiliki bawahan. Pindahkan bawahan terlebih dahulu atau pilih atasan pengganti.']);
            }

            if ($moveChildrenTo !== null) {
                $this->assertParentIsValid($moveChildrenTo, $node->id);
                if ($moveChildrenTo === $node->id || $this->isDescendant($moveChildrenTo, $node->id)) {
                    throw ValidationException::withMessages(['move_children_to' => 'Atasan pengganti tidak boleh menjadi simpul ini atau turunannya.']);
                }
                StrukturOrganisasi::query()->where('parent_id', $node->id)->update(['parent_id' => $moveChildrenTo]);
            }

            $deletedPath = $node->foto_path;
            $node->delete();
            $this->validateTreeDepths();
        });

        if ($deletedPath) {
            $this->disk()->delete($deletedPath);
        }
        $this->clearCache();

        return true;
    }

    /** @param array<int, array{id: int, urutan?: int, parent_id?: int|null}> $items */
    public function reorder(array $items): void
    {
        DB::transaction(function () use ($items): void {
            $ids = collect($items)->pluck('id')->map(fn ($id): int => (int) $id)->unique()->values();
            $nodes = StrukturOrganisasi::query()->whereIn('id', $ids)->lockForUpdate()->get()->keyBy('id');

            if ($nodes->count() !== $ids->count()) {
                throw ValidationException::withMessages(['items' => 'Ada simpul struktur yang tidak ditemukan.']);
            }

            foreach ($items as $item) {
                $id = (int) $item['id'];
                $parentId = $item['parent_id'] ?? null;
                if ($parentId !== null && ! StrukturOrganisasi::query()->whereKey($parentId)->exists()) {
                    throw ValidationException::withMessages(['items' => 'Atasan baru tidak ditemukan.']);
                }
                if ($parentId === $id || ($parentId !== null && $this->isDescendant($parentId, $id))) {
                    throw ValidationException::withMessages(['items' => 'Perubahan urutan membuat siklus dalam struktur organisasi.']);
                }
                $nodes[$id]->update(['parent_id' => $parentId, 'urutan' => (int) ($item['urutan'] ?? 0)]);
            }

            $this->validateTreeDepths();
        });

        $this->clearCache();
    }

    private function normalizeCategory(mixed $category, ?string $jabatan = null): string
    {
        if (in_array($category, ['kepala_stasiun', 'kepala_tata_usaha', 'jabatan_fungsional', 'kelompok_ppnpn'], true)) {
            return $category;
        }

        $jabatan = mb_strtolower((string) $jabatan);
        if (str_contains($jabatan, 'kepala stasiun')) {
            return 'kepala_stasiun';
        }
        if (str_contains($jabatan, 'kepala tata usaha') || str_contains($jabatan, 'kepala sub bagian tata usaha')) {
            return 'kepala_tata_usaha';
        }
        if (str_contains($jabatan, 'ppnpn')) {
            return 'kelompok_ppnpn';
        }

        return 'jabatan_fungsional';
    }

    private function parentIdForCategory(string $category, ?int $nodeId = null): ?int
    {
        if ($category === 'kepala_stasiun') {
            return null;
        }

        $query = StrukturOrganisasi::query()
            ->where(function ($builder): void {
                $builder->where('kategori', 'kepala_stasiun')
                    ->orWhere('jabatan', 'like', '%Kepala Stasiun%');
            })
            ->orderBy('urutan')
            ->orderBy('id');

        if ($nodeId !== null) {
            $query->where('id', '<>', $nodeId);
        }

        return $query->value('id');
    }

    private function assertParentIsValid(?int $parentId, ?int $nodeId = null): void
    {
        if ($parentId !== null && $nodeId !== null && ($parentId === $nodeId || $this->isDescendant($parentId, $nodeId))) {
            throw ValidationException::withMessages(['parent_id' => 'Atasan tidak boleh menjadi diri sendiri atau salah satu keturunannya.']);
        }
    }

    private function isDescendant(int $candidateId, int $ancestorId): bool
    {
        $current = StrukturOrganisasi::query()->find($candidateId);
        while ($current?->parent_id !== null) {
            if ((int) $current->parent_id === $ancestorId) {
                return true;
            }
            $current = StrukturOrganisasi::query()->find($current->parent_id);
        }

        return false;
    }

    private function validateTreeDepths(): void
    {
        $nodes = StrukturOrganisasi::query()->get(['id', 'parent_id'])->keyBy('id');
        $memo = [];
        $depth = function (int $id, array $visiting = []) use (&$depth, &$memo, $nodes): int {
            if (isset($memo[$id])) {
                return $memo[$id];
            }
            if (isset($visiting[$id])) {
                throw ValidationException::withMessages(['parent_id' => 'Struktur organisasi tidak boleh membentuk siklus.']);
            }
            $node = $nodes->get($id);
            if (! $node) {
                return 1;
            }
            $visiting[$id] = true;
            $result = $node->parent_id === null ? 1 : $depth((int) $node->parent_id, $visiting) + 1;
            if ($result > self::MAX_DEPTH) {
                throw ValidationException::withMessages(['parent_id' => 'Kedalaman struktur organisasi maksimal 6 tingkat.']);
            }
            $memo[$id] = $result;

            return $result;
        };

        foreach ($nodes as $node) {
            $depth((int) $node->id);
        }
    }

    /** @param Collection<int, StrukturOrganisasi> $nodes @return array<int, array<string, mixed>> */
    private function buildTree(Collection $nodes, bool $admin): array
    {
        $activeIds = $nodes->pluck('id')->map(fn ($id): int => (int) $id)->all();
        $build = function (?int $parentId) use (&$build, $nodes, $activeIds, $admin): array {
            return $nodes->filter(fn (StrukturOrganisasi $node): bool => ($node->parent_id === null ? null : (int) $node->parent_id) === $parentId
                || ($parentId === null && $node->parent_id !== null && ! in_array((int) $node->parent_id, $activeIds, true)))
                ->sort(function (StrukturOrganisasi $first, StrukturOrganisasi $second): int {
                    $positionOrder = $first->urutan <=> $second->urutan;
                    if ($positionOrder !== 0) {
                        return $positionOrder;
                    }

                    $categoryOrder = $this->categoryRank($first) <=> $this->categoryRank($second);
                    if ($categoryOrder !== 0) {
                        return $categoryOrder;
                    }

                    $leaderOrder = ($first->peran === 'ketua_tim' ? 0 : 1) <=> ($second->peran === 'ketua_tim' ? 0 : 1);
                    if ($leaderOrder !== 0) {
                        return $leaderOrder;
                    }

                    return strnatcasecmp($first->nama, $second->nama);
                })->values()
                ->map(function (StrukturOrganisasi $node) use (&$build, $admin): array {
                    $result = $admin ? $this->adminNode($node) : $this->publicNode($node);
                    $result['children'] = $build((int) $node->id);

                    return $result;
                })->all();
        };

        return $build(null);
    }

    private function categoryRank(StrukturOrganisasi $node): int
    {
        return match ($this->normalizeCategory($node->kategori, $node->jabatan)) {
            'kepala_stasiun' => 0,
            'kepala_tata_usaha' => 1,
            'jabatan_fungsional' => 2,
            'kelompok_ppnpn' => 3,
            default => 4,
        };
    }

    /** @return array<string, mixed> */
    private function publicNode(StrukturOrganisasi $node): array
    {
        return ['nama' => $node->nama, 'jabatan' => $node->jabatan, 'unit' => $node->unit, 'peran' => $node->peran, 'kategori' => $node->kategori, 'foto_url' => $node->foto_path ? $this->disk()->url($node->foto_path) : null];
    }

    /** @return array<string, mixed> */
    private function adminNode(StrukturOrganisasi $node): array
    {
        return ['id' => $node->id, 'nama' => $node->nama, 'jabatan' => $node->jabatan, 'unit' => $node->unit, 'peran' => $node->peran, 'kategori' => $node->kategori, 'parent_id' => $node->parent_id, 'urutan' => $node->urutan, 'tampil' => $node->tampil, 'foto_path' => $node->foto_path, 'foto_url' => $node->foto_path ? $this->disk()->url($node->foto_path) : null];
    }

    /** @param Collection<int, StrukturOrganisasi> $nodes @return array<string, mixed> */
    private function adminItem(StrukturOrganisasi $node, Collection $nodes): array
    {
        $item = $this->adminNode($node);
        $item['depth'] = $this->depthForNode($node, $nodes);

        return $item;
    }

    /** @param Collection<int, StrukturOrganisasi> $nodes */
    private function depthForNode(StrukturOrganisasi $node, Collection $nodes): int
    {
        $depth = 1;
        $parentId = $node->parent_id;
        while ($parentId !== null && $nodes->has($parentId)) {
            $depth++;
            $parentId = $nodes->get($parentId)->parent_id;
        }

        return $depth;
    }

    private function nullableText(mixed $value): ?string
    {
        $value = trim((string) ($value ?? ''));

        return $value === '' ? null : $value;
    }

    private function storePhoto(UploadedFile $photo): string
    {
        $realPath = $photo->getRealPath();
        $imageInfo = $realPath ? @getimagesize($realPath) : false;
        $mime = is_array($imageInfo) ? ($imageInfo['mime'] ?? null) : null;
        if (! $realPath || ! is_array($imageInfo) || ! in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            throw ValidationException::withMessages(['foto' => 'Foto tidak dapat dibaca sebagai JPG, PNG, atau WEBP yang valid.']);
        }

        $source = @imagecreatefromstring((string) file_get_contents($realPath));
        if (! $source) {
            throw ValidationException::withMessages(['foto' => 'Foto tidak dapat diproses oleh server.']);
        }
        $width = imagesx($source);
        $height = imagesy($source);
        $crop = min($width, $height);
        $canvas = imagecreatetruecolor(400, 400);
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        imagecopyresampled($canvas, $source, 0, 0, (int) (($width - $crop) / 2), (int) (($height - $crop) / 2), 400, 400, $crop, $crop);

        $temporaryPath = tempnam(sys_get_temp_dir(), 'struktur-organisasi-');
        if (! $temporaryPath || ! imagewebp($canvas, $temporaryPath, 85)) {
            imagedestroy($source);
            imagedestroy($canvas);
            throw new RuntimeException('Foto gagal dikonversi ke WebP.');
        }
        $contents = file_get_contents($temporaryPath);
        @unlink($temporaryPath);
        imagedestroy($source);
        imagedestroy($canvas);
        if ($contents === false) {
            throw new RuntimeException('Hasil foto tidak dapat dibaca.');
        }

        $path = 'struktur-organisasi/'.now()->format('Y').'/'.Str::random(40).'.webp';
        if (! $this->disk()->put($path, $contents)) {
            throw new RuntimeException('Foto gagal disimpan.');
        }

        return $path;
    }

    private function disk(): FilesystemAdapter
    {
        return Storage::disk((string) config('filesystems.struktur_disk', 'public'));
    }

    private function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
