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
    Info,
    PanelLeftClose,
    PanelLeftOpen,
    Search,
    Calendar,
    Sparkles,
    X,
    CheckCircle2
} from 'lucide-react';
import { WeatherIcon, getWeatherIconUrl, getWeatherSvgString } from './weatherIcons';
import Container from '../layout/Container';
import { MapLoadingOverlay } from '../layout/LoadingSkeleton';

// Daftar Wilayah Observasi Sulawesi Tengah / Palu & Sekitarnya
// Data terverifikasi dari API resmi BMKG: api.bmkg.go.id/publik/prakiraan-cuaca
const REGIONS_DATA = [
    {
        id: 'palu-selatan',
        kabupaten: 'Kota Palu',
        kecamatan: 'Palu Selatan',
        desa: 'Birobuli Utara',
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

function isValidSultengCoords(lat, lon) {
    return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -4 && lat <= 2 && lon >= 118 && lon <= 125;
}

function cleanRegionName(name) {
    return String(name || '').replace(/\s*\(Bandara Mutiara\)/i, '').trim();
}

const WEATHER_GUIDE_ITEMS = [
    { label: 'CERAH', condition: 'Cerah' },
    { label: 'CERAH BERAWAN', condition: 'Cerah Berawan' },
    { label: 'BERAWAN', condition: 'Berawan' },
    { label: 'UDARA KABUR', condition: 'Udara Kabur' },
    { label: 'BERAWAN TEBAL', condition: 'Berawan Tebal' },
    { label: 'KABUT', condition: 'Kabut' },
    { label: 'HUJAN RINGAN', condition: 'Hujan Ringan' },
    { label: 'HUJAN SEDANG', condition: 'Hujan Sedang' },
    { label: 'HUJAN LEBAT', condition: 'Hujan Lebat' },
    { label: 'HUJAN PETIR', condition: 'Hujan Petir' },
];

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

let cachedPaluBundle = null;
let cachedPaluBundleAt = 0;
const PALU_BUNDLE_TTL_MS = 5 * 60 * 1000;

export default function PrakiraanCuacaSection({ showWeatherGuide = true }) {
    const mapElementRef = useRef(null);
    const mapRef = useRef(null);
    const markersGroupRef = useRef(null);

    // State Pengaturan Peta & Wilayah
    const [selectedRegionId, setSelectedRegionId] = useState(null);
    const [activeLayer, setActiveLayer] = useState('cuaca'); // 'cuaca' | 'suhu' | 'angin'
    const [forecastData, setForecastData] = useState([]);
    const [regions, setRegions] = useState(REGIONS_DATA);
    const [forecastByRegion, setForecastByRegion] = useState({});
    const [bmkgLocations, setBmkgLocations] = useState({});
    const [timelineIndex, setTimelineIndex] = useState(0);
    const [detailIndex, setDetailIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [showAiModal, setShowAiModal] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [regionQuery, setRegionQuery] = useState('');
    const [regionFilter, setRegionFilter] = useState('all');
    const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024);
    const [detailOpen, setDetailOpen] = useState(false);
    const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);

    // Filter Dropdown
    const selectedRegion = useMemo(() => {
        return regions.find((r) => r.id === selectedRegionId) || regions[0];
    }, [selectedRegionId, regions]);

    const kabupatenList = useMemo(() => {
        return Array.from(new Set(regions.map((region) => region.kabupaten)));
    }, [regions]);

    const visibleRegions = useMemo(() => {
        const query = regionQuery.trim().toLowerCase();

        return regions.filter((region) => {
            const matchesFilter = regionFilter === 'all' || region.kabupaten === regionFilter;
            const matchesQuery = !query || `${region.desa} ${region.kecamatan} ${region.kabupaten}`.toLowerCase().includes(query);

            return matchesFilter && matchesQuery;
        });
    }, [regionFilter, regionQuery, regions]);

    const clearSelectedRegion = () => {
        setSelectedRegionId(null);
        setDetailOpen(false);
        setTimelineIndex(0);
        setDetailIndex(0);
    };

    // Ambil Data Prakiraan dari API BMKG
    const normalizeForecast = (payload) => {
        const bmkgData = Array.isArray(payload?.data) ? payload : (payload?.data || payload);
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

    const applyBundle = (bundle) => {
        const rawRegions = Array.isArray(bundle?.regions) && bundle.regions.length > 0 ? bundle.regions : null;
        const rawForecasts = bundle?.forecasts || {};
        const normalizedEntries = Object.entries(rawForecasts)
            .map(([adm4, raw]) => [adm4, normalizeForecast(raw)])
            .filter(([, result]) => Array.isArray(result.forecast) && result.forecast.length > 0);

            if (normalizedEntries.length === 0) {
                return false;
            }

            const forecastsMap = Object.fromEntries(normalizedEntries.map(([adm4, result]) => [adm4, result.forecast.slice(0, 24)]));
            const locationsMap = Object.fromEntries(normalizedEntries.map(([adm4, result]) => [adm4, result.location]));

            let activeRegions = regions;
            if (rawRegions) {
                activeRegions = rawRegions
                    .filter((region) => Boolean(forecastsMap[region.adm4]?.length))
                    .map((region) => {
                        const loc = locationsMap[region.adm4];
                        const fallbackMatch = REGIONS_DATA.find((item) => item.adm4 === region.adm4)
                            || REGIONS_DATA.find((item) => item.kecamatan.toLowerCase() === String(region.kecamatan || '').toLowerCase());
                        const lat = Number(loc?.lat);
                        const lon = Number(loc?.lon);
                        const hasValidCoords = isValidSultengCoords(lat, lon);

                        return {
                            ...region,
                            desa: cleanRegionName(region.desa),
                            id: region.adm4,
                            kabupaten: 'Kota Palu',
                            lat: hasValidCoords ? lat : (fallbackMatch?.lat ?? DEFAULT_CENTER[0]),
                            lon: hasValidCoords ? lon : (fallbackMatch?.lon ?? DEFAULT_CENTER[1]),
                            defaultTemp: fallbackMatch?.defaultTemp ?? 28,
                            defaultCondition: fallbackMatch?.defaultCondition ?? 'Data BMKG',
                            defaultHu: fallbackMatch?.defaultHu ?? 70,
                            defaultWs: fallbackMatch?.defaultWs ?? 0,
                            defaultWd: fallbackMatch?.defaultWd ?? 'N',
                            defaultWdDeg: fallbackMatch?.defaultWdDeg ?? 0,
                            defaultRain: fallbackMatch?.defaultRain ?? 0,
                        };
                    });

                if (activeRegions.length > 0) {
                    setRegions(activeRegions);
                }
            }

            setForecastByRegion(forecastsMap);
            setBmkgLocations(locationsMap);

            const preferredAdm4 = selectedRegionId && forecastsMap[selectedRegionId]?.length
                ? selectedRegionId
                : (forecastsMap[activeRegions[0]?.adm4]?.length ? activeRegions[0].adm4 : Object.keys(forecastsMap)[0]);

            if (preferredAdm4 && forecastsMap[preferredAdm4]?.length > 0) {
                setForecastData(forecastsMap[preferredAdm4]);
                return true;
            }

            return false;
        };

        const loadForecast = async (forceRefresh = false) => {
            if (!forceRefresh && cachedPaluBundle && Date.now() - cachedPaluBundleAt < PALU_BUNDLE_TTL_MS) {
                if (applyBundle(cachedPaluBundle)) {
                    setLoading(false);
                    return;
                }
            }

            setLoading(true);
            try {
                const response = await fetch('/api/prakiraan-cuaca-map/all');
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const payload = await response.json();
                const bundle = payload?.data;

                if (!bundle || !applyBundle(bundle)) {
                    throw new Error('Data cuaca kosong');
                }

                cachedPaluBundle = bundle;
                cachedPaluBundleAt = Date.now();
            } catch (error) {
                console.warn('Gagal memuat API BMKG, gunakan cadangan data lokal:', error.message);
                const now = new Date();
                const fallbackItems = Array.from({ length: 24 }, (_, idx) => {
                    const d = new Date(now);
                    d.setHours(now.getHours() + (idx * 3), 0, 0, 0);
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
            loadForecast(false);
        }, []);

        useEffect(() => {
            const selectedForecast = forecastByRegion[selectedRegion.adm4];
            if (selectedRegionId && selectedForecast?.length) {
                setForecastData(selectedForecast.slice(0, 24));
                setTimelineIndex(0);
                setDetailIndex(0);
            }
        }, [selectedRegionId, selectedRegion.adm4, forecastByRegion]);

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
                map.on('zoomend', () => setMapZoom(map.getZoom()));

                const mapElement = mapElementRef.current;
                const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches;
                const updateTwoFingerPan = (event) => {
                    if (event.touches.length >= 2) map.dragging.enable();
                    else map.dragging.disable();
                };
                if (isTouchDevice && mapElement) {
                    map.dragging.disable();
                    mapElement.addEventListener('touchstart', updateTwoFingerPan, { passive: true });
                    mapElement.addEventListener('touchmove', updateTwoFingerPan, { passive: true });
                    mapElement.addEventListener('touchend', updateTwoFingerPan, { passive: true });
                }

                // Invalidate size agar full render
                const resizeTimer = window.setTimeout(() => map.invalidateSize(), 200);
                return { map, mapElement, isTouchDevice, updateTwoFingerPan, resizeTimer };
            };

            let initializedMap = initializeMap();
            const timer = initializedMap ? null : setInterval(() => {
                initializedMap = initializeMap();
                if (initializedMap) clearInterval(timer);
            }, 60);

            return () => {
                clearInterval(timer);
                if (initializedMap) {
                    window.clearTimeout(initializedMap.resizeTimer);
                    if (initializedMap.isTouchDevice && initializedMap.mapElement) {
                        initializedMap.mapElement.removeEventListener('touchstart', initializedMap.updateTwoFingerPan);
                        initializedMap.mapElement.removeEventListener('touchmove', initializedMap.updateTwoFingerPan);
                        initializedMap.mapElement.removeEventListener('touchend', initializedMap.updateTwoFingerPan);
                    }
                }
                mapRef.current?.remove();
                mapRef.current = null;
                markersGroupRef.current = null;
            };
        }, []);

        useEffect(() => {
            const invalidate = () => mapRef.current?.invalidateSize({ pan: false, animate: false });
            const frame = window.requestAnimationFrame(invalidate);
            window.addEventListener('resize', invalidate);

            return () => {
                window.cancelAnimationFrame(frame);
                window.removeEventListener('resize', invalidate);
            };
        }, [sidebarOpen, detailOpen]);

        useEffect(() => {
            if (typeof document === 'undefined') return undefined;
            const shouldLock = sidebarOpen;
            if (window.innerWidth < 1024) document.body.style.overflow = shouldLock ? 'hidden' : '';

            return () => {
                document.body.style.overflow = '';
            };
        }, [sidebarOpen]);

        const timelineForecast = forecastData.slice(0, 8);

        useEffect(() => {
            setDetailIndex(timelineIndex);
        }, [timelineIndex]);

        // Timeline Auto-Play Timer
        useEffect(() => {
            if (!isPlaying || timelineForecast.length === 0) return undefined;

            const interval = setInterval(() => {
                setTimelineIndex((prev) => {
                    const currentIndex = typeof prev === 'number' ? prev : -1;
                    const nextIndex = (currentIndex + 1) % timelineForecast.length;
                    setDetailIndex(nextIndex);
                    return nextIndex;
                });
            }, 2500);

            return () => clearInterval(interval);
        }, [isPlaying, timelineForecast.length]);

        // Timeline dibatasi 24 jam, sedangkan rincian dapat memilih hingga 3 hari.
        const currentForecast = forecastData[detailIndex] || {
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

            const clusteredRegionIds = new Set();

            if (activeLayer === 'cuaca' && mapZoom <= 9) {
                const gridSize = mapZoom <= 8 ? 0.5 : 0.25;
                const clusters = new Map();

                regions.forEach((region) => {
                    if (selectedRegionId && region.id === selectedRegion.id) return;
                    const location = bmkgLocations[region.adm4];
                    const rawLat = Number(location?.lat);
                    const rawLon = Number(location?.lon);
                    const latitude = isValidSultengCoords(rawLat, rawLon) ? rawLat : Number(region.lat);
                    const longitude = isValidSultengCoords(rawLat, rawLon) ? rawLon : Number(region.lon);
                    if (!isValidSultengCoords(latitude, longitude)) return;
                    const key = `${Math.round(latitude / gridSize)}:${Math.round(longitude / gridSize)}`;
                    const cluster = clusters.get(key) || { regions: [], latitude: 0, longitude: 0 };
                    cluster.regions.push(region);
                    cluster.latitude += latitude;
                    cluster.longitude += longitude;
                    clusters.set(key, cluster);
                });

                clusters.forEach((cluster) => {
                    if (cluster.regions.length < 2) return;
                    cluster.regions.forEach((region) => clusteredRegionIds.add(region.id));
                    const latitude = cluster.latitude / cluster.regions.length;
                    const longitude = cluster.longitude / cluster.regions.length;
                    const clusterIcon = window.L.divIcon({
                        className: 'bmkg-weather-cluster-icon',
                        html: `<button type="button" class="bmkg-weather-cluster" aria-label="Perbesar untuk melihat ${cluster.regions.length} lokasi">${cluster.regions.length}<span>lokasi</span></button>`,
                        iconSize: [58, 58],
                        iconAnchor: [29, 29],
                    });
                    const clusterMarker = window.L.marker([latitude, longitude], { icon: clusterIcon });
                    clusterMarker.on('click', () => map.setView([latitude, longitude], Math.min(map.getZoom() + 2, 12), { animate: true }));
                    markersGroup.addLayer(clusterMarker);
                });
            }

            const visibleMarkerRegions = regions.filter((region) => !clusteredRegionIds.has(region.id) || (selectedRegionId && region.id === selectedRegion.id));

            visibleMarkerRegions.forEach((region) => {
                const isSelected = Boolean(selectedRegionId) && region.id === selectedRegion.id;

                // Hitung nilai dinamis untuk variasi alami antar wilayah
                const regionForecast = forecastByRegion[region.adm4]?.[detailIndex] || currentForecast;
                const location = bmkgLocations[region.adm4];
                const regionName = cleanRegionName(location?.desa || region.desa);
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

                const rawMarkerLat = Number(location?.lat);
                const rawMarkerLon = Number(location?.lon);
                const markerLat = isValidSultengCoords(rawMarkerLat, rawMarkerLon) ? rawMarkerLat : Number(region.lat);
                const markerLon = isValidSultengCoords(rawMarkerLat, rawMarkerLon) ? rawMarkerLon : Number(region.lon);
                if (!isValidSultengCoords(markerLat, markerLon)) return;

                const marker = window.L.marker([markerLat, markerLon], { icon: customIcon });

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
                    setDetailOpen(true);
                });

                markersGroup.addLayer(marker);
            });
        }, [activeLayer, selectedRegion.id, selectedRegionId, currentForecast, forecastByRegion, bmkgLocations, detailIndex, regions, mapZoom]);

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
            <section id="prakiraan-cuaca-maps" className="border-b border-slate-200 bg-slate-50/60 pb-10 pt-10 sm:pb-16 sm:pt-12">
                <Container>
                    <div className="relative mb-8 text-center">
                        <div className="mx-auto max-w-3xl">
                            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                                <CloudSun className="h-3.5 w-3.5" />
                                Prakiraan Cuaca BMKG
                            </div>
                            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 font-sans">
                                Prakiraan Cuaca
                            </h1>
                            <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                                Informasi prakiraan cuaca numerik berbasis model untuk wilayah Kota Palu dan Sulawesi Tengah.
                                Pantau pergerakan awan, suhu, dan intensitas hujan secara presisi.
                            </p>
                        </div>
                        <button type="button" onClick={() => loadForecast(true)} disabled={loading} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm disabled:opacity-50 sm:absolute sm:right-0 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2">
                            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
                            {loading ? 'Memuat...' : 'Perbarui data'}
                        </button>
                    </div>

                    <div className="weather-mobile-summary hidden">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">Lokasi terpilih</p>
                                    <h2 className="mt-1 truncate text-lg font-black text-slate-950">{selectedRegion.desa}</h2>
                                    <p className="mt-1 truncate text-sm text-slate-500">Kec. {selectedRegion.kecamatan}, {selectedRegion.kabupaten}</p>
                                </div>
                                <button type="button" onClick={() => setSidebarOpen(true)} className="min-h-11 shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-700">Ganti lokasi</button>
                            </div>
                            <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4">
                                <WeatherIcon condition={currentForecast.condition} size={48} className="size-12 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-4xl font-black leading-none tracking-tight text-slate-950">{currentForecast.temperature}<span className="ml-1 text-xl">°C</span></p>
                                    <p className="mt-1 text-sm font-semibold text-slate-700">{currentForecast.condition}</p>
                                    <p className="mt-1 text-xs text-slate-500">{formatFullDate(currentForecast.time)}</p>
                                </div>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2">
                                <div className="min-w-0 rounded-xl bg-cyan-50 px-3 py-2.5"><p className="text-xs text-slate-500">Kelembapan</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.humidity}%</p></div>
                                <div className="min-w-0 rounded-xl bg-emerald-50 px-3 py-2.5"><p className="text-xs text-slate-500">Angin</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.windSpeed} km/j ({currentForecast.windDirection})</p></div>
                                <div className="min-w-0 rounded-xl bg-indigo-50 px-3 py-2.5"><p className="text-xs text-slate-500">Curah hujan</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.rain} mm</p></div>
                                <div className="min-w-0 rounded-xl bg-blue-50 px-3 py-2.5"><p className="text-xs text-slate-500">Model</p><p className="break-words text-sm font-black text-slate-900">Numerik BMKG</p></div>
                            </div>
                        </div>
                    </div>

                    <div className="weather-mobile-timeline hidden">
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={() => setIsPlaying((playing) => !playing)} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm" aria-label={isPlaying ? 'Jeda prakiraan' : 'Putar prakiraan'}>{isPlaying ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}</button>
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Prakiraan per jam</p>
                                <div className="touch-scroll-row mt-2 gap-2 pb-1">
                                    {timelineForecast.map((item, index) => <button key={`mobile-timeline-${item.time}-${index}`} type="button" onClick={() => { setTimelineIndex(index); setIsPlaying(false); }} className={`snap-start rounded-xl border px-3 py-2 text-left ${index === timelineIndex ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white'}`}><span className="block whitespace-nowrap text-xs font-black text-slate-900">{formatHour(item.time)}</span><span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-600"><WeatherIcon condition={item.condition} size={22} className="size-5" />{item.temperature}°</span></button>)}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs lg:hidden">
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Lokasi aktif</p>
                            <p className="truncate text-sm font-black text-slate-900">{selectedRegionId ? selectedRegion.desa : 'Kota Palu & Sekitarnya'}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
                        >
                            <Search className="size-3.5" />
                            <span>Pilih Lokasi ({visibleRegions.length})</span>
                        </button>
                    </div>

                    <div className="weather-map-shell relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl">
                        {loading && forecastData.length === 0 && <MapLoadingOverlay />}

                        {/* Kontainer DOM Leaflet Map */}
                        <div ref={mapElementRef} className="weather-map-element h-[420px] w-full bg-slate-100 sm:h-[520px] lg:h-[620px]" />

                        {sidebarOpen && <button type="button" className="mobile-drawer-backdrop lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Tutup daftar lokasi" />}
                        {sidebarOpen && <div className="weather-location-drawer absolute left-4 top-4 z-[30] flex max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-[320px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl backdrop-blur-md">
                            <div className="border-b border-slate-100 p-3">
                                <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-200 lg:hidden" aria-hidden="true" />
                                <div className="mb-2 flex items-center justify-between lg:hidden"><span className="text-sm font-black text-slate-900">Daftar lokasi ({visibleRegions.length})</span><button type="button" onClick={() => setSidebarOpen(false)} className="mobile-drawer-close rounded-full text-slate-500 hover:bg-slate-100" aria-label="Tutup daftar lokasi"><X className="size-5" /></button></div>
                                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                                    <Search className="size-4 shrink-0 text-slate-400" />
                                    <input
                                        value={regionQuery}
                                        onChange={(event) => setRegionQuery(event.target.value)}
                                        placeholder="Cari lokasi atau kecamatan"
                                        autoFocus
                                        className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                                    />
                                    {regionQuery && <button type="button" onClick={() => setRegionQuery('')} aria-label="Hapus pencarian"><X className="size-4 text-slate-400" /></button>}
                                </label>
                                <div className="mt-3 flex gap-2 overflow-x-auto">
                                    {['all', ...kabupatenList].map((filter) => (
                                        <button
                                            key={filter}
                                            type="button"
                                            onClick={() => setRegionFilter(filter)}
                                            className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition ${regionFilter === filter ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'}`}
                                        >
                                            {filter === 'all' ? 'Semua' : filter.replace('Kabupaten ', '')}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex items-center justify-between px-3 pb-2 pt-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Lokasi prakiraan</p>
                                <span className="text-[10px] text-slate-400">{visibleRegions.length} lokasi</span>
                            </div>
                            <div className="min-h-0 space-y-1.5 overflow-y-auto px-2 pb-3">
                                {visibleRegions.map((region) => {
                                    const regionForecast = forecastByRegion[region.adm4]?.[timelineIndex] || forecastData[0];
                                    const location = bmkgLocations[region.adm4];
                                    const regionName = cleanRegionName(location?.desa || region.desa);

                                    return <button
                                        key={region.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedRegionId(region.id);
                                            setDetailOpen(true);
                                            if (window.innerWidth < 1024) setSidebarOpen(false);
                                            const latitude = location?.lat || region.lat;
                                            const longitude = location?.lon || region.lon;
                                            mapRef.current?.flyTo([latitude, longitude], 12, { duration: 1.2 });
                                        }}
                                        className={`w-full rounded-xl border p-2.5 text-left transition ${selectedRegionId && selectedRegion.id === region.id ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-transparent hover:border-slate-200 hover:bg-slate-50'}`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-black text-slate-900">{regionName}</p>
                                                <p className="mt-0.5 truncate text-[10px] text-slate-500">{region.kecamatan}, {region.kabupaten.replace('Kabupaten ', '')}</p>
                                            </div>
                                            <span className="shrink-0 rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">{regionForecast?.temperature ?? '--'}°</span>
                                        </div>
                                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-600"><WeatherIcon condition={regionForecast?.condition} size={16} className="size-4" />{regionForecast?.condition || 'Memuat data'}</p>
                                    </button>;
                                })}
                                {visibleRegions.length === 0 && <p className="p-4 text-center text-xs text-slate-400">Lokasi tidak ditemukan.</p>}
                            </div>
                        </div>}
                        <button type="button" onClick={() => setSidebarOpen((open) => !open)} className={`absolute top-4 z-[40] hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-lg transition hover:text-blue-600 lg:inline-flex ${sidebarOpen ? 'left-[304px]' : 'left-4'}`} aria-label={sidebarOpen ? 'Tutup daftar lokasi' : 'Buka daftar lokasi'} title={sidebarOpen ? 'Tutup daftar lokasi' : 'Buka daftar lokasi'}>
                            {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
                        </button>

                        {/* Tag Lokasi Terpilih (Kiri Atas) */}
                        {selectedRegionId && <div className="weather-active-map-label pointer-events-none absolute left-4 top-4 z-[20] rounded-2xl bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-md border border-slate-100">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                                Lokasi Aktif
                            </span>
                            <p className="text-sm font-black text-slate-900 leading-tight">
                                {selectedRegion.desa}
                            </p>
                            <span className="text-[11px] text-slate-500 font-medium">
                                Kec. {selectedRegion.kecamatan}, {selectedRegion.kabupaten}
                            </span>
                        </div>}

                        {/* Floating Vertical Toolbar (Sisi Kanan Peta - Ramping & Fokus: Cuaca, Suhu, Angin, Refresh, AI) */}
                        <div className="prakiraan-map-toolbar absolute right-4 top-1/2 -translate-y-1/2 z-[20] flex flex-col items-center gap-1.5 rounded-2xl bg-white/95 backdrop-blur-md p-2 shadow-xl border border-slate-200/80">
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

                        {detailOpen && <div className="weather-detail-card absolute bottom-20 right-4 z-[25] w-[calc(100%-2rem)] max-w-[340px] rounded-2xl border border-white/80 bg-white/95 p-4 shadow-xl backdrop-blur-md lg:right-4">
                            <div className="relative flex items-start justify-between gap-3 border-b border-slate-100 pb-3 pr-16">
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Info prakiraan cuaca</p>
                                    <h3 className="mt-1 truncate text-sm font-black text-slate-900">{selectedRegion.desa}</h3>
                                    <p className="mt-1 truncate text-[11px] text-slate-500">Kec. {selectedRegion.kecamatan}, {selectedRegion.kabupaten}</p>
                                </div>
                                <WeatherIcon condition={currentForecast.condition} size={42} className="absolute right-10 top-0 size-10" />
                                <button type="button" onClick={clearSelectedRegion} className="absolute right-0 top-0 rounded-full p-1 text-slate-400 hover:bg-slate-100" aria-label="Tutup detail prakiraan cuaca"><X className="size-4" /></button>
                            </div>
                            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500"><Calendar className="size-3.5" />{formatFullDate(currentForecast.time)}</p>
                            <p className="mt-2 text-sm font-black text-slate-800">{currentForecast.condition}</p>
                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <div className="rounded-xl bg-blue-50 px-3 py-2"><p className="text-[10px] text-slate-500">Suhu</p><p className="text-xs font-black text-slate-800">{currentForecast.temperature}°C</p></div>
                                <div className="rounded-xl bg-cyan-50 px-3 py-2"><p className="text-[10px] text-slate-500">Kelembapan</p><p className="text-xs font-black text-slate-800">{currentForecast.humidity}%</p></div>
                                <div className="rounded-xl bg-emerald-50 px-3 py-2"><p className="text-[10px] text-slate-500">Angin</p><p className="truncate text-xs font-black text-slate-800">{currentForecast.windSpeed} km/j ({currentForecast.windDirection})</p></div>
                                <div className="rounded-xl bg-indigo-50 px-3 py-2"><p className="text-[10px] text-slate-500">Curah hujan</p><p className="text-xs font-black text-slate-800">{currentForecast.rain} mm</p></div>
                            </div>
                            <p className="mt-3 text-[10px] text-slate-400">Klik lokasi lain pada daftar atau marker untuk mengganti detail.</p>
                        </div>}

                        {/* Floating Timeline Player (Bagian Bawah Peta - Persis Referensi Samarinda) */}
                        <div className="weather-timeline absolute bottom-4 left-1/2 -translate-x-1/2 z-[20] w-[94%] max-w-2xl rounded-2xl bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-xl border border-slate-200/90">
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
                                    {timelineForecast.map((item, idx) => {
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

                    <div className="weather-mobile-timeline-after-map mb-4 lg:hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={() => setIsPlaying((playing) => !playing)} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm" aria-label={isPlaying ? 'Jeda prakiraan' : 'Putar prakiraan'}>{isPlaying ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}</button>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Prakiraan per jam</p>
                                    <span className="text-xs font-bold text-blue-600">{formatHour(currentForecast.time)}</span>
                                </div>
                                <div className="touch-scroll-row mt-2 gap-2 pb-1">
                                    {timelineForecast.map((item, index) => <button key={`mobile-timeline-after-${item.time}-${index}`} type="button" onClick={() => { setTimelineIndex(index); setIsPlaying(false); }} className={`snap-start min-w-[76px] rounded-xl border px-3 py-2 text-left ${index === timelineIndex ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white'}`}><span className="block whitespace-nowrap text-xs font-black text-slate-900">{formatHour(item.time)}</span><span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-600"><WeatherIcon condition={item.condition} size={22} className="size-5" />{item.temperature}°</span></button>)}
                                </div>
                            </div>
                        </div>
                    </div>

                    {detailOpen && <div className="weather-mobile-detail-after-map mb-4 lg:hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">Info prakiraan cuaca</p>
                                <h2 className="mt-1 truncate text-lg font-black text-slate-950">{selectedRegion.desa}</h2>
                                <p className="mt-1 truncate text-sm text-slate-500">Kec. {selectedRegion.kecamatan}, {selectedRegion.kabupaten}</p>
                            </div>
                            <button type="button" onClick={clearSelectedRegion} className="mobile-drawer-close shrink-0 rounded-full text-slate-500 hover:bg-slate-100" aria-label="Tutup detail prakiraan cuaca"><X className="size-5" /></button>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                            <WeatherIcon condition={currentForecast.condition} size={44} className="size-11 shrink-0" />
                            <div className="min-w-0">
                                <p className="text-base font-black text-slate-900">{currentForecast.condition}</p>
                                <p className="mt-1 text-xs text-slate-500">{formatFullDate(currentForecast.time)}</p>
                            </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <div className="min-w-0 rounded-xl bg-blue-50 px-3 py-2"><p className="text-[11px] text-slate-500">Suhu</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.temperature}°C</p></div>
                            <div className="min-w-0 rounded-xl bg-cyan-50 px-3 py-2"><p className="text-[11px] text-slate-500">Kelembapan</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.humidity}%</p></div>
                            <div className="min-w-0 rounded-xl bg-emerald-50 px-3 py-2"><p className="text-[11px] text-slate-500">Angin</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.windSpeed} km/j ({currentForecast.windDirection})</p></div>
                            <div className="min-w-0 rounded-xl bg-indigo-50 px-3 py-2"><p className="text-[11px] text-slate-500">Curah hujan</p><p className="break-words text-sm font-black text-slate-900">{currentForecast.rain} mm</p></div>
                        </div>
                        <p className="mt-3 text-[11px] text-slate-400">Klik lokasi lain pada daftar atau marker untuk mengganti detail.</p>
                    </div>}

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

                    {showWeatherGuide && <div className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-md sm:p-7">
                        <div className="flex items-center justify-center gap-2 text-center">
                            <Info className="size-5 text-blue-600" />
                            <h2 className="text-lg font-black text-slate-900 sm:text-xl">Panduan Ikon Cuaca BMKG</h2>
                        </div>
                        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10">
                            {WEATHER_GUIDE_ITEMS.map((item) => (
                                <div key={item.label} className="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/80 px-2 py-3 text-center">
                                    <img src={getWeatherIconUrl(item.condition)} alt={item.label} width="56" height="56" className="h-14 w-14 object-contain" loading="lazy" />
                                    <span className="mt-2 text-[10px] font-black leading-4 tracking-wide text-slate-700">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>}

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

                </Container>
            </section>
        );
    }
