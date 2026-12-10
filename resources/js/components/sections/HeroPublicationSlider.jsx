import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { fetchHeroPublications, getCachedHeroPublications } from '../../services/api';
import { getPeraturanSubCategoryLabel } from '../../config/publikasi';
import Container from '../layout/Container';

const SLIDE_DURATION = 8000;
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar',
});

function publicationDate(value) {
    const date = new Date(value);
    return value && !Number.isNaN(date.getTime()) ? dateFormatter.format(date) : 'Publikasi terbaru';
}

function preserveImageTransform(visual) {
    const image = visual?.querySelector('img');
    if (image) {
        visual.style.setProperty('--hero-outgoing-transform', window.getComputedStyle(image).transform);
    }
}

export default function HeroPublicationSlider() {
    const { openBerita, setActiveTab } = useApp();
    const [publications, setPublications] = useState(() => getCachedHeroPublications() ?? []);
    const [loading, setLoading] = useState(() => getCachedHeroPublications() === null);
    const [failed, setFailed] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [previousIndex, setPreviousIndex] = useState(null);
    const [hidden, setHidden] = useState(() => document.hidden);
    const touchStart = useRef(null);
    const slideVisuals = useRef([]);
    const canRotate = publications.length > 1;
    const isPlaying = canRotate && !hidden;

    useEffect(() => {
        let active = true;

        fetchHeroPublications().then((items) => {
            if (active) {
                setPublications(items);
                setActiveIndex(0);
                setPreviousIndex(null);
            }
        }).catch(() => {
            if (active) {
                setFailed(true);
            }
        }).finally(() => {
            if (active) {
                setLoading(false);
            }
        });

        return () => { active = false; };
    }, []);

    useEffect(() => {
        const updateVisibility = () => setHidden(document.hidden);
        document.addEventListener('visibilitychange', updateVisibility);

        return () => {
            document.removeEventListener('visibilitychange', updateVisibility);
        };
    }, []);

    useEffect(() => {
        if (!isPlaying) {
            return undefined;
        }

        const timer = window.setTimeout(() => {
            preserveImageTransform(slideVisuals.current[activeIndex]);
            setPreviousIndex(activeIndex);
            setActiveIndex((activeIndex + 1) % publications.length);
        }, SLIDE_DURATION);

        return () => window.clearTimeout(timer);
    }, [activeIndex, isPlaying, publications.length]);

    const selectSlide = (index) => {
        if (index !== activeIndex) {
            preserveImageTransform(slideVisuals.current[activeIndex]);
            setPreviousIndex(activeIndex);
            setActiveIndex(index);
        }
    };

    const changeSlide = (direction) => {
        if (canRotate) {
            selectSlide((activeIndex + direction + publications.length) % publications.length);
        }
    };

    const openPublication = (event, publication) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        event.preventDefault();
        openBerita(publication);
    };

    return (
        <section
            className="publication-hero relative isolate overflow-hidden bg-blue-950 text-white"
            aria-label="Sorotan publikasi BMKG Palu"
            aria-roledescription="karusel"
            aria-busy={loading}
            style={{ '--hero-slide-duration': `${SLIDE_DURATION}ms` }}
            onKeyDown={(event) => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    changeSlide(event.key === 'ArrowLeft' ? -1 : 1);
                }
            }}
            onTouchStart={(event) => {
                const touch = event.touches[0];
                touchStart.current = { x: touch.clientX, y: touch.clientY };
            }}
            onTouchEnd={(event) => {
                if (!touchStart.current) {
                    return;
                }

                const touch = event.changedTouches[0];
                const distanceX = touch.clientX - touchStart.current.x;
                const distanceY = touch.clientY - touchStart.current.y;
                if (Math.abs(distanceX) > 50 && Math.abs(distanceX) > Math.abs(distanceY)) {
                    changeSlide(distanceX < 0 ? 1 : -1);
                }
                touchStart.current = null;
            }}
            onTouchCancel={() => { touchStart.current = null; }}
        >
            <div className="absolute inset-0 bg-linear-to-br from-blue-950 via-sky-900 to-slate-950" aria-hidden="true" />
            <div className="absolute inset-0" aria-hidden="true">
                {publications.map((publication, index) => {
                    const image = publication.gambar_sampul_url || publication.thumbnail_url;

                    return (
                        <div key={publication.id} ref={(element) => { slideVisuals.current[index] = element; }} className={`publication-hero-visual absolute inset-0 overflow-hidden bg-blue-950 ${index === activeIndex ? 'is-active' : index === previousIndex ? 'is-previous' : ''}`}>
                            {image && <img
                                src={image}
                                alt=""
                                className="publication-hero-image h-full w-full object-cover opacity-75"
                                fetchPriority={index === 0 ? 'high' : 'auto'}
                                decoding="async"
                                onError={(event) => { event.currentTarget.style.display = 'none'; }}
                            />}
                        </div>
                    );
                })}
            </div>
            <div className="publication-hero-shade pointer-events-none absolute inset-0 z-[2]" aria-hidden="true" />
            {publications.map((publication, index) => {
                const active = index === activeIndex;

                return (
                    <article
                        key={publication.id}
                        className={`publication-hero-slide absolute inset-0 ${active ? 'is-active' : ''}`}
                        aria-hidden={!active}
                        inert={!active}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${index + 1} dari ${publications.length}: ${publication.judul}`}
                    >
                        <Container className="publication-hero-copy absolute inset-x-0 top-0 flex h-full flex-col justify-center pb-40 pt-16 sm:pb-32 sm:pt-20">
                            <div className="publication-hero-enter mb-3 flex shrink-0 flex-wrap items-center gap-3 text-[11px] font-semibold sm:mb-4 sm:text-xs">
                                <span className="rounded-full border border-cyan-200/25 bg-cyan-300/10 px-3 py-1.5 uppercase tracking-wider text-cyan-200">
                                    {publication.kategori || 'Publikasi'}
                                    {getPeraturanSubCategoryLabel(publication) ? ` · ${getPeraturanSubCategoryLabel(publication)}` : ''}
                                </span>
                                <span className="flex items-center gap-1.5 text-slate-200"><CalendarDays className="size-3.5" aria-hidden="true" />{publicationDate(publication.published_at)}</span>
                            </div>
                            <h1 className="publication-hero-enter publication-hero-title max-w-3xl shrink-0 text-2xl font-black leading-tight tracking-tight sm:text-4xl">{publication.judul}</h1>
                            <p className="publication-hero-enter publication-hero-summary mt-3 max-w-2xl shrink-0 text-sm leading-relaxed text-slate-200 sm:mt-4 sm:text-base">{(publication.ringkasan || publication.isi || publication.konten || '').replace(/<[^>]+>/g, '')}</p>
                            <a
                                href={`/publikasi/berita-kegiatan/${publication.slug}`}
                                onClick={(event) => openPublication(event, publication)}
                                className="publication-hero-enter mt-5 inline-flex min-h-11 w-fit shrink-0 items-center gap-3 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/25 transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 sm:mt-6"
                            >
                                Baca publikasi <ArrowRight className="size-4" aria-hidden="true" />
                            </a>
                        </Container>
                    </article>
                );
            })}

            <Container className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 py-6">
                <span className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-100 sm:text-xs"><span className="h-0.5 w-7 bg-cyan-300" />Kabar BMKG Palu</span>
                <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-100/70 sm:block">Informasi untuk masyarakat</span>
            </Container>

            {publications.length === 0 && (
                <Container className="relative z-[3] flex min-h-[inherit] flex-col justify-center pb-28 pt-24">
                    <span className="mb-4 text-xs font-bold uppercase tracking-widest text-cyan-200">Stasiun Meteorologi Mutiara Sis Al-Jufri</span>
                    <h1 className="max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">Informasi tepercaya,<br /><span className="text-cyan-200">untuk setiap langkah Anda.</span></h1>
                    <p className="mt-5 max-w-xl text-sm leading-relaxed text-sky-100/80 sm:text-base">Kabar kegiatan, informasi cuaca, dan edukasi meteorologi dari BMKG Palu untuk masyarakat Sulawesi Tengah.</p>
                    <button type="button" onClick={() => setActiveTab('cuaca')} className="mt-6 inline-flex min-h-11 w-fit items-center gap-3 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">Lihat prakiraan cuaca <ArrowRight className="size-4" aria-hidden="true" /></button>
                    <p role="status" className="absolute bottom-7 left-4 right-4 text-xs text-sky-100/70 md:left-6 lg:left-10">{loading ? 'Memuat publikasi terbaru…' : failed ? 'Publikasi sedang tidak tersedia. Silakan kunjungi kembali.' : 'Nantikan publikasi terbaru dari BMKG Palu.'}</p>
                </Container>
            )}

            {publications.length > 0 && (
                <Container className="absolute inset-x-0 bottom-0 z-10 pb-14 sm:pb-20">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-white/20 pt-4 sm:pt-5">
                        <div className="flex min-w-0 flex-col gap-1">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-100/70">Publikasi<span className="hidden sm:inline"> terbaru</span></span>
                            <span className="font-mono text-sm font-semibold tabular-nums"><span className="text-cyan-200">{String(activeIndex + 1).padStart(2, '0')}</span><span className="mx-2 text-white/35">/</span>{String(publications.length).padStart(2, '0')}</span>
                        </div>
                        {canRotate && (
                            <div className="order-last flex basis-full gap-2 sm:order-none sm:basis-auto" aria-label="Pilih publikasi">
                                {publications.map((publication, index) => (
                                    <button key={publication.id} type="button" onClick={() => selectSlide(index)} aria-label={`Tampilkan slide ${index + 1}: ${publication.judul}`} aria-current={index === activeIndex ? 'true' : undefined} className="flex min-h-11 flex-1 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:w-12 sm:flex-none">
                                        <span className={`relative h-1 w-full overflow-hidden rounded-full ${index === activeIndex ? 'bg-white/40' : 'bg-white/25'}`}>
                                            {index === activeIndex && <span key={`${activeIndex}-${isPlaying}`} className={`absolute inset-0 origin-left rounded-full bg-cyan-300 ${isPlaying ? 'publication-hero-progress' : ''}`} />}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                        {canRotate && <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                            <button type="button" onClick={() => changeSlide(-1)} aria-label="Slide sebelumnya" className="publication-hero-control"><ChevronLeft className="size-5" /></button>
                            <button type="button" onClick={() => changeSlide(1)} aria-label="Slide berikutnya" className="publication-hero-control"><ChevronRight className="size-5" /></button>
                        </div>}
                    </div>
                    <span className="sr-only" aria-live={isPlaying ? 'off' : 'polite'} aria-atomic="true">Slide {activeIndex + 1} dari {publications.length}: {publications[activeIndex].judul}</span>
                </Container>
            )}
        </section>
    );
}
