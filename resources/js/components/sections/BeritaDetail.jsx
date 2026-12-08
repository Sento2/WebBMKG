import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Copy, Share2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FALLBACK_BERITA, fetchBerita } from '../../services/api';
import { getPeraturanSubCategoryLabel } from '../../config/publikasi';
import Container from '../layout/Container';

export default function BeritaDetail({ berita }) {
    const { setSelectedBerita, setActiveTab, openBerita } = useApp();
    const [latest, setLatest] = useState([]);

    useEffect(() => {
        fetchBerita({ kategori: 'semua' })
            .then((items) => setLatest(items.filter((item) => item.id !== berita.id).slice(0, 3)))
            .catch(() => setLatest(FALLBACK_BERITA.filter((item) => item.id !== berita.id).slice(0, 3)));
    }, [berita.id]);

    const back = () => { setSelectedBerita(null); setActiveTab('berita'); };
    const openLatest = (item) => openBerita(item);
    const date = berita.published_at ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(berita.published_at)) : 'Terbaru';
    const subLabel = getPeraturanSubCategoryLabel(berita);

    return <section className="min-h-screen bg-slate-50 py-10 pt-10 sm:pt-12"><Container><button onClick={back} className="mb-8 flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700"><ArrowLeft className="size-4" /> Kembali ke Arsip Publikasi</button><div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_300px]"><article className="min-w-0"><div className="mb-5 flex flex-wrap items-center gap-3 text-xs"><span className="rounded bg-orange-50 px-3 py-1 font-bold uppercase tracking-wide text-orange-600">{berita.kategori || 'berita'}</span>{subLabel && <span className="rounded bg-indigo-50 px-3 py-1 font-bold uppercase tracking-wide text-indigo-700">{subLabel}</span>}<span className="flex items-center gap-1 text-slate-400"><Calendar className="size-3.5" /> {date}</span><span className="text-slate-400">· {berita.penulis || 'Admin BMKG'}</span></div><h1 className="max-w-3xl text-2xl font-black leading-[1.12] tracking-tight text-slate-950 sm:text-3xl">{berita.judul}</h1><div className="my-8 border-t border-slate-200" />{berita.thumbnail_url && <img src={berita.thumbnail_url} alt={berita.judul} className="max-h-[560px] w-full rounded-xl object-cover shadow-sm" />}<div className="prose prose-slate mt-7 max-w-none leading-relaxed" dangerouslySetInnerHTML={{ __html: berita.isi || berita.konten }} /><div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6 text-sm"><span className="mr-2 font-bold text-slate-600">Bagikan artikel ini:</span><button onClick={() => navigator.clipboard?.writeText(window.location.href)} className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-700"><Copy className="size-4" /> Salin Link</button><button onClick={() => navigator.share?.({ title: berita.judul, url: window.location.href })} className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 font-semibold text-blue-700"><Share2 className="size-4" /> Bagikan</button></div></article><aside className="h-fit rounded-2xl bg-white p-4 shadow-sm md:sticky md:top-28"><h2 className="border-b border-slate-100 pb-3 text-base font-black text-slate-900">Berita Terkini</h2><div className="mt-4 space-y-3">{latest.map((item) => <button type="button" key={item.id} onClick={() => openLatest(item)} className="flex w-full gap-3 border-b border-slate-100 pb-3 text-left last:border-0 last:pb-0"><div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">{item.thumbnail_url ? <img src={item.thumbnail_url} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-slate-100" />}</div><div className="min-w-0"><p className="line-clamp-2 text-xs font-bold leading-4 text-slate-800 hover:text-blue-700">{item.judul}</p><p className="mt-1 text-[10px] text-slate-400">{item.published_at ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(item.published_at)) : 'Terbaru'}</p></div></button>)}</div><button onClick={back} className="mt-5 text-xs font-bold text-blue-700">Lihat semua publikasi →</button></aside></div></Container></section>;
}
