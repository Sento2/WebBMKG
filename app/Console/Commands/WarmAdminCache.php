<?php

namespace App\Console\Commands;

use App\Services\GoogleSheetsService;
use Illuminate\Console\Command;
use Throwable;

class WarmAdminCache extends Command
{
    /**
     * @var string
     */
    protected $signature = 'app:warm-admin-cache';

    /**
     * @var string
     */
    protected $description = 'Segarkan cache Google Sheets (kotak masuk permohonan & kritik masukan) agar panel admin terbuka instan';

    public function handle(GoogleSheetsService $googleSheetsService): int
    {
        try {
            $result = $googleSheetsService->warmCaches();
        } catch (Throwable $exception) {
            $this->warn('Cache admin tidak diperbarui: '.$exception->getMessage());

            return self::FAILURE;
        }

        $this->info(sprintf(
            'Cache admin diperbarui: %d permohonan%s.',
            $result['inbox_rows'],
            $result['kritik_rows'] !== null ? ", {$result['kritik_rows']} kritik & masukan" : '',
        ));

        foreach ($result['errors'] as $error) {
            $this->warn($error);
        }

        return $result['errors'] === [] ? self::SUCCESS : self::FAILURE;
    }
}
