import React from 'react';
import { useApp } from '../../context/AppContext';
import { ArrowRight, Droplets, Eye, FileSpreadsheet, Gauge, MapPin, Plane, Radio, Ship, Wind } from 'lucide-react';
import { WeatherIcon } from './weatherIcons';
import WarningTicker from './WarningTicker';

const services = [
    { tab: 'penerbangan', label: 'Cuaca Penerbangan', icon: Plane },
    { tab: 'maritim', label: 'Cuaca Maritim', icon: Ship },
    { tab: 'satelit', label: 'Citra Satelit', icon: Radio },
    { tab: 'ptsp', label: 'Layanan Data PTSP', icon: FileSpreadsheet },
];

export default function HeroWeather() {
    const { setActiveTab, berandaData, cuacaPenerbangan } = useApp();

    const cuacaHariIni = berandaData?.cuaca_hari_ini?.[0] || {
        wilayah: 'Palu (Mutiara Sis Al-Jufri)',
        suhu: 34,
        kondisi: 'Cerah Berawan',
        kelembapan: 65,
        arah_kecepatan_angin: 'Barat Laut, 10 km/jam',
        waktu_prakiraan: 'Hari Ini'
    };

    const metarTerbaru = cuacaPenerbangan?.find((observation) => /mutiara|palu/i.test(observation.nama_bandara || '')) || cuacaPenerbangan?.[0];
    const aviationObservation = metarTerbaru?.sumber ? {
        ...cuacaHariIni,
        suhu: metarTerbaru.suhu ?? cuacaHariIni.suhu,
        kondisi: metarTerbaru.kondisi_cuaca || cuacaHariIni.kondisi,
        kelembapan: metarTerbaru.kelembapan_relatif ?? cuacaHariIni.kelembapan,
        arah_kecepatan_angin: metarTerbaru.arah_angin ? `${metarTerbaru.arah_angin}, ${metarTerbaru.kecepatan_angin_kmh ?? 0} km/jam` : `${metarTerbaru.kecepatan_angin_kmh ?? 0} km/jam`,
    } : cuacaHariIni;
    const observationDate = metarTerbaru?.waktu_pengamatan ? new Date(metarTerbaru.waktu_pengamatan) : null;
    const observationTime = observationDate && !Number.isNaN(observationDate.getTime()) ? observationDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) : null;
    const observationIsStale = observationDate && Date.now() - observationDate.getTime() > 2 * 60 * 60 * 1000;

    const metrics = [
        { label: 'Kelembapan', value: `${aviationObservation.kelembapan}%${metarTerbaru?.kelembapan_perkiraan ? ' (perkiraan)' : ''}`, icon: Droplets },
        { label: 'Angin', value: aviationObservation.arah_kecepatan_angin, icon: Wind },
        { label: 'Tekanan udara', value: metarTerbaru?.tekanan_udara ? `${metarTerbaru.tekanan_udara} hPa` : '1011 hPa', icon: Gauge },
        { label: 'Jarak pandang', value: metarTerbaru?.jarak_pandang ? `${Number(metarTerbaru.jarak_pandang).toLocaleString('id-ID')} m` : '9.000 m', icon: Eye },
    ];

    return (
        <section className="home-weather-panel overflow-hidden rounded-2xl border border-blue-100 bg-white text-slate-900 shadow-xl shadow-blue-950/5" aria-labelledby="home-weather-title">
            <WarningTicker />
            <div className="border-t border-blue-100 bg-linear-to-br from-blue-50/80 via-white to-sky-50/50 px-4 py-6 sm:px-7">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-4">
                    <div>
                        <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700"><span className="h-0.5 w-6 bg-cyan-500" aria-hidden="true" />Pemantauan cuaca BMKG</p>
                        <h2 id="home-weather-title" className="text-2xl font-extrabold tracking-tight text-blue-950 sm:text-3xl">Cuaca di sekitar Anda</h2>
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><MapPin className="size-3.5 shrink-0 text-blue-600" aria-hidden="true" />{cuacaHariIni.wilayah}</p>
                    </div>
                    <button type="button" onClick={() => setActiveTab('cuaca')} className="inline-flex min-h-11 items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/15 transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">Lihat prakiraan lengkap <ArrowRight className="size-4" aria-hidden="true" /></button>
                </div>

                <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(250px,1fr)_3fr]">
                    <div className="flex items-center gap-4 rounded-2xl bg-linear-to-br from-blue-700 to-sky-700 px-5 py-5 text-white">
                        <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20"><WeatherIcon condition={aviationObservation.kondisi} size={48} className="size-12" /></div>
                        <div>
                            <p className="text-5xl font-extrabold tracking-tight">{aviationObservation.suhu}<span className="ml-1 align-top text-xl font-semibold text-sky-100">°C</span></p>
                            <p className="mt-1 text-xs font-medium text-sky-100">{aviationObservation.kondisi}</p>
                        </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {metrics.map(({ label, value, icon: Icon }) => (
                            <div key={label} className="flex min-w-0 flex-col justify-center rounded-xl border border-blue-100/80 bg-white/90 px-3 py-4">
                                <dt className="flex items-center gap-1.5 text-[11px] text-slate-500"><Icon className="size-4 shrink-0 text-blue-600" aria-hidden="true" />{label}</dt>
                                <dd className="mt-2 break-words text-sm font-bold leading-relaxed text-slate-800">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>

                <p className="mt-4 text-[10px] leading-relaxed text-slate-500">
                    {metarTerbaru?.sumber ? `Sumber: ${metarTerbaru.sumber} · Pengamatan ${observationTime || '--:--'} WITA` : 'Data contoh: belum ada observasi BMKG Aviation tersimpan'}
                    {observationIsStale && <span className="ml-2 font-semibold text-amber-700">Data tidak terbaru</span>}
                </p>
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
