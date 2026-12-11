<?php

namespace App\Providers;

use GuzzleHttp\Client;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(Client::class, function () {
            return new Client([
                'connect_timeout' => 5,
                'timeout' => 30,
            ]);
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('databmkg-submit', function (Request $request) {
            return Limit::perHour(3)->by($request->ip());
        });

        RateLimiter::for('admin-login', function (Request $request) {
            return Limit::perMinute(15)
                ->by($request->ip().'|'.$request->input('email'))
                ->response(function () {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.',
                    ], 429);
                });
        });

        RateLimiter::for('admin-upload', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('admin-structure', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('admin-gsheet-write', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('admin-gsheet-read', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('admin-gsheet-refresh', function (Request $request) {
            return $request->boolean('refresh')
                ? Limit::perSecond(1, 10)->by($request->user()?->id ?: $request->ip())
                : Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });
    }
}
