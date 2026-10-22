import React, { useEffect, useState } from 'react';
import { ExternalLink, Maximize2, Radio, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Container from '../layout/Container';
import { Skeleton } from '../layout/LoadingSkeleton';

const fallbackProducts = {
    enhanced_ir: {
        nama: 'Himawari-9 IR Enhanced',
        deskripsi: 'Citra suhu puncak awan untuk mendeteksi pertumbuhan awan konvektif dan potensi cuaca buruk.',
        wilayah: { sulteng: { nama: 'Sulawesi Tengah', url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_EH_Sulteng.png' } },
    },
    rainfall_potential: {
        nama: 'Himawari-9 Rainfall Potential',
        deskripsi: 'Estimasi potensi curah hujan berdasarkan hubungan suhu puncak awan dengan curah hujan yang berpotensi dihasilkan.',
        wilayah: { sulteng: { nama: 'Sulawesi Tengah', url: 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_RP_Sulteng.png' } },
    },
};

function SatelliteCard({ product, onOpen }) {
    const image = product?.wilayah?.sulteng || fallbackProducts[product?.key]?.wilayah?.sulteng;
    const [imageLoading, setImageLoading] = useState(Boolean(image?.url));

    useEffect(() => {
        setImageLoading(Boolean(image?.url));
    }, [image?.url]);

    return <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-4 text-center sm:px-5">
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">{product?.nama}</h3>
            <p className="mt-1 text-xs text-slate-500">Citra satelit terbaru - {image?.nama || 'Sulawesi Tengah'}</p>
        </div>
        <div className="bg-slate-950 p-2 sm:p-3">
            {image?.url ? <button type="button" onClick={() => onOpen({ url: image.url, alt: `${product.nama} wilayah ${image.nama}`, source: image.url })} className="group relative block w-full overflow-hidden rounded-lg bg-black text-left">
                {imageLoading && <Skeleton className="absolute inset-0 z-10 rounded-lg bg-slate-800" />}
                <img src={image.url} alt={`${product.nama} wilayah ${image.nama}`} onLoad={() => setImageLoading(false)} className={`block h-auto w-full object-contain transition group-hover:opacity-90 ${imageLoading ? 'opacity-0' : 'opacity-100'}`} />
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100"><Maximize2 className="h-3 w-3" />Perbesar citra</span>
            </button> : <div className="flex aspect-[4/3] items-center justify-center text-sm text-slate-400">Citra sedang dimuat...</div>}
        </div>
        <div className="min-h-[130px] bg-blue-50/70 px-4 py-4 text-xs leading-relaxed text-slate-600 sm:px-5"><span className="font-bold text-slate-800">{product?.nama}</span>{' '}{product?.deskripsi}</div>
    </article>;
}

export default function CitraSatelitSection() {
    const { citraSatelit } = useApp();
    const [modalImage, setModalImage] = useState(null);
    const products = citraSatelit?.produk || fallbackProducts;
    const enhanced = { key: 'enhanced_ir', ...(products.enhanced_ir || fallbackProducts.enhanced_ir) };
    const rainfall = { key: 'rainfall_potential', ...(products.rainfall_potential || fallbackProducts.rainfall_potential) };

    useEffect(() => {
        const closeModal = (event) => {
            if (event.key === 'Escape') setModalImage(null);
        };
        window.addEventListener('keydown', closeModal);
        return () => window.removeEventListener('keydown', closeModal);
    }, []);

    return <section className="border-b border-slate-200 bg-slate-50 pb-10 pt-10 sm:pb-14 sm:pt-12"><Container>
        <div className="mb-7 text-center sm:mb-9"><div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm"><Radio className="h-3.5 w-3.5" />Satelit Himawari-9</div><h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Citra Satelit Cuaca Sulawesi Tengah</h2><p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">Pantauan citra Himawari-9 IR Enhanced dan estimasi potensi hujan terkini.</p></div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6"><SatelliteCard product={enhanced} onOpen={setModalImage} /><SatelliteCard product={rainfall} onOpen={setModalImage} /></div>
        <p className="mt-5 text-center text-xs text-slate-500">Sumber citra: BMKG - Satelit Himawari-9.</p>
    </Container>{modalImage && <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/85 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau citra satelit" onClick={() => setModalImage(null)}><div className="relative flex max-h-full max-w-6xl flex-col items-center gap-3" onClick={(event) => event.stopPropagation()}><button type="button" onClick={() => setModalImage(null)} className="absolute -right-2 -top-2 z-10 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg" aria-label="Tutup pratinjau"><X className="size-5" /></button><img src={modalImage.url} alt={modalImage.alt} className="max-h-[85dvh] max-w-full rounded-xl bg-white object-contain shadow-2xl" /><a href={modalImage.source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-700">Buka resolusi asli <ExternalLink className="size-4" /></a></div></div>}</section>;
}
