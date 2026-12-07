<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PtspAnalyticsRecord extends Model
{
    protected $fillable = [
        'source',
        'source_key',
        'ticket_code',
        'request_date',
        'year',
        'month',
        'quarter',
        'service_key',
        'service_label',
        'applicant_name',
        'organization',
        'applicant_segment',
        'status',
        'quantity',
        'unit_price',
        'pnbp_amount',
        'is_estimated_amount',
        'billing_code',
        'completed_at',
        'lead_time_days',
        'notes',
        'imported_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'request_date' => 'date',
            'completed_at' => 'date',
            'year' => 'integer',
            'month' => 'integer',
            'quarter' => 'integer',
            'quantity' => 'integer',
            'unit_price' => 'integer',
            'pnbp_amount' => 'integer',
            'is_estimated_amount' => 'boolean',
            'lead_time_days' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function importer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'imported_by');
    }
}
