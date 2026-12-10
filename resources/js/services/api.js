/**
 * API Service untuk Web BMKG Palu
 * Terhubung langsung ke API Laravel (/api/...) dengan fallback data realistis
 * untuk Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu, Sulawesi Tengah.
 */

const API_BASE = '/api';
const ADMIN_PREFIX = 'admin';

// --- MOCK FALLBACK DATA JIKA DATABASE MASIH KOSONG / OFFLINE ---
export const FALLBACK_PROFIL = {
    nama_stasiun: 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu',
    nama_lengkap: 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu',
    kelas: 'Kelas I',
    kode_wmo: '97180',
    alamat: '3WM4+F47, Jl. Abdurahman Saleh, Biroboli, Komplek Bandara Mutiara Palu, Birobuli Utara, Kec. Palu Selatan, Kota Palu, Sulawesi Tengah 94111',
    telepon: '+62 851-7756-8820',
    email: 'stamet.mutiarapalu@bmkg.go.id',
    website: 'https://stamet-palu.bmkg.go.id',
    latitude: -0.918133,
    longitude: 119.909978,
    visi: 'Mewujudkan BMKG yang handal, tanggap dan mampu dalam rangka mendukung keselamatan masyarakat serta keberhasilan pembangunan nasional, dan berperan aktif di tingkat Internasional.',
    misi: `1. Mengamati dan memahami fenomena meteorologi, klimatologi, kualitas udara dan geofisika secara berkelanjutan.\n2. Menyediakan data, informasi dan jasa meteorologi, klimatologi, kualitas udara dan geofisika yang cepat, tepat, dan terpercaya.\n3. Mengkoordinasikan dan memfasilitasi kegiatan di bidang meteorologi, klimatologi, kualitas udara dan geofisika di Sulawesi Tengah.\n4. Berpartisipasi aktif dalam mitigasi bencana hidrometeorologi dan gempa bumi di wilayah Sulawesi Tengah.`,
    tugas_pokok: 'Melaksanakan pengamatan, pengumpulan dan penyebaran data, pengolahan, analisa dan prakiraan cuaca serta pelayanan jasa meteorologi bagi penerbangan dan masyarakat umum di wilayah Sulawesi Tengah.',
    fungsi: `1. Pengamatan unsur-unsur meteorologi permukaan dan penerbangan 24 jam.\n2. Pengolahan, validasi, dan penyebaran data sandi meteorologi (METAR, SPECI, TAF).\n3. Pelayanan jasa meteorologi publik, maritim, dan penerbangan sipil.\n4. Pemberian peringatan dini cuaca ekstrem di wilayah Sulawesi Tengah.\n5. Pemeliharaan dan kalibrasi peralatan instrumentasi meteorologi otomatis (AWOS).`,
    jam_operasional: 'Senin - Minggu: 24 Jam (Operasional Meteorologi & Penerbangan)',
    sosial_media: {
        instagram: 'https://www.instagram.com/cuaca_sulteng/',
        tiktok: 'https://www.tiktok.com/@cuaca_sulteng',
    }
};

export const FALLBACK_PERINGATAN = {
    id: 1,
    level_bahaya: 'Waspada',
    judul_peringatan: 'Peringatan Dini Cuaca Sulawesi Tengah',
    deskripsi_wilayah: 'Berpotensi terjadi Hujan Sedang-Lebat yang dapat disertai Kilat/Petir dan Angin Kencang di wilayah Kota Palu (Palu Selatan, Palu Timur), Kab. Sigi (Sigi Biromaru, Palolo), Kab. Donggala (Banawa, Banawa Tengah) dan sekitarnya.',
    berlaku_mulai: '2026-09-07 11:00 WITA',
    berlaku_sampai: '2026-09-07 17:00 WITA',
    tampilkan_di_web: true,
};

export const FALLBACK_CUACA_PENERBANGAN = [
    {
        id: 1,
        nama_bandara: 'Bandara Mutiara Sis Al-Jufri Palu (WAML / PLW)',
        waktu_pengamatan: '07 Sep 2026, 11:00 WITA',
        arah_kecepatan_angin: '300° / 06 knot (Barat Laut)',
        jarak_pandang: '9.000 meter (9 km)',
        kondisi_cuaca: 'Cerah Berawan (Few Clouds 2000ft)',
        suhu: 33,
        titik_embun: 22,
        tekanan_udara: 1009,
    },
    {
        id: 2,
        nama_bandara: 'Bandara Syukuran Aminuddin Amir Luwuk (WAMW / LUW)',
        waktu_pengamatan: '07 Sep 2026, 11:00 WITA',
        arah_kecepatan_angin: '090° / 08 knot (Timur)',
        jarak_pandang: '8.000 meter (8 km)',
        kondisi_cuaca: 'Berawan Sebagian',
        suhu: 30,
        titik_embun: 24,
        tekanan_udara: 1011,
    },
    {
        id: 3,
        nama_bandara: 'Bandara Kasiguncu Poso (WAMP / PSJ)',
        waktu_pengamatan: '07 Sep 2026, 10:30 WITA',
        arah_kecepatan_angin: '180° / 05 knot (Selatan)',
        jarak_pandang: '7.000 meter (7 km)',
        kondisi_cuaca: 'Hujan Ringan Lokal',
        suhu: 29,
        titik_embun: 24,
        tekanan_udara: 1010,
    }
];

export const FALLBACK_CUACA_MARITIM = [
    {
        id: 1,
        wilayah_perairan: 'Teluk Palu dan Sekitarnya',
        waktu_berlaku_mulai: '2026-09-07 08:00 WITA',
        waktu_berlaku_sampai: '2026-09-07 20:00 WITA',
        kondisi_cuaca: 'Cerah Berawan',
        arah_angin: 'Barat Laut - Utara',
        angin_min: 5,
        angin_max: 12,
        gelombang_min: 0.25,
        gelombang_max: 0.75,
        kategori_gelombang: 'Tenang',
        peringatan_risiko: 'Aman untuk semua jenis kapal. Tetap waspadai angin kencang lokal di sekitar kawasan pegunungan.',
    },
    {
        id: 2,
        wilayah_perairan: 'Selat Makassar (Perairan Donggala - Mamuju)',
        waktu_berlaku_mulai: '2026-09-07 08:00 WITA',
        waktu_berlaku_sampai: '2026-09-07 20:00 WITA',
        kondisi_cuaca: 'Berawan Tebal',
        arah_angin: 'Selatan - Tenggara',
        angin_min: 10,
        angin_max: 22,
        gelombang_min: 1.0,
        gelombang_max: 2.5,
        kategori_gelombang: 'Sedang',
        peringatan_risiko: 'Harap diperhatikan risiko keselamatan pelayaran bagi: Perahu Nelayan, Kapal Feri antar pulau.',
    },
    {
        id: 3,
        wilayah_perairan: 'Perairan Tojo Una-Una & Kepulauan Togian',
        waktu_berlaku_mulai: '2026-09-07 08:00 WITA',
        waktu_berlaku_sampai: '2026-09-07 20:00 WITA',
        kondisi_cuaca: 'Hujan Ringan',
        arah_angin: 'Timur Laut - Timur',
        angin_min: 8,
        angin_max: 18,
        gelombang_min: 0.5,
        gelombang_max: 1.5,
        kategori_gelombang: 'Rendah',
        peringatan_risiko: 'Waspadai gelombang sedang di sekitar Kepulauan Togian. Hati-hati bagi perahu kecil dan nelayan.',
    },
    {
        id: 4,
        wilayah_perairan: 'Perairan Banggai & Laut Banda Barat',
        waktu_berlaku_mulai: '2026-09-07 08:00 WITA',
        waktu_berlaku_sampai: '2026-09-07 20:00 WITA',
        kondisi_cuaca: 'Berawan',
        arah_angin: 'Barat - Barat Daya',
        angin_min: 12,
        angin_max: 25,
        gelombang_min: 1.5,
        gelombang_max: 3.0,
        kategori_gelombang: 'Tinggi',
        peringatan_risiko: 'BERBAHAYA untuk Perahu Nelayan dan Kapal Tongkang. Gelombang tinggi berpotensi di Laut Banda Barat.',
    }
];

export const FALLBACK_PRAKIRAAN_CUACA = [
    {
        id: 1,
        wilayah: 'Palu (Mutiara Sis Al-Jufri)',
        waktu_prakiraan: '2026-09-07 12:00:00',
        kondisi: 'Cerah Berawan',
        ikon_cuaca: 'https://api.bmkg.go.id/storage/images/icon/cuaca/cerah-berawan-am.png',
        suhu: 34,
        kelembapan: 65,
        arah_kecepatan_angin: 'Barat Laut, 10 km/jam',
    },
    {
        id: 2,
        wilayah: 'Donggala',
        waktu_prakiraan: '2026-09-07 12:00:00',
        kondisi: 'Berawan',
        ikon_cuaca: 'https://api.bmkg.go.id/storage/images/icon/cuaca/berawan-am.png',
        suhu: 31,
        kelembapan: 72,
        arah_kecepatan_angin: 'Barat, 8 km/jam',
    },
    {
        id: 3,
        wilayah: 'Sigi Biromaru',
        waktu_prakiraan: '2026-09-07 12:00:00',
        kondisi: 'Hujan Ringan',
        ikon_cuaca: 'https://api.bmkg.go.id/storage/images/icon/cuaca/hujan-ringan-am.png',
        suhu: 28,
        kelembapan: 85,
        arah_kecepatan_angin: 'Selatan, 12 km/jam',
    },
    {
        id: 4,
        wilayah: 'Poso',
        waktu_prakiraan: '2026-09-07 12:00:00',
        kondisi: 'Berawan',
        ikon_cuaca: 'https://api.bmkg.go.id/storage/images/icon/cuaca/berawan-am.png',
        suhu: 30,
        kelembapan: 78,
        arah_kecepatan_angin: 'Tenggara, 9 km/jam',
    },
    {
        id: 5,
        wilayah: 'Luwuk (Banggai)',
        waktu_prakiraan: '2026-09-07 12:00:00',
        kondisi: 'Hujan Petir',
        ikon_cuaca: 'https://api.bmkg.go.id/storage/images/icon/cuaca/hujan-petir-am.png',
        suhu: 27,
        kelembapan: 90,
        arah_kecepatan_angin: 'Timur, 15 km/jam',
    },
    {
        id: 6,
        wilayah: 'Toli-Toli',
        waktu_prakiraan: '2026-09-07 12:00:00',
        kondisi: 'Cerah',
        ikon_cuaca: 'https://api.bmkg.go.id/storage/images/icon/cuaca/cerah-am.png',
        suhu: 32,
        kelembapan: 68,
        arah_kecepatan_angin: 'Utara, 11 km/jam',
    }
];

export const FALLBACK_BERITA = [
    {
        id: 1,
        judul: 'Sosialisasi Cuaca Penerbangan dan Keselamatan Transportasi Udara di Bandara Mutiara Sis Al-Jufri Palu',
        slug: 'sosialisasi-cuaca-penerbangan-mutiara-palu',
        thumbnail_url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80',
        konten: 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu menggelar sosialisasi pemanfaatan informasi radar cuaca dan METAR kepada maskapai penerbangan dan operator bandara guna meningkatkan keselamatan penerbangan sipil menjelang musim peralihan di Sulawesi Tengah.',
        status: 'published',
        published_at: '05 September 2026',
    },
    {
        id: 2,
        judul: 'Prakiraan Musim Hujan Wilayah Sulawesi Tengah dan Antisipasi Bencana Hidrometeorologi',
        slug: 'prakiraan-musim-hujan-sulteng',
        thumbnail_url: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80',
        konten: 'BMKG Palu merilis analisis iklim dan prakiraan awal musim hujan di wilayah Sulawesi Tengah, mengingatkan pemerintah daerah dan masyarakat untuk mengantisipasi potensi banjir dan longsor mengingat kondisi topografi wilayah Sulteng yang berbukit.',
        status: 'published',
        published_at: '03 September 2026',
    },
    {
        id: 3,
        judul: 'Layanan Data Informasi Meteorologi Gratis (Tarif Rp0) untuk Riset Skripsi Mahasiswa Sulteng',
        slug: 'layanan-data-meteorologi-gratis-ptsp-mahasiswa-sulteng',
        thumbnail_url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80',
        konten: 'Sesuai PP No. 47 Tahun 2018, BMKG Palu membuka akses permohonan data cuaca historis, curah hujan, dan klimatologi bertarif Rp0 melalui layanan Pelayanan Terpadu Satu Pintu (PTSP) online khusus untuk keperluan tugas akhir pendidikan mahasiswa di Sulawesi Tengah.',
        status: 'published',
        published_at: '01 September 2026',
    }
];

// --- FUNGSI PANGGILAN API PUBLIK ---

export async function fetchBeranda() {
    try {
        const res = await fetch(`${API_BASE}/beranda`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        return json.data || {};
    } catch (err) {
        console.warn('API Beranda offline / error, menggunakan data fallback:', err.message);
        return {
            peringatan: FALLBACK_PERINGATAN,
            berita_terbaru: FALLBACK_BERITA,
            cuaca_hari_ini: FALLBACK_PRAKIRAAN_CUACA,
        };
    }
}

export async function fetchBerita(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/berita${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Gagal memuat publikasi');
    const json = await res.json();
    return json.data || [];
}

let heroPublicationsCache = null;
let heroPublicationsCachedAt = 0;
let heroPublicationsRequest = null;
const HERO_PUBLICATIONS_CACHE_DURATION = 5 * 60 * 1000;

export function getCachedHeroPublications() {
    return heroPublicationsCache;
}

export function fetchHeroPublications() {
    if (heroPublicationsCache !== null && Date.now() - heroPublicationsCachedAt < HERO_PUBLICATIONS_CACHE_DURATION) {
        return Promise.resolve(heroPublicationsCache);
    }

    if (!heroPublicationsRequest) {
            heroPublicationsRequest = fetchBerita({ exclude_kategori: 'peraturan' }).then((items) => {
                heroPublicationsCache = items.filter((item) => item.kategori !== 'peraturan').slice(0, 4);
                heroPublicationsCachedAt = Date.now();
                return heroPublicationsCache;
            }).finally(() => { heroPublicationsRequest = null; });
        }

    return heroPublicationsRequest;
    }

    export async function fetchBeritaDetail(slug) {
        const res = await fetch(`${API_BASE}/berita/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error('Artikel tidak ditemukan');
        const json = await res.json();
        return json.data;
    }

    export async function fetchAdminBerita(token, params = {}) {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_BASE}/admin/berita${query ? `?${query}` : ''}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
        if (!res.ok) throw new Error('Gagal memuat publikasi admin');
        const json = await res.json();
        return json;
    }

    export async function saveAdminBerita(token, payload, id = null) {
        const isFormData = payload instanceof FormData;
        if (id && isFormData && !payload.has('_method')) {
            payload.append('_method', 'PUT');
        }
        const res = await fetch(`${API_BASE}/admin/berita${id ? `/${id}` : ''}`, {
            method: id && !isFormData ? 'PUT' : 'POST',
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
            body: payload,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Gagal menyimpan publikasi');
        heroPublicationsCachedAt = 0;
        return json.data;
    }

    export async function deleteAdminBerita(token, id) {
        const res = await fetch(`${API_BASE}/admin/berita/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
        if (!res.ok) throw new Error('Gagal menghapus publikasi');
        heroPublicationsCachedAt = 0;
    }

    export async function fetchProfil() {
        try {
            const res = await fetch(`${API_BASE}/profil`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || FALLBACK_PROFIL;
        } catch (err) {
            console.warn('API Profil offline / error, menggunakan data fallback:', err.message);
            return FALLBACK_PROFIL;
        }
    }

    export async function fetchAdminProfil(token) {
        const res = await fetch(`${API_BASE}/profil`, {
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Gagal memuat profil stasiun');

        return json.data || {};
    }

    export async function fetchStrukturOrganisasi() {
        const res = await fetch(`${API_BASE}/struktur-organisasi`, { headers: { Accept: 'application/json' } });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Gagal memuat struktur organisasi');
        return json.data || [];
    }

    export async function fetchCuacaPenerbangan() {
        try {
            const res = await fetch(`${API_BASE}/cuaca-penerbangan`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            const data = json.data || [];
            return data.length > 0 ? data : FALLBACK_CUACA_PENERBANGAN;
        } catch (err) {
            console.warn('API Penerbangan offline / error, menggunakan data fallback:', err.message);
            return FALLBACK_CUACA_PENERBANGAN;
        }
    }

    export async function fetchOfficialAviationWeather(icao) {
        try {
            const response = await fetch(`${API_BASE}/cuaca-penerbangan/official?icao=${encodeURIComponent(icao)}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const json = await response.json();
            return json.data || null;
        } catch (error) {
            console.warn(`API Aviation BMKG ${icao} tidak tersedia:`, error.message);
            return null;
        }
    }

    export async function fetchOfficialAviationWeatherBulk(icaos = [], refresh = false) {
        const param = Array.isArray(icaos) ? icaos.join(',') : String(icaos || '');
        if (!param) return { data: {}, sigwxUrl: 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php' };
        try {
            const query = `icao=${encodeURIComponent(param)}${refresh ? '&refresh=1' : ''}`;
            const response = await fetch(`${API_BASE}/cuaca-penerbangan/official?${query}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const json = await response.json();
            return {
                data: json.data || {},
                sigwxUrl: json.sigwx_url || 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php',
            };
        } catch (error) {
            console.warn(`API Aviation BMKG (${param}) tidak tersedia:`, error.message);
            return { data: {}, sigwxUrl: 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php' };
        }
    }

    export const OFFICIAL_MARINE_URL = 'https://maritim.bmkg.go.id/apidoc';
    const MARINE_API_BASE_URL = 'https://maritim.bmkg.go.id/marine2026-data';

    const MARINE_LOCATION_COORDINATES = [
        [-1.0, 119.2],
        [-1.5, 119.0],
        [-0.5, 120.5],
        [-0.5, 121.8],
        [-1.7, 123.2],
        [-2.8, 122.5],
        [-2.2, 122.2],
    ];

    function normalizeMarineRecords(records) {
        return {
            locations: records.map((record, index) => {
                const coordinates = MARINE_LOCATION_COORDINATES[index] || [-1.25, 120.5];
                const start = record.waktu_berlaku_mulai || new Date().toISOString();
                const end = record.waktu_berlaku_sampai || start;

                return {
                    code: `LOCAL.MARINE.${record.id || index + 1}`,
                    name: `Perairan ${record.wilayah_perairan || 'Sulawesi Tengah'}`,
                    type: 'perairan',
                    coordinates: [coordinates[1], coordinates[0]],
                    forecast: [{
                        time: start,
                        valid_to: end,
                        weather: record.kondisi_cuaca,
                        wave_cat: record.kategori_gelombang,
                        wave_height: record.gelombang_max,
                        wind_speed: record.angin_max,
                        wind_from: record.arah_angin,
                        current_speed: null,
                        current_to: null,
                        temp_avg: null,
                        rh_avg: null,
                        visibility: null,
                        tides: null,
                    }],
                };
            }),
        };
    }

    export async function fetchOfficialMarineWeather(signal) {
        try {
            const [areaIndexResponse, portIndexResponse] = await Promise.all([
                fetch(`${MARINE_API_BASE_URL}/meta/area_province.json`, { signal }),
                fetch(`${MARINE_API_BASE_URL}/meta/port_province.json`, { signal }),
            ]);
            if (!areaIndexResponse.ok || !portIndexResponse.ok) throw new Error('Indeks lokasi maritim BMKG tidak dapat dimuat.');

            const [areaIndex, portIndex] = await Promise.all([areaIndexResponse.json(), portIndexResponse.json()]);
            const provinceAreas = areaIndex.data?.find((item) => item.province === 'Sulawesi Tengah')?.areas || [];
            const provincePorts = portIndex.data?.find((item) => item.province === 'Sulawesi Tengah')?.ports || [];

            const fetchLocation = async (location, type) => {
                const folder = type === 'pelabuhan' ? 'pelabuhan' : 'perairan';
                const response = await fetch(`${MARINE_API_BASE_URL}/${folder}/${location.id}.json`, { signal });
                if (!response.ok) return null;

                const payload = await response.json();
                const forecast = ['forecast_day1', 'forecast_day2', 'forecast_day3', 'forecast_day4']
                    .flatMap((key) => Array.isArray(payload[key]) ? payload[key] : []);
                if (!forecast.length) return null;

                return {
                    code: payload.code || location.id,
                    name: payload.name || location.name,
                    type,
                    coordinates: type === 'pelabuhan' ? [location.lon, location.lat] : undefined,
                    forecast: forecast.map((period) => ({ ...period, valid_to: payload.valid_to })),
                };
            };

            const locations = (await Promise.all([
                ...provinceAreas.map((location) => fetchLocation(location, 'perairan')),
                ...provincePorts.map((location) => fetchLocation(location, 'pelabuhan')),
            ])).filter(Boolean);

            if (locations.length) return { locations };
            throw new Error('Prakiraan maritim Sulawesi Tengah belum tersedia.');
        } catch (officialError) {
            if (officialError.name === 'AbortError') throw officialError;

            const localResponse = await fetch(`${API_BASE}/cuaca-maritim`, { signal });
            const localPayload = localResponse.ok ? await localResponse.json() : { data: [] };
            const localRecords = Array.isArray(localPayload.data) ? localPayload.data : [];
            const records = localRecords.length ? localRecords : FALLBACK_CUACA_MARITIM;

            return normalizeMarineRecords(records);
        }
    }

    export function marineForecastTimestamp(value) {
        if (typeof value !== 'string') return NaN;
        return Date.parse(value.replace(' UTC', 'Z').replace(' ', 'T'));
    }

    export async function fetchCuacaMaritim() {
        try {
            const res = await fetch(`${API_BASE}/cuaca-maritim`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            const data = json.data || [];
            return data.length > 0 ? data : FALLBACK_CUACA_MARITIM;
        } catch (err) {
            console.warn('API Maritim offline / error, menggunakan data fallback:', err.message);
            return FALLBACK_CUACA_MARITIM;
        }
    }

    export async function fetchCitraSatelit() {
        try {
            const res = await fetch(`${API_BASE}/citra-satelit`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || null;
        } catch (err) {
            console.warn('API Citra Satelit error, menggunakan struktur fallback:', err.message);
            return {
                produk: {
                    enhanced_ir: {
                        nama: 'Enhanced IR (Infrared)',
                        deskripsi: 'Citra suhu puncak awan untuk mendeteksi awan Cumulonimbus (Cb) dan potensi cuaca buruk.',
                        wilayah: {
                            indonesia: {
                                nama: 'Indonesia',
                                url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H09_EIR_Indonesia.png'
                            },
                            sulawesi: {
                                nama: 'Sulawesi & Selat Makassar',
                                url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H09_EIR_Sulawesi.png'
                            }
                        }
                    },
                    visible: {
                        nama: 'Visible (VIS)',
                        deskripsi: 'Citra tutupan awan visual pada siang hari memperlihatkan distribusi awan secara detail.',
                        wilayah: {
                            indonesia: {
                                nama: 'Indonesia',
                                url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H09_VIS_Indonesia.png'
                            },
                            sulawesi: {
                                nama: 'Sulawesi & Selat Makassar',
                                url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H09_VIS_Sulawesi.png'
                            }
                        }
                    },
                    rainfall_potential: {
                        nama: 'Potential Rainfall',
                        deskripsi: 'Estimasi potensi curah hujan berdasarkan analisis suhu puncak awan satelit Himawari-9.',
                        wilayah: {
                            indonesia: {
                                nama: 'Indonesia',
                                url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H09_RP_Indonesia.png'
                            }
                        }
                    }
                },
                terakhir_update: 'Real-time Satelit Himawari-9',
                sumber: 'BMKG Pusat - Satelit Geostasioner Himawari-9'
            };
        }
    }

    export async function submitPtspForm(formData) {
        try {
            const res = await fetch(`${API_BASE}/layanan/kirim`, {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json',
                }
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.message || 'Gagal mengirim permohonan');
            }
            return json;
        } catch (err) {
            // Jika server Laravel lokal belum jalan, simulasi nomor tiket
            console.warn('Submit PTSP gagal:', err.message);
            throw err;
        }
    }

    export async function submitKritikMasukan(payload) {
        const res = await fetch(`${API_BASE}/kritik-masukan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Gagal mengirim kritik dan masukan');
        return json;
    }

    // --- FUNGSI API ADMIN (DILINDUNGI TOKEN) ---

    export async function loginAdmin(email, password) {
        const res = await fetch(`${API_BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email, password }) });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Login admin gagal');
        return json;
    }

    export async function checkAdminAuth(token) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/me`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
            }
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const error = new Error(json.message || 'Sesi admin tidak valid');
            error.status = res.status;
            throw error;
        }
        return json.data || true;
    }

    export async function logoutAdmin(token) {
        if (!token) return;
        await fetch(`${API_BASE}/${ADMIN_PREFIX}/logout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
            },
        }).catch(() => undefined);
    }

    async function adminJsonRequest(token, path, options = {}) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}${path}`, {
            ...options,
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...(options.headers || {}),
            },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const firstValidationError = json.errors ? Object.values(json.errors).flat()[0] : null;
            const error = new Error(firstValidationError || json.message || 'Permintaan admin gagal diproses.');
            error.status = res.status;
            error.code = json.code;
            error.errors = json.errors;
            throw error;
        }
        return json;
    }

    export function updateAdminAccountProfile(token, payload) {
        return adminJsonRequest(token, '/account/profile', {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
    }

    export function updateAdminAccountPassword(token, payload) {
        return adminJsonRequest(token, '/account/password', {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    export function fetchAdminUsers(token) {
        return adminJsonRequest(token, '/users');
    }

    export function createAdminUser(token, payload) {
        return adminJsonRequest(token, '/users', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    export function updateAdminUser(token, id, payload) {
        return adminJsonRequest(token, `/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
    }

    export function resetAdminUserPassword(token, id) {
        return adminJsonRequest(token, `/users/${id}/reset-password`, {
            method: 'POST',
        });
    }

    function toQueryString(params = {}) {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== null && value !== undefined && value !== '') {
                query.set(key, String(value));
            }
        });
        const text = query.toString();
        return text ? `?${text}` : '';
    }

    export function fetchAdminBiSummary(token, filters = {}) {
        return adminJsonRequest(token, `/bi/summary${toQueryString(filters)}`);
    }

    export function fetchAdminBiRecords(token, filters = {}) {
        return adminJsonRequest(token, `/bi/records${toQueryString(filters)}`);
    }

    export function createAdminBiRecord(token, payload) {
        return adminJsonRequest(token, '/bi/records', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    export function updateAdminBiRecord(token, id, payload) {
        return adminJsonRequest(token, `/bi/records/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
    }

    export function deleteAdminBiRecord(token, id) {
        return adminJsonRequest(token, `/bi/records/${id}`, {
            method: 'DELETE',
        });
    }

    export function syncAdminBiGoogleSheets(token) {
        return adminJsonRequest(token, '/bi/sync-gsheet', {
            method: 'POST',
        });
    }

    export async function importAdminBiCsv(token, file) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/bi/import-csv`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
            },
            body: formData,
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const firstValidationError = json.errors ? Object.values(json.errors).flat()[0] : null;
            throw new Error(firstValidationError || json.message || 'Gagal mengimpor file CSV.');
        }
        return json;
    }

    export async function downloadAdminBiFile(token, endpoint, filters = {}) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/bi/${endpoint}${toQueryString(filters)}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'text/csv, application/json',
            },
        });
        if (!res.ok) {
            const json = await res.json().catch(() => ({}));
            throw new Error(json.message || 'Gagal mengunduh file CSV.');
        }
        return res.blob();
    }

    export function clearAdminSession() {
        localStorage.removeItem('bmkg_admin_token');
        localStorage.removeItem('bmkg_admin_user');
        sessionStorage.removeItem('bmkg_admin_token');
        sessionStorage.removeItem('bmkg_admin_user');
        window.location.assign('/admin/login?session=expired');
    }

    export async function fetchAdminDashboard(token) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/dashboard`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
            }
        });
        if (!res.ok) throw new Error('Akses ditolak atau token tidak valid');
        return await res.json();
    }

    async function strukturAdminRequest(token, url, options = {}) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/struktur-organisasi${url}`, {
            ...options,
            headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const validation = json.errors ? Object.values(json.errors).flat().join(' ') : '';
            const error = new Error(validation || json.message || 'Gagal memproses struktur organisasi');
            error.status = res.status;
            error.errors = json.errors || {};
            throw error;
        }
        return json;
    }

    export async function fetchAdminStrukturOrganisasi(token) {
        return strukturAdminRequest(token, '/');
    }

    export async function saveAdminStrukturOrganisasi(token, payload, id = null) {
        if (id && payload instanceof FormData) payload.append('_method', 'PUT');
        return strukturAdminRequest(token, id ? `/${id}` : '/', { method: 'POST', body: payload });
    }

    export async function deleteAdminStrukturOrganisasi(token, id, moveChildrenTo = null) {
        const query = moveChildrenTo ? `?move_children_to=${encodeURIComponent(moveChildrenTo)}` : '';
        return strukturAdminRequest(token, `/${id}${query}`, { method: 'DELETE' });
    }

    export async function reorderAdminStrukturOrganisasi(token, items) {
        return strukturAdminRequest(token, '/reorder', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
    }

    export async function fetchAdminPtsp(token) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/layanan`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
            }
        });
        if (!res.ok) throw new Error('Gagal mengambil data permohonan PTSP');
        return await res.json();
    }

    export async function fetchAdminKritikMasukan(token) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/kritik-masukan`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        if (!res.ok) throw new Error('Gagal mengambil kritik dan masukan');
        return await res.json();
    }

    export async function fetchAdminKritikMasukanSheet(token, refresh = false) {
        const suffix = refresh ? '?refresh=1' : '';
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/kritik-masukan/sheet${suffix}`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        const json = await res.json();
        if (!res.ok) {
            const error = new Error(json.message || 'Gagal mengambil kritik dan masukan dari Google Sheet');
            error.status = res.status;
            throw error;
        }
        return json.data || json;
    }

    export async function fetchAdminGoogleForm(token, tab) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/gform/${encodeURIComponent(tab)}`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        const json = await res.json();
        if (!res.ok) {
            const error = new Error(json.message || 'Gagal mengambil data Google Sheet');
            error.status = res.status;
            throw error;
        }
        return json;
    }

    export async function fetchAdminGoogleFormConfig(token) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/gform/config`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        const json = await res.json();
        if (!res.ok) {
            const error = new Error(json.message || 'Gagal mengambil konfigurasi Google Sheet');
            error.status = res.status;
            throw error;
        }
        return json;
    }

    export async function fetchAdminGformInbox(token, params = {}) {
        const search = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') search.set(key, value);
        });
        const suffix = search.toString() ? `?${search.toString()}` : '';
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/gform/inbox${suffix}`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        const json = await res.json();
        if (!res.ok) {
            const error = new Error(json.message || 'Gagal mengambil kotak masuk permohonan');
            error.status = res.status;
            throw error;
        }
        return json.data || json;
    }

    export async function fetchAdminGformDetail(token, layanan, rowKey) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/gform/${encodeURIComponent(layanan)}/${encodeURIComponent(rowKey)}`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        const json = await res.json();
        if (!res.ok) {
            const error = new Error(json.message || 'Gagal mengambil detail permohonan');
            error.status = res.status;
            throw error;
        }
        return json.data || json;
    }

    export function adminGformExportUrl(params = {}) {
        const search = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') search.set(key, value);
        });
        return `${API_BASE}/${ADMIN_PREFIX}/gform/export.csv${search.toString() ? `?${search.toString()}` : ''}`;
    }

    export async function downloadAdminGformExport(token, params = {}) {
        const res = await fetch(adminGformExportUrl(params), { headers: { Authorization: `Bearer ${token}`, Accept: 'text/csv' } });
        if (!res.ok) {
            let message = 'Gagal mengekspor data permohonan';
            try { message = (await res.json()).message || message; } catch { /* response is not JSON */ }
            throw new Error(message);
        }
        return res.blob();
    }

    export async function fetchAdminDriveFile(token, fileId) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/gform/drive-file/${encodeURIComponent(fileId)}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
            let message = 'Gagal memuat berkas dari Google Drive.';
            try { message = (await res.json()).message || message; } catch { /* response is not JSON */ }
            const error = new Error(message);
            error.status = res.status;
            throw error;
        }
        const contentType = res.headers.get('Content-Type') || 'application/octet-stream';
        const disposition = res.headers.get('Content-Disposition') || '';
        const filenameMatch = disposition.match(/filename="?([^";\n]+)"?/i);
        const filename = filenameMatch?.[1] || 'berkas-pemohon';
        const blob = await res.blob();
        return { blob, contentType, filename };
    }

    export async function updateAdminGoogleForm(token, tab, key, payload) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/gform/${encodeURIComponent(tab)}/${encodeURIComponent(key)}`, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
            const error = new Error(json.message || 'Gagal memperbarui Google Sheet');
            error.status = res.status;
            throw error;
        }
        return json;
    }

    export async function updateAdminKritikMasukanStatus(token, id, status) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/kritik-masukan/${id}/status`, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ status }),
        });
        if (!res.ok) throw new Error('Gagal memperbarui status masukan');
        return await res.json();
    }

    export async function updateAdminPtspStatus(token, id, status) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/layanan/${id}/status`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({ status_permohonan: status })
        });
        if (!res.ok) throw new Error('Gagal memperbarui status permohonan');
        return await res.json();
    }

    export async function updateAdminPeringatan(token, payload) {
        const res = await fetch(`${API_BASE}/${ADMIN_PREFIX}/peringatan-dini/update`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Gagal mengupdate peringatan dini');
        return await res.json();
    }

    export async function updateAdminProfil(token, data) {
        const res = await fetch(`${API_BASE}/admin/profil`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        const json = await res.json();
        if (!res.ok) {
            const firstValidationError = Object.values(json.errors || {}).flat()[0];
            throw new Error(firstValidationError || json.message || 'Update profil gagal');
        }

        return json;
    }

    export async function uploadAdminImage(token, file) {
        const formData = new FormData();
        formData.append('image', file);

        const res = await fetch(`${API_BASE}/admin/upload-image`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        if (!res.ok) throw new Error('Upload gambar gagal');
        return await res.json();
    }
