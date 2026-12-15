<?php

namespace App\Http\Controllers;

use App\Enums\StatusBerita;
use App\Models\Berita;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\View\View;
use Throwable;

class SpaController extends Controller
{
    public function index(Request $request): View
    {
        $baseUrl = rtrim($request->getSchemeAndHttpHost(), '/');
        $path = '/'.ltrim($request->path(), '/');
        if ($path === '//') {
            $path = '/';
        }

        $seo = $this->resolveSeo($path, $baseUrl);

        return view('app', ['seo' => $seo]);
    }

    public function admin(Request $request): View
    {
        $baseUrl = rtrim($request->getSchemeAndHttpHost(), '/');

        return view('app', [
            'seo' => [
                'title' => 'Portal Admin - BMKG Palu',
                'description' => 'Portal Manajemen Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu.',
                'keywords' => 'BMKG Palu, Admin BMKG',
                'canonical' => $baseUrl.'/admin',
                'robots' => 'noindex, nofollow',
                'og_type' => 'website',
                'og_image' => $baseUrl.'/images/logo-bmkg-optimized.png',
                'json_ld' => null,
                'google_site_verification' => (string) config('services.seo.google_site_verification', ''),
            ],
        ]);
    }

    public function sitemap(Request $request): Response
    {
        $baseUrl = rtrim((string) config('app.url') ?: $request->getSchemeAndHttpHost(), '/');
        $today = now('Asia/Makassar')->toDateString();

        $urls = [
            ['loc' => $baseUrl.'/', 'lastmod' => $today, 'changefreq' => 'hourly', 'priority' => '1.0'],
            ['loc' => $baseUrl.'/profil', 'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.8'],
            ['loc' => $baseUrl.'/profil/struktur-organisasi', 'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.7'],
            ['loc' => $baseUrl.'/publikasi/berita-kegiatan', 'lastmod' => $today, 'changefreq' => 'daily', 'priority' => '0.9'],
            ['loc' => $baseUrl.'/publikasi/peraturan', 'lastmod' => $today, 'changefreq' => 'weekly', 'priority' => '0.8'],
        ];

        try {
            $articles = Berita::query()
                ->where('status', StatusBerita::Published->value)
                ->where('kategori', '!=', 'peraturan')
                ->whereNotNull('published_at')
                ->where('published_at', '<=', now())
                ->latest('published_at')
                ->limit(200)
                ->get(['slug', 'updated_at', 'published_at']);

            foreach ($articles as $article) {
                $lastmod = ($article->updated_at ?? $article->published_at)?->toDateString() ?? $today;
                $urls[] = [
                    'loc' => $baseUrl.'/publikasi/berita-kegiatan/'.rawurlencode($article->slug),
                    'lastmod' => $lastmod,
                    'changefreq' => 'weekly',
                    'priority' => '0.7',
                ];
            }
        } catch (Throwable) {
            // Still serve static sitemap URLs if DB is temporarily unavailable.
        }

        $xmlLines = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ];

        foreach ($urls as $entry) {
            $loc = htmlspecialchars($entry['loc'], ENT_XML1, 'UTF-8');
            $xmlLines[] = '  <url>';
            $xmlLines[] = "    <loc>{$loc}</loc>";
            $xmlLines[] = "    <lastmod>{$entry['lastmod']}</lastmod>";
            $xmlLines[] = "    <changefreq>{$entry['changefreq']}</changefreq>";
            $xmlLines[] = "    <priority>{$entry['priority']}</priority>";
            $xmlLines[] = '  </url>';
        }

        $xmlLines[] = '</urlset>';

        return response(implode("\n", $xmlLines), 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=1800',
        ]);
    }

    /**
     * @return array{
     *     title: string,
     *     description: string,
     *     keywords: string,
     *     canonical: string,
     *     robots: string,
     *     og_type: string,
     *     og_image: string,
     *     json_ld: array<string, mixed>,
     *     google_site_verification: string
     * }
     */
    private function resolveSeo(string $path, string $baseUrl): array
    {
        $defaultImage = $baseUrl.'/images/logo-bmkg-optimized.png';
        $defaultKeywords = 'BMKG Palu, Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu, prakiraan cuaca Palu, cuaca Sulawesi Tengah, cuaca maritim Sulteng, cuaca penerbangan Palu, METAR WAFF, layanan data BMKG Palu, PTSP BMKG Palu';

        $organizationJsonLd = [
            '@context' => 'https://schema.org',
            '@type' => 'GovernmentOrganization',
            'name' => 'BMKG Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu',
            'alternateName' => ['BMKG Palu', 'Stamet Mutiara Palu'],
            'url' => $baseUrl.'/',
            'logo' => $defaultImage,
            'email' => 'stamet.mutiarapalu@bmkg.go.id',
            'telephone' => '+62-851-7756-8820',
            'address' => [
                '@type' => 'PostalAddress',
                'streetAddress' => 'Jl. Abdurahman Saleh, Komplek Bandara Mutiara SIS Al-Jufri, Birobuli Utara, Palu Selatan',
                'addressLocality' => 'Kota Palu',
                'addressRegion' => 'Sulawesi Tengah',
                'postalCode' => '94111',
                'addressCountry' => 'ID',
            ],
            'sameAs' => [
                'https://www.instagram.com/cuaca_sulteng/',
                'https://www.tiktok.com/@cuaca_sulteng',
            ],
        ];

        $seo = [
            'title' => 'BMKG Palu - Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu',
            'description' => 'Portal Resmi Informasi Prakiraan Cuaca Kota Palu & Sulawesi Tengah, Peringatan Dini, Cuaca Penerbangan (METAR/TAF), Cuaca Maritim, dan Layanan Data PTSP BMKG Palu.',
            'keywords' => $defaultKeywords,
            'canonical' => $baseUrl.($path === '/' ? '/' : $path),
            'robots' => 'index, follow',
            'og_type' => 'website',
            'og_image' => $defaultImage,
            'json_ld' => $organizationJsonLd,
            'google_site_verification' => (string) config('services.seo.google_site_verification', ''),
        ];

        if ($path === '/profil') {
            $seo['title'] = 'Profil Stasiun - BMKG Palu (Stamet Mutiara SIS Al-Jufri)';
            $seo['description'] = 'Profil resmi, visi, misi, tugas pokok, fungsi, dan informasi kontak Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu - BMKG Sulawesi Tengah.';

            return $seo;
        }

        if ($path === '/profil/struktur-organisasi') {
            $seo['title'] = 'Struktur Organisasi - BMKG Palu';
            $seo['description'] = 'Struktur organisasi, pimpinan, kelompok jabatan fungsional, dan personel Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu.';

            return $seo;
        }

        if ($path === '/publikasi' || $path === '/publikasi/berita-kegiatan') {
            $seo['title'] = 'Berita & Kegiatan - BMKG Palu';
            $seo['description'] = 'Berita terkini, dokumentasi kegiatan operasional, serta artikel edukasi meteorologi dan klimatologi dari BMKG Stasiun Meteorologi Mutiara SIS Al-Jufri Palu.';
            $seo['canonical'] = $baseUrl.'/publikasi/berita-kegiatan';

            return $seo;
        }

        if ($path === '/publikasi/peraturan') {
            $seo['title'] = 'Peraturan & Dokumen Resmi - BMKG Palu';
            $seo['description'] = 'Kumpulan peraturan resmi BMKG, pedoman layanan penerbangan, maritim, publik, serta dokumen perjanjian kerja sama (PKS) BMKG Palu.';

            return $seo;
        }

        if (preg_match('#^/publikasi/[^/]+/([^/]+)$#', $path, $matches) === 1) {
            $slug = rawurldecode($matches[1]);

            try {
                $article = Berita::query()
                    ->where('slug', $slug)
                    ->where('status', StatusBerita::Published->value)
                    ->first();

                if ($article) {
                    $plainSummary = trim(preg_replace('/\s+/', ' ', strip_tags((string) ($article->ringkasan ?: $article->isi ?: $article->konten))) ?? '');
                    $coverPath = $article->gambar_sampul ?: $article->thumbnail;
                    $coverUrl = $coverPath
                        ? url(Storage::disk(config('filesystems.publikasi_disk', 'public'))->url($coverPath))
                        : $defaultImage;

                    $seo['title'] = $article->judul.' - BMKG Palu';
                    $seo['description'] = Str::limit($plainSummary ?: $seo['description'], 160, '...');
                    $seo['og_type'] = 'article';
                    $seo['og_image'] = $coverUrl;
                    $seo['json_ld'] = [
                        '@context' => 'https://schema.org',
                        '@type' => 'NewsArticle',
                        'headline' => $article->judul,
                        'description' => $seo['description'],
                        'image' => [$coverUrl],
                        'datePublished' => $article->published_at?->toIso8601String(),
                        'dateModified' => $article->updated_at?->toIso8601String(),
                        'author' => [
                            '@type' => 'Organization',
                            'name' => $article->penulis ?: 'BMKG Palu',
                        ],
                        'publisher' => [
                            '@type' => 'GovernmentOrganization',
                            'name' => 'BMKG Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu',
                            'logo' => [
                                '@type' => 'ImageObject',
                                'url' => $defaultImage,
                            ],
                        ],
                        'mainEntityOfPage' => $seo['canonical'],
                    ];
                }
            } catch (Throwable) {
                // Keep default metadata if DB lookup fails.
            }
        }

        return $seo;
    }
}
