# WebBMKG

Portal informasi **Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu**
(BMKG Palu). Aplikasi ini menyajikan informasi cuaca dan layanan publik
BMKG untuk wilayah Sulawesi Tengah, serta menyediakan panel admin untuk
mengelola konten dan permohonan data.

## Dokumentasi serah terima

Mulai dari **[Dokumentasi Serah Terima WebBMKG](DOKUMENTASI-SERAH-TERIMA.md)**
untuk panduan admin, instalasi, konfigurasi integrasi, sumber data, deployment,
backup/pemulihan, troubleshooting, dan checklist penerimaan teknisi.
Dokumentasi diperiksa pada **12 November 2026** terhadap kode `b172d50`.
Identitas penanggung jawab dan konfigurasi server produksi ditandai untuk
dilengkapi saat serah terima; password dan token diserahkan secara terpisah.

## Ringkasan fungsi

Fitur utama aplikasi:

- Beranda yang menggabungkan peringatan dini, berita terbaru, dan prakiraan
  cuaca hari ini.
- Hero maksimal empat publikasi terbaru, autoplay 8 detik, transisi halus,
  zoom-out gambar, dan cache frontend 5 menit untuk kunjungan kembali.
- Dropdown Cuaca dengan hover di desktop/tap di mobile serta kartu layanan
  penerbangan dan maritim.
- Prakiraan cuaca per wilayah/kelurahan di Kota Palu.
- Informasi cuaca penerbangan, termasuk laporan METAR, SPECI, dan TAF dari
  Aviation API BMKG.
- Informasi cuaca maritim, klasifikasi tinggi gelombang, dan risiko
  keselamatan pelayaran.
- Citra satelit dan informasi titik panas/karhutla.
- Berita, profil stasiun, dan konten informasi publik.
- Layanan PTSP untuk permohonan data BMKG secara daring, termasuk unggah
  dokumen, nomor tiket, status permohonan, dan balasan admin.
- Kritik, saran, dan pertanyaan dari masyarakat.
- Panel admin untuk mengelola publikasi, kotak masuk permohonan PTSP, dan
  Kritik & Masukan.

## Status modul admin

Sidebar admin pada versi yang diperiksa menyediakan:

- **Publikasi** untuk mengelola berita.
- **Kotak Masuk Permohonan**, dengan sumber Google Sheet yang perlu dikonfigurasi.
- **Permohonan PTSP** saat mode internal, dengan data dari database. Menu ini
  disembunyikan dari sidebar ketika mode `gform`.
- **Kritik & Masukan** dengan sumber data Google Sheet saat
  `VITE_KRITIK_MODE=gform`.
- **Profil Stasiun** untuk identitas, kontak, dan konten profil publik.
- **Struktur Organisasi** untuk data pegawai, kategori, susunan, dan foto.

Modul **Peringatan Dini** masih dipertahankan di kode, tetapi sementara
disembunyikan dari sidebar admin. Data lama Kritik & Masukan dari database tidak
ditampilkan pada panel baru; data tersebut tidak dihapus.

## Navigasi halaman publik

| Menu | Komponen utama | Isi |
| --- | --- | --- |
| Beranda | `HeroPublicationSlider`, `HeroWeather`, `HomeServiceHighlights` | Publikasi terbaru, ringkasan cuaca, peringatan, dan akses layanan |
| Prakiraan | `PrakiraanCuacaSection` | Peta lokasi, detail lokasi, timeline 24 jam, dan rincian per jam hingga 3 hari |
| Penerbangan | `CuacaPenerbanganSection` | Peta stasiun, status operasional, METAR/SPECI/TAF, dan citra penerbangan |
| Maritim | `CuacaMaritimSection` | Peta perairan/pelabuhan Sulawesi Tengah dan prakiraan maritim |
| Publikasi | `BeritaSection`, `BeritaDetail` | Daftar dan detail berita, kegiatan, edukasi |
| Cuaca: satelit/karhutla | `CitraSatelitSection`, `PeringatanKarhutlaSection` | Citra satelit/radar dan informasi karhutla |
| Layanan | `LayananPtspSection` | Permohonan data, kritik, masukan, dan status layanan |
| Profil | `ProfilSection` | Informasi stasiun dan kontak publik |

### Perilaku responsive

- Container memakai `px-4` pada ponsel, `md:px-6` pada tablet, dan `lg:px-10`
  pada desktop.
- Pada lebar di bawah `1024px`, peta menjadi area utama; daftar lokasi/stasiun
  dibuka sebagai drawer dan detail tampil di bawah peta.
- Timeline prakiraan cuaca mobile hanya menampilkan 24 jam dan berada di bawah
  peta; rincian kartu per jam tetap tersedia sampai 3 hari.
- Timeline prakiraan dan kartu forecast maritim dapat digulir horizontal dengan
  scroll-snap.
- Peta mobile memakai gesture dua jari, tombol fullscreen pada peta cuaca, dan
  marker adaptif/cluster ringan pada zoom rendah agar label tidak bertumpuk.
- Tombol penting dan kontrol peta menggunakan area sentuh minimal 44px.
- Tab/filter panjang dapat digulir horizontal dan input mobile memakai font
  minimal 16px.
- Layout memakai `dvh` serta `env(safe-area-inset-bottom)` untuk perangkat
  dengan area aman layar.
- Pada desktop (`>=1024px`), struktur overlay dan gaya desktop tetap dipakai.

## Teknologi dan arsitektur

| Bagian | Teknologi |
| --- | --- |
| Backend/API | Laravel 12, PHP 8.3 |
| Database | MySQL (dapat dikonfigurasi melalui `.env`) |
| Autentikasi admin | Laravel Sanctum dengan token abilities |
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| HTTP client | Laravel HTTP Client dan Guzzle |
| Pengujian | Pest 4 |
| Penyimpanan file | Disk `public` untuk gambar; `local` privat untuk dokumen PTSP dan backup |
| Antrian/cache | Database secara default |

Arsitektur aplikasinya adalah **single-page application (SPA)**:

1. Laravel menyajikan view `resources/views/app.blade.php` sebagai shell
   aplikasi.
2. React melakukan render halaman publik atau admin berdasarkan URL dan state
   aplikasi.
3. React mengambil data melalui endpoint `/api/...`.
4. Controller menerima request, melakukan validasi, lalu mendelegasikan
   logika bisnis ke service.
5. Service membaca/menulis model Eloquent atau mengambil data dari integrasi
   eksternal.
6. Resource Laravel membentuk format JSON yang dikonsumsi React.

Struktur direktori penting:

```text
app/
  Http/Controllers/   Controller API publik dan admin
  Http/Requests/      Validasi request
  Http/Resources/     Transformasi response JSON
  Models/             Model Eloquent
  Services/           Logika bisnis dan integrasi eksternal
  Console/Commands/   Perintah sinkronisasi dan pemeliharaan
database/
  migrations/         Struktur tabel
  seeders/            Data awal/dummy
resources/
  js/                 Aplikasi React dan komponen UI
  views/app.blade.php Shell HTML untuk SPA
routes/
  api.php             Endpoint API
  web.php             Entry point SPA publik dan admin
  console.php         Perintah terjadwal
```

## Alur kerja aplikasi

### 1. Pengguna membuka portal publik

Semua rute web publik diarahkan ke view SPA melalui `routes/web.php`.
React membaca state navigasi dan menampilkan bagian seperti beranda, cuaca,
penerbangan, maritim, satelit, karhutla, PTSP, berita, atau profil.

Saat beranda dimuat, React memanggil `GET /api/beranda`. Backend
`BerandaService` menggabungkan:

- satu peringatan dini yang aktif;
- tiga berita terbit terbaru;
- prakiraan cuaca untuk hari berjalan.

Response dikembalikan sebagai JSON melalui Resource Laravel, lalu dirender
oleh komponen React. Pada kondisi endpoint/database belum siap, service
frontend memiliki data fallback untuk menjaga tampilan tetap informatif.

### 2. Sinkronisasi data cuaca

Data cuaca diperoleh melalui beberapa mekanisme:

- `app:tarik-cuaca-sulteng` mengambil XML Open Data BMKG, mengubah kode cuaca
  menjadi teks, menyesuaikan waktu ke WITA, lalu menyimpan prakiraan ke tabel
  `prakiraan_cuacas`.
- `app:refresh-palu-weather-cache` mengambil daftar wilayah Kota Palu dari
  `wilayah.id`, mengambil prakiraan BMKG untuk setiap kode wilayah, lalu
  menyimpannya di cache.
- Endpoint publik prakiraan menggunakan cache wilayah agar frontend tidak
  perlu mengambil data BMKG satu per satu pada setiap permintaan.
- Data cuaca penerbangan terbaru dibaca dari database. Untuk laporan resmi,
  backend menjadi proxy ke Aviation API BMKG dan meneruskan data METAR, SPECI,
  serta TAF berdasarkan kode ICAO.
- Cuaca maritim mencoba mengambil indeks wilayah dan pelabuhan Sulawesi Tengah
  dari `https://maritim.bmkg.go.id/marine2026-data`, kemudian mengambil
  `forecast_day1` sampai `forecast_day4` untuk setiap lokasi. Jika API resmi
  tidak tersedia, frontend menggunakan endpoint lokal `/api/cuaca-maritim`,
  lalu fallback data agar halaman tetap dapat dirender.
- Kategori gelombang dan risiko pelayaran dihitung oleh service berdasarkan
  tinggi gelombang dan kecepatan angin.

### 3. Integrasi eksternal

| Integrasi | Kegunaan | Konfigurasi/kode |
| --- | --- | --- |
| BMKG Digital Forecast XML | Forecast wilayah Sulawesi Tengah | `BMKG_WEATHER_FORECAST_URL`, `TarikCuacaSulteng` |
| BMKG Aviation API | METAR/SPECI/TAF berdasarkan ICAO | `BMKG_AVIATION_URL`, `BMKG_AVIATION_API_TOKEN` |
| BMKG Aviation Observation | Observasi terbaru Palu | `BMKG_AVIATION_OBSERVATION_URL`, `TarikObservasiAviation` |
| BMKG Marine API | Daftar perairan/pelabuhan dan forecast | `fetchOfficialMarineWeather` di `resources/js/services/api.js` |
| BMKG Inderaja | Citra satelit dan radar | `AviationImageryController`, `CitraSatelitService` |
| BMKG RSS/CAP | Peringatan dini Sulawesi Tengah | `CekPeringatanSulteng` |

Token Aviation disimpan di `.env` dan tidak ditulis langsung di frontend.

### 4. Peringatan dini otomatis

`app:cek-peringatan-sulteng` menjalankan alur berikut:

1. Mengambil RSS peringatan dini BMKG.
2. Mencari peringatan yang berkaitan dengan Sulawesi Tengah.
3. Mengambil detail CAP XML dari host BMKG yang diizinkan.
4. Memetakan severity CAP ke level `Waspada`, `Siaga`, atau `Awas`.
5. Menyimpan atau memperbarui peringatan pada tabel `peringatan_dinis`.
6. Mengaktifkan ticker di website jika peringatan ditemukan.
7. Menonaktifkan ticker jika tidak ada peringatan untuk Sulawesi Tengah.

Status setiap sinkronisasi dicatat oleh `IntegrationStatusService` agar dapat
ditampilkan pada pemeriksaan kesehatan sistem.

### 5. Pengajuan layanan data BMKG

Alur PTSP bergantung pada `VITE_PTSP_MODE`:

- `internal`: formulir aplikasi menyimpan data ke database.
- `gform`: pengguna diarahkan ke Form Google sesuai kartu layanan. Jawaban
  masuk ke Google Sheet dan dibaca oleh kotak masuk admin.

Pada mode `internal`, alurnya adalah:

1. Pengguna mengisi formulir dan mengunggah dokumen persyaratan.
2. Backend memvalidasi request dan menyimpan file pada disk `local`.
3. Sistem membuat nomor formulir dan kode tiket unik dengan format
   `DATA-BMKG-XXXXXXXX`.
4. Permohonan disimpan dengan status awal `menunggu`.
5. Kategori pemohon selain umum dapat memperoleh tarif gratis sesuai aturan
   aplikasi.
6. Admin mengubah status secara berurutan:
   `menunggu -> diproses -> selesai`.
7. Admin dapat mengunggah file balasan.
8. Admin yang berwenang dapat mengunduh dokumen asli dan balasan melalui
   endpoint admin. Jangan menganggap tersedia tautan unduh publik.

Pada mode `gform`, admin mencari permohonan berdasarkan kunci stabil dari
`Timestamp + Email`, bukan nomor baris tampilan. Admin dapat mengubah hanya
kolom `Status`, `Catatan`, `Kode Billing`, `Tanggal Billing`, `Diubah Oleh`,
dan `Diubah Pada`. Perubahan menggunakan token versi agar data yang berubah
sejak tampilan dimuat tidak tertimpa.

Endpoint pengiriman permohonan dan kritik/masukan diberi rate limit
`databmkg-submit`.

### 6. Kritik & Masukan

Jika `VITE_KRITIK_MODE=gform`, formulir publik menggunakan
`VITE_KRITIK_FORM_URL` dan jawaban dibaca dari spreadsheet yang ditunjuk oleh
`VITE_KRITIK_SHEET_TAB`. Spreadsheet Kritik boleh berbeda dari spreadsheet
PTSP. ID spreadsheet diambil otomatis dari URL tersebut; variabel opsional
`GOOGLE_KRITIK_SHEET_ID` dapat digunakan untuk menetapkan ID secara eksplisit.

Panel admin menampilkan data Google Sheet secara read-only. Setiap baris
memiliki tombol **Tanggapi** untuk melihat isi masukan, menyalin pesan, dan
membuka draft Gmail jika pengisi memberikan email. Jika email kosong, panel
menjelaskan bahwa balasan langsung tidak tersedia.

Label usia data memakai tanggal kalender WITA: `Hari ini`, `Kemarin`, atau
`N hari lalu`, bukan selisih 24 jam.

### 7. Alur admin

1. Admin login melalui `POST /api/admin/login`.
2. Backend memeriksa email, password, dan flag `is_admin`.
3. Sanctum menerbitkan token dengan ability `admin`.
4. Request berikutnya menyertakan token dan melewati middleware:
   `auth:sanctum`, `AdminOnly`, dan pencatatan aktivitas admin.
5. Admin mengelola konten dan data operasional melalui endpoint `/api/admin/*`.
6. Endpoint logout backend mencabut token aktif. Tombol **Keluar** pada
   `AdminPage` saat ini hanya membersihkan sesi browser dan belum memanggil
   endpoint tersebut; lihat catatan batasan pada dokumentasi serah terima.

Pada mode Google Sheet, menu **Kotak Masuk Permohonan** dan **Kritik & Masukan**
tetap hanya dapat dibuka setelah login admin. Link Google Sheet tidak
ditampilkan pada halaman publik sebagai link spreadsheet.

Login admin dibatasi oleh rate limit `admin-login`. Upload gambar editor
dibatasi oleh rate limit `admin-upload`.

## Endpoint utama

Semua endpoint berikut menggunakan prefix `/api`.

### Publik

| Method | Endpoint | Kegunaan |
| --- | --- | --- |
| GET | `/beranda` | Data agregat halaman utama |
| GET | `/berita` | Daftar berita |
| GET | `/berita/{slug}` | Detail berita |
| GET | `/profil` | Profil stasiun |
| GET | `/prakiraan-cuaca-map` | Prakiraan untuk peta |
| GET | `/prakiraan-cuaca-regions` | Daftar wilayah cache |
| GET | `/cuaca-penerbangan` | Pengamatan penerbangan terbaru |
| GET | `/cuaca-penerbangan/official?icao=WAML` | METAR/SPECI/TAF resmi |
| GET | `/cuaca-maritim` | Data maritim aktif |
| GET | `/citra-satelit` | Citra satelit terbaru |
| GET | `/karhutla` | Informasi karhutla |
| GET | `/layanan` | Daftar layanan data |
| POST | `/layanan/kirim` | Mengirim permohonan data |
| POST | `/kritik-masukan` | Mengirim kritik, saran, atau pertanyaan |

### Admin

Endpoint admin berada di bawah `/api/admin` dan memerlukan token Sanctum
berability `admin`, kecuali endpoint login.

| Method | Endpoint | Kegunaan |
| --- | --- | --- |
| POST | `/admin/login` | Login admin |
| POST | `/admin/logout` | Logout |
| GET | `/admin/me` | Data admin aktif |
| GET | `/admin/dashboard` | Ringkasan dashboard |
| GET/POST/PUT/DELETE | `/admin/berita` | CRUD berita |
| GET/POST | `/admin/peringatan-dini` | Melihat/memperbarui peringatan |
| GET/PATCH/POST | `/admin/layanan` | Proses permohonan dan balasan |
| GET/POST/PUT/DELETE | `/admin/layanan-kategori` | CRUD kategori layanan |
| GET | `/admin/gform/config` | Konfigurasi tab dan link kotak masuk Google Form |
| GET | `/admin/gform/inbox` | Daftar permohonan dari Google Sheet PTSP |
| GET | `/admin/gform/{layanan}/{row_key}` | Detail permohonan berdasarkan kunci stabil |
| PATCH | `/admin/gform/{layanan}/{row_key}` | Memperbarui kolom Sheet yang diizinkan |
| GET | `/admin/gform/export.csv` | Ekspor data permohonan PTSP |
| GET | `/admin/kritik-masukan/sheet` | Data Kritik & Masukan dari spreadsheet |
| GET/PATCH | `/admin/kritik-masukan` | Endpoint database lama untuk kompatibilitas |
| GET | `/admin/system/health` | Status integrasi dan sistem |
| PATCH | `/admin/profil` | Memperbarui profil stasiun |
| GET/POST | `/admin/struktur-organisasi` | Daftar dan tambah simpul |
| PUT/DELETE | `/admin/struktur-organisasi/{id}` | Ubah/hapus simpul |
| PATCH | `/admin/struktur-organisasi/reorder` | Perubahan urutan |

Alias endpoint lama `/layanan-data-bmkg` tetap tersedia untuk kompatibilitas
client yang belum diperbarui.

## Konfigurasi dan instalasi lokal

Prasyarat:

- PHP 8.3 atau kompatibel dengan constraint proyek;
- Composer;
- Node.js dan npm;
- MySQL atau database lain yang didukung Laravel.

Langkah awal pada instalasi baru:

```bash
composer install
composer check-platform-reqs
npm ci
```

Pastikan `php -v` menunjukkan PHP 8.3 sebelum menjalankan Composer. Pada
Laragon, pilih folder PHP 8.3 melalui menu **PHP > Version**, lalu restart
Apache dan terminal. PHP 8.3 harus memuat ekstensi `pdo_mysql`; pengujian juga
memerlukan `pdo_sqlite`.

Salin `.env.example` menjadi `.env` hanya bila belum ada (`Copy-Item` pada
PowerShell atau `cp` pada Linux). Buat database kosong dan atur koneksi
**sebelum** menjalankan migration, terutama:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=webbmkg
DB_USERNAME=root
DB_PASSWORD=
```

Kemudian jalankan:

```bash
php artisan key:generate --no-interaction
php artisan migrate --no-interaction
php artisan storage:link --no-interaction
npm run build
```

Verifikasi setelah instalasi:

```bash
php artisan about --no-interaction
php artisan test --compact
npm run test:ptsp
```

Buat admin dengan `php artisan app:buat-admin` secara interaktif, kemudian
buka path `/admin/login` pada domain aplikasi. Jangan generate ulang APP_KEY
pada instalasi lama. Jangan menjalankan `DatabaseSeeder` di produksi karena
memanggil akun uji dan data dummy. Untuk demo lokal hero, tersedia
`php artisan db:seed --class=HeroPublicationSeeder --no-interaction`.

Untuk integrasi penerbangan, isi token resmi:

```dotenv
BMKG_AVIATION_API_TOKEN=
```

URL integrasi BMKG lainnya dapat ditimpa melalui konfigurasi layanan pada
`.env` bila diperlukan. Jangan memasukkan token, password, atau kredensial
lain ke repository.

Menjalankan aplikasi saat pengembangan:

```bash
composer run dev
```

Perintah tersebut menjalankan server Laravel, worker queue, dan Vite secara
bersamaan, tetapi tidak menjalankan scheduler. Untuk jadwal lokal, gunakan
terminal terpisah dengan `php artisan schedule:work --no-interaction`.
Alternatifnya, jalankan proses pengembangan secara terpisah:

```bash
php artisan serve
npm run dev
php artisan queue:listen --tries=1
```

Jika PowerShell memblokir `npm.ps1`, gunakan `npm.cmd run dev` atau
`npm.cmd run build`. Server Laragon harus menunjuk ke folder `public`.

## Penjadwalan dan operasional

Penjadwalan didefinisikan pada `routes/console.php`:

**Jam jadwal berikut adalah UTC**, mengikuti `config/app.php`, bukan jam
WITA yang terlihat di navbar. Pukul 01.00/02.00/03.00 UTC sama dengan
09.00/10.00/11.00 WITA. Periksa melalui `php artisan schedule:list`.

| Perintah | Jadwal |
| --- | --- |
| `app:cek-peringatan-sulteng` | Setiap 10 menit |
| `app:tarik-cuaca-sulteng` | Setiap hari pukul 01:00 |
| `app:refresh-palu-weather-cache` | Setiap jam |
| `app:tarik-observasi-aviation` | Setiap 10 menit |
| `app:backup-database` | Setiap hari pukul 02:00 |
| `app:cleanup-unused-files` | Mingguan, Minggu pukul 03:00 |

Di lingkungan produksi, Laravel Scheduler harus dipicu oleh cron/task
runner secara berkala. Perintah sinkronisasi juga dapat dijalankan manual:

```bash
php artisan app:cek-peringatan-sulteng
php artisan app:tarik-cuaca-sulteng
php artisan app:refresh-palu-weather-cache
php artisan app:tarik-observasi-aviation
```

Semua proses sinkronisasi memakai `withoutOverlapping` pada scheduler untuk
mencegah dua proses yang sama berjalan bersamaan lewat scheduler. Command
yang dipanggil manual tidak otomatis mendapatkan perlindungan ini.

Backup database tidak mencakup gambar, dokumen unggahan, `.env`, atau Google
Sheet. Ikuti [prosedur backup dan pemulihan](DOKUMENTASI-SERAH-TERIMA.md#9-backup-dan-pemulihan),
termasuk catatan pemetaan konfigurasi binary `mysqldump` yang belum sesuai.
Prosedur pembaruan dan rollback tersedia pada
[panduan deployment](DOKUMENTASI-SERAH-TERIMA.md#8-deployment-dan-pembaruan).

Perintah utilitas lain:

```bash
php artisan app:buat-admin       # meminta email dan password secara interaktif
php artisan app:tes-google-sheet  # membaca judul tab dan sampel data secara read-only
```

## Pengujian

Jalankan pengujian dengan:

```bash
php artisan test --compact
```

Untuk perubahan tertentu, gunakan file atau filter test yang paling sempit,
misalnya:

```bash
php artisan test --compact tests/Feature/KritikMasukanTest.php
```

Validasi frontend dan format PHP:

```bash
npm run build
vendor/bin/pint --dirty --format agent
```

Untuk pemeriksaan responsive, gunakan Chrome DevTools pada lebar `360`,
`390`, `412`, `768`, dan `1280` px. Pastikan tidak ada guliran horizontal,
drawer tidak menutup seluruh peta, kartu detail dapat ditutup, dan timeline
tetap dapat digulir.

## Catatan pengembangan

- Perubahan API sebaiknya mengikuti pola controller -> request/service ->
  resource agar format response tetap konsisten.
- Perubahan tabel harus dibuat sebagai migration dan tidak mengubah data
  produksi secara manual.
- Integrasi eksternal harus memiliki timeout, retry, dan pelaporan error yang
  jelas.
- Data dokumen PTSP disimpan pada filesystem privat; akses unduh dilakukan
  melalui endpoint backend yang memeriksa autentikasi admin.
- Setelah mengubah kode PHP, jalankan formatter Laravel Pint:

  ```bash
  vendor/bin/pint --dirty --format agent
  ```

## Troubleshooting

### Halaman putih saat `composer run dev`

Periksa terminal Vite terlebih dahulu. Warning tentang `esbuild`, `rolldown`,
atau `fontaine` tidak menghentikan proses build. Jika muncul error manifest,
jalankan:

```bash
npm run build
```

Kemudian pastikan server Laravel dan Vite berjalan pada proses terpisah atau
gunakan kembali `composer run dev`.

### Integrasi PTSP Google Form dan Google Sheet

Mode `VITE_PTSP_MODE=gform` memakai enam tab layanan yang berada dalam satu
spreadsheet. Backend tidak bergantung pada judul tab; setiap tab dicari dengan
GID dari variabel `GOOGLE_PTSP_GID_*`, kemudian judul aktualnya dipakai untuk
membaca data. Google Sheet menjadi sumber data dan status untuk kotak masuk
admin. Backend hanya boleh menulis enam kolom: `Status`, `Catatan`, `Kode
Billing`, `Tanggal Billing`, `Diubah Oleh`, dan `Diubah Pada`. Tidak ada tabel
database baru untuk alur ini.

Isi variabel berikut di `.env`:

- `GOOGLE_SHEETS_CREDENTIALS` dan `GOOGLE_PTSP_SHEET_ID` untuk service account
  dan spreadsheet.
- Enam `GOOGLE_PTSP_GID_*` untuk Data Akademik, Klimatologi, Cuaca Pelayaran,
  Cuaca Pelabuhan, Analisis Hujan, dan Jasa Konsultasi.
- Enam `VITE_PTSP_LINK_*` untuk link Form per kartu.
- Enam `VITE_PTSP_SHEET_TAB_*` untuk link langsung ke tab Sheet. Jika kosong
  atau tidak valid, panel admin membangun link dari ID spreadsheet dan GID.
- `VITE_KRITIK_MODE`, `VITE_KRITIK_FORM_URL`, dan
  `VITE_KRITIK_SHEET_TAB` untuk mengaktifkan formulir dan panel Kritik &
  Masukan.
- `GOOGLE_KRITIK_GID` untuk mencari tab Kritik berdasarkan GID. Jika
  `VITE_KRITIK_SHEET_TAB` menunjuk ke spreadsheet terpisah, ID-nya diambil
  otomatis dari URL. Isi `GOOGLE_KRITIK_SHEET_ID` bila ingin menetapkannya
  secara eksplisit.
- `GOOGLE_PTSP_LOG_TAB` untuk nama tab log perubahan, dengan default `Log
  Perubahan`. Tab log sebaiknya memiliki kolom `Waktu`, `Admin`, `Layanan`,
  `Kode Tiket`, `Dari`, `Ke`, dan `Catatan Singkat`.
- `ADMIN_SHOW_DIAGNOSTICS=true` hanya jika panel admin perlu menampilkan info
  teknis konfigurasi. Nilai default `false` menyembunyikan endpoint dan panel
  diagnostik.

Untuk menemukan GID, buka tab yang sesuai di Google Sheets dan salin angka
setelah `gid=` pada URL. Baris pertama setiap tab PTSP harus memiliki judul
kolom yang diperlukan. Bagikan spreadsheet PTSP sebagai **Editor** kepada
alamat service account dan jangan memproteksi kolom yang boleh diubah admin.
Spreadsheet Kritik cukup dibagikan minimal sebagai **Viewer** karena panelnya
read-only. Jika tab log belum tersedia, penyimpanan PTSP tetap berjalan tetapi
riwayat tidak akan ditulis. Command read-only dapat dijalankan dengan:

```bash
php artisan app:tes-google-sheet
```

### Test gagal dengan `could not find driver`

Test default memakai SQLite in-memory. Pastikan ekstensi `pdo_sqlite` aktif
di PHP CLI yang digunakan oleh Composer/Pest, atau sesuaikan konfigurasi test
ke driver database yang tersedia.

### Data eksternal tidak muncul

Gunakan tombol **Perbarui data**, cek koneksi ke endpoint BMKG, dan periksa
`storage/logs/laravel.log`. Untuk Aviation API, pastikan
`BMKG_AVIATION_API_TOKEN` sudah diisi. Cuaca maritim memiliki fallback ke
`/api/cuaca-maritim` ketika indeks API resmi tidak dapat diakses.

Jika Kritik & Masukan menampilkan pesan bahwa tab tidak ditemukan, periksa
`GOOGLE_KRITIK_GID` pada spreadsheet yang ditunjuk oleh
`VITE_KRITIK_SHEET_TAB`. Pastikan spreadsheet tersebut dibagikan kepada
service account. Setelah mengubah `.env`, jalankan `php artisan config:clear`
dan restart `npm run dev` atau jalankan `npm run build` agar variabel `VITE_*`
terbaca ulang.

### Hero atau tampilan belum berubah setelah pull

Pastikan branch, commit, dan folder yang dilayani server sudah benar. Pull
tidak otomatis membangun aset, menjalankan migration, atau menyinkronkan
cuaca. Jalankan build setelah perubahan frontend; periksa Vite dan file
`public/hot` bila masih menunjuk server development yang tidak aktif.

Hero menggunakan empat publikasi terbit terbaru berdasarkan `published_at`.
Cache memori frontend berlaku 5 menit; data lama tetap terlihat selama
pengambilan ulang ketika hero dimuat kembali. Ini bukan polling otomatis.
Reload penuh mengosongkan cache memori browser. Cache peta cuaca berbeda:
gunakan `app:refresh-palu-weather-cache` untuk memperbaruinya.
