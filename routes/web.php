<?php

use Illuminate\Support\Facades\Route;

// Sajikan aplikasi React SPA untuk seluruh rute web publik (kecuali rute api dan file statis)
Route::get('/{any?}', function () {
    return view('app');
})->where('any', '^(?!api(?:/|$)|storage(?:/|$)|admin(?:/|$)).*$')->name('app');

// SPA admin: login dan dashboard ditangani oleh AdminPage React.
Route::get('/admin/{any?}', function () {
    return view('app');
})->where('any', '.*')->name('admin.app');
