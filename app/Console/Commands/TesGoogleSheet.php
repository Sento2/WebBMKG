<?php

namespace App\Console\Commands;

use App\Exceptions\GoogleSheetsException;
use App\Services\GoogleSheetsService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Throwable;

#[Signature('app:tes-google-sheet')]
#[Description('Menguji akses read-only ke Google Sheet PTSP')]
class TesGoogleSheet extends Command
{
    public function handle(GoogleSheetsService $googleSheetsService): int
    {
        try {
            $titles = $googleSheetsService->tabTitles();

            $this->info('Daftar judul tab:');
            if ($titles === []) {
                $this->line('  (tidak ada tab yang ditemukan)');
            } else {
                foreach ($titles as $index => $title) {
                    $this->line(sprintf('  %d. %s', $index + 1, $title));
                }
            }

            $services = (array) config('services.google_sheets.services', []);
            $targetTab = collect($services)->keys()->first(fn (string $key): bool => trim((string) data_get($services, "{$key}.gid")) !== '');
            if ($targetTab === null) {
                $this->error('Tidak ada GID layanan yang dikonfigurasi. Isi salah satu GOOGLE_PTSP_GID_* di .env.');

                return self::FAILURE;
            }

            $targetLabel = (string) data_get($services, "{$targetTab}.label", $targetTab);
            $sheet = $googleSheetsService->rows($targetTab);
            $this->newLine();
            $this->info("3 baris pertama dari tab \"{$targetLabel}\":");
            if ($sheet['rows'] === []) {
                $this->line('  (tab tidak memiliki data)');
            } else {
                foreach (array_slice($sheet['rows'], 0, 3) as $index => $row) {
                    $this->line(sprintf(
                        '  Baris %d: %s',
                        $index + 1,
                        json_encode($row['cells'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                    ));
                }
            }

            return self::SUCCESS;
        } catch (GoogleSheetsException $exception) {
            $this->error($this->friendlyError($exception));

            return self::FAILURE;
        } catch (Throwable $exception) {
            $this->error('Tes Google Sheet gagal: '.$exception->getMessage());

            return self::FAILURE;
        }
    }

    private function friendlyError(GoogleSheetsException $exception): string
    {
        return match ($exception->status) {
            403 => 'Tes Google Sheet gagal. '.$exception->getMessage().' Kemungkinan Sheet belum dibagikan, API belum diaktifkan, atau akses jaringan dibatasi.',
            404 => 'Tes Google Sheet gagal. '.$exception->getMessage(),
            503 => 'Tes Google Sheet gagal. '.$exception->getMessage().' Penyebab yang mungkin: jaringan diblokir atau layanan Google tidak dapat dijangkau.',
            default => 'Tes Google Sheet gagal. '.$exception->getMessage(),
        };
    }
}
