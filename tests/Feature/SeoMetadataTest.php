<?php

use App\Enums\StatusBerita;
use App\Models\Berita;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('renders dynamic SEO metadata, Open Graph, and JSON-LD for public pages and articles', function (): void {
    $this->get('/')
        ->assertOk()
        ->assertSee('BMKG Palu - Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu', false)
        ->assertSee('property="og:title"', false)
        ->assertSee('GovernmentOrganization', false)
        ->assertSee('name="robots" content="index, follow"', false);

    $article = Berita::create([
        'judul' => 'Peringatan Dini Cuaca Ekstrem Kota Palu',
        'ringkasan' => 'BMKG Palu merilis peringatan dini hujan lebat di wilayah Sulawesi Tengah.',
        'kategori' => 'berita',
        'slug' => 'peringatan-dini-cuaca-ekstrem-kota-palu',
        'konten' => '<p>Detail peringatan dini.</p>',
        'isi' => '<p>Detail peringatan dini.</p>',
        'status' => StatusBerita::Published->value,
        'published_at' => now()->subHour(),
        'penulis' => 'Tim Prakiraan BMKG Palu',
    ]);

    $this->get('/publikasi/berita-kegiatan/'.$article->slug)
        ->assertOk()
        ->assertSee('<title>Peringatan Dini Cuaca Ekstrem Kota Palu - BMKG Palu</title>', false)
        ->assertSee('property="og:type" content="article"', false)
        ->assertSee('NewsArticle', false);

    $this->get('/admin')
        ->assertOk()
        ->assertSee('name="robots" content="noindex, nofollow"', false);
});

it('serves a valid dynamic sitemap.xml with static routes and published articles', function (): void {
    Berita::create([
        'judul' => 'Berita Terbit Sitemap',
        'ringkasan' => 'Ringkasan',
        'kategori' => 'berita',
        'slug' => 'berita-terbit-sitemap',
        'konten' => '<p>Isi</p>',
        'isi' => '<p>Isi</p>',
        'status' => StatusBerita::Published->value,
        'published_at' => now()->subHour(),
    ]);

    Berita::create([
        'judul' => 'Berita Draft Tersembunyi',
        'ringkasan' => 'Ringkasan',
        'kategori' => 'berita',
        'slug' => 'berita-draft-tersembunyi',
        'konten' => '<p>Isi</p>',
        'isi' => '<p>Isi</p>',
        'status' => StatusBerita::Draft->value,
        'published_at' => null,
    ]);

    $response = $this->get('/sitemap.xml');

    $response->assertOk()
        ->assertHeader('Content-Type', 'application/xml; charset=UTF-8')
        ->assertSee('/publikasi/berita-kegiatan/berita-terbit-sitemap', false)
        ->assertSee('/publikasi/peraturan', false)
        ->assertDontSee('berita-draft-tersembunyi', false);
});
