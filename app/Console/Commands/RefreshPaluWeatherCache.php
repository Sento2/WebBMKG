<?php

namespace App\Console\Commands;

use App\Services\PrakiraanCuacaService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:refresh-palu-weather-cache')]
#[Description('Memperbarui cache prakiraan cuaca BMKG seluruh kelurahan Kota Palu')]
class RefreshPaluWeatherCache extends Command
{
    public function handle(PrakiraanCuacaService $prakiraanCuacaService): int
    {
        $this->info('Memulai pembaruan cache prakiraan cuaca Kota Palu...');
        $result = $prakiraanCuacaService->refreshPaluForecastCache();
        $this->info("Berhasil: {$result['berhasil']}/{$result['total']}; gagal: {$result['gagal']}.");

        return $result['gagal'] === 0 ? self::SUCCESS : self::FAILURE;
    }
}
