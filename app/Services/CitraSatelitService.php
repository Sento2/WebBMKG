<?php

namespace App\Services;

use Carbon\Carbon;

class CitraSatelitService
{
    /**
     * Base URL produk satelit BMKG (Himawari-9).
     */
    private const BASE_URL = 'https://inderaja.bmkg.go.id/IMAGE/HIMA';

    /**
     * Daftar produk satelit yang tersedia.
     *
     * @var array<string, array{nama: string, deskripsi: string, path: string}>
     */
    private const PRODUK = [
        'enhanced_ir' => [
            'nama' => 'Himawari-9 IR Enhanced',
            'deskripsi' => 'Citra suhu puncak awan untuk mendeteksi awan Cumulonimbus (Cb) dan potensi cuaca buruk.',
            'path' => 'H08_EH_Sulteng.png',
        ],
        'rainfall_potential' => [
            'nama' => 'Himawari-9 Rainfall Potential',
            'deskripsi' => 'Estimasi potensi curah hujan berdasarkan analisis suhu puncak awan.',
            'path' => 'H08_RP_Sulteng.png',
        ],
    ];

    /**
     * Daftar wilayah cakupan citra.
     *
     * @var array<string, array{nama: string, kode: string}>
     */
    private const WILAYAH = [
        'sulteng' => [
            'nama' => 'Sulawesi Tengah',
            'kode' => 'Sulteng',
        ],
    ];

    /**
     * Ambil semua URL citra satelit terkini.
     *
     * @return array{produk: array<string, mixed>, terakhir_update: string, sumber: string}
     */
    public function getCitraTerkini(): array
    {
        $now = Carbon::now('Asia/Makassar');

        $produkList = [];

        foreach (self::PRODUK as $key => $produk) {
            $wilayahList = [];

            foreach (self::WILAYAH as $wKey => $wilayah) {
                $wilayahList[$wKey] = [
                    'nama' => $wilayah['nama'],
                    'url' => $this->buildImageUrl($produk['path']),
                ];
            }

            $produkList[$key] = [
                'nama' => $produk['nama'],
                'deskripsi' => $produk['deskripsi'],
                'wilayah' => $wilayahList,
            ];
        }

        return [
            'produk' => $produkList,
            'terakhir_update' => $now->format('Y-m-d H:i:s T'),
            'sumber' => 'BMKG - Satelit Himawari-9',
        ];
    }

    /**
     * Bangun URL citra satelit berdasarkan produk, wilayah, dan waktu.
     *
     * Format URL BMKG: {BASE}/{PRODUK}/{WILAYAH}_{PRODUK}_{YYYYMMDD}.png
     * Contoh: https://inderaja.bmkg.go.id/IMAGE/HIMA/H09/EIR/SU_EIR_20260907.png
     */
    private function buildImageUrl(string $produkPath): string
    {
        return self::BASE_URL.'/'.$produkPath;
    }
}
