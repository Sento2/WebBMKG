<?php

namespace Database\Seeders;

use App\Models\Berita;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class HeroPublicationSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            throw new RuntimeException('Publikasi demo hanya boleh dibuat di lingkungan lokal atau testing.');
        }

        $publications = [
            [
                'slug' => 'demo-hero-mengenal-cuaca',
                'judul' => 'Mengenal cuaca, merencanakan aktivitas dengan lebih baik',
                'kategori' => 'edukasi',
                'ringkasan' => 'Contoh publikasi: mengenal informasi cuaca harian untuk menemani aktivitas masyarakat Sulawesi Tengah.',
                'photo' => 'photo-1534088568595-a066f410bcda',
            ],
            [
                'slug' => 'demo-hero-cuaca-penerbangan',
                'judul' => 'Informasi cuaca untuk mendukung keselamatan penerbangan',
                'kategori' => 'berita',
                'ringkasan' => 'Contoh publikasi: mengenal layanan informasi meteorologi penerbangan dan pengamatan kondisi atmosfer di sekitar bandara.',
                'photo' => 'photo-1436491865332-7a61a109cc05',
            ],
            [
                'slug' => 'demo-hero-cuaca-maritim',
                'judul' => 'Memahami cuaca maritim sebelum beraktivitas di laut',
                'kategori' => 'edukasi',
                'ringkasan' => 'Contoh publikasi: mengenal informasi angin dan gelombang untuk aktivitas masyarakat pesisir dan pengguna transportasi laut.',
                'photo' => 'photo-1500375592092-40eb2168fd21',
            ],
            [
                'slug' => 'demo-hero-edukasi-meteorologi',
                'judul' => 'Belajar meteorologi, lebih dekat dengan informasi BMKG',
                'kategori' => 'kegiatan',
                'ringkasan' => 'Contoh publikasi: ruang belajar dan berbagi pengetahuan tentang pengamatan cuaca, iklim, dan layanan informasi BMKG.',
                'photo' => 'photo-1434030216411-0b793f4b4173',
            ],
        ];

        $disk = Storage::disk((string) config('filesystems.publikasi_disk', 'public'));
        $publishedAt = now()->subMinute();

        foreach ($publications as $index => $publication) {
            $coverPath = 'publikasi/demo/'.$publication['slug'].'.jpg';

            if (! $disk->exists($coverPath)) {
                $image = Http::connectTimeout(5)->timeout(30)
                    ->get('https://images.unsplash.com/'.$publication['photo'], [
                        'fit' => 'crop', 'w' => 1600, 'q' => 85, 'fm' => 'jpg',
                    ])
                    ->throw();

                if (! str_starts_with($image->header('Content-Type'), 'image/') || ! $disk->put($coverPath, $image->body())) {
                    throw new RuntimeException('Gambar demo tidak dapat disimpan: '.$coverPath);
                }
            }

            $content = '<p><strong>Publikasi demo untuk pratinjau hero slider.</strong> Artikel ini bukan berita atau pengumuman resmi BMKG.</p>'
                .'<p>'.$publication['ringkasan'].'</p>'
                .'<p>Gambar sampul merupakan foto ilustrasi dari Unsplash, bukan dokumentasi kegiatan BMKG Palu. Publikasi ini dapat diedit atau dihapus melalui panel admin setelah selesai mencoba slider.</p>';

            Berita::firstOrCreate(['slug' => $publication['slug']], [
                'judul' => $publication['judul'],
                'kategori' => $publication['kategori'],
                'ringkasan' => $publication['ringkasan'],
                'isi' => $content,
                'konten' => $content,
                'gambar_sampul' => $coverPath,
                'thumbnail' => $coverPath,
                'status' => 'published',
                'published_at' => $publishedAt->copy()->subMinutes($index * 10),
                'penulis' => 'Demo Hero Slider',
            ]);
        }

        $this->command?->info('Empat publikasi demo hero slider siap digunakan.');
    }
}
