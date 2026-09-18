<?php

namespace App\Console\Commands;

use App\Models\Berita;
use App\Models\LayananDataBmkg;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class CleanupUnusedFiles extends Command
{
    protected $signature = 'app:cleanup-unused-files {--days=30 : Minimum age of an unused file}';

    protected $description = 'Menghapus file upload lama yang tidak lagi direferensikan database';

    public function handle(): int
    {
        $cutoff = now()->subDays((int) $this->option('days'))->timestamp;
        $referencedPrivateFiles = LayananDataBmkg::query()
            ->get(['file_ktp_surat', 'file_kartu_mahasiswa', 'file_surat_permohonan', 'file_balasan_admin'])
            ->flatMap(fn (LayananDataBmkg $item): array => array_filter([
                $item->file_ktp_surat,
                $item->file_kartu_mahasiswa,
                $item->file_surat_permohonan,
                $item->file_balasan_admin,
            ]))
            ->all();
        $referencedThumbnails = Berita::whereNotNull('thumbnail')->pluck('thumbnail')->all();
        $deleted = 0;

        foreach (['local' => ['berkas_data_bmkg', 'balasan_permohonan'], 'public' => ['berita_thumbnails']] as $diskName => $directories) {
            $disk = Storage::disk($diskName);
            foreach ($directories as $directory) {
                foreach ($disk->allFiles($directory) as $file) {
                    $referenced = $diskName === 'local'
                        ? in_array($file, $referencedPrivateFiles, true)
                        : in_array($file, $referencedThumbnails, true);
                    $lastModified = $disk->lastModified($file);

                    if (! $referenced && $lastModified < $cutoff && $disk->delete($file)) {
                        $deleted++;
                    }
                }
            }
        }

        $this->info("{$deleted} file tidak terpakai dihapus.");

        return self::SUCCESS;
    }
}
