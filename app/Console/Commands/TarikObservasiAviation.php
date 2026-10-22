<?php

namespace App\Console\Commands;

use App\Services\AviationObservationScraperService;
use App\Services\IntegrationStatusService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class TarikObservasiAviation extends Command
{
    protected $signature = 'app:tarik-observasi-aviation';

    protected $description = 'Menarik observasi cuaca terakhir Bandara Mutiara Palu dari BMKG Aviation';

    public function handle(
        AviationObservationScraperService $scraper,
        IntegrationStatusService $integrationStatusService,
    ): int {
        $integrationStatusService->started('bmkg', 'aviation_observation');

        try {
            $observation = $scraper->fetchAndPersist();
            $integrationStatusService->succeeded('bmkg', 'aviation_observation');
            $this->info('Observasi Palu berhasil diperbarui: '.$observation['waktu_pengamatan']);

            return self::SUCCESS;
        } catch (Throwable $exception) {
            $integrationStatusService->failed('bmkg', 'aviation_observation', $exception);
            Log::error('Tarik observasi Aviation BMKG gagal.', ['exception' => $exception]);
            $this->error('Observasi tidak diperbarui: '.$exception->getMessage());

            return self::FAILURE;
        }
    }
}
