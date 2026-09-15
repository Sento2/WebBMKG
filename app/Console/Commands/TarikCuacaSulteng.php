<?php

namespace App\Console\Commands;

use App\Models\PrakiraanCuaca;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TarikCuacaSulteng extends Command
{
    protected $signature = 'app:tarik-cuaca-sulteng';
    protected $description = 'Menarik data cuaca Sulawesi Tengah dari XML Open Data BMKG';

    public function handle()
    {
        $this->info('Memulai tarik data XML Cuaca Sulteng...');
        $url = 'https://data.bmkg.go.id/DataMKG/MEWS/DigitalForecast/DigitalForecast-SulawesiTengah.xml';

        try {
            $response = Http::timeout(30)->get($url);

            if (!$response->successful()) {
                $this->error('Gagal mendownload XML BMKG.');
                return;
            }

            $xml = simplexml_load_string($response->body());
            if (!$xml) {
                $this->error('Format XML tidak valid.');
                return;
            }

            // Kode cuaca BMKG ke Teks
            $weatherCodes = [
                '0' => 'Cerah', '1' => 'Cerah Berawan', '2' => 'Cerah Berawan',
                '3' => 'Berawan', '4' => 'Berawan Tebal', '5' => 'Udara Kabur',
                '10' => 'Asap', '45' => 'Kabut', '60' => 'Hujan Ringan',
                '61' => 'Hujan Sedang', '63' => 'Hujan Lebat', '80' => 'Hujan Lokal',
                '95' => 'Hujan Petir', '97' => 'Hujan Petir'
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
                        if ($type == 'weather') $weatherData[$datetime] = (string) $time->value;
                        if ($type == 't') $tempData[$datetime] = (string) $time->value[0]; // C
                        if ($type == 'hu') $humidData[$datetime] = (string) $time->value;
                        if ($type == 'wd') $windDirData[$datetime] = (string) $time->value[1]; // CARD
                        if ($type == 'ws') $windSpeedData[$datetime] = (string) $time->value[2]; // KPH
                    }
                }

                // Simpan/Update data ke database
                foreach ($weatherData as $datetime => $code) {
                    // Format datetime BMKG: YYYYMMDDHHMM (UTC)
                    // Kita asumsikan format ini dan ubah ke WITA (+8)
                    $waktu = Carbon::createFromFormat('YmdHi', $datetime, 'UTC')->setTimezone('Asia/Makassar');
                    
                    // Kita hanya ambil data untuk hari ini dan besok saja agar tidak penuh
                    if ($waktu->diffInDays(now()) > 2) continue;

                    PrakiraanCuaca::updateOrCreate(
                        [
                            'wilayah' => $wilayah,
                            'waktu_prakiraan' => $waktu->toDateTimeString(),
                        ],
                        [
                            'kondisi' => $weatherCodes[$code] ?? 'Tidak Diketahui',
                            'ikon_cuaca' => $code . '.png',
                            'suhu' => $tempData[$datetime] ?? 0,
                            'kelembapan' => $humidData[$datetime] ?? 0,
                            'arah_kecepatan_angin' => ($windDirData[$datetime] ?? '') . ', ' . ($windSpeedData[$datetime] ?? 0) . ' km/jam',
                        ]
                    );
                }
                
                $this->info("Berhasil memproses wilayah: $wilayah");
            }
            
            $this->info('Selesai!');

        } catch (\Exception $e) {
            $this->error('Error: ' . $e->getMessage());
            Log::error('Tarik XML Cuaca Sulteng error: ' . $e->getMessage());
        }
    }
}
