<?php

namespace Database\Seeders;

use App\Models\StrukturOrganisasi;
use Illuminate\Database\Seeder;

class StrukturOrganisasiSeeder extends Seeder
{
    public function run(): void
    {
        if (StrukturOrganisasi::query()->exists()) {
            return;
        }

        $root = StrukturOrganisasi::query()->create(['nama' => 'Nama Pejabat 1', 'jabatan' => 'Kepala Stasiun', 'kategori' => 'kepala_stasiun']);
        $unit = StrukturOrganisasi::query()->create([
            'nama' => 'Nama Pegawai A',
            'jabatan' => 'Koordinator Unit Contoh',
            'unit' => 'Subbagian Contoh',
            'kategori' => 'kepala_tata_usaha',
            'parent_id' => $root->id,
        ]);
        StrukturOrganisasi::query()->create([
            'nama' => 'Nama Pegawai B',
            'jabatan' => 'Pelaksana Contoh',
            'unit' => 'Subbagian Contoh',
            'kategori' => 'jabatan_fungsional',
            'parent_id' => $unit->id,
        ]);
    }
}
