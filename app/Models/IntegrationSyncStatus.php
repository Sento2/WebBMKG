<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IntegrationSyncStatus extends Model
{
    protected $fillable = [
        'source',
        'operation',
        'status',
        'last_run_at',
        'last_success_at',
        'last_failure_at',
        'last_error',
    ];

    protected function casts(): array
    {
        return [
            'last_run_at' => 'datetime',
            'last_success_at' => 'datetime',
            'last_failure_at' => 'datetime',
        ];
    }
}
