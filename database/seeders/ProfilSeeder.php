<?php

namespace Database\Seeders;

use App\Models\Profil;
use Illuminate\Database\Seeder;

class ProfilSeeder extends Seeder
{
    public function run(): void
    {
        Profil::updateOrCreate(
            ['id' => 1],
            [
                'nama_stasiun' => 'BMKG Palu',
                'nama_lengkap' => 'Stasiun Meteorologi Kelas I Mutiara Sis Al Jufri Palu',
                'kelas' => 'Kelas I',
                'kode_wmo' => '97072',
                'alamat' => 'Bandara Mutiara Sis Al Jufri, Kel. Mapanget, Kec. Palu Utara, Kota Palu, Sulawesi Tengah 94148',
                'telepon' => '(0451) 421000',
                'email' => 'stamet.mutiarapalu@bmkg.go.id',
                'website' => 'https://stamet-palu.bmkg.go.id',
                'latitude' => -0.918333,
                'longitude' => 119.908889,
                'visi' => 'Mewujudkan BMKG yang handal, tanggap dan mampu dalam rangka mendukung keselamatan masyarakat serta keberhasilan pembangunan nasional, dan berperan aktif di tingkat Internasional.',
                'misi' => "1. Mengamati dan memahami fenomena meteorologi, klimatologi, kualitas udara dan geofisika.\n2. Menyediakan data, informasi dan jasa meteorologi, klimatologi, kualitas udara dan geofisika yang handal dan terpercaya.\n3. Mengkoordinasikan dan memfasilitasi kegiatan di bidang meteorologi, klimatologi, kualitas udara dan geofisika.\n4. Berpartisipasi aktif dalam kegiatan internasional di bidang meteorologi, klimatologi, kualitas udara dan geofisika.",
                'tugas_pokok' => 'Melaksanakan pengamatan, pengumpulan dan penyebaran data, pengolahan, analisa dan prakiraan dalam bidang meteorologi, klimatologi, dan geofisika untuk wilayah Sulawesi Tengah.',
                'fungsi' => "1. Pengamatan unsur-unsur meteorologi, klimatologi, dan geofisika.\n2. Pengelolaan data meteorologi, klimatologi, dan geofisika.\n3. Pelayanan jasa meteorologi untuk penerbangan, maritim, dan masyarakat umum.\n4. Penyediaan informasi peringatan dini cuaca ekstrem untuk wilayah Sulawesi Tengah.\n5. Pemeliharaan peralatan meteorologi, klimatologi, dan geofisika.",
                'sejarah_singkat' => 'Stasiun Meteorologi Kelas I Mutiara Sis Al Jufri Palu merupakan stasiun pengamatan cuaca yang berlokasi di Bandara Mutiara Sis Al Jufri, Kota Palu, Sulawesi Tengah. Stasiun ini bertugas memberikan layanan informasi cuaca, iklim, dan geofisika untuk mendukung keselamatan penerbangan, pelayaran, serta mitigasi bencana hidrometeorologi di wilayah Sulawesi Tengah.',
                'jam_operasional' => 'Senin - Minggu: 24 Jam (Operasional Penerbangan)',
                'sosial_media' => [
                    'instagram' => 'https://instagram.com/bmkg_palu',
                    'facebook' => 'https://facebook.com/bmkgpalu',
                    'youtube' => 'https://youtube.com/c/bmkgpalu',
                ],
            ]
        );
    }
}
