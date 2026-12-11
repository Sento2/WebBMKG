import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Compass, Droplets, Eye, Info, PanelLeftClose, PanelLeftOpen, RefreshCw, Search, Ship, Thermometer, Waves, Wind, X } from 'lucide-react';
import { fetchOfficialMarineWeather, marineForecastTimestamp, OFFICIAL_MARINE_URL } from '../../services/api';
import Container from '../layout/Container';
import { MapLoadingOverlay } from '../layout/LoadingSkeleton';
import { WeatherIcon } from './weatherIcons';

const MARINE_GEOJSON_URL = 'https://maritim.bmkg.go.id/marine2026-data/meta/wilmetos.min.geojson';
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
});

const WAVE_LEGEND = [
    { label: 'Tenang (0 - 0.5m)', color: '#60a5fa' },
    { label: 'Rendah (0.5 - 1.25m)', color: '#4ade80' },
    { label: 'Sedang (1.25 - 2.5m)', color: '#fde047' },
    { label: 'Tinggi (2.5 - 4m)', color: '#fb923c' },
    { label: 'Sangat Tinggi (>4m)', color: '#ef4444' },
];

function formatMarineDate(value) {
    const timestamp = marineForecastTimestamp(value);

    return Number.isFinite(timestamp) ? `${dateFormatter.format(timestamp)} WITA` : 'Belum tersedia';
}

function waveColor(category) {
    const value = typeof category === 'string' ? category.toLowerCase() : '';

    if (value.includes('sangat') || value.includes('tinggi') || value.includes('ekstrem')) return '#ef4444';
    if (value.includes('sedang')) return '#fde047';
    if (value.includes('rendah')) return '#4ade80';
    if (value.includes('tenang')) return '#60a5fa';

    return '#94a3b8';
}

function marineRegionStyle(category, isSelected, isHovered = false) {
    if (isSelected) {
        return { color: '#c2410c', weight: 3, fillColor: '#facc15', fillOpacity: 0.75 };
    }

    if (isHovered) {
        return { color: '#0e7490', weight: 3, fillColor: '#22d3ee', fillOpacity: 0.68 };
    }

    return { color: '#0369a1', weight: 2, fillColor: waveColor(category), fillOpacity: 0.45 };
}

function locationTypeLabel(type) {
    return type === 'pelabuhan' ? 'Info Cuaca Pelabuhan' : 'Info Cuaca Perairan';
}

function MarineMetric({ icon: Icon, label, value, color }) {
    return <div className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2"><Icon className={`size-3.5 shrink-0 ${color}`} /><div className="min-w-0"><p className="text-[9px] font-medium text-slate-500">{label}</p><p className="truncate text-[11px] font-bold text-slate-800">{value || '--'}</p></div></div>;
}

function marinePortIcon(active, category) {
    const color = waveColor(category);

    return window.L.divIcon({
        className: 'bmkg-marine-port-marker',
        html: `<div class="bmkg-marine-port-marker__pin${active ? ' is-active' : ''}" style="--marine-marker-color:${color}">
            <svg viewBox="0 0 48 48" aria-hidden="true">
                <path d="M10 27h28l-4 8H14l-4-8Z" fill="currentColor" opacity=".95" />
                <path d="M14 27h20l-3-5H17l-3 5Zm7-5v-7h6v7" fill="none" stroke="white" stroke-width="2.5" stroke-linejoin="round" />
                <path d="M8 38c4 3 7 3 11 0 4 3 7 3 11 0 4 3 7 3 10 0" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" />
            </svg>
        </div>`,
        iconSize: active ? [48, 48] : [42, 42],
        iconAnchor: active ? [24, 24] : [21, 21],
    });
}

function marinePopupContent(location, period) {
    return `<div class="min-w-[230px] p-1 text-slate-800">
        <div class="mb-3 border-b border-slate-100 pb-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-cyan-700">${locationTypeLabel(location.type)}</p>
            <h4 class="mt-1 text-sm font-black text-slate-900">${location.name}</h4>
            <p class="mt-1 text-[11px] text-slate-500">${formatMarineDate(period?.time)}</p>
        </div>
        <div class="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><span class="text-lg">🌦️</span>${period?.weather || '--'}</div>
        <div class="space-y-2 text-xs text-slate-600">
            <div class="flex justify-between gap-4"><span>Gelombang</span><strong class="text-slate-900">${period?.wave_cat || '--'} (${period?.wave_height ?? '--'} m)</strong></div>
            <div class="flex justify-between gap-4"><span>Angin</span><strong class="text-slate-900">${period?.wind_speed ?? '--'} kts (${period?.wind_from || '--'})</strong></div>
            <div class="flex justify-between gap-4"><span>Arus laut</span><strong class="text-slate-900">${period?.current_speed ?? '--'} kts (${period?.current_to || '--'})</strong></div>
            <div class="flex justify-between gap-4"><span>Suhu / RH</span><strong class="text-slate-900">${period?.temp_avg ?? '--'}°C / ${period?.rh_avg ?? '--'}%</strong></div>
            ${period?.wind_gust ? `<div class="flex justify-between gap-4"><span>Hembusan</span><strong class="text-slate-900">${period.wind_gust} kts</strong></div>` : ''}
            ${period?.visibility ? `<div class="flex justify-between gap-4"><span>Visibilitas</span><strong class="text-slate-900">${period.visibility} km</strong></div>` : ''}
            ${period?.tides !== undefined ? `<div class="flex justify-between gap-4"><span>Pasang surut</span><strong class="text-slate-900">${period.tides} m</strong></div>` : ''}
        </div>
    </div>`;
}

export default function CuacaMaritimSection() {
    const mapElementRef = useRef(null);
    const mapRef = useRef(null);
    const [mapReady, setMapReady] = useState(false);
    const [regionFeatures, setRegionFeatures] = useState([]);
    const [locations, setLocations] = useState([]);
    const [selectedLocationId, setSelectedLocationId] = useState('P.AC.03');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [forecastError, setForecastError] = useState('');
    const [mapError, setMapError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [locationGroup, setLocationGroup] = useState('perairan');
    const [query, setQuery] = useState('');
    const [hoveredLocationId, setHoveredLocationId] = useState(null);
    const [detailOpen, setDetailOpen] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024);
    const initialBoundsSetRef = useRef(false);

    const selectedLocation = useMemo(() => locations.find((location) => location.code === selectedLocationId) || locations[0], [locations, selectedLocationId]);
    const selected = selectedLocation?.forecast[selectedIndex];

    const focusMapLocation = (location) => {
        const map = mapRef.current;
        if (!map || !location) return;

        const feature = regionFeatures.find((item) => item.properties?.ID_MAR === location.code);

        if (feature) {
            const bounds = window.L.geoJSON(feature).getBounds();
            if (bounds.isValid()) {
                map.flyToBounds(bounds, { padding: [40, 40], maxZoom: 9, duration: 0.6 });
                return;
            }
        }

        if (location.coordinates) {
            map.flyTo([location.coordinates[1], location.coordinates[0]], 11, { animate: true, duration: 0.6 });
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 20000);
        let disposed = false;

        setLoading(true);
        setForecastError('');
        setLocations([]);

        fetchOfficialMarineWeather(controller.signal)
            .then((result) => {
                if (disposed) return;

                const now = Date.now();
                const defaultLocation = result.locations.find((location) => location.code === 'P.AC.03') || result.locations[0];
                const currentIndex = defaultLocation?.forecast.findLastIndex((period) => marineForecastTimestamp(period.time) <= now) ?? 0;

                setLocations(result.locations);
                setSelectedLocationId(defaultLocation?.code || 'P.AC.03');
                setSelectedIndex(Math.max(currentIndex, 0));
            })
            .catch((error) => {
                if (!disposed) setForecastError(error.name === 'AbortError' ? 'BMKG belum merespons. Silakan coba perbarui data.' : error.message);
            })
            .finally(() => {
                window.clearTimeout(timeout);
                if (!disposed) setLoading(false);
            });

        return () => {
            disposed = true;
            controller.abort();
            window.clearTimeout(timeout);
        };
    }, [refreshKey]);

    useEffect(() => {
        const controller = new AbortController();

        fetch(MARINE_GEOJSON_URL, { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error('Batas wilayah perairan tidak dapat dimuat.');

                return response.json();
            })
            .then((geojson) => {
                const features = geojson.features?.filter((item) => item.properties?.provinsi === 'Sulawesi Tengah') || [];

                if (!features.length) throw new Error('Wilayah perairan Sulawesi Tengah tidak ditemukan.');
                setRegionFeatures(features);
            })
            .catch((error) => {
                if (error.name !== 'AbortError') setMapError(error.message);
            });

        return () => controller.abort();
    }, []);

    useEffect(() => {
        let timer;
        let attempts = 0;

        const initialize = () => {
            if (!window.L || !mapElementRef.current) return false;

            const map = window.L.map(mapElementRef.current, { zoomControl: false }).setView([-0.72, 119.78], 9);
            window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
            window.L.control.zoom({ position: 'topright' }).addTo(map);
            mapRef.current = map;
            const mapElement = mapElementRef.current;
            const updateTwoFingerPan = (event) => {
                if (event.touches.length >= 2) map.dragging.enable();
                else map.dragging.disable();
            };
            if (window.matchMedia?.('(pointer: coarse)').matches && mapElement) {
                map.dragging.disable();
                mapElement.addEventListener('touchstart', updateTwoFingerPan, { passive: true });
                mapElement.addEventListener('touchmove', updateTwoFingerPan, { passive: true });
                mapElement.addEventListener('touchend', updateTwoFingerPan, { passive: true });
            }
            setMapReady(true);

            return true;
        };

        if (!initialize()) {
            timer = window.setInterval(() => {
                if (initialize()) {
                    window.clearInterval(timer);
                } else if (++attempts >= 200) {
                    window.clearInterval(timer);
                    setMapError('Peta tidak dapat dimuat. Prakiraan tetap tersedia di panel informasi.');
                }
            }, 50);
        }

        return () => {
            window.clearInterval(timer);
            mapRef.current?.remove();
            mapRef.current = null;
        };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        const element = mapElementRef.current;

        if (!mapReady || !map || !element) return undefined;

        const invalidateMapSize = () => map.invalidateSize({ pan: false, animate: false });
        const frame = window.requestAnimationFrame(invalidateMapSize);
        const firstRefresh = window.setTimeout(invalidateMapSize, 100);
        const secondRefresh = window.setTimeout(invalidateMapSize, 500);
        const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(invalidateMapSize) : null;

        resizeObserver?.observe(element);

        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(firstRefresh);
            window.clearTimeout(secondRefresh);
            resizeObserver?.disconnect();
        };
    }, [mapReady, locations.length, selectedLocationId, detailOpen, sidebarOpen]);

    useEffect(() => {
        const map = mapRef.current;

        if (!mapReady || !map) return undefined;

        const layers = [];
        const areaLocations = locations.filter((location) => location.type === 'perairan');
        const ports = locations.filter((location) => location.type === 'pelabuhan');
        const areaFeatureCollection = regionFeatures.filter((feature) => areaLocations.some((location) => location.code === feature.properties?.ID_MAR));

        areaFeatureCollection.forEach((feature) => {
            const areaLocation = areaLocations.find((location) => location.code === feature.properties?.ID_MAR);
            const period = areaLocation?.forecast[selectedIndex] || areaLocation?.forecast[0];
            const regionLayer = window.L.geoJSON(feature, {
                style: marineRegionStyle(period?.wave_cat, areaLocation?.code === selectedLocationId, areaLocation?.code === hoveredLocationId),
                onEachFeature: (_, layer) => {
                    layer.bindTooltip(`<strong>${areaLocation?.name}</strong><br />${period?.weather || 'Prakiraan belum tersedia'}<br />Gelombang: ${period?.wave_cat || '--'} (${period?.wave_height ?? '--'} m)`, { sticky: true });
                    layer.on('mouseover', () => {
                        layer.setStyle(marineRegionStyle(period?.wave_cat, areaLocation?.code === selectedLocationId, true));
                        layer.bringToFront();
                    });
                    layer.on('mouseout', () => {
                        layer.setStyle(marineRegionStyle(period?.wave_cat, areaLocation?.code === selectedLocationId));
                    });
                    layer.on('click', () => {
                        setSelectedLocationId(areaLocation.code);
                        setLocationGroup((group) => (group === 'pelabuhan' ? 'perairan' : group));
                        setDetailOpen(true);
                        const bounds = layer.getBounds();
                        if (bounds.isValid()) map.flyToBounds(bounds, { padding: [40, 40], maxZoom: 9, duration: 0.6 });
                    });
                },
            }).addTo(map);
            layers.push(regionLayer);
        });

        ports.forEach((port) => {
            const portForecast = port.forecast[selectedIndex] || port.forecast[0];
            const isSelected = port.code === selectedLocationId;
            const marker = window.L.marker([port.coordinates[1], port.coordinates[0]], {
                icon: marinePortIcon(isSelected, portForecast?.wave_cat),
                zIndexOffset: isSelected ? 1000 : 0,
            }).addTo(map);

            marker.bindTooltip(`<strong>${port.name}</strong><br />${portForecast?.weather || 'Prakiraan belum tersedia'}<br />Gelombang: ${portForecast?.wave_cat || '--'}`, { sticky: true });
            marker.on('click', () => {
                setSelectedLocationId(port.code);
                setLocationGroup((group) => (group === 'perairan' ? 'pelabuhan' : group));
                setDetailOpen(true);
                map.flyTo([port.coordinates[1], port.coordinates[0]], 11, { animate: true, duration: 0.6 });
            });
            layers.push(marker);
        });

        if (!initialBoundsSetRef.current && locations.length > 0 && (regionFeatures.length > 0 || mapError) && layers.length > 0) {
            const allLayers = window.L.featureGroup(layers);
            if (allLayers.getBounds().isValid()) {
                map.fitBounds(allLayers.getBounds(), { padding: [30, 30] });
                initialBoundsSetRef.current = true;
            }
        }

        return () => layers.forEach((layer) => layer.remove());
    }, [mapReady, regionFeatures, locations, selectedIndex, selectedLocationId, hoveredLocationId, mapError]);

    const selectLocation = (code) => {
        setSelectedLocationId(code);
        setSelectedIndex(0);
        setDetailOpen(true);
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setSidebarOpen(false);
        }
        const location = locations.find((item) => item.code === code);
        focusMapLocation(location);
    };

    const visibleLocations = locations.filter((location) => {
        const matchesGroup = locationGroup === 'all' || location.type === locationGroup;
        const matchesQuery = `${location.name} ${location.code}`.toLowerCase().includes(query.toLowerCase());

        return matchesGroup && matchesQuery;
    });

    return (
        <section className="cuaca-maritim-section border-b border-slate-200 bg-slate-50 pb-8 pt-10 sm:pb-12 sm:pt-12">
            <Container>
                <div className="relative mb-8 text-center">
                    <div className="mx-auto max-w-3xl">
                        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-cyan-100 px-3 py-1 text-xs font-bold text-cyan-800"><Ship className="size-3.5" />Cuaca Maritim BMKG</div>
                        <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Perairan & Pelabuhan Sulawesi Tengah</h1>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">Prakiraan resmi BMKG untuk seluruh perairan dan pelabuhan di Sulawesi Tengah.</p>
                    </div>
                    <button type="button" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)} className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm disabled:opacity-50 sm:absolute sm:right-0 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2"><RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />{loading ? 'Memuat...' : 'Perbarui data'}</button>
                </div>

                {selectedLocation && <div className="hidden" aria-label="Periode prakiraan">{selectedLocation.forecast.map((period, index) => (
                    <button key={`${period.time}-${index}`} type="button" aria-pressed={index === selectedIndex} onClick={() => setSelectedIndex(index)} className={`min-w-[210px] rounded-xl border px-4 py-3 text-left ${index === selectedIndex ? 'border-cyan-500 bg-cyan-50' : 'border-slate-200 bg-white'}`}>
                        <p className="text-xs font-bold text-slate-800">{formatMarineDate(period.time)}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{period.weather || '--'} · {period.wave_cat || '--'}</p>
                    </button>
                ))}</div>}

                <div className="marine-mobile-controls mb-4 lg:hidden">
                    <div className="touch-scroll-row gap-2 pb-1">
                        {[
                            ['perairan', 'Perairan', locations.filter((location) => location.type === 'perairan').length],
                            ['pelabuhan', 'Pelabuhan', locations.filter((location) => location.type === 'pelabuhan').length],
                            ['all', 'Semua', locations.length],
                        ].map(([value, label, count]) => <button key={value} type="button" onClick={() => setLocationGroup(value)} className={`min-h-11 shrink-0 rounded-xl border px-4 text-xs font-bold ${locationGroup === value ? 'border-cyan-600 bg-cyan-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>)}
                        <button type="button" onClick={() => setSidebarOpen(true)} className="min-h-11 shrink-0 rounded-xl border border-cyan-200 bg-cyan-50 px-4 text-xs font-bold text-cyan-700">Pilih lokasi</button>
                    </div>
                </div>

                {selectedLocation && selected && <div className="marine-mobile-summary mb-4 lg:hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-700">Lokasi aktif</p><h2 className="mt-1 truncate text-lg font-black text-slate-950">{selectedLocation.name}</h2><p className="mt-1 text-sm text-slate-500">{formatMarineDate(selected.time)}</p></div>
                        <span className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-black text-white ${selectedLocation.type === 'pelabuhan' ? 'bg-indigo-600' : 'bg-cyan-600'}`}>{selectedLocation.type === 'pelabuhan' ? 'PELABUHAN' : 'PERAIRAN'}</span>
                    </div>
                    <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4"><WeatherIcon condition={selected.weather} size={40} className="size-10 shrink-0" /><div className="min-w-0"><p className="text-base font-black text-slate-900">{selected.weather || '--'}</p><p className="mt-1 text-sm text-slate-500">{selected.wave_cat || '--'} · {selected.wave_height ?? '--'} m</p></div></div>
                    <div className="mt-4 grid grid-cols-2 gap-2"><MarineMetric icon={Waves} label="Gelombang" value={`${selected.wave_cat || '--'} (${selected.wave_height ?? '--'} m)`} color="text-cyan-600" /><MarineMetric icon={Wind} label="Angin" value={`${selected.wind_speed ?? '--'} kts · ${selected.wind_from || '--'}`} color="text-emerald-600" /><MarineMetric icon={Compass} label="Arus laut" value={`${selected.current_speed ?? '--'} kts`} color="text-blue-600" /><MarineMetric icon={Thermometer} label="Suhu / RH" value={`${selected.temp_avg ?? '--'}°C / ${selected.rh_avg ?? '--'}%`} color="text-amber-500" /></div>
                </div>}

                {selectedLocation && <div className="marine-mobile-forecast mb-4 lg:hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Prakiraan maritim</p><h2 className="mt-1 text-base font-black text-slate-900">Pilih waktu prakiraan</h2></div><span className="text-xs font-semibold text-emerald-700">BMKG resmi</span></div><div className="touch-scroll-row mt-3 gap-2 pb-1">{selectedLocation.forecast.map((period, index) => <button key={`mobile-marine-${period.time}-${index}`} type="button" onClick={() => setSelectedIndex(index)} className={`snap-start min-w-[190px] rounded-xl border p-3 text-left ${index === selectedIndex ? 'border-cyan-600 bg-cyan-50' : 'border-slate-200 bg-white'}`}><span className="block text-xs font-black text-slate-900">{formatMarineDate(period.time)}</span><span className="mt-2 flex items-center gap-2 text-xs text-slate-600"><WeatherIcon condition={period.weather} size={24} className="size-6" />{period.weather || '--'}</span><span className="mt-2 block text-xs text-slate-500">{period.wave_cat || '--'} · {period.wind_speed ?? '--'} kts</span></button>)}</div></div>}

                <div className="marine-map-shell relative min-h-[650px] overflow-hidden rounded-2xl border border-slate-200 bg-sky-100 shadow-xl">
                    {loading && locations.length === 0 && <MapLoadingOverlay />}
                    {sidebarOpen && <button type="button" className="mobile-drawer-backdrop lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Tutup daftar lokasi" />}
                    {sidebarOpen && <aside className="marine-location-drawer map-sidebar border-b border-slate-200 bg-white lg:border-b-0 lg:border-r">
                        <div className="border-b border-slate-100 p-4">
                            <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-200 lg:hidden" aria-hidden="true" />
                            <div className="mb-2 flex items-center justify-between lg:hidden"><span className="text-sm font-black text-slate-900">Daftar lokasi ({visibleLocations.length})</span><button type="button" onClick={() => setSidebarOpen(false)} className="mobile-drawer-close rounded-full text-slate-500 hover:bg-slate-100" aria-label="Tutup daftar lokasi"><X className="size-5" /></button></div>
                            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><Search className="size-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari lokasi atau kode" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian"><X className="size-4 text-slate-400" /></button>}</label>
                            <div className="mt-3 grid grid-cols-3 gap-2">{[
                                ['perairan', 'Perairan', locations.filter((location) => location.type === 'perairan').length],
                                ['pelabuhan', 'Pelabuhan', locations.filter((location) => location.type === 'pelabuhan').length],
                                ['all', 'Semua', locations.length],
                            ].map(([value, label, count]) => <button key={value} type="button" onClick={() => setLocationGroup(value)} className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${locationGroup === value ? 'border-cyan-500 bg-cyan-600 text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-blue-300'}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>)}</div>
                        </div>
                        <div className="flex items-center justify-between px-4 pb-2 pt-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Lokasi maritim</p><span className="text-xs text-slate-400">{visibleLocations.length} lokasi</span></div>
                        <div className="max-h-[470px] space-y-2 overflow-y-auto px-3 pb-4">{visibleLocations.map((location) => {
                            const period = location.forecast[Math.min(selectedIndex, location.forecast.length - 1)] || location.forecast[0];

                            const isSelected = selectedLocation?.code === location.code;
                            const isHovered = hoveredLocationId === location.code;

                            return <button key={location.code} type="button" onClick={() => selectLocation(location.code)} onMouseEnter={() => setHoveredLocationId(location.code)} onMouseLeave={() => setHoveredLocationId(null)} onFocus={() => setHoveredLocationId(location.code)} onBlur={() => setHoveredLocationId(null)} className={`w-full rounded-xl border p-3 text-left transition ${isSelected ? 'border-amber-500 bg-amber-50 shadow-sm' : isHovered ? 'border-cyan-500 bg-cyan-50 shadow-sm' : 'border-transparent hover:border-slate-200 hover:bg-slate-50'}`}><div className="flex items-center justify-between gap-2"><p className="text-sm font-black text-slate-900">{location.name.replace('Perairan ', '').replace('Pelabuhan ', '')}</p><span className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${location.type === 'pelabuhan' ? 'bg-indigo-600' : 'bg-cyan-600'}`}>{location.type === 'pelabuhan' ? 'PORT' : 'AREA'}</span></div><p className="mt-1 text-[11px] text-slate-500">{location.code} · {period?.weather || 'Prakiraan tersedia'}</p><p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-600"><span className="size-2 rounded-full" style={{ backgroundColor: waveColor(period?.wave_cat) }} />{period?.wave_cat || 'Belum tersedia'} {period?.wave_height !== undefined ? `(${period.wave_height} m)` : ''}</p></button>;
                        })}{visibleLocations.length === 0 && <p className="p-4 text-center text-sm text-slate-400">Lokasi tidak ditemukan.</p>}</div>
                        <div className="m-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center gap-2 text-sm font-bold text-slate-700"><Info className="size-4 text-cyan-600" />Petunjuk</div><p className="mt-2 text-xs leading-5 text-slate-500">Klik lokasi hasil pencarian atau polygon/marker pada peta untuk memperbesar peta, memilih lokasi, dan membuka detail prakiraan.</p></div>
                    </aside>}
                    <button type="button" onClick={() => setSidebarOpen((open) => !open)} className={`absolute top-4 z-[40] hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-lg transition hover:text-cyan-600 lg:inline-flex ${sidebarOpen ? 'left-[304px]' : 'left-4'}`} aria-label={sidebarOpen ? 'Tutup daftar lokasi' : 'Buka daftar lokasi'} title={sidebarOpen ? 'Tutup daftar lokasi' : 'Buka daftar lokasi'}>{sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}</button>
                    <div className="marine-map-canvas relative min-h-[650px] self-stretch bg-sky-100">
                        <div ref={mapElementRef} className="marine-map-element h-full min-h-[650px] w-full" aria-label="Peta cuaca maritim Sulawesi Tengah" />
                        <div className="absolute left-4 top-4 z-[20] hidden rounded-xl bg-white/95 px-3 py-2 shadow-md lg:block"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wilayah pemantauan</p><p className="text-sm font-bold text-slate-800">Sulawesi Tengah</p></div>
                        <div className="marine-wave-legend absolute bottom-4 left-4 z-[20] rounded-2xl border border-white/70 bg-white/95 p-3 shadow-xl sm:p-4"><p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">Legenda gelombang</p><div className="space-y-1 text-[10px] text-slate-600">{WAVE_LEGEND.map((item) => <p key={item.label}><span className="mr-2 inline-block size-2.5 rounded-sm" style={{ backgroundColor: item.color }} />{item.label}</p>)}<p className="border-t border-slate-100 pt-1 font-bold text-amber-800"><span className="mr-2 inline-block size-2.5 rounded-sm bg-amber-400 ring-1 ring-amber-700" />Lokasi dipilih</p></div></div>
                        {detailOpen && selectedLocation && selected && <div className="marine-detail-card absolute bottom-4 right-4 z-[20] w-[calc(100%-2rem)] max-w-[430px] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-xl backdrop-blur-md sm:p-5" aria-live="polite">
                            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                                <div className="min-w-0"><div className="flex items-center gap-2"><span className={`rounded-lg px-2 py-1 text-[10px] font-black text-white ${selectedLocation.type === 'pelabuhan' ? 'bg-indigo-600' : 'bg-cyan-600'}`}>{selectedLocation.type === 'pelabuhan' ? 'PORT' : 'AREA'}</span><h3 className="truncate text-sm font-black text-slate-900">{selectedLocation.name}</h3></div><p className="mt-2 text-[11px] text-slate-500"><Calendar className="mr-1 inline size-3" />{formatMarineDate(selected.time)} · <span className="font-bold text-emerald-600">BMKG RESMI</span></p></div>
                                <button type="button" onClick={() => setDetailOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100" aria-label="Tutup detail lokasi"><X className="size-4" /></button>
                            </div>
                            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><WeatherIcon condition={selected.weather} size={26} className="size-7" />{selected.weather || '--'}</div>
                            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><MarineMetric icon={Waves} label="Gelombang" value={`${selected.wave_cat || '--'} (${selected.wave_height ?? '--'} m)`} color="text-cyan-600" /><MarineMetric icon={Wind} label="Angin" value={`${selected.wind_speed ?? '--'} kts · ${selected.wind_from || '--'}`} color="text-emerald-600" /><MarineMetric icon={Compass} label="Arus laut" value={`${selected.current_speed ?? '--'} kts · ${selected.current_to || '--'}`} color="text-blue-600" /><MarineMetric icon={Thermometer} label="Suhu / RH" value={`${selected.temp_avg ?? '--'}°C / ${selected.rh_avg ?? '--'}%`} color="text-amber-500" /><MarineMetric icon={Eye} label="Visibilitas" value={selected.visibility ? `${selected.visibility} km` : '--'} color="text-sky-600" /><MarineMetric icon={Droplets} label="Pasang surut" value={selected.tides !== undefined ? `${selected.tides} m` : '--'} color="text-violet-600" /></div>
                            <p className="mt-3 flex items-center gap-1 text-[10px] text-slate-400"><Info className="size-3" />Klik lokasi lain pada daftar atau peta untuk mengganti detail.</p>
                        </div>}
                        {mapError && <p role="status" className="absolute bottom-5 left-5 right-5 z-[30] rounded-lg bg-amber-50 p-3 text-xs text-amber-900 shadow">{mapError}</p>}
                    </div>
                </div>
                {selectedLocation && <div className="marine-forecast-details mt-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md" aria-label="Periode prakiraan maritim">
                    <div className="flex flex-col justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-6 py-4 sm:flex-row sm:items-center">
                        <div>
                            <h3 className="text-sm font-extrabold text-slate-900">Rincian Prakiraan Per Jam</h3>
                            <p className="text-xs text-slate-500">{selectedLocation.name} - Waktu prakiraan dalam WITA</p>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm"><span className="size-2 rounded-full bg-emerald-500" />Model Maritim BMKG</div>
                    </div>
                    <div className="flex gap-3 overflow-x-auto p-4">
                        {selectedLocation.forecast.map((period, index) => {
                            const isSelected = index === selectedIndex;

                            return <button key={`${period.time}-${index}`} type="button" aria-pressed={isSelected} onClick={() => setSelectedIndex(index)} className={`min-w-[210px] rounded-2xl border p-3.5 text-left transition-all ${isSelected ? 'border-cyan-600 bg-cyan-50/80 shadow-md ring-1 ring-cyan-500' : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/50'}`}>
                                <span className="block text-xs font-bold text-slate-700">{formatMarineDate(period.time)}</span>
                                <div className="mt-3 flex items-center gap-2"><WeatherIcon condition={period.weather} size={32} className="size-8" /><span className="text-sm font-black text-slate-900">{period.weather || '--'}</span></div>
                                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500"><span>Gelombang<br /><strong className="text-slate-700">{period.wave_cat || '--'}</strong></span><span>Angin<br /><strong className="text-slate-700">{period.wind_speed ?? '--'} kts</strong></span></div>
                            </button>;
                        })}
                    </div>
                </div>}
                {forecastError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{forecastError} Gunakan tombol Perbarui data untuk mencoba kembali.</p>}
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-cyan-100 bg-cyan-50/70 p-4 text-xs leading-relaxed text-cyan-950"><Info className="mt-0.5 size-4 shrink-0 text-cyan-600" /><div><a href={OFFICIAL_MARINE_URL} target="_blank" rel="noreferrer" className="font-semibold underline">Sumber: BMKG Maritim</a><p>Data mencakup seluruh wilayah perairan dan pelabuhan Sulawesi Tengah. Waktu prakiraan dari API BMKG menggunakan UTC dan ditampilkan dalam WITA.</p></div></div>
            </Container>
        </section>
    );
}
