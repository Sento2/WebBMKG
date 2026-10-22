import React, { useEffect, useState } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { Skeleton } from '../layout/LoadingSkeleton';

export default function ProductImageCard({
    product,
    imageUrl,
    imageError = false,
    onImageError,
    onImageOpen,
    placeholderText,
    placeholderActionLabel,
    placeholderActionUrl,
    errorText = 'Citra belum tersedia',
    errorActionLabel = 'Buka di sumber resmi',
    controls,
    referrerPolicy,
}) {
    const Icon = product.icon;
    const [imageLoading, setImageLoading] = useState(Boolean(imageUrl) && !imageError);

    useEffect(() => {
        setImageLoading(Boolean(imageUrl) && !imageError);
    }, [imageError, imageUrl]);

    const imageFrame = <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-white">
        {imageLoading && <Skeleton className="absolute inset-0 z-10 rounded-lg" />}
        <img src={imageUrl} alt={product.alt} referrerPolicy={referrerPolicy} className={`block h-full w-full object-contain transition group-hover:opacity-90 ${imageLoading ? 'opacity-0' : 'opacity-100'}`} loading="lazy" onLoad={() => setImageLoading(false)} onError={onImageError} />
    </div>;
    const imageContent = imageError ? (
        <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-5 text-center text-xs leading-relaxed text-slate-500">
            <div>
                <p>{errorText}</p>
                {errorActionLabel && <a href={product.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-blue-700">
                    {errorActionLabel} <ExternalLink className="size-3" />
                </a>}
            </div>
        </div>
    ) : placeholderText ? (
        <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-5 text-center text-xs leading-relaxed text-slate-500">
            <p>{placeholderText}</p>
            {placeholderActionUrl && <a href={placeholderActionUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-blue-700">
                {placeholderActionLabel} <ExternalLink className="size-3" />
            </a>}
        </div>
    ) : onImageOpen ? (
        <button type="button" onClick={() => onImageOpen(imageUrl)} className="group relative block w-full overflow-hidden rounded-lg bg-white text-left" aria-label={`Perbesar ${product.title}`}>
            {imageFrame}
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100"><ExternalLink className="size-3" /> Perbesar</span>
        </button>
    ) : (
        <a href={imageUrl} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-lg bg-white">
            {imageFrame}
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100"><ExternalLink className="size-3" /> Resolusi asli</span>
        </a>
    );

    return (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex min-h-[76px] items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${product.iconClass}`}>
                    <Icon className="size-5" />
                </div>
                <div>
                    <h3 className="text-sm font-black text-slate-900 sm:text-base">{product.title}</h3>
                    <p className="mt-0.5 text-[9px] font-medium tracking-[0.08em] text-slate-400">{product.subtitle}</p>
                </div>
            </div>
            <div className="border-b border-slate-100 bg-slate-50 p-2 sm:p-3">
                {controls}
                {imageContent}
            </div>
            <div className="min-h-[148px] px-4 py-4 sm:px-5">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <Info className="size-3.5 text-slate-400" /> Penjelasan
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{product.description}</p>
                {product.note && <p className="mt-2 text-[10px] font-semibold leading-relaxed text-amber-700">{product.note}</p>}
                <a href={product.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-900">
                    Sumber BMKG <ExternalLink className="size-3" />
                </a>
            </div>
        </article>
    );
}
