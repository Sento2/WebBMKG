import React, { useMemo, useState } from 'react';
import { Calendar, ExternalLink, Flame, Info, Layers, RefreshCw, TriangleAlert, Wind } from 'lucide-react';

const BMKG_HOTSPOT_URL = 'https://www.bmkg.go.id/cuaca/satelit/polar-hotspot/28';
const BMKG_FFMC_URL = 'https://www.bmkg.go.id/cuaca/karhutla/ffmc/29';
const BMKG_DMC_URL = 'https://www.bmkg.go.id/cuaca/karhutla/dmc/29';
const BMKG_ISI_URL = 'https://www.bmkg.go.id/cuaca/karhutla/isi/29';
const HOTSPOT_IMAGE_URL = 'https://inderaja.bmkg.go.id/IMAGE/HOTSPOT/Hotspot_Sulteng.png';
const SPARTAN_IMAGE_BASE_URL = 'https://dataweb.bmkg.go.id/cuaca/spartan/29_sulteng_';

const ANALYSES = [
    {
        id: 'hotspot',
        title: 'Hotspot',
        subtitle: 'POLAR HOTSPOT',
        icon: TriangleAlert,
        iconClass: 'bg-red-50 text-red-500',
        imageUrl: HOTSPOT_IMAGE_URL,
        sourceUrl: BMKG_HOTSPOT_URL,
        description: 'Sebaran titik panas terpantau di wilayah Sulawesi Tengah berdasarkan citra satelit polar.',
        observationOnly: true,
    },
    {
        id: 'ffmc',
        title: 'FFMC',
        subtitle: 'FINE FUEL MOISTURE CODE',
        icon: Flame,
        iconClass: 'bg-amber-50 text-amber-500',
        imagePrefix: `${SPARTAN_IMAGE_BASE_URL}ffmc_`,
        sourceUrl: BMKG_FFMC_URL,
        description: 'Indeks tingkat kekeringan bahan bakar halus seperti alang-alang, serasah, dan daun kering.',
    },
    {
        id: 'dmc',
        title: 'DMC',
        subtitle: 'DUFF MOISTURE CODE',
        icon: Layers,
        iconClass: 'bg-blue-50 text-blue-500',
        imagePrefix: `${SPARTAN_IMAGE_BASE_URL}dmc_`,
        sourceUrl: BMKG_DMC_URL,
        description: 'Indeks kelembapan lapisan organik sedang di bawah permukaan yang membantu membaca potensi api bertahan.',
    },
    {
        id: 'isi',
        title: 'ISI',
        subtitle: 'INITIAL SPREAD INDEX',
        icon: Wind,
        iconClass: 'bg-orange-50 text-orange-500',
        imagePrefix: `${SPARTAN_IMAGE_BASE_URL}isi_`,
        sourceUrl: BMKG_ISI_URL,
        description: 'Indeks kecepatan awal penyebaran api yang menggabungkan pengaruh angin dan kekeringan.',
    },
];

function getMakassarToday() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'Asia/Makassar',
        year: 'numeric',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

    return new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
}

function addDays(date, days) {
    const nextDate = new Date(date);
    nextDate.setUTCDate(nextDate.getUTCDate() + days);

    return nextDate;
}

function formatPeriodDate(date) {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
        weekday: 'long',
    }).format(date).replace(/^./, (character) => character.toUpperCase());
}

function createPeriods() {
    const today = getMakassarToday();

    return [-1, 0, 1, 2, 3, 4, 5, 6].map((offset) => {
        const dateText = formatPeriodDate(addDays(today, offset));
        const dateWithoutWeekday = dateText.replace(/^[^,]+, /, '');
        let prefix = dateText;

        if (offset === -1) prefix = `Kemarin (${dateWithoutWeekday})`;
        if (offset === 0) prefix = `Hari Ini (${dateWithoutWeekday})`;
        if (offset === 1) prefix = `Besok (${dateWithoutWeekday})`;

        return {
            value: offset === -1 ? 'obs' : `h${offset}`,
            offset,
            label: `${prefix} - ${offset === -1 ? 'OBS' : `H+${offset}`}`,
        };
    });
}

function getImageUrl(analysis, period) {
    if (analysis.observationOnly) return analysis.imageUrl;
    if (period.value === 'obs') return `${analysis.imagePrefix}obs.png`;

    return `${analysis.imagePrefix}${String(period.offset).padStart(2, '0')}.png`;
}

function AnalysisCard({ analysis, period, imageError, onImageError }) {
    const Icon = analysis.icon;
    const imageUrl = getImageUrl(analysis, period);

    return (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex min-h-[76px] items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${analysis.iconClass}`}>
                    <Icon className="size-5" />
                </div>
                <div>
                    <h3 className="text-sm font-black text-slate-900 sm:text-base">{analysis.title}</h3>
                    <p className="mt-0.5 text-[9px] font-medium tracking-[0.08em] text-slate-400">{analysis.subtitle}</p>
                </div>
            </div>

            <div className="border-b border-slate-100 bg-slate-50 p-2 sm:p-3">
                {imageError ? (
                    <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-5 text-center text-xs leading-relaxed text-slate-500">
                        Citra analisis belum tersedia untuk periode ini.
                    </div>
                ) : (
                    <a href={imageUrl} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-lg bg-white">
                        <img
                            src={imageUrl}
                            alt={`${analysis.title} Sulawesi Tengah - ${period.label}`}
                            className="block aspect-[4/3] h-auto w-full object-contain transition group-hover:opacity-90"
                            loading="lazy"
                            onError={onImageError}
                        />
                        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                            <ExternalLink className="size-3" /> Resolusi asli
                        </span>
                    </a>
                )}
            </div>

            <div className="min-h-[148px] px-4 py-4 sm:px-5">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <Info className="size-3.5 text-slate-400" /> Penjelasan
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{analysis.description}</p>
                {analysis.observationOnly && period.value !== 'obs' && (
                    <p className="mt-2 text-[10px] font-semibold leading-relaxed text-amber-700">
                        Citra hotspot BMKG merupakan observasi terbaru, bukan prakiraan H+1 sampai H+6.
                    </p>
                )}
                <a href={analysis.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-900">
                    Sumber BMKG <ExternalLink className="size-3" />
                </a>
            </div>
        </article>
    );
}

export default function PeringatanKarhutlaSection() {
    const periods = useMemo(createPeriods, []);
    const [selectedPeriod, setSelectedPeriod] = useState('obs');
    const [failedImages, setFailedImages] = useState({});
    const period = periods.find((item) => item.value === selectedPeriod) || periods[0];

    const handleImageError = (imageUrl) => {
        setFailedImages((current) => ({ ...current, [imageUrl]: true }));
    };

    const handleRefresh = () => {
        setFailedImages({});
    };

    return (
        <section id="peringatan-karhutla" className="border-b border-slate-200 bg-slate-50 py-10 sm:py-14">
            <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
                <div className="mb-7 text-center sm:mb-9">
                    <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-orange-700 shadow-sm">
                        <TriangleAlert className="size-3.5" /> Analisis spasial karhutla
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Analisis Karhutla Sulawesi Tengah</h2>
                    <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                        Pantau hotspot dan indeks cuaca kebakaran BMKG dari waktu observasi hingga prakiraan tujuh hari ke depan.
                    </p>
                </div>

                <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <label htmlFor="karhutla-period" className="inline-flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Calendar className="size-4 text-slate-500" /> Pilih Periode Data:
                    </label>
                    <div className="flex items-center gap-2">
                        <select
                            id="karhutla-period"
                            value={selectedPeriod}
                            onChange={(event) => setSelectedPeriod(event.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:min-w-[280px]"
                        >
                            {periods.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                        </select>
                        <button type="button" onClick={handleRefresh} className="hidden rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600 sm:block" title="Muat ulang citra" aria-label="Muat ulang citra">
                            <RefreshCw className="size-4" />
                        </button>
                    </div>
                </div>

                <div className="mb-4 flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span>Periode aktif: <strong className="text-slate-700">{period.label}</strong></span>
                    <span className="hidden sm:inline">Wilayah: <strong className="text-slate-700">Sulawesi Tengah</strong></span>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {ANALYSES.map((analysis) => {
                        const imageUrl = getImageUrl(analysis, period);

                        return (
                            <AnalysisCard
                                key={analysis.id}
                                analysis={analysis}
                                period={period}
                                imageError={failedImages[imageUrl]}
                                onImageError={() => handleImageError(imageUrl)}
                            />
                        );
                    })}
                </div>

                <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
                    Sumber citra dan analisis: BMKG. Informasi indeks bersifat analisis/prakiraan dan dapat berubah mengikuti pembaruan data BMKG.
                </p>
            </div>
        </section>
    );
}
