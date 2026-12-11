import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Calendar, ChevronDown, Download, FileText, Search, X } from 'lucide-react';
import { fetchBerita, FALLBACK_BERITA } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { getPeraturanSubCategoryLabel, PERATURAN_SUB_CATEGORIES, PUBLICATION_CATEGORIES } from '../../config/publikasi';
import Container from '../layout/Container';
import { ArticleCardsSkeleton } from '../layout/LoadingSkeleton';

const articleCategories = [
    { value: 'semua', label: 'Semua' },
    ...PUBLICATION_CATEGORIES.filter((item) => item.value !== 'peraturan'),
];
const subCategories = [{ value: 'semua', label: 'Semua Peraturan' }, ...PERATURAN_SUB_CATEGORIES];

function PeraturanCover({ item, subLabel }) {
    const [imgFailed, setImgFailed] = useState(false);
    const src = item.gambar_sampul_url || item.dokumen_thumbnail_url || item.thumbnail_url;
    const year = item.tahun_dokumen || (item.published_at ? new Date(item.published_at).getFullYear() : '');

    return (
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50 shadow-xs">
            {src && !imgFailed ? (
                <img
                    src={src}
                    alt={item.judul}
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                />
            ) : (
                <div className="flex h-full w-full flex-col items-center justify-between bg-gradient-to-br from-blue-50 via-white to-sky-100 p-5 text-center">
                    <div className="flex w-full items-center justify-between text-[10px] font-bold uppercase tracking-wider text-blue-700">
                        <span>BMKG Palu</span>
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-800">PDF</span>
                    </div>
                    <div className="flex flex-col items-center gap-3">
                        <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/20">
                            <FileText className="size-7" />
                        </div>
                        <p className="line-clamp-4 text-xs font-extrabold uppercase leading-snug text-slate-800">
                            {item.judul}
                        </p>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {subLabel || 'Dokumen Peraturan'}
                    </span>
                </div>
            )}
            {year && (
                <span className="absolute right-2.5 top-2.5 rounded-md bg-white/95 px-2.5 py-1 text-xs font-extrabold text-slate-800 shadow-sm ring-1 ring-slate-200/70">
                    {year}
                </span>
            )}
        </div>
    );
}

export default function BeritaSection({ mode = 'artikel' }) {
    const isPeraturanMode = mode === 'peraturan';
    const { openBerita } = useApp();
    const [items, setItems] = useState([]);
    const [category, setCategory] = useState(isPeraturanMode ? 'peraturan' : 'semua');
    const [subCategory, setSubCategory] = useState('semua');
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [usingFallback, setUsingFallback] = useState(false);
    const [activePdf, setActivePdf] = useState(null);

    useEffect(() => {
        setCategory(isPeraturanMode ? 'peraturan' : 'semua');
        setSubCategory('semua');
        setQuery('');
    }, [isPeraturanMode]);

    useEffect(() => {
        if (!activePdf) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setActivePdf(null);
            }
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [activePdf]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        const params = { kategori: category, q: query };
        if (category === 'semua') {
            params.exclude_kategori = 'peraturan';
        }
        if (category === 'peraturan' && subCategory !== 'semua') {
            params.sub_kategori = subCategory;
        }
        fetchBerita(params)
            .then((result) => {
                if (active) {
                    setItems(category === 'semua' ? result.filter((item) => item.kategori !== 'peraturan') : result);
                    setUsingFallback(false);
                }
            })
            .catch(() => {
                if (active) {
                    setItems(
                        FALLBACK_BERITA.filter((item) => {
                            if (category === 'semua' && item.kategori === 'peraturan') {
                                return false;
                            }
                            if (category !== 'semua' && item.kategori !== category) {
                                return false;
                            }
                            if (category === 'peraturan' && subCategory !== 'semua' && item.sub_kategori !== subCategory) {
                                return false;
                            }
                            return true;
                        }),
                    );
                    setUsingFallback(true);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => { active = false; };
    }, [category, subCategory, query]);

    const handleSelectCategory = (nextCategory) => {
        setCategory(nextCategory);
        if (nextCategory !== 'peraturan') {
            setSubCategory('semua');
        }
    };

    const date = (value) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value)) : 'Terbaru';
    const list = items;
    const isPeraturanView = isPeraturanMode || category === 'peraturan';
    const openArticle = (item) => {
        if (item.kategori === 'peraturan' && item.dokumen_preview_url) {
            setActivePdf(item);
            return;
        }
        openBerita(item);
    };

    return (
        <section className="berita-section min-h-screen bg-slate-50 pb-12 pt-8 sm:pt-12">
            <Container>
                <div className="mb-10 text-center">
                    <p className="mb-2 text-sm font-bold text-blue-700">Publikasi BMKG Palu</p>
                    <h1 className="text-2xl font-black text-slate-950 sm:text-4xl">
                        {isPeraturanMode ? 'Peraturan & Dokumen' : 'Berita & Kegiatan'}
                    </h1>
                    <p className="mx-auto mt-3 max-w-2xl text-slate-500">
                        {isPeraturanMode
                            ? 'Kumpulan peraturan resmi, pedoman operasional penerbangan, maritim, publik, serta dokumen perjanjian kerja sama (PKS) Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu.'
                            : 'Pusat informasi publik. Memuat artikel berita terkini, dokumentasi kegiatan operasional, serta materi edukasi meteorologi dan klimatologi.'}
                    </p>
                </div>

                {!isPeraturanMode && (
                    <div className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-4 overflow-x-auto md:gap-6">
                            {articleCategories.map((item) => {
                                const isActive = category === item.value;

                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() => handleSelectCategory(item.value)}
                                        className={`inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-bold transition-colors ${
                                            isActive ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-400 hover:text-slate-600'
                                        }`}
                                    >
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <label className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border bg-white px-3 py-2 text-sm text-slate-400">
                            <Search className="size-4" />
                            <input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Cari artikel..."
                                className="w-full min-w-0 text-base outline-none md:w-48"
                            />
                        </label>
                    </div>
                )}

                {isPeraturanMode && (
                    <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:flex-row md:items-center md:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            {subCategories.map((sub) => {
                                const isSubActive = subCategory === sub.value;

                                return (
                                    <button
                                        key={sub.value}
                                        type="button"
                                        onClick={() => setSubCategory(sub.value)}
                                        aria-pressed={isSubActive}
                                        className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                                            isSubActive
                                                ? 'bg-blue-600 text-white shadow-xs'
                                                : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                                        }`}
                                    >
                                        {sub.label}
                                    </button>
                                );
                            })}
                        </div>
                        <label className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400 focus-within:border-blue-400 focus-within:bg-white">
                            <Search className="size-4" />
                            <input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Cari peraturan..."
                                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none md:w-52"
                            />
                        </label>
                    </div>
                )}

                {loading && <ArticleCardsSkeleton />}
                {!loading && list.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
                        Belum ada publikasi pada kategori ini.
                    </div>
                )}
                {!loading && list.length > 0 && isPeraturanView && (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {list.map((item) => {
                            const subLabel = getPeraturanSubCategoryLabel(item);

                            return (
                                <article
                                    key={item.id}
                                    onClick={() => openArticle(item)}
                                    className="group flex cursor-pointer flex-col items-center rounded-2xl border border-slate-200/90 bg-white p-5 text-center shadow-xs transition-[transform,box-shadow,border-color] duration-150 ease-out hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                                >
                                    <PeraturanCover item={item} subLabel={subLabel} />
                                    <h2 className="mt-4 line-clamp-2 text-sm font-black uppercase leading-snug text-slate-900 group-hover:text-blue-700">
                                        {item.judul}
                                    </h2>
                                    <div className="mt-auto pt-3">
                                        <span className="inline-block rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                            {subLabel || 'Peraturan'}
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
                {!loading && list.length > 0 && !isPeraturanView && (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {list.map((item) => {
                            const subLabel = getPeraturanSubCategoryLabel(item);

                            return (
                                <article
                                    key={item.id}
                                    onClick={() => openArticle(item)}
                                    className="group cursor-pointer overflow-hidden rounded-2xl border bg-white shadow-sm transition-[transform,box-shadow,border-color] duration-150 ease-out will-change-transform hover:scale-[1.01] hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                                >
                                    <div className="h-52 overflow-hidden bg-slate-100">
                                        {item.thumbnail_url ? (
                                            <img
                                                src={item.thumbnail_url}
                                                alt={item.judul}
                                                className="h-full w-full object-cover transition-transform duration-150 ease-out group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-blue-50 text-blue-600">
                                                <FileText className="size-10" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-5">
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="rounded-full bg-blue-50 px-2 py-1 font-bold uppercase text-blue-700">
                                                    {item.kategori || 'berita'}
                                                </span>
                                                {subLabel && (
                                                    <span className="rounded-full bg-indigo-50 px-2 py-1 font-bold uppercase text-indigo-700">
                                                        {subLabel}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="flex items-center gap-1 text-slate-400">
                                                <Calendar className="size-3" />
                                                {date(item.published_at)}
                                            </span>
                                        </div>
                                        <h2 className="line-clamp-2 text-lg font-black text-slate-900">{item.judul}</h2>
                                        <p className="mt-2 line-clamp-3 text-sm text-slate-500">
                                            {(item.ringkasan || item.konten || item.isi || '').replace(/<[^>]+>/g, '')}
                                        </p>
                                        <span className="mt-5 flex items-center gap-2 text-xs font-bold uppercase text-blue-700">
                                            {item.kategori === 'peraturan' && item.dokumen_preview_url ? 'Lihat Dokumen PDF' : 'Baca selengkapnya'}
                                            <ArrowRight className="size-4" />
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
                {usingFallback && (
                    <p className="mt-6 text-center text-xs text-slate-400">
                        Menampilkan data contoh karena layanan publikasi sedang tidak tersedia.
                    </p>
                )}
            </Container>

            {activePdf && createPortal(
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={activePdf.judul}
                    onClick={() => setActivePdf(null)}
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
                >
                    <div
                        onClick={(event) => event.stopPropagation()}
                        className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-white/15"
                    >
                        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
                            <div className="flex min-w-0 items-center gap-3.5">
                                <div className="flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-blue-50 text-blue-600 shadow-2xs">
                                    {(activePdf.gambar_sampul_url || activePdf.dokumen_thumbnail_url) ? (
                                        <img
                                            src={activePdf.gambar_sampul_url || activePdf.dokumen_thumbnail_url}
                                            alt={activePdf.judul}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <FileText className="size-5" />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="truncate text-sm font-black uppercase tracking-tight text-slate-900 sm:text-base">
                                        {activePdf.judul}
                                    </h3>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                                        {getPeraturanSubCategoryLabel(activePdf) && (
                                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                                                {getPeraturanSubCategoryLabel(activePdf)}
                                            </span>
                                        )}
                                        {activePdf.tahun_dokumen && (
                                            <span>{activePdf.tahun_dokumen}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                {activePdf.dokumen_download_url && (
                                    <a
                                        href={activePdf.dokumen_download_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
                                    >
                                        <Download className="size-4" />
                                        <span className="hidden sm:inline">Unduh PDF</span>
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setActivePdf(null)}
                                    aria-label="Tutup pratinjau dokumen"
                                    className="flex size-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <X className="size-5" />
                                </button>
                            </div>
                        </div>
                        <div className="relative flex-1 bg-slate-900">
                            <iframe
                                src={activePdf.dokumen_preview_url}
                                title={activePdf.judul}
                                className="h-full w-full border-0"
                                allow="autoplay"
                            />
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </section>
    );
}
