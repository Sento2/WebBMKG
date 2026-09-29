<?php

use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\AdminBeritaController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminLayananDataBmkgController;
use App\Http\Controllers\AdminLayananDataKategoriController;
use App\Http\Controllers\AdminProfilController;
use App\Http\Controllers\AdminSystemHealthController;
use App\Http\Controllers\AdminUploadController;
use App\Http\Controllers\CitraSatelitController;
use App\Http\Controllers\HalamanPublikController;
use App\Http\Controllers\KarhutlaController;
use App\Http\Controllers\LayananDataBmkgController;
use App\Http\Controllers\LayananKhususController;
use App\Http\Controllers\PeringatanDiniController;
use App\Http\Controllers\PrakiraanCuacaController;
use App\Http\Controllers\ProfilController;
use App\Http\Controllers\PublicBeritaController;
use App\Http\Middleware\AdminOnly;
use Illuminate\Support\Facades\Route;

// --- API Publik ---
Route::get('/beranda', [HalamanPublikController::class, 'beranda'])->name('api.beranda');
Route::post('/layanan/kirim', [LayananDataBmkgController::class, 'store'])->middleware('throttle:databmkg-submit')->name('api.layanan.store');
Route::get('/cuaca-penerbangan', [LayananKhususController::class, 'penerbangan'])->name('api.cuaca-penerbangan');
Route::get('/cuaca-penerbangan/official', [LayananKhususController::class, 'aviationWeather'])->name('api.cuaca-penerbangan.official');
Route::get('/cuaca-maritim', [LayananKhususController::class, 'maritim'])->name('api.cuaca-maritim');
Route::get('/profil', [ProfilController::class, 'index'])->name('api.profil');
Route::get('/prakiraan-cuaca-map', [PrakiraanCuacaController::class, 'map'])->name('api.prakiraan-cuaca-map');
Route::get('/prakiraan-cuaca-regions', [PrakiraanCuacaController::class, 'regions'])->name('api.prakiraan-cuaca-regions');
Route::get('/citra-satelit', [CitraSatelitController::class, 'index'])->name('api.citra-satelit');
Route::get('/karhutla', [KarhutlaController::class, 'index'])->name('api.karhutla');
Route::get('/layanan', [LayananDataBmkgController::class, 'index'])->name('api.layanan.index');

// Legacy aliases untuk client lama.
Route::post('/layanan-data-bmkg/kirim', [LayananDataBmkgController::class, 'store'])->middleware('throttle:databmkg-submit')->name('api.layanan.legacy.store');
Route::get('/layanan-data-bmkg', [LayananDataBmkgController::class, 'index'])->name('api.layanan.legacy.index');

// Berita Publik
Route::get('/berita', [PublicBeritaController::class, 'index'])->name('api.berita.index');
Route::get('/berita/{slug}', [PublicBeritaController::class, 'show'])->name('api.berita.show');

// --- API Admin ---
Route::prefix('admin')->name('admin.')->group(function () {
    Route::post('/login', [AdminAuthController::class, 'login'])
        ->middleware('throttle:admin-login')
        ->name('login');

    Route::middleware(['auth:sanctum', AdminOnly::class, 'admin.activity'])->group(function () {
        Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');
        Route::get('/me', [AdminAuthController::class, 'me'])->name('me');
        Route::get('/system/health', [AdminSystemHealthController::class, 'index'])->name('system.health');

        // Dashboard & Utility
        Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');
        Route::post('/cek-peringatan', [AdminDashboardController::class, 'triggerCekPeringatan'])->name('cek-peringatan');

        // Upload Gambar (Rich Text Editor)
        Route::post('/upload-image', [AdminUploadController::class, 'storeImage'])
            ->middleware('throttle:admin-upload')
            ->name('upload-image');

        // Manajemen Profil
        Route::patch('/profil', [AdminProfilController::class, 'update'])->name('profil.update');

        // Manajemen Berita
        Route::get('/berita', [AdminBeritaController::class, 'index'])->name('berita.index');
        Route::post('/berita', [AdminBeritaController::class, 'store'])->name('berita.store');
        Route::put('/berita/{id}', [AdminBeritaController::class, 'update'])->name('berita.update');
        Route::delete('/berita/{id}', [AdminBeritaController::class, 'destroy'])->name('berita.destroy');

        // Manajemen Peringatan Dini
        Route::get('/peringatan-dini', [PeringatanDiniController::class, 'index'])->name('peringatan-dini.index');
        Route::post('/peringatan-dini/update', [PeringatanDiniController::class, 'update'])->name('peringatan-dini.update');

        // Manajemen Prakiraan Cuaca
        Route::get('/cuaca', [PrakiraanCuacaController::class, 'index'])->name('cuaca.index');

        // Manajemen Layanan
        Route::get('/layanan', [AdminLayananDataBmkgController::class, 'index'])->name('layanan.index');
        Route::patch('/layanan/{id}/status', [AdminLayananDataBmkgController::class, 'updateStatus'])->name('layanan.update-status');
        Route::post('/layanan/{id}/reply', [AdminLayananDataBmkgController::class, 'storeReply'])->name('layanan.reply');
        Route::get('/layanan/{id}/reply/download', [AdminLayananDataBmkgController::class, 'downloadReply'])->name('layanan.reply.download');
        Route::get('/layanan/{id}/document/download', [AdminLayananDataBmkgController::class, 'downloadOriginalDocument'])->name('layanan.document.download');

        // Legacy aliases untuk client admin lama.
        Route::get('/layanan-data-bmkg', [AdminLayananDataBmkgController::class, 'index'])->name('layanan.legacy.index');
        Route::patch('/layanan-data-bmkg/{id}/status', [AdminLayananDataBmkgController::class, 'updateStatus'])->name('layanan.legacy.update-status');
        Route::post('/layanan-data-bmkg/{id}/reply', [AdminLayananDataBmkgController::class, 'storeReply'])->name('layanan.legacy.reply');
        Route::get('/layanan-data-bmkg/{id}/reply/download', [AdminLayananDataBmkgController::class, 'downloadReply'])->name('layanan.legacy.reply.download');
        Route::get('/layanan-data-bmkg/{id}/document/download', [AdminLayananDataBmkgController::class, 'downloadOriginalDocument'])->name('layanan.legacy.document.download');

        // Kategori layanan data
        Route::get('/layanan-kategori', [AdminLayananDataKategoriController::class, 'index'])->name('layanan-kategori.index');
        Route::post('/layanan-kategori', [AdminLayananDataKategoriController::class, 'store'])->name('layanan-kategori.store');
        Route::put('/layanan-kategori/{id}', [AdminLayananDataKategoriController::class, 'update'])->name('layanan-kategori.update');
        Route::delete('/layanan-kategori/{id}', [AdminLayananDataKategoriController::class, 'destroy'])->name('layanan-kategori.destroy');
    });
});
