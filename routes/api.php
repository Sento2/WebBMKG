<?php

use App\Http\Controllers\AdminAccountController;
use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\AdminBeritaController;
use App\Http\Controllers\AdminBiAnalyticsController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminGoogleFormController;
use App\Http\Controllers\AdminKritikMasukanController;
use App\Http\Controllers\AdminLayananDataBmkgController;
use App\Http\Controllers\AdminLayananDataKategoriController;
use App\Http\Controllers\AdminProfilController;
use App\Http\Controllers\AdminStrukturOrganisasiController;
use App\Http\Controllers\AdminSystemHealthController;
use App\Http\Controllers\AdminUploadController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AviationImageryController;
use App\Http\Controllers\CitraSatelitController;
use App\Http\Controllers\HalamanPublikController;
use App\Http\Controllers\KarhutlaController;
use App\Http\Controllers\KritikMasukanController;
use App\Http\Controllers\LayananDataBmkgController;
use App\Http\Controllers\LayananKhususController;
use App\Http\Controllers\PeringatanDiniController;
use App\Http\Controllers\PrakiraanCuacaController;
use App\Http\Controllers\ProfilController;
use App\Http\Controllers\PublicBeritaController;
use App\Http\Controllers\StrukturOrganisasiController;
use App\Http\Middleware\AdminOnly;
use Illuminate\Support\Facades\Route;

// --- API Publik ---
Route::get('/beranda', [HalamanPublikController::class, 'beranda'])->name('api.beranda');
Route::post('/layanan/kirim', [LayananDataBmkgController::class, 'store'])->middleware('throttle:databmkg-submit')->name('api.layanan.store');
Route::post('/kritik-masukan', [KritikMasukanController::class, 'store'])->middleware('throttle:databmkg-submit')->name('api.kritik-masukan.store');
Route::get('/cuaca-penerbangan', [LayananKhususController::class, 'penerbangan'])->name('api.cuaca-penerbangan');
Route::get('/cuaca-penerbangan/official', [LayananKhususController::class, 'aviationWeather'])->name('api.cuaca-penerbangan.official');
Route::get('/aviation/citra/{product}', [AviationImageryController::class, 'show'])->whereIn('product', ['satelit', 'radar'])->name('api.aviation.citra');
Route::get('/cuaca-maritim', [LayananKhususController::class, 'maritim'])->name('api.cuaca-maritim');
Route::get('/profil', [ProfilController::class, 'index'])->name('api.profil');
Route::get('/struktur-organisasi', [StrukturOrganisasiController::class, 'index'])->name('api.struktur-organisasi');
Route::get('/prakiraan-cuaca-map', [PrakiraanCuacaController::class, 'map'])->name('api.prakiraan-cuaca-map');
Route::get('/prakiraan-cuaca-map/all', [PrakiraanCuacaController::class, 'mapAll'])->name('api.prakiraan-cuaca-map.all');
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
        // Akses dasar semua role admin aktif
        Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');
        Route::get('/me', [AdminAuthController::class, 'me'])->name('me');
        Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');
        Route::patch('/account/profile', [AdminAccountController::class, 'updateProfile'])->name('account.profile');
        Route::put('/account/password', [AdminAccountController::class, 'updatePassword'])->name('account.password');

        // Akses Operasional + Teknisi / Kepala Stasiun (Publikasi, Profil Stasiun, Struktur Organisasi)
        Route::middleware('admin.role:super_admin,operasional')->group(function () {
            Route::post('/upload-image', [AdminUploadController::class, 'storeImage'])
                ->middleware('throttle:admin-upload')
                ->name('upload-image');

            Route::patch('/profil', [AdminProfilController::class, 'update'])->name('profil.update');

            Route::prefix('struktur-organisasi')->name('struktur-organisasi.')->middleware('throttle:admin-structure')->group(function () {
                Route::get('/', [AdminStrukturOrganisasiController::class, 'index'])->name('index');
                Route::post('/', [AdminStrukturOrganisasiController::class, 'store'])->name('store');
                Route::patch('/reorder', [AdminStrukturOrganisasiController::class, 'reorder'])->name('reorder');
                Route::put('/{id}', [AdminStrukturOrganisasiController::class, 'update'])->whereNumber('id')->name('update');
                Route::delete('/{id}', [AdminStrukturOrganisasiController::class, 'destroy'])->whereNumber('id')->name('destroy');
            });

            Route::get('/berita', [AdminBeritaController::class, 'index'])->name('berita.index');
            Route::post('/berita', [AdminBeritaController::class, 'store'])
                ->middleware('throttle:admin-upload')
                ->name('berita.store');
            Route::put('/berita/{id}', [AdminBeritaController::class, 'update'])
                ->middleware('throttle:admin-upload')
                ->name('berita.update');
            Route::delete('/berita/{id}', [AdminBeritaController::class, 'destroy'])->name('berita.destroy');
        });

        // Akses Layanan + Teknisi / Kepala Stasiun (Kotak Masuk Permohonan, PTSP, Kritik & Masukan)
        Route::middleware('admin.role:super_admin,layanan')->group(function () {
            Route::get('/gform/config', [AdminGoogleFormController::class, 'config'])->middleware('throttle:admin-gsheet-read')->name('gform.config');
            Route::get('/gform/diagnostics', [AdminGoogleFormController::class, 'diagnostics'])->middleware('throttle:admin-gsheet-read')->name('gform.diagnostics');
            Route::get('/gform/inbox', [AdminGoogleFormController::class, 'inbox'])->middleware('throttle:admin-gsheet-refresh')->name('gform.inbox');
            Route::get('/gform/export.csv', [AdminGoogleFormController::class, 'export'])->middleware('throttle:admin-gsheet-read')->name('gform.export');
            Route::get('/gform/drive-file/{fileId}', [AdminGoogleFormController::class, 'driveFile'])
                ->middleware('throttle:admin-gsheet-read')
                ->where('fileId', '[a-zA-Z0-9_-]{10,128}')
                ->name('gform.drive-file');
            Route::get('/gform/{layanan}/{row_key}', [AdminGoogleFormController::class, 'detail'])
                ->middleware('throttle:admin-gsheet-read')
                ->where('row_key', '[a-f0-9]{40}')
                ->name('gform.detail');
            Route::patch('/gform/{layanan}/{row_key}', [AdminGoogleFormController::class, 'update'])
                ->middleware('throttle:admin-gsheet-write')
                ->where('row_key', '[a-f0-9]{40}')
                ->name('gform.update');
            Route::get('/gform/{tab}', [AdminGoogleFormController::class, 'index'])->middleware('throttle:admin-gsheet-read')->name('gform.index');

            Route::get('/layanan', [AdminLayananDataBmkgController::class, 'index'])->name('layanan.index');
            Route::patch('/layanan/{id}/status', [AdminLayananDataBmkgController::class, 'updateStatus'])->name('layanan.update-status');
            Route::post('/layanan/{id}/reply', [AdminLayananDataBmkgController::class, 'storeReply'])->name('layanan.reply');
            Route::get('/layanan/{id}/reply/download', [AdminLayananDataBmkgController::class, 'downloadReply'])->name('layanan.reply.download');
            Route::get('/layanan/{id}/document/download', [AdminLayananDataBmkgController::class, 'downloadOriginalDocument'])->name('layanan.document.download');

            Route::get('/kritik-masukan', [AdminKritikMasukanController::class, 'index'])->name('kritik-masukan.index');
            Route::get('/kritik-masukan/sheet', [AdminKritikMasukanController::class, 'sheet'])
                ->middleware('throttle:admin-gsheet-read')
                ->name('kritik-masukan.sheet');
            Route::patch('/kritik-masukan/{id}/status', [AdminKritikMasukanController::class, 'updateStatus'])->name('kritik-masukan.status');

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

            // Analitik & Kecerdasan Bisnis (BI) Layanan PTSP
            Route::prefix('bi')->name('bi.')->group(function () {
                Route::get('/summary', [AdminBiAnalyticsController::class, 'summary'])->name('summary');
                Route::get('/records', [AdminBiAnalyticsController::class, 'records'])->name('records');
                Route::post('/records', [AdminBiAnalyticsController::class, 'store'])->name('records.store');
                Route::patch('/records/{record}', [AdminBiAnalyticsController::class, 'update'])->whereNumber('record')->name('records.update');
                Route::delete('/records/{record}', [AdminBiAnalyticsController::class, 'destroy'])->whereNumber('record')->name('records.destroy');
                Route::post('/import-csv', [AdminBiAnalyticsController::class, 'importCsv'])->middleware('throttle:admin-upload')->name('import-csv');
                Route::post('/sync-gsheet', [AdminBiAnalyticsController::class, 'syncGoogleSheets'])->middleware('throttle:admin-gsheet-refresh')->name('sync-gsheet');
                Route::get('/template.csv', [AdminBiAnalyticsController::class, 'templateCsv'])->name('template');
                Route::get('/export.csv', [AdminBiAnalyticsController::class, 'exportCsv'])->name('export');
            });
        });

        // Akses Khusus Teknisi / Kepala Stasiun (Super Admin)
        Route::middleware('admin.role:super_admin')->group(function () {
            Route::get('/system/health', [AdminSystemHealthController::class, 'index'])->name('system.health');
            Route::post('/cek-peringatan', [AdminDashboardController::class, 'triggerCekPeringatan'])->name('cek-peringatan');

            Route::get('/peringatan-dini', [PeringatanDiniController::class, 'index'])->name('peringatan-dini.index');
            Route::post('/peringatan-dini/update', [PeringatanDiniController::class, 'update'])->name('peringatan-dini.update');
            Route::get('/cuaca', [PrakiraanCuacaController::class, 'index'])->name('cuaca.index');

            // Manajemen Akun Admin
            Route::get('/users', [AdminUserController::class, 'index'])->name('users.index');
            Route::post('/users', [AdminUserController::class, 'store'])->name('users.store');
            Route::patch('/users/{user}', [AdminUserController::class, 'update'])->whereNumber('user')->name('users.update');
            Route::post('/users/{user}/reset-password', [AdminUserController::class, 'resetPassword'])->whereNumber('user')->name('users.reset-password');
        });
    });
});
