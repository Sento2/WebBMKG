import React, { useEffect, useState } from 'react';
import { ArrowRight, Calendar, ChevronDown, Search } from 'lucide-react';
import { fetchBerita, FALLBACK_BERITA } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { getPeraturanSubCategoryLabel, PERATURAN_SUB_CATEGORIES, PUBLICATION_CATEGORIES } from '../../config/publikasi';
import Container from '../layout/Container';
import { ArticleCardsSkeleton } from '../layout/LoadingSkeleton';

const categories = [{ value: 'semua', label: 'Semua' }, ...PUBLICATION_CATEGORIES];
const subCategories = [{ value: 'semua', label: 'Semua Peraturan' }, ...PERATURAN_SUB_CATEGORIES];

export default function BeritaSection() {
    const { openBerita } = useApp();
    const [items, setItems] = useState([]);
    const [category, setCategory] = useState('semua');
    const [subCategory, setSubCategory] = useState('semua');
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [usingFallback, setUsingFallback] = useState(false);

    useEffect(() => {
        let active = true;
        setLoading(true);
        const params = { kategori: category, q: query };
        if (category === 'peraturan' && subCategory !== 'semua') {
            params.sub_kategori = subCategory;
        }
        fetchBerita(params)
            .then((result) => {
                if (active) {
                    setItems(result);
                    setUsingFallback(false);
                }
            })
            .catch(() => {
                if (active) {
                    setItems(
                        FALLBACK_BERITA.filter((item) => {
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
    const openArticle = (item) => openBerita(item);

    return (
        <section className="berita-section min-h-screen bg-slate-50 pb-12 pt-8 sm:pt-12">
            <Container>
                <div className="mb-10 text-center">
                    <p className="mb-2 text-sm font-bold text-blue-700">Publikasi BMKG Palu</p>
                    <h1 className="text-2xl font-black text-slate-950 sm:text-4xl">Berita & Kegiatan</h1>
                    <p className="mx-auto mt-3 max-w-2xl text-slate-500">
                        Pusat informasi publik. Memuat artikel berita terkini, dokumentasi kegiatan operasional, materi edukasi meteorologi dan klimatologi, serta peraturan terkait.
                    </p>
                </div>

                <div className={`${category === 'peraturan' ? 'mb-4' : 'mb-8'} flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between`}>
                    <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-4 overflow-x-auto md:gap-6">
                        {categories.map((item) => {
                            const isActive = category === item.value;
                            const isPeraturan = item.value === 'peraturan';

                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => handleSelectCategory(item.value)}
                                    aria-expanded={isPeraturan ? isActive : undefined}
                                    className={`inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-bold transition-colors ${
                                        isActive ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-400 hover:text-slate-600'
                                    }`}
                                >
                                    <span>{item.label}</span>
                                    {isPeraturan && (
                                        <ChevronDown className={`size-4 transition-transform ${isActive ? 'rotate-180 text-blue-600' : ''}`} />
                                    )}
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

                {category === 'peraturan' && (
                    <div className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border border-blue-100 bg-white px-4 py-3 shadow-xs">
                        <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                            Sub Kategori Peraturan:
                        </span>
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
                )}

                {loading && <ArticleCardsSkeleton />}
                {!loading && list.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
                        Belum ada publikasi pada kategori ini.
                    </div>
                )}
                {!loading && list.length > 0 && (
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
                                        <img
                                            src={item.thumbnail_url}
                                            alt={item.judul}
                                            className="h-full w-full object-cover transition-transform duration-150 ease-out group-hover:scale-105"
                                        />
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
                                            Baca selengkapnya <ArrowRight className="size-4" />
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
        </section>
    );
}
