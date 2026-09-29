import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Calendar, CloudSun, Compass, Info, RefreshCw, Ship, Waves, Wind } from 'lucide-react';
import { fetchOfficialMarineWeather, marineForecastTimestamp, OFFICIAL_MARINE_URL } from '../../services/api';

const GEOJSON_URL = 'https://maritim.bmkg.go.id/public_api/static/wilayah_perairan.json';
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
});

function formatMarineDate(value) {
    const timestamp = marineForecastTimestamp(value);
    return Number.isFinite(timestamp) ? `${dateFormatter.format(timestamp)} WITA` : 'Belum tersedia';
}

function waveColor(category) {
    const value = typeof category === 'string' ? category.toLowerCase() : '';
    if (value.includes('tinggi') || value.includes('ekstrem')) return '#ef4444';
    if (value.includes('sedang')) return '#f59e0b';
    if (value.includes('rendah')) return '#06b6d4';
    if (value.includes('tenang')) return '#10b981';
    return '#94a3b8';
}

export default function CuacaMaritimSection() {
    const mapElementRef = useRef(null);
    const mapRef = useRef(null);
    const [mapReady, setMapReady] = useState(false);
    const [regions, setRegions] = useState([]);
    const [forecast, setForecast] = useState(null);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [forecastError, setForecastError] = useState('');
    const [mapError, setMapError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const selected = forecast?.data[selectedIndex];
    const hasWarning = selected?.warning_desc && selected.warning_desc.trim().toUpperCase() !== 'NIL';
    const isExpired = selected && marineForecastTimestamp(selected.valid_to) <= Date.now();

    useEffect(() => {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 20000);
        let disposed = false;
        setLoading(true);
        setForecastError('');
        setMapError('');
        setForecast(null);
        setRegions([]);

        async function loadForecast() {
            try {
                const data = await fetchOfficialMarineWeather(controller.signal);
                if (disposed) return;
                const now = Date.now();
                const currentIndex = data.data.findIndex((period) => marineForecastTimestamp(period.valid_from) <= now && now < marineForecastTimestamp(period.valid_to));
                const nextIndex = data.data.findIndex((period) => marineForecastTimestamp(period.valid_from) > now);
                setSelectedIndex(currentIndex >= 0 ? currentIndex : nextIndex >= 0 ? nextIndex : data.data.length - 1);
                setForecast(data);
            } catch (error) {
                if (!disposed) setForecastError(error.name === 'AbortError' ? 'BMKG belum merespons. Silakan coba perbarui data.' : error.message);
            }
        }

        async function loadRegions() {
            try {
                const response = await fetch(GEOJSON_URL, { signal: controller.signal });
                if (!response.ok) throw new Error('Peta wilayah tidak dapat dimuat.');
                const json = await response.json();
                const features = json.features?.filter((feature) => feature.properties?.Field_SPLI === 'M08' || feature.properties?.WP_1 === 'M.08') || [];
                if (!features.length) throw new Error('Wilayah M.08 tidak tersedia pada peta BMKG.');
                if (!disposed) setRegions(features);
            } catch {
                if (!disposed) setMapError('Batas perairan belum dapat dimuat. Prakiraan tetap tersedia di panel informasi.');
            }
        }

        Promise.all([loadForecast(), loadRegions()]).finally(() => {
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
        let timer;
        let frame;
        let attempts = 0;
        const initialize = () => {
            if (!window.L || !mapElementRef.current) return false;
            const map = window.L.map(mapElementRef.current, { zoomControl: false }).setView([-0.7, 119.4], 7);
            window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
            window.L.control.zoom({ position: 'topleft' }).addTo(map);
            mapRef.current = map;
            setMapReady(true);
            frame = requestAnimationFrame(() => map.invalidateSize({ pan: false, animate: false }));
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
            cancelAnimationFrame(frame);
            mapRef.current?.remove();
            mapRef.current = null;
        };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        if (!mapReady || !map || !regions.length) return undefined;
        const layer = window.L.geoJSON({ type: 'FeatureCollection', features: regions }, {
            style: { color: '#0369a1', weight: 2, fillColor: waveColor(selected?.wave_cat), fillOpacity: 0.4 },
            onEachFeature: (feature, regionLayer) => {
                const tooltip = document.createElement('div');
                tooltip.style.whiteSpace = 'normal';
                tooltip.style.maxWidth = '240px';
                tooltip.textContent = selected
                    ? `${forecast.name}: ${selected.weather || 'Cuaca belum tersedia'}; gelombang ${selected.wave_desc || 'belum tersedia'}; angin ${selected.wind_speed_min ?? '--'}–${selected.wind_speed_max ?? '--'} knot. ${formatMarineDate(selected.valid_from)} – ${formatMarineDate(selected.valid_to)}`
                    : 'M.08 — Perairan Barat Sulawesi Tengah. Prakiraan belum tersedia.';
                regionLayer.bindTooltip(tooltip, { sticky: true });
                regionLayer.on('click', () => map.fitBounds(regionLayer.getBounds(), { padding: [30, 30] }));
            },
        }).addTo(map);
        if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [30, 30] });
        return () => layer.remove();
    }, [mapReady, regions, selected, forecast]);

    return (
        <section className="border-b border-slate-200 bg-slate-50 py-8 sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-cyan-100 px-3 py-1 text-xs font-bold text-cyan-800"><Ship className="size-3.5" />Cuaca Maritim BMKG</div>
                        <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Perairan Barat Sulawesi Tengah</h2>
                        <p className="mt-1 text-sm text-slate-600">Prakiraan cuaca, angin, dan gelombang wilayah M.08 dari BMKG.</p>
                    </div>
                    <button type="button" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm disabled:opacity-50"><RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />{loading ? 'Memuat...' : 'Perbarui data'}</button>
                </div>

                {forecast && <div className="mb-4 flex gap-3 overflow-x-auto pb-1" aria-label="Periode prakiraan">{forecast.data.map((period, index) => (
                    <button key={`${period.valid_from}-${index}`} type="button" aria-pressed={index === selectedIndex} onClick={() => setSelectedIndex(index)} className={`min-w-[210px] rounded-xl border px-4 py-3 text-left ${index === selectedIndex ? 'border-cyan-500 bg-cyan-50' : 'border-slate-200 bg-white'}`}>
                        <p className="text-xs font-bold text-slate-800">{formatMarineDate(period.valid_from)}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{period.weather || '--'} · {period.wave_cat || '--'}</p>
                    </button>
                ))}</div>}

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg lg:grid lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="relative p-1.5">
                        <div ref={mapElementRef} className="h-[360px] w-full rounded-xl sm:h-[540px]" aria-label="Peta Perairan Barat Sulawesi Tengah" />
                        <div className="pointer-events-none absolute right-4 top-4 rounded-xl bg-white/95 px-3 py-2 shadow-md"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wilayah pemantauan</p><p className="text-sm font-bold text-slate-800">M.08 · Sulawesi Tengah</p></div>
                        {mapError && <p role="status" className="absolute bottom-5 left-5 right-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 shadow">{mapError}</p>}
                    </div>
                    <div className="border-t border-slate-100 p-5 lg:border-l lg:border-t-0" aria-live="polite" aria-busy={loading}>
                        <p className="text-[10px] font-bold text-cyan-700">PRAKIRAAN BMKG</p>
                        <h3 className="mt-1 text-base font-black text-slate-900">{forecast?.name || 'Perairan Barat Sulawesi Tengah'}</h3>
                        {forecastError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{forecastError} Gunakan tombol Perbarui data untuk mencoba kembali.</p>}
                        {!selected && !forecastError && <p className="mt-4 text-sm text-slate-500">Memuat prakiraan resmi BMKG...</p>}
                        {selected && <>
                            <div className="mt-3 text-xs leading-relaxed text-slate-500"><Calendar className="mr-1 inline size-3.5" />Berlaku mulai {formatMarineDate(selected.valid_from)}<br />hingga {formatMarineDate(selected.valid_to)}</div>
                            {isExpired && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Periode ini sudah berakhir. Pilih periode lain atau perbarui data.</p>}
                            <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-800"><CloudSun className="size-5 text-sky-600" />{selected.weather || '--'}</div>
                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                                <div className="rounded-xl bg-cyan-50 p-3"><Waves className="mb-1 size-4 text-cyan-600" /><b>{selected.wave_desc || '--'}</b><span className="block text-slate-500">Gelombang</span></div>
                                <div className="rounded-xl bg-emerald-50 p-3"><Wind className="mb-1 size-4 text-emerald-600" /><b>{selected.wind_speed_min ?? '--'}–{selected.wind_speed_max ?? '--'} knot</b><span className="block text-slate-500">Kecepatan angin</span></div>
                                <div className="rounded-xl bg-slate-50 p-3"><Compass className="mb-1 size-4 text-blue-600" /><b>{selected.wind_from || '--'} – {selected.wind_to || '--'}</b><span className="block text-slate-500">Rentang arah angin</span></div>
                                <div className="rounded-xl bg-slate-50 p-3"><span className="mb-2 block size-3 rounded-full" style={{ backgroundColor: waveColor(selected.wave_cat) }} /><b>{selected.wave_cat || '--'}</b><span className="block text-slate-500">Kategori gelombang</span></div>
                            </div>
                            {hasWarning && <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900"><AlertTriangle className="size-4 shrink-0" />{selected.warning_desc}</div>}
                            <p className="mt-4 text-xs leading-relaxed text-slate-600">{selected.weather_desc}</p>
                        </>}
                    </div>
                </div>
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-cyan-100 bg-cyan-50/70 p-4 text-xs leading-relaxed text-cyan-950">
                    <Info className="mt-0.5 size-4 shrink-0 text-cyan-600" />
                    <div><a href={OFFICIAL_MARINE_URL} target="_blank" rel="noreferrer" className="font-semibold underline">Sumber: BMKG Maritim</a>{forecast && <p>Diterbitkan: {formatMarineDate(forecast.issued)}. {forecast.info}</p>}<p>Warna wilayah mengikuti kategori gelombang pada periode yang dipilih. Arahkan kursor ke perairan untuk melihat ringkasan prakiraan.</p></div>
                </div>
            </div>
        </section>
    );
}
