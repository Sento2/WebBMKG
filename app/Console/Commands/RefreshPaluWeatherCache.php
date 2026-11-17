<?php

namespace App\Console\Commands;

use App\Services\PrakiraanCuacaService;
use Illuminate\Console\Command;

class RefreshPaluWeatherCache extends Command
{
    protected $signature = 'app:refresh-palu-weather-cache';

    protected $description = 'Memperbarui cache prakiraan cuaca BMKG seluruh kelurahan Kota Palu';

    public function handle(PrakiraanCuacaService $prakiraanCuacaService): int
    {
        $this->info('Memulai pembaruan cache prakiraan cuaca Kota Palu...');
        $result = $prakiraanCuacaService->refreshPaluForecastCache();
        $this->info("Berhasil: {$result['berhasil']}/{$result['total']}; gagal: {$result['gagal']}.");

        return $result['gagal'] === 0 ? self::SUCCESS : self::FAILURE;
    }
}
