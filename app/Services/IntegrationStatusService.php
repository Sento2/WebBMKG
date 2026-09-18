<?php

namespace App\Services;

use App\Models\IntegrationSyncStatus;
use Throwable;

class IntegrationStatusService
{
    public function started(string $source, string $operation): void
    {
        IntegrationSyncStatus::updateOrCreate(
            ['source' => $source, 'operation' => $operation],
            ['status' => 'running', 'last_run_at' => now(), 'last_error' => null],
        );
    }

    public function succeeded(string $source, string $operation): void
    {
        IntegrationSyncStatus::updateOrCreate(
            ['source' => $source, 'operation' => $operation],
            ['status' => 'success', 'last_run_at' => now(), 'last_success_at' => now(), 'last_error' => null],
        );
    }

    public function failed(string $source, string $operation, Throwable $exception): void
    {
        IntegrationSyncStatus::updateOrCreate(
            ['source' => $source, 'operation' => $operation],
            ['status' => 'failed', 'last_run_at' => now(), 'last_failure_at' => now(), 'last_error' => $exception->getMessage()],
        );
    }
}
