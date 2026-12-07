import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ArrowRight, ChevronLeft, ChevronRight, Cloud, CloudRain, Droplets, Eye, FileSpreadsheet, Gauge, MapPin, Plane, Radio, Ship, Wind } from 'lucide-react';
import { WeatherIcon } from './weatherIcons';
import WarningTicker from './WarningTicker';

const services = [
    { tab: 'penerbangan', label: 'Cuaca Penerbangan', icon: Plane },
    { tab: 'maritim', label: 'Cuaca Maritim', icon: Ship },
    { tab: 'satelit', label: 'Citra Satelit', icon: Radio },
    { tab: 'ptsp', label: 'Layanan Data PTSP', icon: FileSpreadsheet },
];

function formatTimeWita(value) {
    if (!value) return null;
    const normalized = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(value)
        ? `${value.replace(' ', 'T')}+08:00`
        : value;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' });
}

function formatWind(direction, speed) {
    if (speed === 0 && !direction) return 'Tenang';
    if (direction && speed !== null && speed !== undefined) return `${direction}, ${speed} km/jam`;
    if (speed !== null && speed !== undefined) return `${speed} km/jam`;
    return direction || '—';
}

export default function HeroWeather() {
    const { setActiveTab, berandaData, cuacaPenerbangan } = useApp();
    const [activeIndex, setActiveIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    const slides = useMemo(() => {
        const list = [];

        const districtSnapshots = Array.isArray(berandaData?.cuaca_kecamatan_palu)
            ? berandaData.cuaca_kecamatan_palu
            : [];

        districtSnapshots.forEach((item) => {
            const slotTime = formatTimeWita(item.local_datetime);
            list.push({
                id: `kec-${item.adm4}`,
                shortLabel: item.kecamatan,
                locationLabel: item.desa ? `Kec. ${item.kecamatan} (${item.desa}), Kota Palu` : `Kec. ${item.kecamatan}, Kota Palu`,
                suhu: item.suhu !== null && item.suhu !== undefined ? Math.round(Number(item.suhu)) : '—',
                kondisi: item.kondisi || 'Data BMKG',
                metrics: [
                    { label: 'Kelembapan', value: item.kelembapan !== null && item.kelembapan !== undefined ? `${item.kelembapan}%` : '—', icon: Droplets },
                    { label: 'Angin', value: formatWind(item.arah_angin, item.kecepatan_angin_kmh), icon: Wind },
                    { label: 'Tutupan awan', value: item.tutupan_awan !== null && item.tutupan_awan !== undefined ? `${item.tutupan_awan}%` : '—', icon: Cloud },
                    item.jarak_pandang
                        ? { label: 'Jarak pandang', value: item.jarak_pandang, icon: Eye }
                        : { label: 'Curah hujan', value: item.curah_hujan !== null && item.curah_hujan !== undefined ? `${item.curah_hujan} mm` : '—', icon: CloudRain },
                ],
                sourceNote: `Sumber: ${item.sumber || 'Prakiraan BMKG'}${slotTime ? ` · Berlaku pukul ${slotTime} WITA` : ''}`,
                isStale: false,
            });
        });

        const metarTerbaru = cuacaPenerbangan?.find((observation) => /mutiara|palu/i.test(observation.nama_bandara || '')) || cuacaPenerbangan?.[0];
        if (metarTerbaru?.sumber) {
            const observationDate = metarTerbaru.waktu_pengamatan ? new Date(metarTerbaru.waktu_pengamatan) : null;
            const validObsDate = observationDate && !Number.isNaN(observationDate.getTime());
            const observationTime = validObsDate ? observationDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) : null;
            const observationIsStale = validObsDate && Date.now() - observationDate.getTime() > 2 * 60 * 60 * 1000;
            const roundedHumidity = metarTerbaru.kelembapan_relatif !== null && metarTerbaru.kelembapan_relatif !== undefined
                ? `${Math.round(Number(metarTerbaru.kelembapan_relatif))}%${metarTerbaru.kelembapan_perkiraan ? ' (perkiraan)' : ''}`
                : '—';

            if (!observationIsStale || list.length === 0) {
                list.unshift({
                    id: 'bandara-palu',
                    shortLabel: 'Bandara Mutiara',
                    locationLabel: 'Stasiun Meteorologi Mutiara SIS Al-Jufri · Palu',
                    suhu: metarTerbaru.suhu !== null && metarTerbaru.suhu !== undefined ? Math.round(Number(metarTerbaru.suhu)) : '—',
                    kondisi: metarTerbaru.kondisi_cuaca || 'Observasi Stasiun',
                    metrics: [
                        { label: 'Kelembapan', value: roundedHumidity, icon: Droplets },
                        { label: 'Angin', value: formatWind(metarTerbaru.arah_angin, metarTerbaru.kecepatan_angin_kmh), icon: Wind },
                        { label: 'Tekanan udara', value: metarTerbaru.tekanan_udara ? `${metarTerbaru.tekanan_udara} hPa` : '—', icon: Gauge },
                        { label: 'Jarak pandang', value: metarTerbaru.jarak_pandang ? `${Number(metarTerbaru.jarak_pandang).toLocaleString('id-ID')} m` : '—', icon: Eye },
                    ],
                    sourceNote: `Sumber: ${metarTerbaru.sumber} · Pengamatan ${observationTime || '--:--'} WITA`,
                    isStale: observationIsStale,
                });
            }
        }

        return list;
    }, [berandaData, cuacaPenerbangan]);

    useEffect(() => {
        if (activeIndex >= slides.length) {
            setActiveIndex(0);
        }
    }, [activeIndex, slides.length]);

    useEffect(() => {
        if (slides.length <= 1 || paused) return undefined;
        const timer = window.setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
}, [slides.length, paused]);

const currentSlide = slides[activeIndex] || null;
const goPrev = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

return (
    <section
        className="home-weather-panel overflow-hidden rounded-2xl border border-blue-100 bg-white text-slate-900 shadow-xl shadow-blue-950/5"
        aria-labelledby="home-weather-title"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
    >
        <WarningTicker />
        <div className="border-t border-blue-100 bg-linear-to-br from-blue-50/80 via-white to-sky-50/50 px-4 py-6 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-4">
                <div>
                    <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700"><span className="h-0.5 w-6 bg-cyan-500" aria-hidden="true" />Pemantauan cuaca BMKG</p>
                    <h2 id="home-weather-title" className="text-2xl font-extrabold tracking-tight text-blue-950 sm:text-3xl">Cuaca Terkini Kota Palu</h2>
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <MapPin className="size-3.5 shrink-0 text-blue-600" aria-hidden="true" />
                        {currentSlide ? currentSlide.locationLabel : 'Kota Palu, Sulawesi Tengah'}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {slides.length > 1 && (
                        <div className="inline-flex items-center gap-1 rounded-xl border border-blue-100 bg-white p-1 shadow-xs">
                            <button
                                type="button"
                                onClick={goPrev}
                                aria-label="Wilayah sebelumnya"
                                className="flex size-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                            >
                                <ChevronLeft className="size-4" />
                            </button>
                            <span className="px-1.5 text-[11px] font-bold tabular-nums text-slate-500">
                                {activeIndex + 1}/{slides.length}
                            </span>
                            <button
                                type="button"
                                onClick={goNext}
                                aria-label="Wilayah berikutnya"
                                className="flex size-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                            >
                                <ChevronRight className="size-4" />
                            </button>
                        </div>
                    )}
                    <button type="button" onClick={() => setActiveTab('cuaca')} className="inline-flex min-h-11 items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/15 transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                        Lihat prakiraan lengkap <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                </div>
            </div>

            {slides.length > 1 && (
                <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Pilih wilayah Kota Palu">
                    {slides.map((slide, index) => (
                        <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={activeIndex === index}
                            onClick={() => setActiveIndex(index)}
                            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${activeIndex === index
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'border border-blue-100 bg-white/90 text-slate-600 hover:border-blue-300 hover:text-blue-700'
                                }`}
                        >
                            {slide.shortLabel}
                        </button>
                    ))}
                </div>
            )}

            {currentSlide ? (
                <>
                    <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(250px,1fr)_3fr]">
                        <div className="flex items-center gap-4 rounded-2xl bg-linear-to-br from-blue-700 to-sky-700 px-5 py-5 text-white">
                            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                                <WeatherIcon condition={currentSlide.kondisi} size={48} className="size-12" />
                            </div>
                            <div>
                                <p className="text-5xl font-extrabold tracking-tight">
                                    {currentSlide.suhu}
                                    {currentSlide.suhu !== '—' && <span className="ml-1 align-top text-xl font-semibold text-sky-100">°C</span>}
                                </p>
                                <p className="mt-1 text-xs font-medium text-sky-100">{currentSlide.kondisi}</p>
                            </div>
                        </div>
                        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {currentSlide.metrics.map(({ label, value, icon: Icon }) => (
                                <div key={label} className="flex min-w-0 flex-col justify-center rounded-xl border border-blue-100/80 bg-white/90 px-3 py-4">
                                    <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                        <Icon className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
                                        {label}
                                    </dt>
                                    <dd className="mt-2 break-words text-sm font-bold leading-relaxed text-slate-800">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <p className="mt-4 text-[10px] leading-relaxed text-slate-500">
                        {currentSlide.sourceNote}
                        {currentSlide.isStale && <span className="ml-2 font-semibold text-amber-700">Data tidak terbaru</span>}
                    </p>
                </>
            ) : (
                <div className="mt-5 rounded-2xl border border-blue-100 bg-white/80 p-6 text-center text-sm text-slate-600">
                    Data cuaca resmi BMKG Kota Palu sedang disinkronkan. Buka menu <strong>Prakiraan Cuaca</strong> untuk melihat informasi terbaru.
                </div>
            )}
        </div>

        <nav aria-label="Akses cepat layanan BMKG" className="grid grid-cols-2 gap-px border-t border-slate-200 bg-slate-200 sm:grid-cols-4">
            {services.map(({ tab, label, icon: Icon }) => (
                <button key={tab} type="button" onClick={() => setActiveTab(tab)} className="group flex min-h-14 min-w-0 items-center justify-between gap-2 bg-white px-3 py-3 text-left text-xs font-semibold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-blue-600 sm:px-5">
                    <span className="flex min-w-0 items-center gap-2"><Icon className="size-4 shrink-0 text-blue-600" aria-hidden="true" />{label}</span>
                    <ArrowRight className="size-3.5 shrink-0 text-slate-400 group-hover:text-blue-600" aria-hidden="true" />
                </button>
            ))}
        </nav>
    </section>
);
}
