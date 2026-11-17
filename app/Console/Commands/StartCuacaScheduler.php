<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class StartCuacaScheduler extends Command
{
    protected $signature = 'app:startup-cuaca {--sync-only : Hanya sinkronisasi awal tanpa menjalankan scheduler}';

    protected $description = 'Sinkronkan data cuaca saat startup lalu jalankan scheduler';

    /**
     * @var array<int, string>
     */
    private const INITIAL_SYNC_COMMANDS = [
        'app:cek-peringatan-sulteng',
        'app:tarik-cuaca-sulteng',
        'app:refresh-palu-weather-cache',
        'app:tarik-observasi-aviation',
    ];

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Memulai sinkronisasi awal data cuaca...');
        $failedCommands = [];

        foreach (self::INITIAL_SYNC_COMMANDS as $command) {
            $this->newLine();
            $this->line('<fg=cyan>Menjalankan '.$command.'...</>');

            $exitCode = $this->call($command);

            if ($exitCode !== self::SUCCESS) {
                $failedCommands[] = $command;
                $this->warn('Sinkronisasi '.$command.' gagal. Sumber data lain tetap akan dicoba.');
            }
        }

        $this->newLine();
        if ($failedCommands !== []) {
            $this->warn('Sinkronisasi awal selesai dengan peringatan: '.implode(', ', $failedCommands).'.');
        } else {
            $this->info('Sinkronisasi awal selesai tanpa error.');
        }

        if ($this->option('sync-only')) {
            return $failedCommands === [] ? self::SUCCESS : self::FAILURE;
        }

        $this->info('Menjalankan scheduler. Biarkan proses ini tetap aktif.');

        return $this->call('schedule:work');
    }
}
