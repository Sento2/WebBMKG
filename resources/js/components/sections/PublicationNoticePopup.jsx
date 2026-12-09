import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bell, CalendarDays, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { fetchHeroPublications } from '../../services/api';

const POPUP_DISMISSAL_KEY = 'bmkg-publication-popup-dismissed';

function publicationDate(value) {
    const date = new Date(value);

    return value && !Number.isNaN(date.getTime())
        ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
        : 'Publikasi terbaru';
}

export default function PublicationNoticePopup() {
    const { activeTab, openBerita, setActiveTab } = useApp();
    const [publication, setPublication] = useState(null);
    const [isOpen, setIsOpen] = useState(false);
    const closeButtonRef = useRef(null);

    useEffect(() => {
        if (activeTab !== 'beranda' || window.sessionStorage.getItem(POPUP_DISMISSAL_KEY) === '1') {
            return undefined;
        }

        let active = true;
        let timer;

        fetchHeroPublications()
            .then((items) => {
                if (!active) {
                    return;
                }

                const latestPublication = items.find((item) => item.kategori !== 'peraturan') || items[0];
                if (!latestPublication) {
                    return;
                }

                setPublication(latestPublication);
                timer = window.setTimeout(() => {
                    if (active) {
                        window.sessionStorage.setItem(POPUP_DISMISSAL_KEY, '1');
                        setIsOpen(true);
                    }
                }, 300);
            })
            .catch((error) => {
                if (active) {
                    console.warn('Gagal memuat publikasi pop-up:', error.message);
                }
            });

        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [activeTab]);

    useEffect(() => {
        if (!isOpen) {
            return undefined;
        }

        const previousOverflow = document.body.style.overflow;
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', closeOnEscape);
        closeButtonRef.current?.focus();

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', closeOnEscape);
        };
    }, [isOpen]);

    if (!isOpen || !publication || activeTab !== 'beranda') {
        return null;
    }

    const image = publication.gambar_sampul_url || publication.thumbnail_url;
    const summary = (publication.ringkasan || publication.konten || publication.isi || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const closePopup = () => setIsOpen(false);
    const openPublication = () => {
        closePopup();
        if (publication.slug) {
            openBerita(publication);
        } else {
            setActiveTab('berita');
        }
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    closePopup();
                }
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="publication-notice-title"
                className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2"
            >
                <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={closePopup}
                    className="absolute right-3 top-3 z-10 inline-flex size-10 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600"
                    aria-label="Tutup pengumuman"
                >
                    <X className="size-5" />
                </button>

                <div className="relative min-h-56 bg-linear-to-br from-blue-950 via-sky-800 to-cyan-600 md:min-h-full">
                    {image && (
                        <img
                            src={image}
                            alt=""
                            className="absolute inset-0 size-full object-cover"
                            onError={(event) => { event.currentTarget.style.display = 'none'; }}
                        />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                    <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/35 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                        <Bell className="size-3.5 text-cyan-200" />
                        Info terbaru BMKG
                    </div>
                </div>

                <div className="flex flex-col justify-center p-6 sm:p-8">
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-cyan-50 px-3 py-1 font-bold uppercase tracking-wide text-cyan-800">
                            {publication.kategori || 'Pengumuman'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-slate-400">
                            <CalendarDays className="size-3.5" />
                            {publicationDate(publication.published_at)}
                        </span>
                    </div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Berita & Pengumuman</p>
                    <h2 id="publication-notice-title" className="text-xl font-black leading-tight text-slate-950 sm:text-2xl">
                        {publication.judul}
                    </h2>
                    {summary && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-slate-600">{summary}</p>}
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={openPublication}
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        >
                            Baca selengkapnya <ArrowRight className="size-4" />
                        </button>
                        <button
                            type="button"
                            onClick={closePopup}
                            className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                        >
                            Nanti
                        </button>
                    </div>
                    <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
                        Informasi resmi Stasiun Meteorologi Mutiara Sis Al-Jufri Palu.
                    </p>
                </div>
            </section>
        </div>
    );
}
