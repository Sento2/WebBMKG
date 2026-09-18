<?php

namespace App\Services;

use App\Models\LayananDataKategori;
use Illuminate\Database\Eloquent\Collection;

class LayananDataKategoriService
{
    public function getAll(): Collection
    {
        return LayananDataKategori::query()->oldest('id')->get();
    }

    public function create(array $data): LayananDataKategori
    {
        return LayananDataKategori::create($data);
    }

    public function update(int $id, array $data): ?LayananDataKategori
    {
        $kategori = LayananDataKategori::find($id);

        if (! $kategori) {
            return null;
        }

        $kategori->update($data);

        return $kategori->refresh();
    }

    public function delete(int $id): ?LayananDataKategori
    {
        $kategori = LayananDataKategori::find($id);

        if (! $kategori) {
            return null;
        }

        $kategori->delete();

        return $kategori;
    }
}
