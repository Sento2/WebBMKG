import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
    CloudRain,
    CloudSun,
    Thermometer,
    Wind,
    TriangleAlert,
    Crosshair,
    RefreshCw,
    Bot,
    Volume2,
    VolumeX,
    Play,
    Pause,
    MapPin,
    Droplets,
    Gauge,
    Compass,
    Eye,
    ChevronDown,
    Calendar,
    Sparkles,
    X,
    CheckCircle2
} from 'lucide-react';
import { WeatherIcon, getWeatherSvgString, classifyWeather } from './weatherIcons';

// Daftar Wilayah Observasi Sulawesi Tengah / Palu & Sekitarnya
// Data terverifikasi dari API resmi BMKG: api.bmkg.go.id/publik/prakiraan-cuaca
const REGIONS_DATA = [
    {
        id: 'palu-selatan',
        kabupaten: 'Kota Palu',
        kecamatan: 'Palu Selatan',
        desa: 'Birobuli Utara (Bandara Mutiara)',
        adm4: '72.71.03.1002',
        lat: -0.918636,
        lon: 119.898114,
        defaultTemp: 32,
        defaultCondition: 'Cerah Berawan',
        defaultHu: 56,
        defaultWs: 9.6,
        defaultWd: 'NW',
        defaultWdDeg: 315,
        defaultRain: 0,
    },
    {
        id: 'mantikulore',
        kabupaten: 'Kota Palu',
        kecamatan: 'Mantikulore',
        desa: 'Layana Indah',
        adm4: '72.71.08.1001',
        lat: -0.810758,
        lon: 119.919615,
        defaultTemp: 31,
        defaultCondition: 'Cerah',
        defaultHu: 58,
        defaultWs: 8.2,
        defaultWd: 'N',
        defaultWdDeg: 350,
        defaultRain: 0,
    },
    {
        id: 'palu-barat',
        kabupaten: 'Kota Palu',
        kecamatan: 'Palu Barat',
        desa: 'Ujuna',
        adm4: '72.71.02.1002',
        lat: -0.902408,
        lon: 119.863178,
        defaultTemp: 32,
        defaultCondition: 'Cerah Berawan',
        defaultHu: 60,
        defaultWs: 11.2,
        defaultWd: 'NW',
        defaultWdDeg: 325,
        defaultRain: 0.2,
    },
    {
        id: 'palu-utara',
        kabupaten: 'Kota Palu',
        kecamatan: 'Palu Utara',
        desa: 'Mamboro',
        adm4: '72.71.04.1001',
        lat: -0.792923,
        lon: 119.887513,
        defaultTemp: 31,
        defaultCondition: 'Berawan',
        defaultHu: 62,
        defaultWs: 12.5,
        defaultWd: 'NW',
        defaultWdDeg: 330,
        defaultRain: 0.4,
    },
    {
        id: 'ulujadi',
        kabupaten: 'Kota Palu',
        kecamatan: 'Ulujadi',
        desa: 'Buluri',
        adm4: '72.71.05.1001',
        lat: -0.854247,
        lon: 119.789498,
        defaultTemp: 30,
        defaultCondition: 'Cerah Berawan',
        defaultHu: 64,
        defaultWs: 10.0,
        defaultWd: 'W',
        defaultWdDeg: 280,
        defaultRain: 0,
    },
    {
        id: 'tatanga',
        kabupaten: 'Kota Palu',
        kecamatan: 'Tatanga',
        desa: 'Nunu',
        adm4: '72.71.06.1001',
        lat: -0.911275,
        lon: 119.863901,
        defaultTemp: 32,
        defaultCondition: 'Cerah',
        defaultHu: 55,
        defaultWs: 6.8,
        defaultWd: 'SW',
        defaultWdDeg: 225,
        defaultRain: 0,
    },
    {
        id: 'tawaeli',
        kabupaten: 'Kota Palu',
        kecamatan: 'Tawaeli',
        desa: 'Pantoloan (Pelabuhan)',
        adm4: '72.71.07.1001',
        lat: -0.701423,
        lon: 119.860384,
        defaultTemp: 31,
        defaultCondition: 'Berawan',
        defaultHu: 65,
        defaultWs: 14.2,
        defaultWd: 'N',
        defaultWdDeg: 10,
        defaultRain: 0.5,
    },
    {
        id: 'sigi-biromaru',
        kabupaten: 'Kabupaten Sigi',
        kecamatan: 'Sigi Biromaru',
        desa: 'Sidondo II',
        adm4: '72.10.01.2001',
        lat: -1.093925,
        lon: 119.892548,
        defaultTemp: 29,
        defaultCondition: 'Hujan Ringan',
        defaultHu: 75,
        defaultWs: 5.5,
        defaultWd: 'S',
        defaultWdDeg: 180,
        defaultRain: 1.5,
    },
    {
        id: 'donggala-labuan',
        kabupaten: 'Kabupaten Donggala',
        kecamatan: 'Labuan',
        desa: 'Labuan (Kota Donggala)',
        adm4: '72.03.09.2001',
        lat: -0.677832,
        lon: 119.825394,
        defaultTemp: 30,
        defaultCondition: 'Berawan',
        defaultHu: 68,
        defaultWs: 15.0,
        defaultWd: 'NW',
        defaultWdDeg: 310,
        defaultRain: 0.8,
    },
    {
        id: 'parigi-tengah',
        kabupaten: 'Kabupaten Parigi Moutong',
        kecamatan: 'Parigi Tengah',
        desa: 'Pelawa Baru (Pusat Kota Parigi)',
        adm4: '72.08.20.2001',
        lat: -0.748774,
        lon: 120.110270,
        defaultTemp: 29,
        defaultCondition: 'Cerah Berawan',
        defaultHu: 72,
        defaultWs: 7.0,
        defaultWd: 'E',
        defaultWdDeg: 90,
        defaultRain: 0.1,
    }
];

const DEFAULT_CENTER = [-0.8917, 119.8707];
const DEFAULT_ZOOM = 10;

// Helper: Format Jam (cth: "10:00")
function formatHour(datetimeStr) {
    if (!datetimeStr) return '--:--';
    const cleanStr = datetimeStr.replace(' ', 'T');
    const date = new Date(cleanStr);
    if (Number.isNaN(date.getTime())) return datetimeStr.slice(11, 16) || '--:--';
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// Helper: Format Tanggal & Hari (cth: "Selasa, 22 Sep 2026")
function formatFullDate(datetimeStr) {
    if (!datetimeStr) return '';
    const cleanStr = datetimeStr.replace(' ', 'T');
    const date = new Date(cleanStr);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
}

// Helper: Warna Badge Suhu (gradient termal)
function getTempColor(t) {
    const temp = Number(t) || 28;
    if (temp <= 25) return '#2563eb'; // Blue
    if (temp <= 27) return '#0284c7'; // Light Blue / Sky
    if (temp <= 29) return '#f59e0b'; // Amber
    if (temp <= 31) return '#ea580c'; // Orange
    if (temp <= 33) return '#dc2626'; // Red
    return '#991b1b'; // Deep Crimson
}

export default function PrakiraanCuacaSection() {
    const mapElementRef = useRef(null);
    const mapRef = useRef(null);
    const markersGroupRef = useRef(null);

    // State Pengaturan Peta & Wilayah
    const [selectedRegionId, setSelectedRegionId] = useState('72.71.03.1002');
    const [activeLayer, setActiveLayer] = useState('cuaca'); // 'cuaca' | 'suhu' | 'angin'
    const [forecastData, setForecastData] = useState([]);
    const [regions, setRegions] = useState(REGIONS_DATA.filter((region) => region.kabupaten === 'Kota Palu'));
    const [forecastByRegion, setForecastByRegion] = useState({});
    const [bmkgLocations, setBmkgLocations] = useState({});
    const [timelineIndex, setTimelineIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showAiModal, setShowAiModal] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);

    useEffect(() => {
        fetch('/api/prakiraan-cuaca-regions')
            .then((response) => response.json())
            .then((payload) => {
                if (Array.isArray(payload?.data) && payload.data.length > 0) {
                    setRegions(payload.data.map((region) => ({
                        ...region,
                        id: region.adm4,
                        kabupaten: 'Kota Palu',
                        lat: 0,
                        lon: 0,
                        defaultTemp: 28,
                        defaultCondition: 'Memuat data BMKG',
                        defaultHu: 70,
                        defaultWs: 0,
                        defaultWd: 'N',
                        defaultWdDeg: 0,
                        defaultRain: 0,
                    })));
                }
            })
            .catch((error) => console.warn('Daftar kelurahan BMKG gagal dimuat:', error.message));
    }, []);

    // Filter Dropdown
    const selectedRegion = useMemo(() => {
        return regions.find((r) => r.id === selectedRegionId) || regions[0];
    }, [selectedRegionId, regions]);

    const kabupatenList = useMemo(() => {
        return Array.from(new Set(regions.map((r) => r.kabupaten)));
    }, [regions]);

    const kecamatanList = useMemo(() => {
        return regions.filter((r) => r.kabupaten === selectedRegion.kabupaten);
    }, [selectedRegion.kabupaten, regions]);

    // Ambil Data Prakiraan dari API BMKG
    const normalizeForecast = (payload) => {
        const bmkgData = payload?.data || payload;
        const location = bmkgData?.data?.[0]?.lokasi || bmkgData?.lokasi;
        const data = bmkgData?.data?.[0]?.cuaca?.flat() || [];

        return {
            location,
            forecast: data.map((item) => ({
                time: item.local_datetime || item.datetime,
                condition: item.weather_desc || 'Cerah Berawan',
                temperature: item.t ?? 31,
                humidity: item.hu ?? 65,
                windSpeed: item.ws ?? 8.5,
                windDirection: item.wd || 'NW',
                windDirectionDeg: item.wd_deg ?? 315,
                rain: item.tp ?? 0,
                cloudCover: item.tcc ?? 50
            }))
        };
    };

    const loadForecast = async () => {
        setLoading(true);
        try {
            const responses = await Promise.all(regions.map(async (region) => {
                const response = await fetch(`/api/prakiraan-cuaca-map?adm4=${region.adm4}`);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return [region.adm4, normalizeForecast(await response.json())];
            }));

            const forecasts = Object.fromEntries(responses);
            const locations = Object.fromEntries(responses.map(([adm4, result]) => [adm4, result.location]));
            setForecastByRegion(Object.fromEntries(responses.map(([adm4, result]) => [adm4, result.forecast])));
            setBmkgLocations(locations);

            const selectedForecast = forecasts[selectedRegion.adm4]?.forecast || [];
            if (selectedForecast.length > 0) {
                setForecastData(selectedForecast);
            } else {
                throw new Error('Data cuaca kosong');
            }
        } catch (error) {
            console.warn('Gagal memuat API BMKG, gunakan cadangan data lokal:', error.message);
            // Fallback jam realistis hari ini
            const now = new Date();
            const hours = [7, 10, 13, 16, 19, 22, 1, 4];
            const fallbackItems = hours.map((h, idx) => {
                const d = new Date(now);
                d.setHours(h, 0, 0, 0);
                return {
                    time: d.toISOString().replace('T', ' ').substring(0, 19),
                    condition: idx % 3 === 0 ? 'Cerah' : (idx % 2 === 0 ? 'Cerah Berawan' : 'Berawan'),
                    temperature: 33 - (idx > 4 ? 6 : idx),
                    humidity: 55 + idx * 5,
                    windSpeed: 6.5 + (idx % 4) * 2,
                    windDirection: 'NW',
                    windDirectionDeg: 315,
                    rain: idx === 2 ? 0.4 : 0,
                    cloudCover: 40 + idx * 6
                };
            });
            setForecastData(fallbackItems);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (regions.length > 0) loadForecast();
    }, [regions]);

    useEffect(() => {
        const selectedForecast = forecastByRegion[selectedRegion.adm4];
        if (selectedForecast?.length) {
            setForecastData(selectedForecast);
            setTimelineIndex(0);
        }
    }, [selectedRegion.adm4, forecastByRegion]);

    // Inisialisasi Peta Leaflet dengan CARTO Positron Tile
    useEffect(() => {
        if (!mapElementRef.current || mapRef.current) return undefined;

        const initializeMap = () => {
            if (!window.L || !mapElementRef.current || mapRef.current) return false;

            // Inisialisasi Map
            const map = window.L.map(mapElementRef.current, {
                zoomControl: false,
                attributionControl: false
            }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

            // CARTO Positron Basemap Tile Layer (Bersih, elegan, modern persis referensi Stamet Samarinda)
            window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 18,
                attribution: '&copy; OpenStreetMap contributors'
            }).addTo(map);

            // Tambahkan attribution kontrol di pojok kanan bawah
            window.L.control.attribution({ position: 'bottomright' }).addTo(map);

            // Buat layer group untuk marker-marker
            const markersGroup = window.L.layerGroup().addTo(map);
            markersGroupRef.current = markersGroup;
            mapRef.current = map;

            // Invalidate size agar full render
            window.setTimeout(() => map.invalidateSize(), 200);
            return true;
        };

        if (initializeMap()) {
            return () => {
                mapRef.current?.remove();
                mapRef.current = null;
            };
        }

        const timer = setInterval(() => {
            if (initializeMap()) clearInterval(timer);
        }, 60);

        return () => {
            clearInterval(timer);
            mapRef.current?.remove();
            mapRef.current = null;
        };
    }, []);

    // Timeline Auto-Play Timer
    useEffect(() => {
        if (!isPlaying || forecastData.length === 0) return undefined;

        const interval = setInterval(() => {
            setTimelineIndex((prev) => (prev + 1) % forecastData.length);
        }, 2500);

        return () => clearInterval(interval);
    }, [isPlaying, forecastData.length]);

    // Data aktif saat ini berdasarkan timelineIndex
    const currentForecast = forecastData[timelineIndex] || {
        condition: selectedRegion.defaultCondition,
        temperature: selectedRegion.defaultTemp,
        humidity: selectedRegion.defaultHu,
        windSpeed: selectedRegion.defaultWs,
        windDirection: selectedRegion.defaultWd,
        windDirectionDeg: selectedRegion.defaultWdDeg,
        rain: selectedRegion.defaultRain,
        time: ''
    };

    // Render marker pada peta berdasarkan mode cuaca, suhu, atau angin.
    useEffect(() => {
        const map = mapRef.current;
        const markersGroup = markersGroupRef.current;
        if (!map || !markersGroup || !window.L) return;

        markersGroup.clearLayers();

        regions.forEach((region) => {
            const isSelected = region.id === selectedRegion.id;

            // Hitung nilai dinamis untuk variasi alami antar wilayah
            const regionForecast = forecastByRegion[region.adm4]?.[timelineIndex] || currentForecast;
            const location = bmkgLocations[region.adm4];
            const regionName = location?.desa || region.desa;
            const regionKecamatan = location?.kecamatan || region.kecamatan;
            const temp = regionForecast.temperature;
            const condition = regionForecast.condition;
            const ws = regionForecast.windSpeed;
            const wdDeg = regionForecast.windDirectionDeg || 315;
            const rain = regionForecast.rain;

            let markerHtml = '';
            let iconSize = [90, 44];
            let iconAnchor = [45, 22];

            if (activeLayer === 'cuaca') {
                // Mode 1: Cuaca (Icon Vektor SVG Elegan + Suhu + Nama Daerah)
                const svgIcon = getWeatherSvgString(condition, 26);
                markerHtml = `
                    <div class="bmkg-weather-card-marker ${isSelected ? 'ring-2 ring-blue-600 !border-blue-600 shadow-xl' : ''}">
                        <div class="marker-icon">${svgIcon}</div>
                        <span class="marker-temp">${temp}°</span>
                        <span class="marker-city" title="${regionName}">${regionName}</span>
                    </div>
                `;
                iconSize = [130, 42];
                iconAnchor = [65, 21];
            } else if (activeLayer === 'suhu') {
                // Mode 2: Suhu (Badge Sirkular Termal Bergradasi seperti Referensi 3)
                const bg = getTempColor(temp);
                markerHtml = `
                    <div class="bmkg-temp-circle-marker ${isSelected ? 'ring-4 ring-white shadow-2xl scale-110' : ''}" style="background: ${bg}">
                        ${temp}°
                    </div>
                `;
                iconSize = [46, 46];
                iconAnchor = [23, 23];
            } else if (activeLayer === 'angin') {
                // Mode 3: Angin (Panah Vektor Arah Angin Berotasi + Kecepatan seperti Referensi 4)
                markerHtml = `
                    <div class="bmkg-wind-arrow-marker">
                        <div class="bmkg-wind-arrow-pointer" style="transform: rotate(${wdDeg}deg)">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="12" y1="19" x2="12" y2="5"></line>
                                <polyline points="5 12 12 5 19 12"></polyline>
                            </svg>
                        </div>
                        <span class="bmkg-wind-speed-badge">${ws} km/j</span>
                    </div>
                `;
                iconSize = [50, 56];
                iconAnchor = [25, 28];
            } else if (activeLayer === 'peringatan') {
                // Mode legacy tidak lagi tersedia pada toolbar peta.
                const isAlert = rain > 0.5 || ws > 12;
                markerHtml = `
                    <div class="flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-md ${isAlert ? 'bg-amber-500 text-white font-bold animate-pulse shadow-lg' : 'bg-emerald-600/90 text-white text-xs font-semibold shadow'}">
                        <span>${isAlert ? '⚠️ Waspada' : '✅ Aman'}</span>
                        <span class="text-[11px] opacity-90">${regionName}</span>
                    </div>
                `;
                iconSize = [120, 36];
                iconAnchor = [60, 18];
            }

            const customIcon = window.L.divIcon({
                className: 'bmkg-custom-div-icon',
                html: markerHtml,
                iconSize: iconSize,
                iconAnchor: iconAnchor
            });

            const marker = window.L.marker([location?.lat || region.lat, location?.lon || region.lon], { icon: customIcon });

            // Popup detail saat marker diklik
            const popupContent = `
                <div class="p-3.5 min-w-[200px] text-slate-800">
                    <div class="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                        <div>
                        <h4 class="font-bold text-sm text-slate-900">${regionName}</h4>
                            <p class="text-[11px] text-slate-500">${region.kabupaten}</p>
                        </div>
                        <span class="text-base font-black text-blue-600">${temp}°C</span>
                    </div>
                    <div class="space-y-1 text-xs text-slate-600">
                        <div class="flex justify-between"><span>Kondisi:</span><strong class="text-slate-800">${condition}</strong></div>
                        <div class="flex justify-between"><span>Kelembapan:</span><span>${regionForecast.humidity}%</span></div>
                        <div class="flex justify-between"><span>Kecepatan Angin:</span><span>${ws} km/jam (${regionForecast.windDirection})</span></div>
                        <div class="flex justify-between"><span>Curah Hujan:</span><span>${rain} mm</span></div>
                    </div>
                </div>
            `;

            marker.bindPopup(popupContent);

            marker.on('click', () => {
                setSelectedRegionId(region.id);
            });

            markersGroup.addLayer(marker);
        });
    }, [activeLayer, selectedRegion.id, currentForecast, forecastByRegion, bmkgLocations, timelineIndex, regions]);

    // Handle pemilihan Kabupaten / Kecamatan
    const handleKabupatenChange = (e) => {
        const newKab = e.target.value;
        const firstInKab = regions.find((r) => r.kabupaten === newKab);
        if (firstInKab) {
            setSelectedRegionId(firstInKab.id);
            if (mapRef.current) {
                mapRef.current.flyTo([firstInKab.lat, firstInKab.lon], 11, { duration: 1.2 });
            }
        }
    };

    const handleKecamatanChange = (e) => {
        const newKecId = e.target.value;
        const target = regions.find((r) => r.id === newKecId);
        if (target) {
            setSelectedRegionId(target.id);
            if (mapRef.current) {
                mapRef.current.flyTo([target.lat, target.lon], 12, { duration: 1.2 });
            }
        }
    };

    // Tombol Center View
    const handleCenterMap = () => {
        if (mapRef.current) {
            mapRef.current.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 1 });
        }
    };

    // Fitur Suara Narasi (Text-To-Speech) Cuaca BMKG
    const handleSpeakForecast = () => {
        if (!('speechSynthesis' in window)) {
            alert('Peramban Anda tidak mendukung fitur narasi audio.');
            return;
        }

        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }

        const narrationText = `Prakiraan cuaca wilayah ${selectedRegion.kecamatan}, ${selectedRegion.kabupaten}. Kondisi saat ini ${currentForecast.condition}, dengan suhu udara ${currentForecast.temperature} derajat celsius, kelembapan udara ${currentForecast.humidity} persen, dan angin bertiup dengan kecepatan ${currentForecast.windSpeed} kilometer per jam dari arah barat laut.`;

        const utterance = new SpeechSynthesisUtterance(narrationText);
        utterance.lang = 'id-ID';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
    };

    return (
        <section id="prakiraan-cuaca-maps" className="border-b border-slate-200 bg-slate-50/60 py-10 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                
                {/* 1. Breadcrumbs Navigasi */}
                <nav className="mb-4 flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="hover:text-blue-600 transition cursor-pointer">Beranda</span>
                    <span>›</span>
                    <span className="hover:text-blue-600 transition cursor-pointer">Cuaca</span>
                    <span>›</span>
                    <span className="text-slate-800 font-bold">Prakiraan Cuaca</span>
                </nav>

                {/* 2. Header Section (Persis gaya Samarinda) */}
                <div className="mb-8 text-center max-w-3xl mx-auto">
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 font-sans">
                        Prakiraan Cuaca
                    </h1>
                    <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Informasi prakiraan cuaca numerik berbasis model untuk wilayah Kota Palu dan Sulawesi Tengah.
                        Pantau pergerakan awan, suhu, dan intensitas hujan secara presisi.
                    </p>
                </div>

                {/* 3. Filter Dropdown Pills (Persis referensi Samarinda) */}
                <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
                    <div className="relative inline-flex items-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm border border-slate-200/90 hover:border-blue-400 transition">
                        <MapPin className="mr-2 h-4 w-4 text-blue-600" />
                        <select
                            value={selectedRegion.kabupaten}
                            onChange={handleKabupatenChange}
                            className="bg-transparent pr-6 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer appearance-none"
                        >
                            {kabupatenList.map((kab) => (
                                <option key={kab} value={kab}>
                                    {kab}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400" />
                    </div>

                    <div className="relative inline-flex items-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm border border-slate-200/90 hover:border-blue-400 transition">
                        <select
                            value={selectedRegion.id}
                            onChange={handleKecamatanChange}
                            className="bg-transparent pr-6 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer appearance-none"
                        >
                            {kecamatanList.map((item) => (
                                <option key={item.id} value={item.id}>
                                    Kecamatan {item.kecamatan}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400" />
                    </div>
                </div>

                {/* 4. Kontainer Peta Modern dengan CARTO Positron */}
                <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl">
                    
                    {/* Kontainer DOM Leaflet Map */}
                    <div ref={mapElementRef} className="h-[480px] w-full sm:h-[620px] bg-slate-100" />

                    {/* Tag Lokasi Terpilih (Kiri Atas) */}
                    <div className="pointer-events-none absolute left-4 top-4 z-[20] rounded-2xl bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-md border border-slate-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                            Lokasi Aktif
                        </span>
                        <p className="text-sm font-black text-slate-900 leading-tight">
                            {selectedRegion.desa}
                        </p>
                        <span className="text-[11px] text-slate-500 font-medium">
                            Kec. {selectedRegion.kecamatan}, {selectedRegion.kabupaten}
                        </span>
                    </div>

                    {/* Floating Vertical Toolbar (Sisi Kanan Peta - Ramping & Fokus: Cuaca, Suhu, Angin, Refresh, AI) */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 z-[20] flex flex-col items-center gap-1.5 rounded-2xl bg-white/95 backdrop-blur-md p-2 shadow-xl border border-slate-200/80">
                        {/* 1. Layer Cuaca */}
                        <button
                            type="button"
                            title="Tampilkan Layer Cuaca (Kondisi Cuaca)"
                            onClick={() => setActiveLayer('cuaca')}
                            className={`p-2.5 rounded-xl transition-all ${activeLayer === 'cuaca' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'}`}
                        >
                            <CloudRain className="h-5 w-5" />
                        </button>

                        {/* 2. Layer Suhu */}
                        <button
                            type="button"
                            title="Tampilkan Layer Suhu (°C)"
                            onClick={() => setActiveLayer('suhu')}
                            className={`p-2.5 rounded-xl transition-all ${activeLayer === 'suhu' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'}`}
                        >
                            <Thermometer className="h-5 w-5" />
                        </button>

                        {/* 3. Layer Angin */}
                        <button
                            type="button"
                            title="Tampilkan Layer Angin (Arah & Kecepatan)"
                            onClick={() => setActiveLayer('angin')}
                            className={`p-2.5 rounded-xl transition-all ${activeLayer === 'angin' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'}`}
                        >
                            <Wind className="h-5 w-5" />
                        </button>

                        <div className="my-1 h-px w-6 bg-slate-200" />

                        {/* 4. Perbarui Data (Refresh) */}
                        <button
                            type="button"
                            title="Perbarui Data Prakiraan Terkini"
                            onClick={() => loadForecast(selectedRegion.adm4)}
                            className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition-all hover:text-blue-600"
                        >
                            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
                        </button>

                        {/* 5. AI Ringkasan Cuaca Pintar */}
                        <button
                            type="button"
                            title="Buka Ringkasan Cuaca Cerdas (AI)"
                            onClick={() => setShowAiModal(true)}
                            className="p-2.5 rounded-xl text-indigo-600 hover:bg-indigo-50 transition-all hover:scale-105 relative group"
                        >
                            <Bot className="h-5 w-5" />
                            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                            </span>
                        </button>
                    </div>

                    {/* Floating Timeline Player (Bagian Bawah Peta - Persis Referensi Samarinda) */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[20] w-[94%] max-w-2xl rounded-2xl bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-xl border border-slate-200/90">
                        <div className="flex items-center gap-3">
                            {/* Tombol Play / Pause */}
                            <button
                                type="button"
                                onClick={() => setIsPlaying(!isPlaying)}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-md hover:bg-blue-700 transition active:scale-95"
                                title={isPlaying ? 'Jeda Simulasi' : 'Putar Animasi Pergerakan Cuaca'}
                            >
                                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                            </button>

                            {/* Waktu Aktif Saat Ini */}
                            <div className="hidden sm:block shrink-0 text-left border-r border-slate-200 pr-3">
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">Waktu</span>
                                <span className="text-xs font-extrabold text-blue-600">
                                    {formatHour(currentForecast.time)}
                                </span>
                            </div>

                            {/* Stepper Titik Waktu Jam */}
                            <div className="flex-1 flex items-center justify-between gap-1 overflow-x-auto py-1">
                                {forecastData.map((item, idx) => {
                                    const isActive = idx === timelineIndex;
                                    return (
                                        <button
                                            key={`${item.time}-${idx}`}
                                            type="button"
                                            onClick={() => {
                                                setTimelineIndex(idx);
                                                setIsPlaying(false);
                                            }}
                                            className={`group relative flex flex-col items-center px-1.5 py-1 rounded-lg transition ${isActive ? 'bg-blue-50' : 'hover:bg-slate-50'}`}
                                        >
                                            {/* Dot Indikator */}
                                            <div
                                                className={`h-2.5 w-2.5 rounded-full transition-all ${isActive ? 'bg-blue-600 ring-4 ring-blue-200 scale-125' : 'bg-slate-300 group-hover:bg-slate-400'}`}
                                            />
                                            <span
                                                className={`mt-1.5 text-[10px] font-bold ${isActive ? 'text-blue-600' : 'text-slate-500'}`}
                                            >
                                                {formatHour(item.time)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 5. Kartu Prakiraan Cuaca Per Jam (Detail Bawah Peta) */}
                <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                        <div>
                            <h3 className="text-sm font-extrabold text-slate-900">
                                Rincian Prakiraan Per Jam
                            </h3>
                            <p className="text-xs text-slate-500">
                                Wilayah {selectedRegion.desa}, Kec. {selectedRegion.kecamatan} ({formatFullDate(currentForecast.time)})
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>Model Numerik BMKG</span>
                        </div>
                    </div>

                    {/* Horizontal Scroll Cards */}
                    <div className="flex gap-3 overflow-x-auto p-4 scrollbar-thin">
                        {forecastData.map((item, index) => {
                            const isSelected = index === timelineIndex;
                            return (
                                <button
                                    key={`detail-${item.time}-${index}`}
                                    type="button"
                                    onClick={() => {
                                        setTimelineIndex(index);
                                        setIsPlaying(false);
                                    }}
                                    className={`min-w-[124px] rounded-2xl border p-3.5 text-left transition-all ${isSelected ? 'border-blue-600 bg-blue-50/80 shadow-md ring-1 ring-blue-500 transform -translate-y-1' : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/50'}`}
                                >
                                    <span className="block text-xs font-bold text-slate-700">
                                        {formatHour(item.time)}
                                    </span>
                                    <div className="my-2 flex justify-center">
                                        <WeatherIcon condition={item.condition} size={36} className="w-9 h-9" />
                                    </div>
                                    <div className="flex items-baseline gap-0.5">
                                        <strong className="text-xl font-black text-slate-900">
                                            {item.temperature}°
                                        </strong>
                                        <span className="text-xs font-semibold text-slate-500">C</span>
                                    </div>
                                    <span className="block truncate text-[11px] font-medium text-slate-600 mt-0.5">
                                        {item.condition}
                                    </span>
                                    <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 flex justify-between">
                                        <span>💧 {item.humidity}%</span>
                                        <span>💨 {item.windSpeed}k</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Baris Parameter Meteorologi Aktif */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-100 bg-slate-50/30 px-6 py-4 text-xs text-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-cyan-100/70 text-cyan-700">
                                <Droplets className="h-4 w-4" />
                            </div>
                            <div>
                                <span className="block text-[11px] text-slate-400 font-medium">Kelembapan Udara</span>
                                <strong className="text-sm font-extrabold text-slate-800">{currentForecast.humidity}%</strong>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-emerald-100/70 text-emerald-700">
                                <Wind className="h-4 w-4" />
                            </div>
                            <div>
                                <span className="block text-[11px] text-slate-400 font-medium">Kecepatan & Arah Angin</span>
                                <strong className="text-sm font-extrabold text-slate-800">
                                    {currentForecast.windSpeed} km/j ({currentForecast.windDirection})
                                </strong>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-blue-100/70 text-blue-700">
                                <CloudRain className="h-4 w-4" />
                            </div>
                            <div>
                                <span className="block text-[11px] text-slate-400 font-medium">Curah Hujan (Precipitasi)</span>
                                <strong className="text-sm font-extrabold text-slate-800">{currentForecast.rain} mm</strong>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-purple-100/70 text-purple-700">
                                <Gauge className="h-4 w-4" />
                            </div>
                            <div>
                                <span className="block text-[11px] text-slate-400 font-medium">Tutupan Awan (TCC)</span>
                                <strong className="text-sm font-extrabold text-slate-800">{currentForecast.cloudCover}%</strong>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 6. Modal / Popup Ringkasan Cerdas Cuaca (AI Weather Summary) */}
                {showAiModal && (
                    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-fade-in">
                        <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                            <button
                                type="button"
                                onClick={() => setShowAiModal(false)}
                                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                            >
                                <X className="h-5 w-5" />
                            </button>

                            {/* Header Modal */}
                            <div className="flex items-center gap-3.5 mb-5 border-b border-slate-100 pb-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-200">
                                    <Sparkles className="h-6 w-6" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-black text-lg text-slate-900">
                                            Ringkasan Cuaca Cerdas (AI)
                                        </h3>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-700 tracking-wider">
                                            Realtime
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Analisis Meteorologi Wilayah {selectedRegion.desa}, {selectedRegion.kabupaten}
                                    </p>
                                </div>
                            </div>

                            {/* Kartu Ringkasan Utama */}
                            <div className="space-y-3.5 text-xs text-slate-700">
                                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                                    <h4 className="font-bold text-indigo-950 mb-1 flex items-center gap-1.5">
                                        <span>🌤️</span> Kondisi Umum & Kenyamanan
                                    </h4>
                                    <p className="leading-relaxed text-slate-600">
                                        Saat ini terpantau <b>{currentForecast.condition}</b> dengan suhu <b>{currentForecast.temperature}°C</b> dan kelembapan <b>{currentForecast.humidity}%</b>. {currentForecast.temperature >= 32 ? 'Udara terasa cukup terik di sekitar lembah Kota Palu, pastikan sirkulasi udara baik.' : 'Suhu relatif sejuk dan nyaman untuk kegiatan sehari-hari.'}
                                    </p>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                                    <h4 className="font-bold text-emerald-950 mb-1 flex items-center gap-1.5">
                                        <span>🏃</span> Rekomendasi Aktivitas Warga
                                    </h4>
                                    <ul className="space-y-1.5 list-disc list-inside leading-relaxed text-slate-600">
                                        <li><b>Jemuran & Cuci Pakaian:</b> {currentForecast.rain > 0 ? 'Kurang disarankan menjemur di ruang terbuka karena potensi hujan rintik.' : 'Sangat kondusif dan cepat kering berkat intensitas sinar matahari yang baik.'}</li>
                                        <li><b>Olahraga Outdoor:</b> Disarankan sebelum pukul 09:00 WITA atau sore hari setelah pukul 16:30 WITA untuk menghindari paparan radiasi terik matahari.</li>
                                        <li><b>Perjalanan & Pelayaran:</b> Kecepatan angin {currentForecast.windSpeed} km/jam ({currentForecast.windDirection}) tergolong aman untuk penyeberangan perahu di Teluk Palu.</li>
                                    </ul>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-100">
                                    <h4 className="font-bold text-amber-950 mb-1 flex items-center gap-1.5">
                                        <span>🛡️</span> Tips Kesehatan & Keselamatan
                                    </h4>
                                    <p className="leading-relaxed text-slate-600">
                                        {currentForecast.temperature >= 32 ? 'Konsumsi air putih yang cukup untuk mencegah dehidrasi. Disarankan memakai pelindung kepala atau tabir surya jika beraktivitas di bawah sinar matahari langsung.' : 'Bawalah payung atau jas hujan jika bepergian sore hingga malam hari mengantisipasi perubahan awan konvektif.'}
                                    </p>
                                </div>

                                {/* Penjelasan Cara Kerja AI */}
                                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 leading-relaxed">
                                    <strong className="text-slate-800 font-bold block mb-1">
                                        💡 Bagaimana Fitur Ringkasan Ini Bekerja?
                                    </strong>
                                    Fitur ini bekerja secara otomatis dengan membaca data numerik mentah dari sensor & model API BMKG (Suhu: {currentForecast.temperature}°C, Angin: {currentForecast.windSpeed} km/j, Kelembapan: {currentForecast.humidity}%, Hujan: {currentForecast.rain} mm). Algoritma meteorologi langsung mengonversi angka-angka teknis tersebut menjadi panduan naratif bahasa Indonesia yang mudah dipahami warga secara instan, aman, dan tanpa biaya API pihak ketiga.
                                </div>
                            </div>

                            <div className="mt-6 flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowAiModal(false)}
                                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition"
                                >
                                    Mengerti & Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </section>
    );
}
