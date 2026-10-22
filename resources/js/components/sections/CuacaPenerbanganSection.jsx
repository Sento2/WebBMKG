import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Copy, Droplets, Eye, Gauge, Info, Layers, MapPin, PanelLeftClose, PanelLeftOpen, Plane, RefreshCw, Search, Thermometer, Wind, X } from 'lucide-react';
import { FALLBACK_CUACA_PENERBANGAN, fetchOfficialAviationWeather } from '../../services/api';
import Container from '../layout/Container';
import { MapLoadingOverlay } from '../layout/LoadingSkeleton';
import { useApp } from '../../context/AppContext';
import { WeatherIcon } from './weatherIcons';
import AviationProductsSection from './AviationProductsSection';

const AIRPORTS = [
    { icao: 'WAFF', code: 'PLW', name: 'Mutiara SIS Al-Jufri', city: 'Palu', latitude: -0.918133, longitude: 119.909978 },
    { icao: 'WAMW', code: 'LUW', name: 'Syukuran Aminuddin Amir', city: 'Luwuk', latitude: -1.0389, longitude: 122.7717 },
    { icao: 'WAMP', code: 'PSJ', name: 'Kasiguncu', city: 'Poso', latitude: -1.4167, longitude: 120.7333 },
];

function parseMetar(payload) {
    const report = payload?.metar?.[0]; const text = report?.data_text || '';
    const wind = text.match(/(\d{3})(\d{2})(?:G(\d{2}))?KT/); const visibility = text.match(/\s(\d{4})\s/); const temperature = text.match(/\s(M?\d{2})\/(M?\d{2})\s/); const qnh = text.match(/\sQ(\d{4})\b/);
    const temperatureValue = (value) => value ? Number(value.replace('M', '-')) : null;
    return { official: Boolean(report), observed_time: report?.observed_time, metar: text, kondisi_cuaca: text.includes('RA') ? 'Hujan' : text.includes('FEW') ? 'Cerah Berawan' : 'Observasi METAR', suhu: temperatureValue(temperature?.[1]), titik_embun: temperatureValue(temperature?.[2]), tekanan_udara: qnh ? Number(qnh[1]) : null, jarak_pandang: visibility ? (visibility[1] === '9999' ? '>= 10 km' : `${Number(visibility[1]) / 1000} km`) : null, arah_kecepatan_angin: wind ? `${wind[1]}° / ${wind[2]} kt` : null, taf: payload?.taf?.[0]?.data_text || null };
}

function airportIcon(active) {
    return window.L.divIcon({ className: 'bmkg-airport-marker', html: `<div class="bmkg-airport-marker__pin ${active ? 'is-active' : ''}"><span>✈</span></div>`, iconSize: [42, 48], iconAnchor: [21, 44] });
}

function Metric({ icon: Icon, label, value, color }) {
    return <div className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2"><Icon className={`h-3.5 w-3.5 ${color}`} /><div className="min-w-0"><p className="text-[9px] font-medium text-slate-500">{label}</p><p className="truncate text-[11px] font-bold text-slate-800">{value || '--'}</p></div></div>;
}

export default function CuacaPenerbanganSection() {
    const { cuacaPenerbangan: latestObservations } = useApp();
    const mapElementRef = useRef(null); const mapRef = useRef(null); const markersRef = useRef([]);
    const [selectedIcao, setSelectedIcao] = useState('WAFF'); const [officialData, setOfficialData] = useState({}); const [loading, setLoading] = useState(true); const [query, setQuery] = useState(''); const [filter, setFilter] = useState('all'); const [copied, setCopied] = useState(false); const [lastUpdated, setLastUpdated] = useState(null); const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024); const [detailOpen, setDetailOpen] = useState(true); const fallback = FALLBACK_CUACA_PENERBANGAN;
    useEffect(() => { document.documentElement.classList.toggle('aviation-sidebar-closed', !sidebarOpen); }, [sidebarOpen]);
    useEffect(() => { document.documentElement.classList.toggle('aviation-detail-closed', !detailOpen); return () => document.documentElement.classList.remove('aviation-detail-closed'); }, [detailOpen]);
    const airports = useMemo(() => AIRPORTS.map((airport, index) => {
        const observation = latestObservations?.find((item) => /mutiara|palu/i.test(item.nama_bandara || ''));

        return { ...airport, ...(fallback[index] || {}), ...(airport.icao === 'WAFF' ? observation : {}) };
    }), [fallback, latestObservations]);
    const reports = useMemo(() => Object.fromEntries(airports.map((airport) => [airport.icao, { ...airport, ...(officialData[airport.icao] || {}) }])), [airports, officialData]);
    const liveCount = Object.values(officialData).filter((report) => report?.official).length;
    const visibleAirports = useMemo(() => airports.filter((airport) => `${airport.icao} ${airport.name} ${airport.city}`.toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || filter === 'open')), [airports, filter, query]);
    const selectedAirport = airports.find((airport) => airport.icao === selectedIcao) || airports[0]; const selectedReport = reports[selectedAirport.icao] || selectedAirport;
    const selectedObservationDate = selectedReport.waktu_pengamatan ? new Date(selectedReport.waktu_pengamatan) : null;
    const selectedObservationTime = selectedObservationDate && !Number.isNaN(selectedObservationDate.getTime()) ? selectedObservationDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) : null;
    const selectedObservationIsStale = selectedObservationDate && Date.now() - selectedObservationDate.getTime() > 2 * 60 * 60 * 1000;

    const loadOfficialData = async () => { setLoading(true); try { const entries = await Promise.all(AIRPORTS.map(async (airport) => [airport.icao, parseMetar(await fetchOfficialAviationWeather(airport.icao))])); setOfficialData(Object.fromEntries(entries)); setLastUpdated(new Date()); } catch (error) { console.warn('Gagal memuat data Aviation BMKG:', error.message); } finally { setLoading(false); } };
    const selectAirport = (icao) => { setSelectedIcao(icao); setDetailOpen(true); setSidebarOpen(false); mapRef.current?.setView([reports[icao]?.latitude || -1.05, reports[icao]?.longitude || 121.25], 9, { animate: true }); };
    const copyMetar = () => { if (selectedReport.metar) { navigator.clipboard?.writeText(selectedReport.metar); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } };

    useEffect(() => {
        loadOfficialData();
        const refreshTimer = window.setInterval(loadOfficialData, 60 * 1000);
        return () => window.clearInterval(refreshTimer);
    }, []);
    useEffect(() => {
        if (!mapElementRef.current || !window.L || mapRef.current) return undefined;
        const map = window.L.map(mapElementRef.current, { zoomControl: false }).setView([-1.05, 121.25], 7); window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(map); window.L.control.zoom({ position: 'topright' }).addTo(map); mapRef.current = map; const mapElement = mapElementRef.current; const updateTwoFingerPan = (event) => { if (event.touches.length >= 2) map.dragging.enable(); else map.dragging.disable(); }; if (window.matchMedia?.('(pointer: coarse)').matches && mapElement) { map.dragging.disable(); mapElement.addEventListener('touchstart', updateTwoFingerPan, { passive: true }); mapElement.addEventListener('touchmove', updateTwoFingerPan, { passive: true }); mapElement.addEventListener('touchend', updateTwoFingerPan, { passive: true }); }
        const resize = () => map.invalidateSize({ pan: false, animate: false }); requestAnimationFrame(resize); window.setTimeout(resize, 150); return () => { map.remove(); mapRef.current = null; };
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
        const map = mapRef.current; if (!map) return; markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = airports.map((airport) => { const marker = window.L.marker([airport.latitude, airport.longitude], { icon: airportIcon(airport.icao === selectedIcao) }).addTo(map); marker.bindTooltip(`${airport.city} (${airport.icao})`, { direction: 'top', offset: [0, -38] }); marker.on('click', () => selectAirport(airport.icao)); return marker; });
        requestAnimationFrame(() => map.invalidateSize({ pan: false, animate: false }));
    }, [airports, selectedIcao, officialData]);

    return <section className="cuaca-penerbangan-section border-b border-slate-200 bg-slate-50 pb-8 pt-10 sm:pb-12 sm:pt-12"><Container><div className="relative mb-8 text-center"><div className="mx-auto max-w-3xl"><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800"><Plane className="h-3.5 w-3.5" />Cuaca Penerbangan BMKG</div><h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Cuaca Penerbangan</h1><p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">Pantau status stasiun dan observasi METAR/TAF bandara di Sulawesi Tengah.</p></div><button type="button" onClick={loadOfficialData} disabled={loading} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm sm:absolute sm:right-0 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh data</button></div>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800"><Plane className="h-3.5 w-3.5" />Cuaca Penerbangan BMKG</div><h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Aviation Weather Stations</h2><p className="mt-1 text-sm text-slate-600">Pantau status stasiun dan observasi METAR/TAF bandara di Sulawesi Tengah.</p><p className={`mt-2 text-[11px] font-medium ${liveCount > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>● {liveCount > 0 ? `${liveCount} stasiun terhubung ke API resmi` : selectedReport.sumber ? 'Observasi BMKG Aviation tersimpan' : 'Menampilkan data contoh'} · polling setiap 60 detik{lastUpdated ? ` · ${lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WITA` : ''}</p></div><button type="button" onClick={loadOfficialData} disabled={loading} className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm sm:self-auto"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh data</button></div>
        <div className="relative z-[50] h-0">
            <button type="button" onClick={() => setSidebarOpen((open) => !open)} className={`map-sidebar-toggle relative top-4 ${sidebarOpen ? 'left-[304px]' : 'left-4'}`} aria-label={sidebarOpen ? 'Tutup daftar stasiun' : 'Buka daftar stasiun'} title={sidebarOpen ? 'Tutup daftar stasiun' : 'Buka daftar stasiun'}>
                {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}<span className="mobile-drawer-label">{sidebarOpen ? 'Tutup daftar stasiun' : `Daftar stasiun (${visibleAirports.length})`}</span>
            </button>
        </div>
        <div className="aviation-mobile-summary mb-4 lg:hidden">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-600">Stasiun aktif</p>
                        <h2 className="mt-1 truncate text-lg font-black text-slate-950">{selectedAirport.name}</h2>
                        <p className="mt-1 text-sm text-slate-500">{selectedAirport.icao} · {selectedAirport.city}</p>
                    </div>
                    <button type="button" onClick={() => setSidebarOpen(true)} className="min-h-11 shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700">Ganti stasiun</button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                    <Metric icon={Wind} label="Angin" value={selectedReport.arah_kecepatan_angin} color="text-emerald-500" />
                    <Metric icon={Eye} label="Visibilitas" value={selectedReport.jarak_pandang} color="text-blue-500" />
                    <Metric icon={Cloud} label="Cuaca" value={selectedReport.kondisi_cuaca} color="text-sky-500" />
                    <Metric icon={Gauge} label="QNH" value={selectedReport.tekanan_udara ? `${selectedReport.tekanan_udara} hPa` : '--'} color="text-violet-500" />
                </div>
            </div>
        </div>
        <div className="aviation-map-shell relative min-h-[650px] overflow-hidden rounded-2xl border border-slate-200 bg-sky-100 shadow-xl">
            {loading && !lastUpdated && <MapLoadingOverlay />}
            {sidebarOpen && <button type="button" className="mobile-drawer-backdrop lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Tutup daftar stasiun" />} <aside className="aviation-location-drawer border-b border-slate-200 bg-white lg:border-b-0 lg:border-r"><div className="border-b border-slate-100 p-4"><div className="mb-2 flex items-center justify-between lg:hidden"><span className="text-sm font-black text-slate-900">Daftar stasiun ({visibleAirports.length})</span><button type="button" onClick={() => setSidebarOpen(false)} className="mobile-drawer-close rounded-full text-slate-500 hover:bg-slate-100" aria-label="Tutup daftar stasiun"><X className="size-5" /></button></div><label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><Search className="size-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari ICAO atau nama stasiun" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />{query && <button type="button" onClick={() => setQuery('')}><X className="size-4 text-slate-400" /></button>}</label><div className="mt-3 grid grid-cols-3 gap-2">{[['closed', 'Closed', 0], ['open', 'Open', airports.length], ['all', 'All', airports.length]].map(([key, label, count]) => <button key={key} type="button" onClick={() => setFilter(key)} className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${filter === key ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-blue-300'}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>)}</div></div><div className="flex items-center justify-between px-4 pb-2 pt-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Stations</p><span className="text-xs text-slate-400">{visibleAirports.length} stasiun</span></div><div className="max-h-[440px] space-y-2 overflow-y-auto px-3 pb-4">{visibleAirports.map((airport) => <button key={airport.icao} type="button" onClick={() => selectAirport(airport.icao)} className={`w-full rounded-xl border p-3 text-left transition ${selectedIcao === airport.icao ? 'border-blue-600 bg-blue-50 shadow-sm' : 'border-transparent hover:border-slate-200 hover:bg-slate-50'}`}><div className="flex items-center justify-between"><p className="text-sm font-black text-slate-900">{airport.icao}</p><span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{airport.code}</span></div><p className="mt-1 text-sm text-slate-700">{airport.name} - {airport.city}</p><p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600"><span className="size-1.5 rounded-full bg-emerald-500" /> Operational (Open)</p></button>)}{visibleAirports.length === 0 && <p className="p-4 text-center text-sm text-slate-400">Stasiun tidak ditemukan.</p>}</div><div className="m-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center gap-2 text-sm font-bold text-slate-700"><Info className="size-4 text-blue-600" />Legenda</div><div className="mt-3 space-y-2 text-xs text-slate-600"><p><span className="mr-2 inline-block size-2.5 rounded-full bg-emerald-500" />Operasional (Open)</p><p><span className="mr-2 inline-block size-2.5 rounded-full bg-red-500" />Ditutup / NOTAM</p><p><span className="mr-2 inline-block size-2.5 rounded-full bg-orange-500" />SIGMET / cuaca signifikan</p></div></div></aside>
            <div className="relative min-h-[650px] bg-sky-100"><div ref={mapElementRef} className="absolute inset-0 min-h-[650px]" /><div className="absolute left-4 top-4 rounded-xl bg-white/95 px-3 py-2 shadow-md"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wilayah pemantauan</p><p className="text-sm font-bold text-slate-800">Sulawesi Tengah</p></div><div className="absolute right-4 top-4 rounded-xl bg-white/90 p-2 text-slate-500 shadow-md"><Layers className="size-5" /></div><div className="absolute bottom-4 left-4 right-4 max-w-[440px] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-xl sm:left-auto"><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="rounded-lg bg-blue-600 px-2 py-1 text-xs font-black text-white">{selectedAirport.icao}</span><h3 className="text-sm font-black text-slate-900">{selectedAirport.name} - {selectedAirport.city}</h3></div><p className="mt-2 text-[11px] text-slate-500">{selectedReport.observed_time || selectedReport.waktu_pengamatan || 'Data observasi terbaru'} · <span className="font-bold text-emerald-600">OPEN</span></p></div><button type="button" onClick={() => setSelectedIcao('')} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric icon={Wind} label="Wind" value={selectedReport.arah_kecepatan_angin} color="text-emerald-500" /><Metric icon={Eye} label="Visibility" value={selectedReport.jarak_pandang} color="text-blue-500" /><Metric icon={Cloud} label="Weather" value={selectedReport.kondisi_cuaca} color="text-sky-500" /><Metric icon={Thermometer} label="Temp / Dew" value={selectedReport.suhu ? `${selectedReport.suhu}°C / ${selectedReport.titik_embun ?? '--'}°C` : '--'} color="text-amber-500" /><Metric icon={Gauge} label="QNH" value={selectedReport.tekanan_udara ? `${selectedReport.tekanan_udara} hPa` : '--'} color="text-violet-500" /></div>{selectedReport.metar && <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-2.5"><p className="min-w-0 flex-1 break-words font-mono text-[10px] leading-4 text-slate-600">METAR {selectedReport.metar}</p><button type="button" onClick={copyMetar} className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-blue-600" title="Salin METAR"><Copy className="size-3.5" /></button></div>}{copied && <p className="mt-1 text-[10px] font-bold text-emerald-600">METAR berhasil disalin.</p>}{selectedReport.taf && <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 p-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Terminal Aerodrome Forecast</p><p className="mt-1 break-words font-mono text-[10px] leading-4 text-slate-600">{selectedReport.taf}</p></div>}<p className="mt-3 flex items-center gap-1 text-[10px] text-slate-400"><MapPin className="size-3" />Data source: Aviation API resmi BMKG</p></div></div>
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700">Cuaca Terakhir Bandara Palu</span>
                <span>{selectedReport.sumber ? `Sumber: ${selectedReport.sumber} - diamati ${selectedObservationTime || '--:--'} WITA` : 'Data contoh: belum ada observasi BMKG Aviation tersimpan'}</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
                <span>Suhu: <strong className="text-slate-800">{selectedReport.suhu ?? '--'}°C</strong></span>
                <span className="flex items-center gap-1.5">Cuaca: <WeatherIcon condition={selectedReport.kondisi_cuaca} size={20} className="size-5" /><strong className="text-slate-800">{selectedReport.kondisi_cuaca || '--'}</strong></span>
                <span>Kelembapan: <strong className="text-slate-800">{selectedReport.kelembapan_relatif ?? '--'}% {selectedReport.kelembapan_perkiraan ? '(perkiraan)' : ''}</strong></span>
                <span>Tekanan: <strong className="text-slate-800">{selectedReport.tekanan_udara ?? '--'} hPa</strong></span>
            </div>
            {selectedObservationIsStale && <p className="mt-1 font-bold text-amber-600">Data tidak terbaru</p>}
        </div>
        </div>
        <AviationProductsSection />
    </Container></section>;
}
