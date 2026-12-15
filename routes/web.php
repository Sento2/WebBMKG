<?php

use App\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

// Sitemap XML dinamis untuk mesin pencari (Google, Bing, dll.)
Route::get('/sitemap.xml', [SpaController::class, 'sitemap'])->name('sitemap');

// SPA admin: login dan dashboard ditangani oleh AdminPage React (noindex).
Route::get('/admin/{any?}', [SpaController::class, 'admin'])
    ->where('any', '.*')
    ->name('admin.app');

// Sajikan aplikasi React SPA untuk seluruh rute web publik dengan SEO meta tag dinamis.
Route::get('/{any?}', [SpaController::class, 'index'])
    ->where('any', '^(?!api(?:/|$)|storage(?:/|$)|admin(?:/|$)).*$')
    ->name('app');
