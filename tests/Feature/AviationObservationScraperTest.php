<?php

use App\Services\AviationObservationScraperService;

function aviationObservationHtml(string $row): string
{
    return <<<HTML
    <html><body>
        <p>Waktu: Tuesday, 20 October 2026 01:58 UTC</p>
        <table><thead><tr><th>No.</th><th>Bandara/Stasiun</th><th>Waktu Pengamatan</th><th>Arah</th><th>Kecepatan</th><th>Jarak Pandang</th><th>Cuaca</th><th>Suhu</th><th>Titik Embun</th><th>Tekanan</th></tr></thead><tbody>{$row}</tbody></table>
    </body></html>
    HTML;
}

it('parses the Palu observation row by airport name', function () {
    $html = aviationObservationHtml('<tr><td>77</td><td>Mutiara SIS Al-Jufri - Palu</td><td>09:30 WITA</td><td>Barat Daya</td><td>7.4</td><td>4.0</td><td>Berasap</td><td>33</td><td>24</td><td>1012</td></tr>');

    $result = app(AviationObservationScraperService::class)->parseHtml($html);

    expect($result['nama_bandara'])->toBe('Mutiara SIS Al-Jufri - Palu')
        ->and($result['waktu_pengamatan']->format('Y-m-d H:i:sP'))->toBe('2026-10-20 09:30:00+08:00')
        ->and($result['arah_angin'])->toBe('Barat Daya')
        ->and($result['kecepatan_angin_kmh'])->toBe(7.4)
        ->and($result['jarak_pandang'])->toBe(4000.0)
        ->and($result['kelembapan_relatif'])->toBeGreaterThan(50);
});

it('normalizes calm wind, maximum visibility, and empty visibility', function () {
    $service = app(AviationObservationScraperService::class);
    $calm = $service->parseHtml(aviationObservationHtml('<tr><td>1</td><td>Mutiara SIS Al-Jufri - Palu</td><td>09:30 WITA</td><td></td><td>Tenang</td><td>&gt;=10</td><td>Cerah</td><td>30</td><td>24</td><td>1010</td></tr>'));
    $empty = $service->parseHtml(aviationObservationHtml('<tr><td>1</td><td>Mutiara SIS Al-Jufri - Palu</td><td>09:30 WITA</td><td>Variabel</td><td>3.7</td><td></td><td>Berawan</td><td>30</td><td>24</td><td>1010</td></tr>'));

    expect($calm['arah_angin'])->toBeNull()
        ->and($calm['kecepatan_angin_kmh'])->toBe(0.0)
        ->and($calm['jarak_pandang'])->toBe(10000.0)
        ->and($empty['jarak_pandang'])->toBeNull();
});

it('rejects missing Palu rows and broken html', function () {
    $service = app(AviationObservationScraperService::class);

    expect(fn () => $service->parseHtml(aviationObservationHtml('<tr><td>1</td><td>Kasiguncu - Poso</td><td>09:30 WITA</td><td>Variabel</td><td>3.7</td><td>5.0</td><td>Cerah</td><td>30</td><td>24</td><td>1010</td></tr>')))
        ->toThrow(RuntimeException::class);
    expect(fn () => $service->parseHtml('<html><body><table><tr><td>broken'))
        ->toThrow(RuntimeException::class);
});
