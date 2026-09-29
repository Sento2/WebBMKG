import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Eye, Gauge, Info, Plane, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { FALLBACK_CUACA_PENERBANGAN, fetchOfficialAviationWeather } from '../../services/api';

const AIRPORTS = [
    { icao: 'WAFF', code: 'PLW', name: 'Mutiara Sis Al-Jufri', city: 'Palu', latitude: -0.918133, longitude: 119.909978 },
    { icao: 'WAMW', code: 'LUW', name: 'Syukuran Aminuddin Amir', city: 'Luwuk', latitude: -1.0389, longitude: 122.7717 },
    { icao: 'WAMP', code: 'PSJ', name: 'Kasiguncu', city: 'Poso', latitude: -1.4167, longitude: 120.7333 },
];

function parseMetar(payload) {
    const report = payload?.metar?.[0];
    const text = report?.data_text || '';
    const wind = text.match(/(\d{3})(\d{2})(?:G(\d{2}))?KT/);
    const visibility = text.match(/\s(\d{4})\s/);
    const temperature = text.match(/\s(M?\d{2})\/(M?\d{2})\s/);
    const qnh = text.match(/\sQ(\d{4})\b/);
    const temperatureValue = (value) => value ? Number(value.replace('M', '-')) : null;

    return {
        official: Boolean(report),
        observed_time: report?.observed_time,
        metar: text,
        kondisi_cuaca: text.includes('RA') ? 'Hujan' : text.includes('FEW') ? 'Cerah Berawan' : 'Observasi METAR',
        suhu: temperatureValue(temperature?.[1]),
        titik_embun: temperatureValue(temperature?.[2]),
        tekanan_udara: qnh ? Number(qnh[1]) : null,
        jarak_pandang: visibility ? (visibility[1] === '9999' ? '>= 10 km' : `${Number(visibility[1]) / 1000} km`) : null,
        arah_kecepatan_angin: wind ? `${wind[1]}° / ${wind[2]} kt` : null,
        taf: payload?.taf?.[0]?.data_text || null,
    };
}

function airportIcon(active) {
    return window.L.divIcon({
        className: 'bmkg-airport-marker',
        html: `<div class="bmkg-airport-marker__pin ${active ? 'is-active' : ''}"><span>✈</span></div>`,
        iconSize: [42, 48],
        iconAnchor: [21, 44],
    });
}

function Metric({ icon: Icon, label, value, color }) {
    return <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"><Icon className={`h-4 w-4 ${color}`} /><div className="min-w-0"><p className="text-[10px] text-slate-500">{label}</p><p className="truncate text-xs font-bold text-slate-800">{value || '--'}</p></div></div>;
}

export default function CuacaPenerbanganSection() {
    const mapElementRef = useRef(null);
    const mapRef = useRef(null);
    const markersRef = useRef([]);
    const [selectedIcao, setSelectedIcao] = useState('WAFF');
    const [officialData, setOfficialData] = useState({});
    const [loading, setLoading] = useState(false);
    const fallback = FALLBACK_CUACA_PENERBANGAN;

    const airports = useMemo(() => AIRPORTS.map((airport, index) => ({ ...airport, ...(fallback[index] || {}) })), [fallback]);
    const selectedAirport = airports.find((airport) => airport.icao === selectedIcao) || airports[0];
    const selectedReport = officialData[selectedAirport.icao] || selectedAirport;

    const loadOfficialData = async () => {
        setLoading(true);
        const entries = await Promise.all(AIRPORTS.map(async (airport) => [airport.icao, parseMetar(await fetchOfficialAviationWeather(airport.icao))]));
        setOfficialData(Object.fromEntries(entries));
        setLoading(false);
    };

    useEffect(() => { loadOfficialData(); }, []);

    useEffect(() => {
        if (!mapElementRef.current || !window.L || mapRef.current) return undefined;
        const map = window.L.map(mapElementRef.current, { zoomControl: false }).setView([-1.05, 121.25], 7);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
        window.L.control.zoom({ position: 'topleft' }).addTo(map);
        mapRef.current = map;
        const resize = () => map.invalidateSize({ pan: false, animate: false });
        requestAnimationFrame(resize);
        window.setTimeout(resize, 150);
        return () => { map.remove(); mapRef.current = null; };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = airports.map((airport) => {
            const marker = window.L.marker([airport.latitude, airport.longitude], { icon: airportIcon(airport.icao === selectedAirport.icao) }).addTo(map);
            marker.bindTooltip(`${airport.city} (${airport.icao})`, { direction: 'top', offset: [0, -38] });
            marker.on('click', () => setSelectedIcao(airport.icao));
            return marker;
        });
        map.setView([selectedAirport.latitude, selectedAirport.longitude], selectedAirport.icao === 'WAFF' ? 8 : 7, { animate: false });
        requestAnimationFrame(() => map.invalidateSize({ pan: false, animate: false }));
    }, [airports, selectedAirport]);

    return <section className="border-b border-slate-200 bg-slate-50 py-8 sm:py-12"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800"><Plane className="h-3.5 w-3.5" />Cuaca Penerbangan BMKG</div><h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Peta Cuaca Bandara Sulawesi Tengah</h2><p className="mt-1 text-sm text-slate-600">Data METAR, SPECI, dan TAF dari Aviation API resmi BMKG.</p></div><button type="button" onClick={loadOfficialData} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Perbarui data</button></div>
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg"><div ref={mapElementRef} className="h-[440px] w-full rounded-xl sm:h-[570px]" /><div className="pointer-events-none absolute left-5 top-5 rounded-xl bg-white/95 px-3 py-2 shadow-md"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wilayah pemantauan</p><p className="text-sm font-bold text-slate-800">Sulawesi Tengah</p></div><div className="absolute bottom-5 right-5 max-w-[calc(100%-2.5rem)] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-xl sm:w-[350px]"><p className="text-[10px] font-bold tracking-wider text-indigo-600">{selectedAirport.icao} / {selectedAirport.code}</p><h3 className="mt-1 text-base font-black text-slate-900">{selectedAirport.name} - {selectedAirport.city}</h3><p className="mt-2 text-[11px] text-slate-500">{selectedReport.observed_time || selectedReport.waktu_pengamatan || 'Data observasi terbaru'}</p><div className="mt-3 grid grid-cols-2 gap-2"><Metric icon={Cloud} label="Kondisi" value={selectedReport.kondisi_cuaca} color="text-sky-500" /><Metric icon={Thermometer} label="Suhu" value={selectedReport.suhu ? `${selectedReport.suhu}°C` : '--'} color="text-amber-500" /><Metric icon={Wind} label="Angin" value={selectedReport.arah_kecepatan_angin} color="text-emerald-500" /><Metric icon={Eye} label="Visibility" value={selectedReport.jarak_pandang} color="text-blue-500" /><Metric icon={Gauge} label="QNH" value={selectedReport.tekanan_udara ? `${selectedReport.tekanan_udara} hPa` : '--'} color="text-violet-500" /><Metric icon={Thermometer} label="Dew point" value={selectedReport.titik_embun ? `${selectedReport.titik_embun}°C` : '--'} color="text-cyan-500" /></div>{selectedReport.official && <p className="mt-2 truncate text-[10px] text-emerald-700" title={selectedReport.metar}>Live METAR BMKG: {selectedReport.metar}</p>}</div></div>
        <div className="mt-4 flex gap-3 overflow-x-auto pb-1">{airports.map((airport) => <button key={airport.icao} type="button" onClick={() => setSelectedIcao(airport.icao)} className={`min-w-[190px] rounded-xl border px-4 py-3 text-left ${airport.icao === selectedAirport.icao ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white'}`}><p className="text-[10px] font-bold text-indigo-600">{airport.icao} / {airport.code}</p><p className="mt-1 text-sm font-bold text-slate-800">{airport.name}</p><p className="text-xs text-slate-500">{airport.city}</p></button>)}</div>
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-xs leading-relaxed text-indigo-900"><Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" /><p>Data diambil dari Aviation API resmi BMKG. Jika suatu ICAO mengembalikan data kosong, detail marker menampilkan data lokal project sebagai cadangan.</p></div>
    </div></section>;
}
