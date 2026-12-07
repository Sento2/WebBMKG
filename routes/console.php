<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Jadwal pengecekan peringatan dini Sulawesi Tengah setiap 10 menit
Schedule::command('app:cek-peringatan-sulteng')->everyTenMinutes()->withoutOverlapping();

// Jadwal pembaruan cache prakiraan cuaca Kota Palu (API JSON resmi BMKG) setiap jam
Schedule::command('app:refresh-palu-weather-cache')->hourly()->withoutOverlapping();

// Pemeliharaan server berkala
Schedule::command('app:backup-database')->dailyAt('02:00')->withoutOverlapping();
Schedule::command('app:cleanup-unused-files')->weeklyOn(0, '03:00')->withoutOverlapping();
