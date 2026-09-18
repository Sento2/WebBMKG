<?php

namespace App\Services;

use Illuminate\Support\Arr;

class SpartanKarhutlaService
{
    /**
     * @var array<string, string>
     */
    private const INDEX_LABELS = [
        'ffmc' => 'Fine Fuel Moisture Code',
        'dmc' => 'Duff Moisture Code',
        'dc' => 'Drought Code',
        'bui' => 'Build Up Index',
        'isi' => 'Initial Spread Index',
        'fwi' => 'Fire Weather Index',
    ];

    /**
     * @return array<string, mixed>
     */
    public function getSulawesiTengahData(string $index = 'fwi', int $day = 0): array
    {
        $area = config('services.spartan.area_code');
        $baseUrl = rtrim(config('services.spartan.data_url'), '/');

        return [
            'area' => config('services.spartan.area_name'),
            'area_code' => $area,
            'index' => $index,
            'index_label' => Arr::get(self::INDEX_LABELS, $index),
            'day' => $day,
            'forecast_label' => $day === 0 ? 'Prediksi H+0' : "Prediksi H+{$day}",
            'map_url' => "{$baseUrl}/{$area}_{$index}_".str_pad((string) $day, 2, '0', STR_PAD_LEFT).'.png',
            'source_url' => config('services.spartan.source_url'),
            'available_indexes' => self::INDEX_LABELS,
            'available_days' => range(0, 7),
        ];
    }
}
