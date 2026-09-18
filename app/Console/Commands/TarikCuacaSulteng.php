<?php

namespace App\Console\Commands;

use App\Models\PrakiraanCuaca;
use App\Services\IntegrationStatusService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class TarikCuacaSulteng extends Command
{
    public function __construct(
        private IntegrationStatusService $integrationStatusService,
    ) {
        parent::__construct();
    }

    protected $signature = 'app:tarik-cuaca-sulteng';

    protected $description = 'Menarik data cuaca Sulawesi Tengah dari XML Open Data BMKG';

    public function handle(): int
    {
        $this->integrationStatusService->started('bmkg', 'weather_forecast');
        $this->info('Memulai tarik data XML Cuaca Sulteng...');
        $url = config('services.bmkg.weather_forecast_url');

        try {
            $response = Http::connectTimeout(5)->timeout(30)->retry(2, 500)->get($url);

            if (! $response->successful()) {
                $this->error('Gagal mendownload XML BMKG.');

                return self::FAILURE;
            }

            $xml = simplexml_load_string($response->body());
            if (! $xml) {
                $this->error('Format XML tidak valid.');

                return self::FAILURE;
            }

            // Kode cuaca BMKG ke Teks
            $weatherCodes = [
                '0' => 'Cerah', '1' => 'Cerah Berawan', '2' => 'Cerah Berawan',
                '3' => 'Berawan', '4' => 'Berawan Tebal', '5' => 'Udara Kabur',
                '10' => 'Asap', '45' => 'Kabut', '60' => 'Hujan Ringan',
                '61' => 'Hujan Sedang', '63' => 'Hujan Lebat', '80' => 'Hujan Lokal',
                '95' => 'Hujan Petir', '97' => 'Hujan Petir',
            ];

            foreach ($xml->forecast->area as $area) {
                $wilayah = (string) $area['description'];

                // Cari parameter cuaca, suhu, kelembapan, angin
                $weatherData = [];
                $tempData = [];
                $humidData = [];
                $windDirData = [];
                $windSpeedData = [];

                foreach ($area->parameter as $param) {
                    $type = (string) $param['id'];
                    foreach ($param->timerange as $time) {
                        $datetime = (string) $time['datetime'];
                        if ($type == 'weather') {
                            $weatherData[$datetime] = (string) $time->value;
                        }
                        if ($type == 't') {
                            $tempData[$datetime] = (string) $time->value[0];
                        } // C
                        if ($type == 'hu') {
                            $humidData[$datetime] = (string) $time->value;
                        }
                        if ($type == 'wd') {
                            $windDirData[$datetime] = (string) $time->value[1];
                        } // CARD
                        if ($type == 'ws') {
                            $windSpeedData[$datetime] = (string) $time->value[2];
                        } // KPH
                    }
                }

                // Simpan/Update data ke database
                foreach ($weatherData as $datetime => $code) {
                    // Format datetime BMKG: YYYYMMDDHHMM (UTC)
                    // Kita asumsikan format ini dan ubah ke WITA (+8)
                    $waktu = Carbon::createFromFormat('YmdHi', $datetime, 'UTC')->setTimezone('Asia/Makassar');

                    // Kita hanya ambil data untuk hari ini dan besok saja agar tidak penuh
                    if ($waktu->diffInDays(now()) > 2) {
                        continue;
                    }

                    PrakiraanCuaca::updateOrCreate(
                        [
                            'wilayah' => $wilayah,
                            'waktu_prakiraan' => $waktu->toDateTimeString(),
                        ],
                        [
                            'kondisi_cuaca' => $weatherCodes[$code] ?? 'Tidak Diketahui',
                            'suhu' => $tempData[$datetime] ?? 0,
                            'kelembapan' => $humidData[$datetime] ?? 0,
                            'kecepatan_angin' => (int) ($windSpeedData[$datetime] ?? 0),
                            'arah_angin' => $windDirData[$datetime] ?? '',
                        ]
                    );
                }

                $this->info("Berhasil memproses wilayah: $wilayah");
            }

            $this->info('Selesai!');
            $this->integrationStatusService->succeeded('bmkg', 'weather_forecast');

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->integrationStatusService->failed('bmkg', 'weather_forecast', $e);
            $this->error('Error: '.$e->getMessage());
            Log::error('Tarik XML Cuaca Sulteng error: '.$e->getMessage());

            return self::FAILURE;
        }
    }
}
