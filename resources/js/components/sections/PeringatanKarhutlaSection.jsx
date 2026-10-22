import React, { useMemo, useState } from 'react';
import { Calendar, Flame, Layers, RefreshCw, TriangleAlert, Wind } from 'lucide-react';
import Container from '../layout/Container';
import ProductImageCard from './ProductImageCard';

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
        <section id="peringatan-karhutla" className="border-b border-slate-200 bg-slate-50 pb-10 pt-10 sm:pb-14 sm:pt-12">
            <Container>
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

                        return <ProductImageCard key={analysis.id} product={{ ...analysis, title: analysis.title, alt: `${analysis.title} Sulawesi Tengah - ${period.label}`, note: analysis.observationOnly && period.value !== 'obs' ? 'Citra hotspot BMKG merupakan observasi terbaru, bukan prakiraan H+1 sampai H+6.' : null }} imageUrl={imageUrl} imageError={failedImages[imageUrl]} onImageError={() => handleImageError(imageUrl)} errorText="Citra analisis belum tersedia untuk periode ini." errorActionLabel={null} />;
                    })}
                </div>

                <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
                    Sumber citra dan analisis: BMKG. Informasi indeks bersifat analisis/prakiraan dan dapat berubah mengikuti pembaruan data BMKG.
                </p>
            </Container>
        </section>
    );
}
