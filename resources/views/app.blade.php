<!DOCTYPE html>
<html lang="id">
<head>
    @php
        $seoTitle = $seo['title'] ?? 'BMKG Palu - Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu';
        $seoDescription = $seo['description'] ?? 'Portal Resmi Informasi Prakiraan Cuaca Kota Palu & Sulawesi Tengah, Cuaca Penerbangan, Cuaca Maritim, dan Layanan Data PTSP BMKG Palu.';
        $seoKeywords = $seo['keywords'] ?? 'BMKG Palu, Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu, prakiraan cuaca Palu, cuaca Sulawesi Tengah';
        $seoCanonical = $seo['canonical'] ?? url()->current();
        $seoRobots = $seo['robots'] ?? 'index, follow';
        $seoOgType = $seo['og_type'] ?? 'website';
        $seoOgImage = $seo['og_image'] ?? url('/images/logo-bmkg-optimized.png');
        $seoVerification = $seo['google_site_verification'] ?? '';
        $seoJsonLd = $seo['json_ld'] ?? null;
    @endphp
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $seoTitle }}</title>
    <meta name="description" content="{{ $seoDescription }}">
    <meta name="keywords" content="{{ $seoKeywords }}">
    <meta name="robots" content="{{ $seoRobots }}">
    <meta name="theme-color" content="#1d4ed8">
    @if($seoVerification !== '')
        <meta name="google-site-verification" content="{{ $seoVerification }}">
    @endif
    <link rel="canonical" href="{{ $seoCanonical }}">
    <link rel="icon" type="image/png" href="/images/logo-bmkg-optimized.png">

    <!-- Open Graph / WhatsApp / Facebook -->
    <meta property="og:site_name" content="BMKG Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu">
    <meta property="og:locale" content="id_ID">
    <meta property="og:type" content="{{ $seoOgType }}">
    <meta property="og:title" content="{{ $seoTitle }}">
    <meta property="og:description" content="{{ $seoDescription }}">
    <meta property="og:url" content="{{ $seoCanonical }}">
    <meta property="og:image" content="{{ $seoOgImage }}">

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $seoTitle }}">
    <meta name="twitter:description" content="{{ $seoDescription }}">
    <meta name="twitter:image" content="{{ $seoOgImage }}">

    @if(is_array($seoJsonLd))
        <script type="application/ld+json">{!! json_encode($seoJsonLd, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
    @endif

    <!-- Google Fonts: Inter -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="">
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
</head>
<body class="bg-slate-50 text-slate-900 antialiased font-sans min-h-screen">
    <div id="root"></div>
</body>
</html>
