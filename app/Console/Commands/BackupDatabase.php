<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\Process;
use Throwable;

class BackupDatabase extends Command
{
    protected $signature = 'app:backup-database {--keep=7 : Number of recent backups to retain}';

    protected $description = 'Membuat backup database aplikasi';

    public function handle(): int
    {
        $disk = Storage::disk('local');
        $directory = 'backups';
        $disk->makeDirectory($directory);

        try {
            $connection = config('database.default');
            $path = $directory.'/database-'.now()->format('Y-m-d_H-i-s').($connection === 'sqlite' ? '.sqlite' : '.sql');

            if ($connection === 'sqlite') {
                if (! copy(config('database.connections.sqlite.database'), $disk->path($path))) {
                    throw new \RuntimeException('File database SQLite tidak berhasil disalin.');
                }
            } elseif (in_array($connection, ['mysql', 'mariadb'], true)) {
                $this->dumpMysql($disk->path($path));
            } else {
                throw new \RuntimeException("Database driver [$connection] belum didukung oleh backup command.");
            }

            $this->info("Backup database berhasil: {$path}");
            $this->removeOldBackups((int) $this->option('keep'));

            return self::SUCCESS;
        } catch (Throwable $exception) {
            $this->error('Backup database gagal: '.$exception->getMessage());

            return self::FAILURE;
        }
    }

    private function dumpMysql(string $destination): void
    {
        $config = config('database.connections.'.config('database.default'));
        $binary = config('backup.database_dump_binary', 'mysqldump');
        $process = new Process([
            $binary,
            '--host='.$config['host'],
            '--port='.$config['port'],
            '--user='.$config['username'],
            $config['database'],
        ], null, ['MYSQL_PWD' => $config['password']]);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new \RuntimeException(trim($process->getErrorOutput()) ?: 'mysqldump gagal dijalankan.');
        }

        file_put_contents($destination, $process->getOutput());
    }

    private function removeOldBackups(int $keep): void
    {
        $files = Storage::disk('local')->files('backups');
        sort($files);

        foreach (array_slice($files, 0, max(0, count($files) - $keep)) as $file) {
            Storage::disk('local')->delete($file);
        }
    }
}
