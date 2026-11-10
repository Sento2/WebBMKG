<?php

namespace Database\Factories;

use App\Models\StrukturOrganisasi;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StrukturOrganisasi>
 */
class StrukturOrganisasiFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'nama' => 'Nama Uji '.$this->faker->unique()->numberBetween(1, 999),
            'jabatan' => 'Jabatan Uji',
            'unit' => 'Unit Uji',
            'peran' => 'anggota',
            'kategori' => 'jabatan_fungsional',
            'parent_id' => null,
            'urutan' => 0,
            'foto_path' => null,
            'tampil' => true,
        ];
    }
}
