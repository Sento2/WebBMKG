# Dokumentasi serah terima WebBMKG Palu

Tanggal pemeriksaan: **12 November 2026**. Acuan kode: commit `b172d50` beserta dokumentasi ini. Dokumen berdasarkan pemeriksaan repository, bukan bukti bahwa server produksi sudah dikonfigurasi atau diuji pemulihannya. Perbarui acuan commit ketika fitur berubah.

Dokumen ini ditujukan kepada petugas pengelola konten dan teknisi Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu. Nilai bertanda **[DIISI BMKG]** harus dilengkapi saat serah terima. Kredensial diserahkan melalui media terpisah yang aksesnya dibatasi.

## Daftar isi

1. [Identitas dan tanggung jawab](#1-identitas-dan-tanggung-jawab)
2. [Fitur dan arsitektur](#2-fitur-dan-arsitektur)
3. [Panduan admin](#3-panduan-admin)
4. [Instalasi lokal](#4-instalasi-lokal)
5. [Konfigurasi dan integrasi](#5-konfigurasi-dan-integrasi)
6. [Data, file, dan API](#6-data-file-dan-api)
7. [Penjadwalan](#7-penjadwalan)
8. [Deployment dan pembaruan](#8-deployment-dan-pembaruan)
9. [Backup dan pemulihan](#9-backup-dan-pemulihan)
10. [Pemeliharaan dan troubleshooting](#10-pemeliharaan-dan-troubleshooting)
11. [Keterbatasan yang diketahui](#11-keterbatasan-yang-diketahui)
12. [Checklist penerimaan](#12-checklist-penerimaan)

## 1. Identitas dan tanggung jawab

| Item | Keterangan |
| --- | --- |
| Pemilik aplikasi | Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu |
| Penanggung jawab konten | [DIISI BMKG: nama/jabatan dan kontak internal] |
| Teknisi utama dan pengganti | [DIISI BMKG] |
| Tim pembuat/magang | [DIISI: nama, periode magang, kontak serah terima] |
| Repository dan branch rilis | [DIISI BMKG] |
| Domain produksi dan staging | [DIISI BMKG] |
| Server, OS, web server, direktori aplikasi | [DIISI BMKG] |
| Database produksi dan versinya | [DIISI BMKG; tanpa password] |
| Lokasi backup di luar server | [DIISI BMKG] |
| Pemilik domain, hosting, Google Form/Sheet | [DIISI BMKG: gunakan akun instansi] |
| Tempat penyimpanan kredensial | [DIISI BMKG: referensi lokasi, bukan isi rahasia] |

Petugas konten memeriksa kebenaran publikasi, profil, serta tindak lanjut permohonan. Teknisi menangani server, akun, integrasi, backup, pembaruan, dan insiden. Tetapkan siapa yang menyetujui penerbitan konten dan perubahan produksi.

## 2. Fitur dan arsitektur

Halaman publik menyediakan beranda, profil dan struktur organisasi, publikasi, prakiraan Kota Palu, cuaca penerbangan dan maritim, citra satelit, karhutla, serta layanan PTSP dan kritik/masukan. React menangani navigasi; Laravel menyediakan shell halaman dan API.

```mermaid
flowchart LR
    Pengunjung --> React[React: halaman publik]
    Petugas --> Admin[React: panel admin]
    React --> API[Laravel API]
    Admin --> Auth[Sanctum dan pemeriksaan admin]
    Auth --> API
    API --> DB[(Database)]
    API --> File[File publik dan privat]
    API --> Integrasi[BMKG dan Google Sheets]
    Scheduler[Scheduler server] --> Command[Command sinkronisasi dan backup]
    Command --> DB
    Command --> Cache[Cache prakiraan]
```

Versi yang diperiksa: Laravel **12.72.0**, Sanctum **4.4.0**, Pest **4.7.8**; frontend menggunakan React **19**, Vite **8**, Tailwind CSS **4**. Runtime memakai Symfony **7.4.x**, DomCrawler **7.4.22**, dan Guzzle **7.16.1** agar kompatibel dengan PHP 8.3. Gunakan `composer.lock` dan `package-lock.json` untuk versi tepat. Lingkungan pengembangan yang diverifikasi menggunakan PHP **8.3.36**. Jangan menentukan kebutuhan seluruh dependency hanya dari batas PHP di `composer.json`; periksa dengan `composer check-platform-reqs`.

| Lokasi kode | Fungsi |
| --- | --- |
| `routes/web.php`, `resources/views/app.blade.php` | Shell SPA publik dan admin |
| `routes/api.php` | Daftar endpoint dan middleware |
| `resources/js/context/AppContext.jsx` | State dan navigasi publik |
| `resources/js/components/sections/` | Halaman dan panel publikasi |
| `resources/js/components/admin/` | Panel operasional admin |
| `resources/js/services/api.js` | Pemanggilan API, cache hero, fallback |
| `app/Http/Requests/` | Aturan validasi input dan unggahan |
| `app/Services/` | Logika konten dan integrasi |
| `app/Console/Commands/`, `routes/console.php` | Sinkronisasi dan jadwal |
| `database/migrations/` | Acuan struktur database |
| `.env.example`, `config/` | Daftar konfigurasi; bukan kredensial produksi |

### Perilaku beranda

- Hero mengambil maksimal empat publikasi berstatus `published`, memiliki `published_at` yang tidak melewati waktu sekarang, diurutkan terbaru berdasarkan waktu terbit.
- Jika publikasi kurang dari empat, jumlah slide mengikuti data. Gambar menggunakan sampul, lalu thumbnail; unggah sampul untuk hasil yang baik.
- Perpindahan otomatis setiap 8 detik; gambar bergerak dari skala 108% menuju 100%. Autoplay berhenti ketika tab browser tersembunyi. Preferensi pengurangan gerak menonaktifkan animasi visual.
- Cache hero berada di memori frontend selama 5 menit. Kembali ke beranda menggunakan data tersimpan; setelah kedaluwarsa, data lama tetap terlihat sementara permintaan baru berjalan. Ini bukan polling setiap 5 menit. Reload penuh membuat cache memori baru.
- Perubahan publikasi melalui fungsi admin membatalkan masa berlaku cache dalam instance aplikasi yang sama; tab/browser lain tidak mendapat pemberitahuan langsung.
- Dropdown Cuaca menggunakan hover di desktop dan tap di ponsel. Kartu penerbangan/maritim mengarahkan ke halaman terkait.

## 3. Panduan admin

### 3.1 Masuk, keluar, dan akun

1. Buka domain aplikasi yang diserahkan teknisi dengan path `/admin/login`.
2. Isi email dan password akun admin milik petugas, lalu masuk.
3. Pastikan halaman **Ringkasan** tampil. Pada ponsel, buka tombol menu untuk melihat sidebar.
4. Selesai bekerja, tekan **Keluar**; halaman kembali ke login dan data sesi lokal browser dibersihkan.

Belum ada menu pengelolaan akun atau lupa/ganti password mandiri pada panel yang diperiksa. Jika lupa password, hubungi teknisi; jangan menganggap mengganti `ADMIN_PASSWORD` di `.env` otomatis mengganti akun database.

Teknisi dapat membuat akun baru melalui `php artisan app:buat-admin` di terminal interaktif. Isi email, nama, password, dan konfirmasi saat diminta. Email yang sudah ada ditolak, bukan ditimpa. Perintah ini sengaja dijalankan **tanpa** `--no-interaction` oleh manusia. Pembuatan akun baru bukan pencabutan akses akun lama; penonaktifan akun dan pencabutan token lama perlu ditangani teknisi melalui prosedur yang ditinjau.

### 3.2 Menu yang tersedia

| Menu | Kegunaan dan kondisi |
| --- | --- |
| Ringkasan | Statistik dan akses cepat |
| Publikasi | Kelola berita, kegiatan, dan edukasi |
| Permohonan PTSP | Data internal; disembunyikan dari sidebar ketika mode `gform` |
| Kotak Masuk Permohonan | Data Google Sheet; memerlukan konfigurasi dan akses service account |
| Kritik & Masukan | Panel tanggapan sumber Google Sheet; bukan daftar otomatis seluruh arsip database lama |
| Profil Stasiun | Mengubah identitas, kontak, dan konten profil |
| Struktur Organisasi | Mengelola pegawai/simpul organisasi |
| Peringatan Dini | Route/kode masih ada, tetapi menu disembunyikan; jangan menjanjikan editor operasionalnya |

### 3.3 Membuat dan menerbitkan publikasi

1. Pilih **Publikasi**, lalu tombol **Publikasi Baru**.
2. Isi judul, kategori (`berita`, `kegiatan`, atau `edukasi`), ringkasan, penulis, dan isi artikel.
3. Unggah sampul. Gunakan foto lanskap dengan objek utama di tengah karena hero memotong gambar mengikuti ukuran layar. Rekomendasi editorial: rasio sekitar 16:9; ini bukan validasi wajib aplikasi.
4. Gunakan editor untuk paragraf, judul, daftar, tautan, dan gambar isi bila diperlukan.
5. Simpan sebagai **Draft** untuk pemeriksaan atau **Terbit** setelah konten disetujui.
6. Buka halaman publikasi publik. Pastikan judul, isi, gambar, dan tanggal sesuai. Jika termasuk empat terbaru, periksa juga hero di beranda.

Hasil yang diharapkan: draft tidak terlihat publik; publikasi terbit dapat dibuka lewat slug artikel. Ringkasan diproses backend menjadi maksimal sekitar 240 karakter walaupun input menerima lebih panjang.

| Input | Batas yang diterapkan backend |
| --- | --- |
| Judul | Maksimal 255 karakter |
| Ringkasan masukan | Maksimal 1.000 karakter; dipendekkan oleh service |
| Isi artikel | Maksimal 200.000 karakter |
| Sampul/thumbnail | JPG/JPEG, PNG, WEBP; maksimal 2 MB |
| Gambar melalui editor | JPG/JPEG, PNG, WEBP; maksimal 5 MB |

Untuk mengubah, cari artikel, buka edit, simpan, dan periksa halaman publik. Mengubah judul dapat mengubah slug sehingga tautan lama perlu diperiksa. Mengedit artikel terbit tidak otomatis memperbarui waktu terbitnya. Mengubah ke draft mengosongkan waktu terbit; menerbitkan lagi memberikan waktu terbit baru.

Untuk menghapus, pastikan artikel memang tidak diperlukan, lalu gunakan tindakan hapus dan baca konfirmasinya. Penghapusan juga menghapus file sampul terkait; pemulihan memerlukan backup. Untuk menarik artikel sementara, gunakan draft.

### 3.4 Profil Stasiun

1. Buka **Profil Stasiun** dan tunggu data selesai dimuat.
2. Perbarui identitas, alamat, kontak, koordinat, visi, misi, tugas pokok, fungsi, dan informasi lain yang tersedia.
3. Pastikan kolom wajib terisi. Email dan tautan harus valid; koordinat memakai angka.
4. Simpan, lalu gunakan **Lihat di website** dan muat ulang halaman publik untuk memeriksa hasil.

Isian `foto_kantor` pada API saat ini berupa string/path, bukan mekanisme upload foto kantor baru. Struktur organisasi terkelola melalui menu tersendiri; jangan menyamakan kolom profil lama dengan data pegawai.

### 3.5 Struktur Organisasi

1. Buka **Struktur Organisasi**, tambah atau edit simpul/pegawai.
2. Isi nama, jabatan, kategori jabatan, unit, peran fungsional jika tersedia, dan **Tampilkan di website** sesuai formulir.
3. Pilihan kategori pada layar adalah **Kepala Stasiun**, **Jabatan Struktural** (nilai API `kepala_tata_usaha`), dan **Jabatan Fungsional**. Foto menerima JPG/JPEG, PNG, WEBP maksimal 2 MB. Struktur ditampilkan menurut kategori; kolom atasan/urutan ada pada API, tetapi bukan isian form tambah/edit saat ini.
4. Simpan dan periksa struktur/direktori pada profil publik.
5. Saat menghapus simpul yang mempunyai bawahan, ikuti dialog pemindahan atasan. Periksa kembali susunan setelah perubahan.

### 3.6 PTSP Google Form/Sheet

1. Buka **Kotak Masuk Permohonan**, pilih layanan/filter dan permohonan yang akan ditangani.
2. Periksa detail pemohon dan kelengkapan. Jangan menggunakan nomor baris visual sebagai identitas tetap; aplikasi menggunakan kunci dari Timestamp dan Email.
3. Ubah status sesuai proses petugas: **Baru**, **Diverifikasi**, **Billing dikirim**, **Lunas**, **Data dikirim**, atau **Ditolak**.
4. Isi catatan, kode billing, dan tanggal billing bila relevan, kemudian simpan.
5. Jika terjadi konflik karena baris sudah diubah petugas lain, muat ulang detail, bandingkan perubahan, lalu simpan kembali.
6. Bila memakai templat komunikasi, periksa penerima, isi, dan placeholder sebelum mengirim melalui aplikasi komunikasi. Membuka draft tidak berarti pesan sudah terkirim.

Backend hanya mengubah kolom yang diizinkan: Status, Catatan, Kode Billing, Tanggal Billing, Diubah Oleh, Diubah Pada. Jawaban asli pemohon tidak diedit lewat alur ini. Catatan perubahan memakai tab log jika tersedia.

### 3.7 PTSP internal dan kritik/masukan

Pada mode internal, buka **Permohonan PTSP**, periksa dokumen, lalu proses status `menunggu → diproses → selesai` sesuai ketentuan aplikasi. Balasan file menerima PDF, JPG/JPEG, PNG, DOC/DOCX, XLS/XLSX maksimal 10 MB. Unduhan dokumen dilindungi endpoint admin; jangan membagikan path storage privat sebagai tautan publik.

Pada **Kritik & Masukan**, pilih **Tanggapi**, baca isi, salin pesan atau buka draft Gmail jika email tersedia. Data Sheet bersifat read-only pada panel ini. Tanpa email, balasan langsung tidak tersedia. Arsip kritik database lama tidak otomatis masuk ke tampilan Sheet.

### 3.8 Lampiran visual saat pelatihan

Panduan ini belum menyertakan screenshot admin. Saat pelatihan, ambil screenshot dari lingkungan uji dengan data contoh: login, Ringkasan, formulir publikasi, profil, struktur organisasi, detail PTSP, dan tanggapan kritik. Tutupi email pribadi, nomor telepon, dokumen pemohon, token, serta kredensial. Beri nomor gambar dan cocokkan dengan langkah di atas sebelum mengekspor panduan ke PDF.

## 4. Instalasi lokal

Gunakan PHP 8.3, Composer, Node.js/npm yang kompatibel dengan dependency terkunci, Git, dan MySQL/MariaDB yang disiapkan teknisi. Catat versi aktual saat serah terima dengan `php -v`, `composer --version`, `node --version`, dan `npm --version`. Gunakan `composer check-platform-reqs` untuk memeriksa ekstensi PHP; tes memakai SQLite sehingga memerlukan `pdo_sqlite`.

1. Clone repository dari alamat yang diberikan BMKG. Masuk direktori yang berisi `artisan`, `composer.json`, dan `package.json`.
2. Instal dependency:

   ```sh
   composer install
   npm ci
   composer check-platform-reqs
   php artisan about --no-interaction
   ```

3. Hanya pada instalasi baru yang belum memiliki `.env`, salin `.env.example` menjadi `.env`. Di PowerShell: `Copy-Item .env.example .env`. Jangan menimpa `.env` instalasi yang sudah berjalan.
4. Buat database kosong khusus lokal. Isi `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, dan `APP_URL`. Samakan host akses frontend/API.
5. Jalankan pada database lokal yang baru:

   ```sh
   php artisan key:generate --no-interaction
   php artisan migrate --no-interaction
   php artisan storage:link --no-interaction
   ```

6. Buat admin memakai `php artisan app:buat-admin` secara interaktif. Isi profil lewat admin. Jangan menjalankan seeder keseluruhan pada produksi: `DatabaseSeeder` memanggil data dummy dan akun uji.
7. Jalankan `composer run dev`. Proses ini menjalankan server, queue listener, dan Vite, **tidak menjalankan scheduler**. Di terminal terpisah jalankan `php artisan schedule:work --no-interaction` jika ingin jadwal berjalan selama pengembangan.
8. Buka alamat yang dicetak server atau virtual host Laragon yang telah diarahkan ke folder `public`. Periksa login, profil, dan unggahan gambar.

9. Jalankan verifikasi otomatis setelah instalasi:

   ```sh
   php artisan test --compact
   npm run test:ptsp
   npm run build
   ```

Di PowerShell, bila `npm.ps1` diblokir, gunakan `npm.cmd ci`, `npm.cmd run dev`, dan `npm.cmd run build`.

Untuk demo hero lokal saja, tersedia `php artisan db:seed --class=HeroPublicationSeeder --no-interaction`. Baca seedernya sebelum menjalankan; seeder memerlukan akses sumber gambar dan dibatasi lingkungan lokal/testing. Jangan menjalankan ini untuk mengisi konten resmi.

## 5. Konfigurasi dan integrasi

Daftar lengkap variabel berada di `.env.example`. Jangan menyalin nilai rahasia dari `.env` ke dokumen. Variabel `VITE_*` dapat masuk bundle browser: jangan menaruh token, password, atau private key di sana. Setelah perubahan variabel frontend, restart Vite pada lokal atau build ulang untuk produksi; konfigurasi PHP yang dicache perlu diperbarui juga.

| Kelompok | Pengaturan dan tujuan |
| --- | --- |
| Aplikasi | `APP_ENV`, `APP_DEBUG`, `APP_URL`, `APP_KEY`; produksi menggunakan `production` dan debug `false` |
| Database/cache | `DB_*`, `CACHE_STORE`, `SESSION_DRIVER`, `QUEUE_CONNECTION`; contoh menggunakan database |
| File | `PUBLIKASI_DISK`, `STRUKTUR_DISK` default `public`; dokumen PTSP di `local` privat |
| Aviation | `BMKG_AVIATION_URL`, `BMKG_AVIATION_API_TOKEN`; token hanya backend |
| Observasi | `BMKG_AVIATION_OBSERVATION_*`; scraper pengamatan bandara |
| Forecast XML | `BMKG_WEATHER_FORECAST_URL`; berbeda dari cache peta Palu |
| Karhutla | `SPARTAN_DATA_URL`, `SPARTAN_SOURCE_URL` |
| PTSP publik | `VITE_PTSP_MODE=internal` atau `gform`, `VITE_PTSP_LINK_*`, URL fallback |
| Kritik | `VITE_KRITIK_MODE`, `VITE_KRITIK_FORM_URL`, `VITE_KRITIK_SHEET_TAB` |
| Sheets backend | `GOOGLE_SHEETS_CREDENTIALS`, `GOOGLE_PTSP_SHEET_ID`, `GOOGLE_PTSP_GID_*`, `GOOGLE_KRITIK_GID`, `GOOGLE_KRITIK_SHEET_ID` |
| Sheet operasional | `GOOGLE_SHEETS_WRITE_ENABLED`, `GOOGLE_PTSP_LOG_TAB`, `ADMIN_SHOW_DIAGNOSTICS` |

Untuk Google Sheets, simpan JSON service account di lokasi privat yang ditunjuk konfigurasi. Bagikan Sheet PTSP kepada service account sebagai Editor, Sheet kritik minimal Viewer. Gunakan GID tab, bukan menebak urutan tab. Header harus sesuai pemetaan `config/services.php`; status dan kolom operasional harus tersedia. Suffix konfigurasi `KLIMATOLOGI` saat ini diberi label layanan **Klaim Asuransi**.

`php artisan app:tes-google-sheet --no-interaction` membaca tab dan sampel data. Jalankan hanya di terminal internal karena keluarannya dapat berisi data pemohon. Tab `Log Perubahan` sebaiknya memiliki Waktu, Admin, Layanan, Kode Tiket, Dari, Ke, Catatan Singkat. Jangan menganggap backup database aplikasi mencadangkan Google Sheet.

## 6. Data, file, dan API

### Penyimpanan utama

| Tabel/kelompok | Peran |
| --- | --- |
| `users`, `personal_access_tokens` | Akun, flag `is_admin`, token Sanctum |
| `beritas` | Judul, slug, status, tanggal terbit, isi, sampul |
| `profils` | Identitas dan konten profil |
| `struktur_organisasi` | Pegawai/simpul, `parent_id` menunjuk tabel yang sama |
| `prakiraan_cuacas` | Hasil sinkronisasi forecast XML |
| `cuaca_penerbangans`, `cuaca_maritims` | Data lokal pengamatan/pelayaran |
| `peringatan_dinis` | Peringatan yang disinkronkan |
| `layanan_data_bmkgs`, `layanan_data_kategoris` | Permohonan internal dan kategori layanan |
| `kritik_masukans` | Arsip masukan internal |
| `integration_sync_statuses`, `admin_activity_logs` | Status integrasi dan aktivitas admin |
| `cache`, `cache_locks`, `jobs`, `failed_jobs`, `sessions` | Infrastruktur Laravel sesuai driver |

Ini peta fungsi, bukan pengganti skema. Periksa migration untuk kolom, tipe, indeks, dan foreign key yang tepat; jangan menyimpulkan semua tabel berelasi hanya dari namanya. Struktur organisasi memiliki relasi atasan–bawahan melalui `parent_id`. Google Sheet tidak direplikasi sebagai tabel kotak masuk baru.

Dengan disk default proyek: `storage/app/public` menyimpan gambar publik, `storage/app/private` dokumen privat dan backup. `public/storage` adalah tautan ke file publik. Sampul baru disimpan di `publikasi/YYYY/MM`, gambar editor di `berita_images`. Cadangkan seluruh storage terkait, bukan hanya folder thumbnail lama.

### Sumber cuaca dan makna waktu

Prakiraan adalah kondisi yang diprediksi untuk waktu tertentu; observasi adalah kondisi yang telah diamati. Suhu beranda dari observasi bandara tidak harus sama dengan prakiraan kelurahan pada peta. Bandingkan lokasi, waktu berlaku, waktu pengamatan, dan waktu pembaruan sebelum menyatakan data tidak konsisten.

Cache peta Palu memakai daftar wilayah dari `wilayah.id` dan prakiraan BMKG per kode wilayah melalui `app:refresh-palu-weather-cache`. Forecast XML disimpan oleh perintah terpisah. Data aviation resmi METAR/SPECI/TAF diproksikan backend, observasi bandara disinkronkan tersendiri. Maritim mencoba sumber resmi dari frontend lalu endpoint lokal/fallback. Citra dan karhutla bergantung sumber eksternal.

Beberapa fungsi frontend mempunyai data fallback. Halaman yang tetap tampil bukan bukti integrasi berhasil atau data terbaru; periksa sumber, timestamp, respons API, dan status sinkronisasi.

### Endpoint untuk penelusuran

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/beranda`, `/api/profil`, `/api/struktur-organisasi` | Data beranda/profil/organisasi |
| `GET /api/berita`, `/api/berita/{slug}` | Publikasi terbit |
| `GET /api/prakiraan-cuaca-map`, `/api/prakiraan-cuaca-regions` | Prakiraan peta dan wilayah |
| `GET /api/cuaca-penerbangan`, `/api/cuaca-penerbangan/official` | Pengamatan dan produk aviation |
| `GET /api/cuaca-maritim`, `/api/citra-satelit`, `/api/karhutla` | Produk cuaca lainnya |
| `POST /api/admin/login` | Login admin |
| `GET /api/admin/me`, `/api/admin/system/health` | Identitas dan kesehatan, memerlukan autentikasi |
| `/api/admin/berita`, `/api/admin/profil`, `/api/admin/struktur-organisasi` | Kelola konten, metode mengikuti routes |
| `/api/admin/gform/*`, `/api/admin/layanan/*`, `/api/admin/kritik-masukan/*` | Operasional layanan |

Daftar lengkap: `php artisan route:list --except-vendor --no-interaction`. API admin dilindungi Sanctum, pemeriksaan admin, dan middleware aktivitas; beberapa endpoint juga memiliki pembatasan frekuensi. Jangan menyalin header Authorization ke laporan publik.

## 7. Penjadwalan

**Zona waktu aplikasi saat diperiksa adalah UTC** (`config/app.php`). Jadwal di `routes/console.php` mengikuti zona aplikasi, bukan jam WITA di navbar.

| Perintah | Jadwal aplikasi | Padanan WITA untuk jadwal tetap |
| --- | --- | --- |
| `app:cek-peringatan-sulteng` | Setiap 10 menit | Setiap 10 menit |
| `app:refresh-palu-weather-cache` | Setiap jam | Setiap jam |
| `app:tarik-observasi-aviation` | Setiap 10 menit | Setiap 10 menit |
| `app:tarik-cuaca-sulteng` | 01.00 UTC setiap hari | 09.00 WITA |
| `app:backup-database` | 02.00 UTC setiap hari | 10.00 WITA |
| `app:cleanup-unused-files` | Minggu 03.00 UTC | Minggu 11.00 WITA |

Periksa jadwal dengan `php artisan schedule:list --no-interaction`. Jadwal memakai `withoutOverlapping`; menjalankan command secara manual tidak otomatis memperoleh seluruh perlindungan scheduler.

Di server, tetapkan satu pemicu scheduler: cron Linux setiap menit atau Windows Task Scheduler yang menjalankan PHP absolut dengan argumen `artisan schedule:run --no-interaction` dan working directory proyek. Atur agar berjalan tanpa login pengguna dan simpan log hasil. Contoh cron Linux berikut harus disesuaikan path dan pengguna server:

```cron
* * * * * cd /path/aplikasi && /path/php artisan schedule:run --no-interaction >> /path/log/scheduler.log 2>&1
```

Pastikan pemilik proses dapat mengakses database, storage, dan executable backup. Setelah server restart, periksa scheduler benar-benar berjalan. Jangan mengaktifkan dua runner bersamaan tanpa kebutuhan.

## 8. Deployment dan pembaruan

### Persiapan produksi

Web server harus menunjuk document root ke **`public`**, bukan root repository. Sediakan HTTPS, `.env` produksi, akses tulis terbatas untuk `storage` dan `bootstrap/cache`, akses database, serta koneksi ke sumber integrasi. Hanya gambar publik yang diekspos; `.env`, backup, dan JSON service account tidak boleh dapat diunduh publik.

Gunakan dependency terkunci; `composer install --no-dev --optimize-autoloader` untuk runtime produksi. Build frontend memerlukan devDependencies npm, sehingga jalankan `npm ci` lalu `npm run build` pada mesin build/server build yang sesuai, kemudian sertakan `public/build`. Jangan menjalankan Vite development server sebagai layanan produksi. Pastikan file `public/hot` dari pengembangan tidak terbawa release produksi.

Pada instalasi produksi baru saja, siapkan database kosong, generate APP_KEY, migrate, storage link, dan akun admin seperti panduan lokal dengan konfigurasi produksi. Jangan generate ulang APP_KEY untuk aplikasi yang sudah menyimpan data; pertahankan kunci pada pembaruan dan pemulihan.

### SOP pembaruan

1. Tentukan commit/tag target, baca perubahan migration dan konfigurasi, lalu uji di staging. Catat commit lama dengan `git rev-parse HEAD`.
2. Buat backup database, file, konfigurasi, dan integrasi eksternal yang diperlukan. Verifikasi backup berhasil sebelum lanjut.
3. Pastikan `git status --short` bersih. Jika ada perubahan lokal, tinjau dan simpan dengan benar; jangan menimpanya otomatis.
4. Dalam jendela pemeliharaan, jalankan `php artisan down --no-interaction` bila diperlukan. Pause scheduler/worker melalui pengelola proses server agar tidak menulis selama perpindahan database/release.
5. Ambil release yang disetujui. Untuk deployment berbasis branch yang sudah benar: `git pull --ff-only`. Jika gagal karena divergensi, hentikan pembaruan dan tinjau, jangan memaksa reset.
6. Pasang dependency, build, dan migrasi:

   ```sh
   composer install --no-dev --optimize-autoloader
   npm ci
   npm run build
   php artisan migrate --force --no-interaction
   php artisan config:cache --no-interaction
   php artisan view:cache --no-interaction
   ```

7. Periksa storage link pada release baru. Restart worker/proses PHP sesuai layanan server; `php artisan queue:restart --no-interaction` relevan bila memakai worker antrean yang berjalan terus.
8. Jalankan `php artisan up --no-interaction`, aktifkan kembali scheduler/worker, lalu cek beranda, login, publikasi, unggahan, waktu data cuaca, dan permohonan. Periksa log setelahnya.
9. Catat waktu, operator, commit baru, hasil pemeriksaan, dan lokasi backup.

Jangan menjalankan `migrate:fresh`, `db:wipe`, atau seeder dummy sebagai langkah pembaruan. `git pull` tidak menginstal dependency, menjalankan migration, membangun aset, atau menarik data cuaca secara otomatis.

### Kembali ke versi sebelumnya

Jika pemeriksaan gagal, hentikan penulisan baru dan simpan log. Aktifkan release lama yang sudah disiapkan beserta dependency/aset yang cocok. Perubahan database harus dinilai terpisah: gunakan database saat ini hanya jika kompatibel; jika tidak, pulihkan backup yang sesuai melalui prosedur berikut. Jangan menjalankan rollback migration secara membabi buta karena dapat menghapus data. Catat potensi kehilangan transaksi setelah waktu backup dan minta keputusan penanggung jawab sebelum memulihkan produksi.

## 9. Backup dan pemulihan

Perintah tersedia: `php artisan app:backup-database --keep=7 --no-interaction`. Default mempertahankan **7 file terbaru**, bukan jaminan tujuh hari. Dengan disk lokal default, hasil berada di `storage/app/private/backups`; MySQL/MariaDB menghasilkan `.sql`, SQLite berupa salinan `.sqlite`. Perintah tidak mencadangkan unggahan, `.env`, Google Sheet, atau konfigurasi server.

**Catatan implementasi:** `BackupDatabase` membaca `backup.database_dump_binary`, sementara variabel `DATABASE_DUMP_BINARY` diletakkan di `services.backup.database_dump_binary`. Karena path konfigurasi berbeda, jangan menganggap variabel itu sudah efektif. Pada kode saat ini, pastikan `mysqldump` ditemukan di PATH pengguna scheduler; perbaikan pemetaan merupakan pekerjaan terpisah.

Cadangkan sebagai satu paket bertanggal: dump database, `storage/app/public`, dokumen relevan di `storage/app/private`, `.env` dan APP_KEY melalui penyimpanan rahasia, JSON service account, konfigurasi server/scheduler, serta commit release. Ekspor/backup Google Sheet dan pengaturan Form melalui akun instansi. Salin backup ke lokasi terpisah dari server dengan akses terbatas. Catat retensi dan target kehilangan data/waktu pulih: **[DIISI BMKG]**.

### Uji pemulihan di lingkungan terisolasi

1. Pilih paket backup lengkap dan catat waktu serta ukuran/checksum. Jangan berlatih dengan menimpa produksi.
2. Siapkan database kosong dengan nama berbeda dan release kode yang sesuai. Nonaktifkan scheduler, pengiriman pesan, serta akses tulis integrasi produksi pada lingkungan pemulihan.
3. Untuk MySQL/MariaDB, gunakan klien database yang disetujui. Contoh masuk interaktif: `mysql --host=HOST_UJI --user=USER_UJI --password NAMA_DATABASE_UJI`, kemudian `SOURCE /path/backup.sql;`. Ganti placeholder; password diminta interaktif, jangan tulis pada command history.
4. Untuk SQLite, hentikan proses aplikasi terlebih dahulu dan pulihkan salinan database ke path uji sesuai `.env`. Backup SQLite berbasis copy perlu dibuat saat tidak ada penulisan untuk konsistensi.
5. Pulihkan file unggahan dan konfigurasi yang cocok, termasuk APP_KEY asli. Periksa disk dan permission; buat storage link pada lingkungan uji.
6. Jalankan `php artisan config:clear --no-interaction`, arahkan `.env` hanya ke database uji, lalu periksa halaman dan data. Jangan langsung migrate ke versi baru sebelum memastikan restore pada versi backup berhasil.
7. Verifikasi login, jumlah/contoh publikasi, gambar, profil, struktur organisasi, dan unduhan dokumen internal. Catat hasil serta durasi.
8. Untuk insiden produksi, lakukan langkah serupa dalam jendela pemeliharaan yang disetujui. Sesudah validasi, arahkan layanan dan aktifkan scheduler/worker; dokumentasikan transaksi yang perlu direkonsiliasi.

## 10. Pemeliharaan dan troubleshooting

Harian: cek waktu data cuaca, log kegagalan, permohonan masuk, dan keberhasilan backup. Mingguan: cek kapasitas disk, scheduler, gambar rusak, serta salinan backup terpisah. Berkala sesuai kebijakan instansi: uji restore, tinjau akun/akses Google, periksa masa berlaku domain/HTTPS, dan uji dependency sebelum pembaruan.

| Gejala | Pemeriksaan dan tindakan |
| --- | --- |
| Tampilan belum berubah setelah pull | Pastikan branch/commit dan folder document root benar; jalankan build. Jika memakai Vite, pastikan proses memakai folder proyek yang benar; periksa `public/hot`. Muat ulang browser setelah aset benar. |
| Hero masih menampilkan artikel lama | Periksa status dan waktu terbit; cache memori berlaku 5 menit dan diperbarui saat hero dimuat kembali. Reload penuh untuk pengecekan segera. |
| Prakiraan tidak baru | Periksa waktu komputer/server, jadwal, koneksi, dan timestamp sumber. Jalankan `app:refresh-palu-weather-cache` untuk cache peta; bukan hanya pull kode. |
| Observasi bandara tidak baru | Periksa `app:tarik-observasi-aviation`, respons sumber, dan log. Token produk aviation resmi tidak sama dengan mekanisme scraper observasi. |
| Gambar tidak terlihat | Periksa file asli, disk publik, APP_URL, storage link, permission, dan request 404. |
| Upload ditolak | Cek format/ukuran berdasarkan panduan admin serta batas `upload_max_filesize`, `post_max_size`, dan web server. |
| Admin 401/403 | Login ulang; teknisi periksa flag admin dan token. Jangan menghilangkan middleware untuk mengatasinya. |
| API 429 | Batas frekuensi tercapai; tunggu dan periksa pemanggilan berulang. |
| Sheet tidak ditemukan/akses ditolak | Cek spreadsheet ID, GID, file kredensial, sharing service account, dan proteksi kolom. Jangan membagikan Sheet menjadi publik. |
| Konflik update Sheet | Muat ulang baris dan tinjau perubahan petugas lain sebelum menyimpan. |
| HTTP 500/halaman kosong | Periksa log Laravel, log web server, console dan Network browser; cocokkan timestamp kejadian. Jangan aktifkan debug publik di produksi. |
| Manifest Vite tidak ditemukan | Jalankan build dan pastikan `public/build/manifest.json` beserta asetnya ada di release aktif. |
| Backup gagal | Periksa PATH `mysqldump`, hak akses DB/storage, ruang disk, dan exit code. Baca catatan pemetaan konfigurasi backup. |

Log default berada di `storage/logs/laravel.log`, tetapi lokasi/rotasi mengikuti `config/logging.php` dan `.env`. Hindari membagikan log mentah yang memuat data pribadi. Catat waktu WITA dan UTC, halaman, langkah reproduksi, pesan error, serta commit saat melaporkan insiden.

Pembersihan terjadwal hanya memeriksa file lama tidak terpakai pada folder `berkas_data_bmkg`, `balasan_permohonan`, dan `berita_thumbnails`; ambang default 30 hari. Ini tindakan penghapusan, tidak memiliki dry-run pada command saat ini, dan bukan pembersihan seluruh gambar editor/sampul baru. Jangan menurunkan ambang tanpa memeriksa backup dan referensi file.

## 11. Keterbatasan yang diketahui

- Server produksi, konfigurasi HTTPS, tugas scheduler OS, dan keberhasilan restore belum divalidasi dalam penyusunan dokumen ini.
- Belum ada UI reset password/pengelolaan akun; pemulihan akses perlu teknisi.
- Tombol Keluar pada `AdminPage.jsx` membersihkan token browser, tetapi tidak memanggil endpoint logout backend. Jangan menyatakan tombol tersebut mencabut seluruh token server; endpoint `POST /api/admin/logout` tersedia untuk token aktif.
- Profil dan struktur organisasi tersedia; menu Peringatan Dini disembunyikan. Adanya route backend tidak berarti ada panel operasional lengkap.
- Integrasi eksternal dapat gagal atau berubah format. Data fallback dan dummy perlu dibedakan dari data operasional sebelum digunakan publik.
- Pemilihan binary backup dan cakupan cleanup memiliki batas seperti dijelaskan di atas. Backup perlu diuji, bukan hanya melihat keberadaan file.
- Screenshot pelatihan, identitas penanggung jawab, alamat server, dan rincian pemulihan produksi perlu dilengkapi saat serah terima.

## 12. Checklist penerimaan

Lakukan pada staging dengan data contoh. Catat tanggal, pelaksana, hasil, dan bukti untuk setiap poin; tanda centang baru diberikan setelah diuji.

- [ ] Teknisi dapat memasang aplikasi dari repository dan lockfile tanpa arahan lisan pembuat.
- [ ] Admin dapat login, membuat draft, menerbitkan, mengedit, dan menarik publikasi.
- [ ] Gambar publikasi tampil; hero memakai publikasi terbaru dan berpindah tiap 8 detik.
- [ ] Profil dan struktur organisasi dapat diperbarui dan hasil publik sesuai.
- [ ] Mode PTSP yang disepakati bekerja; perubahan status dan hak akses Sheet sudah diuji.
- [ ] Kritik/masukan dapat dibaca dan petugas memahami bahwa draft pesan belum terkirim.
- [ ] Sumber serta waktu prakiraan/observasi dapat dijelaskan oleh teknisi.
- [ ] Scheduler tetap berjalan setelah reboot; backup benar-benar berhasil.
- [ ] Backup lengkap dapat dipulihkan di lingkungan uji, termasuk unggahan dan APP_KEY.
- [ ] Tampilan desktop/mobile, menu Cuaca, dan tautan layanan diperiksa.
- [ ] Data demo sudah ditinjau dan dihapus/ditarik sebelum publikasi resmi.
- [ ] Kepemilikan repository, server, domain, Form/Sheet, dan kredensial sudah dialihkan ke instansi.
- [ ] Akses magang yang tidak diperlukan lagi ditinjau dan dicabut sesuai kebijakan BMKG.
- [ ] Masalah tersisa dicatat dengan penanggung jawab dan prioritas.

Pengujian kode dilakukan pada lingkungan uji terpisah: `php artisan test --compact`, `npm run test:ptsp`, dan `npm run build`. Baca `phpunit.xml` sebelum menjalankan tes agar tidak menggunakan database produksi. Tes kode tidak menggantikan uji konektivitas sumber dan serah terima manusia.

| Pengesahan | Isian |
| --- | --- |
| Versi/commit yang diterima | [DIISI] |
| Tanggal pelatihan dan uji restore | [DIISI] |
| Diserahkan oleh | [DIISI: nama/jabatan] |
| Diterima oleh | [DIISI: nama/jabatan] |
| Temuan yang masih terbuka | [DIISI atau referensi issue internal] |
| Lokasi bukti dan lampiran screenshot | [DIISI; akses internal] |

Setiap perubahan fitur, sumber data, jadwal, atau prosedur deployment harus disertai pembaruan dokumentasi. README menjadi pintu masuk; dokumen ini menjadi panduan operasional serah terima.
