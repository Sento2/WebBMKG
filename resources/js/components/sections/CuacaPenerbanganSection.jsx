import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Copy, ExternalLink, Eye, Gauge, Info, Layers, MapPin, PanelLeftClose, PanelLeftOpen, Plane, RefreshCw, Search, Thermometer, Wind, X } from 'lucide-react';
import { FALLBACK_CUACA_PENERBANGAN, fetchOfficialAviationWeatherBulk } from '../../services/api';
import Container from '../layout/Container';
import { useApp } from '../../context/AppContext';
import { WeatherIcon } from './weatherIcons';

const DEFAULT_SIGWX_URL = 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php';

const AIRPORTS = [
    {
        icao: 'WAFF',
        code: 'PLW',
        name: 'Bandara Internasional Mutiara SIS Al-Jufri',
        city: 'Kota Palu',
        description: 'Bandara terbesar di Sulteng; melayani rute domestik utama serta penerbangan internasional langsung (rute Palu–Guangzhou mulai beroperasi Agustus 2026).',
        latitude: -0.918133,
        longitude: 119.909978,
    },
    {
        icao: 'WAFW',
        code: 'LUW',
        name: 'Bandara Syukuran Aminuddin Amir',
        city: 'Luwuk, Kab. Banggai',
        description: 'Melayani konektivitas utama wilayah timur Sulawesi Tengah (pesawat jet berbadan sedang maupun baling-baling).',
        latitude: -1.0389,
        longitude: 122.7717,
    },
    {
        icao: 'WAFO',
        code: 'MOH',
        name: 'Bandara Maleo (Morowali)',
        city: 'Bungku, Kab. Morowali',
        description: 'Bandara umum di kawasan industri Morowali.',
        latitude: -2.5333,
        longitude: 121.9583,
    },
    {
        icao: 'WAMP',
        code: 'PSJ',
        name: 'Bandara Kasiguncu',
        city: 'Poso Pesisir, Kab. Poso',
        description: 'Bandara domestik utama untuk akses ke Poso dan sekitarnya.',
        latitude: -1.4167,
        longitude: 120.7333,
    },
    {
        icao: 'WAMI',
        code: 'TLI',
        name: 'Bandara Sultan Bantilan',
        city: 'Galang, Kab. Tolitoli',
        description: 'Melayani penerbangan domestik regional di pesisir barat laut.',
        latitude: 1.1233,
        longitude: 120.7939,
    },
    {
        icao: 'WAFU',
        code: 'OJU',
        name: 'Bandara Tanjung Api',
        city: 'Ampana, Kab. Tojo Una-Una',
        description: 'Akses udara utama menuju kawasan wisata Kepulauan Togean.',
        latitude: -0.8925,
        longitude: 121.5522,
    },
];

function decodeWeatherCondition(text) {
    if (!text) return null;
    if (/\bTS/.test(text)) return 'Badai Petir';
    if (/\+RA|\bSHRA\b/.test(text)) return 'Hujan Lebat';
    if (/\b-?RA\b|\bDZ\b/.test(text)) return 'Hujan';
    if (/\bFG\b|\bBR\b|\bHZ\b/.test(text)) return 'Berkabut';
    if (/\bCAVOK\b|\bSKC\b|\bNSC\b/.test(text)) return 'Cerah / CAVOK';
    if (/\bOVC\d{3}\b/.test(text)) return 'Mendung';
    if (/\bBKN\d{3}\b|\bSCT\d{3}\b/.test(text)) return 'Berawan';
    if (/\bFEW\d{3}\b/.test(text)) return 'Cerah Berawan';
    return 'Observasi METAR';
}

function parseMetar(payload) {
    const report = payload?.speci?.[0] || payload?.metar?.[0];
    const tafReport = payload?.taf?.[0];
    const metarText = String(report?.data_text || '').trim();
    const tafText = String(tafReport?.data_text || '').trim();
    const isNilTaf = /\bNIL\b/i.test(tafText);
    const tafInitialSegment = (!metarText && tafText && !isNilTaf)
        ? tafText.split(/\b(?:BECMG|TEMPO|PROB\d{2}|FM\d{6})\b/)[0]
        : '';
    const sourceText = metarText || tafInitialSegment;

    const wind = sourceText.match(/\b(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT\b/);
    const isCavok = /\bCAVOK\b/.test(sourceText);
    const visibility = sourceText.match(/\s(\d{4})\s/);
    const temperature = metarText.match(/\s(M?\d{2})\/(M?\d{2})(?:\s|$)/);
    const qnh = metarText.match(/\sQ(\d{4})\b/);
    const temperatureValue = (value) => (value ? Number(value.replace('M', '-')) : null);

    const windLabel = wind
        ? `${wind[1] === 'VRB' ? 'VRB' : `${wind[1]}°`} / ${Number(wind[2])}${wind[3] ? `G${Number(wind[3])}` : ''} kt`
        : null;

    const visibilityLabel = isCavok
        ? '>= 10 km (CAVOK)'
        : (visibility ? (visibility[1] === '9999' ? '>= 10 km' : `${Number(visibility[1]) / 1000} km`) : null);

    const hasOfficial = Boolean(report || (tafReport && !isNilTaf));

    return {
        official: hasOfficial,
        isSpeci: Boolean(payload?.speci?.[0]),
        isTafFallback: Boolean(!report && tafInitialSegment),
        observed_time: report?.observed_time || tafReport?.observed_time || tafReport?.filling_time || null,
        metar: metarText || null,
        kondisi_cuaca: sourceText ? decodeWeatherCondition(sourceText) : null,
        suhu: temperatureValue(temperature?.[1]),
        titik_embun: temperatureValue(temperature?.[2]),
        tekanan_udara: qnh ? Number(qnh[1]) : null,
        jarak_pandang: visibilityLabel,
        arah_kecepatan_angin: windLabel,
        taf: tafText || null,
        sumber: hasOfficial ? (report ? 'BMKG Web Aviation API (METAR)' : 'BMKG Web Aviation API (TAF)') : undefined,
    };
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
    const [selectedIcao, setSelectedIcao] = useState('WAFF'); const [officialData, setOfficialData] = useState({}); const [sigwxUrl, setSigwxUrl] = useState(DEFAULT_SIGWX_URL); const [loading, setLoading] = useState(true); const [query, setQuery] = useState(''); const [filter, setFilter] = useState('all'); const [copied, setCopied] = useState(false); const [lastUpdated, setLastUpdated] = useState(null); const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024); const [detailOpen, setDetailOpen] = useState(true); const fallback = FALLBACK_CUACA_PENERBANGAN;
    useEffect(() => { document.documentElement.classList.toggle('aviation-sidebar-closed', !sidebarOpen); }, [sidebarOpen]);
    useEffect(() => { document.documentElement.classList.toggle('aviation-detail-closed', !detailOpen); return () => document.documentElement.classList.remove('aviation-detail-closed'); }, [detailOpen]);
    const airports = useMemo(() => AIRPORTS.map((airport) => {
        const observation = airport.icao === 'WAFF'
            ? latestObservations?.find((item) => /mutiara|palu/i.test(item.nama_bandara || ''))
            : null;

        return { ...airport, ...(observation || {}) };
    }), [latestObservations]);
    const reports = useMemo(() => Object.fromEntries(airports.map((airport) => [airport.icao, { ...airport, ...(officialData[airport.icao] || {}) }])), [airports, officialData]);
    const liveCount = Object.values(officialData).filter((report) => report?.official).length;
    const visibleAirports = useMemo(() => airports.filter((airport) => `${airport.icao} ${airport.name} ${airport.city}`.toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || filter === 'open')), [airports, filter, query]);
    const selectedAirport = airports.find((airport) => airport.icao === selectedIcao) || airports[0]; const selectedReport = reports[selectedAirport.icao] || selectedAirport;
    const selectedObservationDate = selectedReport.waktu_pengamatan ? new Date(selectedReport.waktu_pengamatan) : null;
    const selectedObservationTime = selectedObservationDate && !Number.isNaN(selectedObservationDate.getTime()) ? selectedObservationDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) : null;
    const selectedObservationIsStale = selectedObservationDate && Date.now() - selectedObservationDate.getTime() > 2 * 60 * 60 * 1000;

    const loadOfficialData = async (forceRefresh = false) => {
        setLoading(true);
        try {
            const { data, sigwxUrl: nextSigwx } = await fetchOfficialAviationWeatherBulk(AIRPORTS.map((airport) => airport.icao), forceRefresh);
            const entries = AIRPORTS.map((airport) => [airport.icao, parseMetar(data?.[airport.icao])]);
            setOfficialData(Object.fromEntries(entries));
            if (nextSigwx) setSigwxUrl(nextSigwx);
            setLastUpdated(new Date());
        } catch (error) {
            console.warn('Gagal memuat data Aviation BMKG:', error.message);
        } finally {
            setLoading(false);
        }
    };
    const selectAirport = (icao) => {
        setSelectedIcao(icao);
        setDetailOpen(true);
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setSidebarOpen(false);
        }
        mapRef.current?.setView([reports[icao]?.latitude || -1.05, reports[icao]?.longitude || 121.25], 9, { animate: true });
    };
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

    return <section className="cuaca-penerbangan-section border-b border-slate-200 bg-slate-50 pb-8 pt-10 sm:pb-12 sm:pt-12"><Container><div className="relative mb-8 text-center"><div className="mx-auto max-w-3xl"><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800"><Plane className="h-3.5 w-3.5" />Cuaca Penerbangan BMKG</div><h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Cuaca Penerbangan</h1><p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">Pantau status 6 bandara Sulawesi Tengah, observasi METAR/TAF resmi BMKG, dan peta SIGWX High Level.</p></div><button type="button" onClick={() => loadOfficialData(true)} disabled={loading} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm sm:absolute sm:right-0 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh data</button></div>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800"><Plane className="h-3.5 w-3.5" />Cuaca Penerbangan BMKG</div><h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Aviation Weather Stations</h2><p className="mt-1 text-sm text-slate-600">Pantau status stasiun dan observasi METAR/TAF bandara di Sulawesi Tengah.</p><p className={`mt-2 text-[11px] font-medium ${liveCount > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>● {liveCount > 0 ? `${liveCount}/${AIRPORTS.length} bandara terhubung ke API resmi BMKG` : selectedReport.sumber ? 'Observasi BMKG Aviation tersimpan' : 'Menunggu sinkronisasi API Aviation BMKG'} · polling setiap 60 detik{lastUpdated ? ` · ${lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WITA` : ''}</p></div><div className="flex flex-wrap items-center gap-2 self-start sm:self-auto"><a href={sigwxUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-100">SIGWX High Level <ExternalLink className="h-3.5 w-3.5" /></a><button type="button" onClick={() => loadOfficialData(true)} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh data</button></div></div>
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs lg:hidden">
            <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Bandara aktif ({selectedAirport.icao})</p>
                <p className="truncate text-sm font-black text-slate-900">{selectedAirport.name}</p>
            </div>
            <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
            >
                <Plane className="size-3.5" />
                <span>Pilih Bandara ({visibleAirports.length})</span>
            </button>
        </div>
        <div className="relative z-[50] hidden h-0 lg:block">
            <button type="button" onClick={() => setSidebarOpen((open) => !open)} className={`map-sidebar-toggle relative top-4 ${sidebarOpen ? 'left-[304px]' : 'left-4'}`} aria-label={sidebarOpen ? 'Tutup daftar stasiun' : 'Buka daftar stasiun'} title={sidebarOpen ? 'Tutup daftar stasiun' : 'Buka daftar stasiun'}>
                {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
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
            {sidebarOpen && <button type="button" className="mobile-drawer-backdrop lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Tutup daftar stasiun" />} <aside className="aviation-location-drawer border-b border-slate-200 bg-white lg:border-b-0 lg:border-r"><div className="border-b border-slate-100 p-4"><div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-200 lg:hidden" aria-hidden="true" /><div className="mb-2 flex items-center justify-between lg:hidden"><span className="text-sm font-black text-slate-900">Daftar stasiun ({visibleAirports.length})</span><button type="button" onClick={() => setSidebarOpen(false)} className="mobile-drawer-close rounded-full text-slate-500 hover:bg-slate-100" aria-label="Tutup daftar stasiun"><X className="size-5" /></button></div><label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><Search className="size-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari ICAO atau nama stasiun" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />{query && <button type="button" onClick={() => setQuery('')}><X className="size-4 text-slate-400" /></button>}</label><div className="mt-3 grid grid-cols-3 gap-2">{[['closed', 'Closed', 0], ['open', 'Open', airports.length], ['all', 'All', airports.length]].map(([key, label, count]) => <button key={key} type="button" onClick={() => setFilter(key)} className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${filter === key ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-blue-300'}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>)}</div></div><div className="flex items-center justify-between px-4 pb-2 pt-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Stations</p><span className="text-xs text-slate-400">{visibleAirports.length} stasiun</span></div><div className="max-h-[440px] space-y-2 overflow-y-auto px-3 pb-4">{visibleAirports.map((airport) => <button key={airport.icao} type="button" onClick={() => selectAirport(airport.icao)} className={`w-full rounded-xl border p-3 text-left transition ${selectedIcao === airport.icao ? 'border-blue-600 bg-blue-50 shadow-sm' : 'border-transparent hover:border-slate-200 hover:bg-slate-50'}`}><div className="flex items-center justify-between"><p className="text-sm font-black text-slate-900">{airport.icao}</p><span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{airport.code}</span></div><p className="mt-1 text-sm text-slate-700">{airport.name} - {airport.city}</p><p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600"><span className="size-1.5 rounded-full bg-emerald-500" /> Operational (Open)</p></button>)}{visibleAirports.length === 0 && <p className="p-4 text-center text-sm text-slate-400">Stasiun tidak ditemukan.</p>}</div><div className="m-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center gap-2 text-sm font-bold text-slate-700"><Info className="size-4 text-blue-600" />Legenda</div><div className="mt-3 space-y-2 text-xs text-slate-600"><p><span className="mr-2 inline-block size-2.5 rounded-full bg-emerald-500" />Operasional (Open)</p><p><span className="mr-2 inline-block size-2.5 rounded-full bg-red-500" />Ditutup / NOTAM</p><p><span className="mr-2 inline-block size-2.5 rounded-full bg-orange-500" />SIGMET / cuaca signifikan</p></div></div></aside>
            <div className="relative min-h-[650px] bg-sky-100"><div ref={mapElementRef} className="absolute inset-0 min-h-[650px]" /><div className="absolute left-4 top-4 hidden rounded-xl bg-white/95 px-3 py-2 shadow-md lg:block"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wilayah pemantauan</p><p className="text-sm font-bold text-slate-800">Sulawesi Tengah ({AIRPORTS.length} Bandara)</p></div><div className="absolute right-4 top-4 hidden rounded-xl bg-white/90 p-2 text-slate-500 shadow-md lg:block"><Layers className="size-5" /></div><div className="absolute bottom-4 left-4 right-4 max-w-[460px] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-xl sm:left-auto"><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-blue-600 px-2 py-1 text-xs font-black text-white">{selectedAirport.icao}</span><span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">{selectedAirport.code}</span><h3 className="text-sm font-black text-slate-900">{selectedAirport.name}</h3></div><p className="mt-1 text-[11px] font-medium text-slate-500">{selectedAirport.city} · {selectedReport.observed_time || selectedReport.waktu_pengamatan || 'Observasi terbaru'} · <span className="font-bold text-emerald-600">OPEN</span></p>{selectedAirport.description && <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{selectedAirport.description}</p>}</div><button type="button" onClick={() => setDetailOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><Metric icon={Wind} label="Wind" value={selectedReport.arah_kecepatan_angin} color="text-emerald-500" /><Metric icon={Eye} label="Visibility" value={selectedReport.jarak_pandang} color="text-blue-500" /><Metric icon={Cloud} label="Weather" value={selectedReport.kondisi_cuaca} color="text-sky-500" /><Metric icon={Thermometer} label="Temp / Dew" value={selectedReport.suhu !== null && selectedReport.suhu !== undefined ? `${selectedReport.suhu}°C / ${selectedReport.titik_embun ?? '--'}°C` : '--'} color="text-amber-500" /><Metric icon={Gauge} label="QNH" value={selectedReport.tekanan_udara ? `${selectedReport.tekanan_udara} hPa` : '--'} color="text-violet-500" /></div>{selectedReport.metar && <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-2.5"><p className="min-w-0 flex-1 break-words font-mono text-[10px] leading-4 text-slate-600">{/^(METAR|SPECI)\b/i.test(selectedReport.metar) ? selectedReport.metar : `METAR ${selectedReport.metar}`}</p><button type="button" onClick={copyMetar} className="shrink-0 rounded border border-slate-200 bg-white p-1.5 text-blue-600" title="Salin METAR"><Copy className="size-3.5" /></button></div>}{copied && <p className="mt-1 text-[10px] font-bold text-emerald-600">METAR berhasil disalin.</p>}{selectedReport.taf && <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 p-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Terminal Aerodrome Forecast (TAF)</p><p className="mt-1 break-words font-mono text-[10px] leading-4 text-slate-600">{selectedReport.taf}</p></div>}<p className="mt-3 flex items-center gap-1 text-[10px] text-slate-400"><MapPin className="size-3" />Data source: Web Aviation API resmi BMKG</p></div></div>
        </div>
                <div className="mt-5 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
                    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">Ringkasan Observasi</p>
                                <h3 className="mt-0.5 text-base font-black text-slate-900">
                                    {selectedAirport.name} <span className="font-bold text-slate-400">({selectedAirport.icao})</span>
                                </h3>
                            </div>
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                                    {selectedReport.sumber
                                        ? `${selectedReport.sumber}${selectedReport.observed_time ? ` · ${selectedReport.observed_time} UTC` : selectedObservationTime ? ` · ${selectedObservationTime} WITA` : ''}`
                                        : 'Menunggu observasi BMKG Aviation'}
                                </span>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                                    <p className="text-[11px] font-semibold text-slate-500">Suhu Udara</p>
                                    <p className="mt-1 text-xl font-black tracking-tight text-slate-900">
                                        {selectedReport.suhu !== null && selectedReport.suhu !== undefined ? `${selectedReport.suhu}°C` : '--'}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                                    <p className="text-[11px] font-semibold text-slate-500">Cuaca</p>
                                    <div className="mt-1 flex items-center gap-1.5">
                                        <WeatherIcon condition={selectedReport.kondisi_cuaca} size={22} className="size-5 shrink-0" />
                                        <p className="truncate text-sm font-black text-slate-900">{selectedReport.kondisi_cuaca || '--'}</p>
                                    </div>
                                </div>
                                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                                    <p className="text-[11px] font-semibold text-slate-500">Kelembapan</p>
                                    <p className="mt-1 text-xl font-black tracking-tight text-slate-900">
                                        {selectedReport.kelembapan_relatif !== null && selectedReport.kelembapan_relatif !== undefined ? `${Math.round(Number(selectedReport.kelembapan_relatif))}%` : '--'}
                                    </p>
                                    {selectedReport.kelembapan_perkiraan && selectedReport.kelembapan_relatif !== null && selectedReport.kelembapan_relatif !== undefined && (
                                        <p className="text-[10px] text-slate-400">perkiraan</p>
                                    )}
                                </div>
                                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                                    <p className="text-[11px] font-semibold text-slate-500">Tekanan (QNH)</p>
                                    <p className="mt-1 text-xl font-black tracking-tight text-slate-900">
                                        {selectedReport.tekanan_udara ? `${selectedReport.tekanan_udara}` : '--'}
                                        {selectedReport.tekanan_udara && <span className="ml-1 text-xs font-bold text-slate-500">hPa</span>}
                                    </p>
                                </div>
                            </div>
                            {selectedObservationIsStale && !selectedReport.official && <p className="mt-2 text-xs font-bold text-amber-600">Data tidak terbaru</p>}
                        </div>
                        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 shadow-sm">
                            <div>
                                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-indigo-600">Peta Cuaca Signifikan Penerbangan</p>
                                <h3 className="mt-1 text-base font-black text-slate-900">SIGWX High Level BMKG</h3>
                                <p className="mt-1.5 text-xs leading-5 text-slate-600">Akses langsung peta cuaca signifikan lapisan tinggi (FL250–FL630) resmi dari Direktorat Meteorologi Penerbangan BMKG.</p>
                            </div>
                            <a href={sigwxUrl} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700">
                                Buka SIGWX High Level
                                <ExternalLink className="size-3.5" />
                            </a>
                        </div>
                    </div>
                </Container></section>;
}
