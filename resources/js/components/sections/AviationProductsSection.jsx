import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Satellite, Wind } from 'lucide-react';
import Container from '../layout/Container';
import ProductImageCard from './ProductImageCard';
import { aviationProductTabs } from '../../config/aviation';

const REFRESH_INTERVAL = 10 * 60 * 1000;

const PRODUCT_ICONS = { satellite: Satellite, radar: Satellite, wind: Wind };

function getPatternImageUrl(product, selections) {
    if (!product.urlPattern) return '';

    return product.urlPattern.replace('{level}', selections.level || '').replace('{hour}', selections.hour || '').replace('{date}', selections.date || '');
}

function ProductControls({ product, selections, onChange }) {
    if (product.key === 'windTemp' && product.levels?.length > 0) {
        return <div className="mb-2 flex flex-wrap gap-2">
            <select value={selections.level} onChange={(event) => onChange('level', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                {product.levels.map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
            <select value={selections.hour} onChange={(event) => onChange('hour', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                {product.hours.map((hour) => <option key={hour} value={hour}>{hour} UTC</option>)}
            </select>
        </div>;
    }

    if (product.key === 'sigwx' && product.dates?.length > 0) {
        return <div className="mb-2">
            <select value={selections.date} onChange={(event) => onChange('date', event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                {product.dates.map((date) => <option key={date} value={date}>{date}</option>)}
            </select>
        </div>;
    }

    return null;
}

function ProductCard({ product, cacheBust, onOpen }) {
    const [failed, setFailed] = useState(false);
    const [selections, setSelections] = useState({ level: product.levels?.[0] || '', hour: product.hours?.[0] || '', date: product.dates?.[0] || '' });
    const Icon = PRODUCT_ICONS[product.iconKey] || Satellite;
    const configuredProduct = useMemo(() => ({ ...product, icon: Icon }), [product, Icon]);
    const imageUrl = product.kind === 'image' ? `${product.proxyUrl}?t=${cacheBust}` : getPatternImageUrl(product, selections);

    useEffect(() => {
        setFailed(false);
    }, [imageUrl, cacheBust]);

    const controls = <ProductControls product={product} selections={selections} onChange={(key, value) => setSelections((current) => ({ ...current, [key]: value }))} />;

    return <ProductImageCard
        product={configuredProduct}
        imageUrl={imageUrl}
        imageError={Boolean(imageUrl) && failed}
        onImageError={() => setFailed(true)}
        onImageOpen={imageUrl ? onOpen : undefined}
        placeholderText={!imageUrl ? 'Pratinjau belum tersedia' : undefined}
        placeholderActionLabel="Buka di BMKG Aviation"
        placeholderActionUrl={product.sourceUrl}
        controls={controls}
        referrerPolicy="no-referrer"
    />;
}

export default function AviationProductsSection() {
    const [cacheBust, setCacheBust] = useState(() => Math.floor(Date.now() / REFRESH_INTERVAL) * REFRESH_INTERVAL);
    const [modalImage, setModalImage] = useState(null);
    const products = useMemo(() => aviationProductTabs, []);
    const refreshImages = () => setCacheBust(Date.now());

    useEffect(() => {
        const refreshTimer = window.setInterval(refreshImages, REFRESH_INTERVAL);

        return () => window.clearInterval(refreshTimer);
    }, []);

    useEffect(() => {
        const closeModal = (event) => {
            if (event.key === 'Escape') setModalImage(null);
        };

        window.addEventListener('keydown', closeModal);

        return () => window.removeEventListener('keydown', closeModal);
    }, []);

    return <section className="border-b border-slate-200 bg-slate-50 pb-10 pt-10 sm:pb-14 sm:pt-12">
        <Container>
            <div className="mb-7 text-center sm:mb-9">
                <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm"><Satellite className="size-3.5" /> Produk meteorologi penerbangan</div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Produk Meteorologi Penerbangan</h2>
                <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">Informasi citra dan analisis meteorologi untuk mendukung keselamatan penerbangan.</p>
            </div>
            <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <span className="text-sm font-bold text-slate-800">Diperbarui otomatis setiap 10 menit</span>
                <button type="button" onClick={refreshImages} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 p-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-blue-600 sm:self-auto" title="Muat ulang citra" aria-label="Muat ulang citra"><RefreshCw className="size-4" /> Refresh</button>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                {products.map((product) => <ProductCard key={product.key} product={product} cacheBust={cacheBust} onOpen={(url) => setModalImage({ url, alt: product.alt })} />)}
            </div>
            <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">Sumber citra dan analisis: BMKG. Waktu citra tertera pada gambar. Informasi dapat berubah mengikuti pembaruan data BMKG.</p>
        </Container>
        {modalImage && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau citra" onClick={() => setModalImage(null)}><div className="relative max-h-full max-w-6xl" onClick={(event) => event.stopPropagation()}><button type="button" onClick={() => setModalImage(null)} className="absolute -right-2 -top-2 rounded-full bg-white px-3 py-1 text-lg font-bold text-slate-700 shadow-lg" aria-label="Tutup pratinjau">×</button><img src={modalImage.url} alt={modalImage.alt} className="max-h-[90vh] max-w-full rounded-xl bg-white object-contain shadow-2xl" /></div></div>}
    </section>;
}
