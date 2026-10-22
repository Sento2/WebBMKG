<?php

namespace Database\Seeders;

use App\Models\Berita;
use App\Models\CuacaMaritim;
use App\Models\CuacaPenerbangan;
use App\Models\PrakiraanCuaca;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DummyDataSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Prakiraan Cuaca
        $wilayahs = ['Palu', 'Donggala', 'Parigi', 'Poso', 'Toli-Toli'];
        $kondisis = ['Cerah', 'Berawan', 'Hujan Ringan', 'Cerah Berawan', 'Hujan Petir'];

        foreach ($wilayahs as $index => $w) {
            PrakiraanCuaca::create([
                'wilayah' => $w,
                'waktu_prakiraan' => Carbon::now()->addHours($index),
                'kondisi_cuaca' => $kondisis[$index],
                'suhu' => rand(25, 34),
                'kelembapan' => rand(60, 90),
                'kecepatan_angin' => rand(10, 25),
                'arah_angin' => ['Utara', 'Selatan', 'Timur', 'Barat'][rand(0, 3)],
            ]);
        }

        // 2. Cuaca Maritim (Seluruh Perairan Sulteng)
        $perairanSulteng = [
            ['nama' => 'Selat Makassar Bagian Utara', 'lat' => 1.0, 'lng' => 119.2],
            ['nama' => 'Selat Makassar Bagian Tengah', 'lat' => -1.5, 'lng' => 119.0],
            ['nama' => 'Teluk Tomini Bagian Barat', 'lat' => -0.5, 'lng' => 120.5],
            ['nama' => 'Teluk Tomini Bagian Timur', 'lat' => -0.5, 'lng' => 121.8],
            ['nama' => 'Perairan Kepulauan Banggai', 'lat' => -1.7, 'lng' => 123.2],
            ['nama' => 'Perairan Kep. Salabangka', 'lat' => -2.8, 'lng' => 122.5],
            ['nama' => 'Teluk Tolo', 'lat' => -2.2, 'lng' => 122.2],
        ];

        foreach ($perairanSulteng as $index => $laut) {
            $gelMin = rand(5, 15) / 10; // 0.5 - 1.5
            $gelMax = $gelMin + (rand(5, 15) / 10);

            CuacaMaritim::create([
                'wilayah_perairan' => $laut['nama'],
                'waktu_berlaku_mulai' => Carbon::now(),
                'waktu_berlaku_sampai' => Carbon::now()->addHours(24),
                'gelombang_min' => $gelMin,
                'gelombang_max' => $gelMax,
                'kondisi_cuaca' => ['Berawan', 'Cerah Berawan', 'Hujan Sedang', 'Hujan Lebat'][rand(0, 3)],
                'arah_angin' => ['Selatan', 'Barat Daya', 'Timur', 'Tenggara'][rand(0, 3)],
                'angin_min' => rand(4, 10),
                'angin_max' => rand(12, 25),
            ]);
        }

        // 3. Cuaca Penerbangan
        CuacaPenerbangan::create([
            'nama_bandara' => 'Bandara Mutiara Sis Al-Jufri (Palu)',
            'waktu_pengamatan' => Carbon::now(),
            'jarak_pandang' => 8000,
            'kondisi_cuaca' => 'Cerah Berawan',
            'arah_kecepatan_angin' => '120, 12 Knots',
            'suhu' => 31,
            'titik_embun' => 24,
            'tekanan_udara' => 1010,
        ]);
        CuacaPenerbangan::create([
            'nama_bandara' => 'Bandara Syukuran Aminuddin Amir (Luwuk)',
            'waktu_pengamatan' => Carbon::now(),
            'jarak_pandang' => 5000,
            'kondisi_cuaca' => 'Hujan Sedang',
            'arah_kecepatan_angin' => '270, 15 Knots',
            'suhu' => 28,
            'titik_embun' => 25,
            'tekanan_udara' => 1008,
        ]);

        // 4. Berita Dummy
        $contohBerita = [
            ['judul' => 'BMKG Palu Gelar Sosialisasi Mitigasi Bencana', 'isi' => '<p>Kegiatan sosialisasi ini bertujuan untuk meningkatkan pemahaman masyarakat terhadap potensi bencana alam.</p>', 'hari' => 2],
            ['judul' => 'Peringatan Hari Meteorologi Dunia ke-74', 'isi' => '<p>Peringatan ini menjadi momentum penting dalam menjaga keseimbangan iklim dan bumi.</p>', 'hari' => 5],
            ['judul' => 'Kunjungan Kerja KUPT BMKG se-Sulawesi Tengah', 'isi' => '<p>Membahas strategis peningkatan pelayanan informasi BMKG untuk wilayah Sulawesi Tengah.</p>', 'hari' => 10],
        ];

        foreach ($contohBerita as $contoh) {
            $slug = Str::slug($contoh['judul']);
            Berita::firstOrCreate(
                ['slug' => $slug],
                [
                    'judul' => $contoh['judul'],
                    'kategori' => 'berita',
                    'ringkasan' => strip_tags($contoh['isi']),
                    'konten' => $contoh['isi'],
                    'isi' => $contoh['isi'],
                    'status' => 'published',
                    'published_at' => Carbon::now()->subDays($contoh['hari']),
                    'penulis' => 'Admin BMKG',
                ],
            );
        }
    }
}
