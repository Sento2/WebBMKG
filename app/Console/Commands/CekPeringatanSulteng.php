<?php

namespace App\Console\Commands;

use App\Services\BmkgPeringatanDiniScraperService;
use App\Services\IntegrationStatusService;
use Illuminate\Console\Command;
use Throwable;

class CekPeringatanSulteng extends Command
{
    /**
     * Nama perintah yang akan dijalankan di terminal atau scheduler.
     */
    protected $signature = 'app:cek-peringatan-sulteng';

    /**
     * Deskripsi singkat tugas.
     */
    protected $description = 'Cek RSS feed peringatan dini BMKG dan aktifkan otomatis untuk wilayah Sulawesi Tengah';

    public function __construct(
        private BmkgPeringatanDiniScraperService $scraperService,
        private IntegrationStatusService $integrationStatusService,
    ) {
        parent::__construct();
    }

    /**
     * Proses utama: delegasi ke BmkgPeringatanDiniScraperService.
     */
    public function handle(): int
    {
        $this->integrationStatusService->started('bmkg', 'early_warning');
        $this->info('Memulai pengecekan peringatan dini BMKG...');

        try {
            $hasil = $this->scraperService->cekDanUpdatePeringatan();

            if ($hasil['ditemukan']) {
                $this->info('⚠️  '.$hasil['pesan']);
                $this->info('   Ticker web diaktifkan secara otomatis.');
            } else {
                $this->info('✅ '.$hasil['pesan']);
            }

            $this->integrationStatusService->succeeded('bmkg', 'early_warning');

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->integrationStatusService->failed('bmkg', 'early_warning', $e);
            $this->error('Terjadi kesalahan sistem: '.$e->getMessage());

            return self::FAILURE;
        }
    }
}
