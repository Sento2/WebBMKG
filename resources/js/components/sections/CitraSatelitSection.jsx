import React from 'react';
import { ExternalLink, Radio } from 'lucide-react';
import { useApp } from '../../context/AppContext';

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

function SatelliteCard({ product }) {
    const image = product?.wilayah?.sulteng || fallbackProducts[product?.key]?.wilayah?.sulteng;

    return <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-4 text-center sm:px-5">
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">{product?.nama}</h3>
            <p className="mt-1 text-xs text-slate-500">Citra satelit terbaru - {image?.nama || 'Sulawesi Tengah'}</p>
        </div>
        <div className="bg-slate-950 p-2 sm:p-3">
            {image?.url ? <a href={image.url} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-lg bg-black">
                <img src={image.url} alt={`${product.nama} wilayah ${image.nama}`} className="block h-auto w-full object-contain transition group-hover:opacity-90" />
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100"><ExternalLink className="h-3 w-3" />Resolusi asli</span>
            </a> : <div className="flex aspect-[4/3] items-center justify-center text-sm text-slate-400">Citra sedang dimuat...</div>}
        </div>
        <div className="min-h-[130px] bg-blue-50/70 px-4 py-4 text-xs leading-relaxed text-slate-600 sm:px-5"><span className="font-bold text-slate-800">{product?.nama}</span>{' '}{product?.deskripsi}</div>
    </article>;
}

export default function CitraSatelitSection() {
    const { citraSatelit } = useApp();
    const products = citraSatelit?.produk || fallbackProducts;
    const enhanced = { key: 'enhanced_ir', ...(products.enhanced_ir || fallbackProducts.enhanced_ir) };
    const rainfall = { key: 'rainfall_potential', ...(products.rainfall_potential || fallbackProducts.rainfall_potential) };

    return <section className="border-b border-slate-200 bg-slate-50 py-10 sm:py-14"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 text-center sm:mb-9"><div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm"><Radio className="h-3.5 w-3.5" />Satelit Himawari-9</div><h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Citra Satelit Cuaca Sulawesi Tengah</h2><p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">Pantauan citra Himawari-9 IR Enhanced dan estimasi potensi hujan terkini.</p></div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6"><SatelliteCard product={enhanced} /><SatelliteCard product={rainfall} /></div>
        <p className="mt-5 text-center text-xs text-slate-500">Sumber citra: BMKG - Satelit Himawari-9.</p>
    </div></section>;
}
