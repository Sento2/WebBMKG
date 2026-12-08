import React from 'react';
import Container from './Container';

export function Skeleton({ className = '', tone = 'default' }) {
    const base = tone === 'light' ? 'bmkg-skeleton-light' : 'bmkg-skeleton';
    return <span aria-hidden="true" className={`block ${base} ${className}`} />;
}

function PageHeadingSkeleton({ wide = false }) {
    return (
        <div className="mx-auto mb-8 max-w-2xl text-center">
            <Skeleton className="mx-auto h-6 w-36 rounded-full" />
            <Skeleton className={`mx-auto mt-3.5 h-9 ${wide ? 'w-72' : 'w-56'} max-w-full rounded-xl`} />
            <Skeleton className="mx-auto mt-3 h-3.5 w-full max-w-md rounded-full" />
        </div>
    );
}

function SidebarSkeleton({ rows = 5 }) {
    return (
        <aside className="hidden w-full shrink-0 border-r border-slate-200/80 bg-white p-4 lg:block lg:w-[300px]">
            <Skeleton className="h-10 w-full rounded-xl" />
            <div className="mt-3 grid grid-cols-3 gap-2">
                <Skeleton className="h-8 rounded-lg" />
                <Skeleton className="h-8 rounded-lg" />
                <Skeleton className="h-8 rounded-lg" />
            </div>
            <div className="mt-5 space-y-2.5">
                {Array.from({ length: rows }).map((_, index) => (
                    <div key={index} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                        <Skeleton className="h-3.5 w-3/4 rounded-md" />
                        <Skeleton className="mt-2 h-3 w-1/2 rounded-md" />
                    </div>
                ))}
            </div>
        </aside>
    );
}

export function MapLoadingOverlay() {
    return (
        <div
            className="absolute inset-0 z-[60] flex items-center justify-center bg-white/75 p-4 backdrop-blur-[2px]"
            role="status"
            aria-label="Memuat peta dan data cuaca"
        >
            <div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white px-5 py-3.5 shadow-lg shadow-blue-950/10">
                <span className="size-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" aria-hidden="true" />
                <span className="text-xs font-bold text-slate-700">Memuat peta &amp; data cuaca BMKG...</span>
            </div>
        </div>
    );
}

export function MapPageSkeleton({ showTimeline = false, wideTitle = false }) {
    return (
        <section className="border-b border-slate-200 bg-slate-50 pb-10 pt-10 sm:pb-12 sm:pt-12">
            <Container>
                <PageHeadingSkeleton wide={wideTitle} />
                <div className="relative flex min-h-[520px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:min-h-[600px]">
                    <SidebarSkeleton />
                    <div className="relative flex flex-1 items-center justify-center bg-gradient-to-br from-sky-50 via-slate-50 to-blue-50/70 p-6">
                        <div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white/95 px-5 py-3.5 shadow-md shadow-blue-950/5">
                            <span className="size-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" aria-hidden="true" />
                            <span className="text-xs font-bold text-slate-600">Menyiapkan peta interaktif...</span>
                        </div>
                    </div>
                </div>
                {showTimeline && (
                    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                        <div className="grid flex-1 grid-cols-4 gap-2.5 sm:grid-cols-8">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <Skeleton key={index} className="h-12 rounded-xl" />
                            ))}
                        </div>
                    </div>
                )}
            </Container>
        </section>
    );
}

export function HomeSkeleton() {
    return (
        <main className="min-h-screen bg-slate-50" role="status" aria-label="Memuat halaman beranda BMKG">
            {/* Hero banner matching HeroPublicationSlider proportions */}
            <section className="relative overflow-hidden bg-gradient-to-br from-blue-900 via-sky-800 to-blue-950 pb-24 pt-14 sm:pb-28 sm:pt-20">
                <Container>
                    <div className="max-w-2xl space-y-4">
                        <Skeleton tone="light" className="h-6 w-36 rounded-full" />
                        <Skeleton tone="light" className="h-10 w-full max-w-xl rounded-xl sm:h-12" />
                        <Skeleton tone="light" className="h-10 w-3/4 max-w-md rounded-xl sm:h-12" />
                        <Skeleton tone="light" className="h-4 w-full max-w-lg rounded-full" />
                        <div className="pt-2">
                            <Skeleton tone="light" className="h-11 w-44 rounded-xl" />
                        </div>
                    </div>
                </Container>
            </section>

            {/* Bright HeroWeather card skeleton overlapping hero */}
            <Container>
                <div className="relative z-20 -mt-10 sm:-mt-14 lg:-mt-16">
                    <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                        <div className="flex items-center gap-3 border-b border-emerald-100 bg-emerald-50/50 px-5 py-3">
                            <Skeleton className="h-4 w-24 rounded-full" />
                            <Skeleton className="h-3.5 w-72 max-w-full rounded-full" />
                        </div>
                        <div className="bg-gradient-to-br from-blue-50/50 via-white to-sky-50/40 px-4 py-6 sm:px-7">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="space-y-2">
                                    <Skeleton className="h-3 w-36 rounded-full" />
                                    <Skeleton className="h-8 w-64 rounded-xl" />
                                    <Skeleton className="h-3.5 w-48 rounded-full" />
                                </div>
                                <Skeleton className="h-11 w-44 rounded-xl" />
                            </div>
                            <div className="mt-4 flex gap-2 overflow-hidden">
                                {Array.from({ length: 6 }).map((_, index) => (
                                    <Skeleton key={index} className="h-7 w-24 shrink-0 rounded-full" />
                                ))}
                            </div>
                            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(250px,1fr)_3fr]">
                                <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-blue-600/90 to-sky-600/90 p-5">
                                    <Skeleton tone="light" className="size-14 shrink-0 rounded-2xl" />
                                    <div className="space-y-2">
                                        <Skeleton tone="light" className="h-10 w-20 rounded-xl" />
                                        <Skeleton tone="light" className="h-3.5 w-28 rounded-full" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {Array.from({ length: 4 }).map((_, index) => (
                                        <div key={index} className="rounded-xl border border-blue-100/70 bg-white p-4">
                                            <Skeleton className="h-3 w-20 rounded-full" />
                                            <Skeleton className="mt-3 h-5 w-24 rounded-md" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-px border-t border-slate-200/80 bg-slate-200/80 sm:grid-cols-4">
                            {Array.from({ length: 4 }).map((_, index) => (
                                <div key={index} className="flex h-14 items-center bg-white px-5">
                                    <Skeleton className="h-3.5 w-28 rounded-full" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Lightweight forecast preview placeholder */}
                <div className="py-10">
                    <PageHeadingSkeleton />
                    <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                        <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500">
                            <span className="size-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" aria-hidden="true" />
                            <span>Memuat prakiraan cuaca &amp; publikasi...</span>
                        </div>
                    </div>
                </div>
            </Container>
        </main>
    );
}

export function ArticleCardsSkeleton() {
    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
                <article key={index} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    <Skeleton className="h-48 w-full rounded-none" />
                    <div className="p-5">
                        <div className="flex items-center justify-between gap-3">
                            <Skeleton className="h-5 w-20 rounded-full" />
                            <Skeleton className="h-3.5 w-24 rounded-full" />
                        </div>
                        <Skeleton className="mt-4 h-5 w-full rounded-md" />
                        <Skeleton className="mt-2 h-5 w-3/4 rounded-md" />
                        <Skeleton className="mt-4 h-3.5 w-full rounded-full" />
                        <Skeleton className="mt-2 h-3.5 w-2/3 rounded-full" />
                    </div>
                </article>
            ))}
        </div>
    );
}

export function ArticleGridSkeleton() {
    return (
        <section className="bg-slate-50 py-10 sm:py-12">
            <Container>
                <PageHeadingSkeleton />
                <div className="mb-7 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <Skeleton className="h-9 w-24 shrink-0 rounded-xl" />
                    <Skeleton className="h-9 w-24 shrink-0 rounded-xl" />
                    <Skeleton className="h-9 w-28 shrink-0 rounded-xl" />
                    <Skeleton className="ml-auto hidden h-9 w-52 rounded-xl sm:block" />
                </div>
                <ArticleCardsSkeleton />
            </Container>
        </section>
    );
}

export function ArticleDetailSkeleton() {
    return (
        <section className="min-h-screen bg-slate-50 py-10 sm:py-12">
            <Container>
                <Skeleton className="h-4 w-44 rounded-full" />
                <div className="mt-7 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_300px]">
                    <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                        <div className="flex gap-3">
                            <Skeleton className="h-5 w-20 rounded-full" />
                            <Skeleton className="h-4 w-32 rounded-full" />
                        </div>
                        <Skeleton className="mt-5 h-9 w-full max-w-2xl rounded-xl" />
                        <Skeleton className="mt-2.5 h-9 w-3/4 max-w-xl rounded-xl" />
                        <Skeleton className="mt-7 aspect-video w-full rounded-xl" />
                        <div className="mt-7 space-y-3">
                            <Skeleton className="h-3.5 w-full rounded-full" />
                            <Skeleton className="h-3.5 w-full rounded-full" />
                            <Skeleton className="h-3.5 w-5/6 rounded-full" />
                        </div>
                    </article>
                    <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <Skeleton className="h-4 w-32 rounded-full" />
                        {Array.from({ length: 3 }).map((_, index) => (
                            <div key={index} className="mt-4 flex gap-3">
                                <Skeleton className="size-14 shrink-0 rounded-xl" />
                                <div className="min-w-0 flex-1 space-y-2">
                                    <Skeleton className="h-3.5 w-full rounded-md" />
                                    <Skeleton className="h-3 w-2/3 rounded-md" />
                                </div>
                            </div>
                        ))}
                    </aside>
                </div>
            </Container>
        </section>
    );
}

export function ContentPageSkeleton() {
    return (
        <section className="min-h-screen bg-slate-50 py-10 sm:py-12">
            <Container>
                <PageHeadingSkeleton />
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                    <Skeleton className="h-7 w-1/2 max-w-sm rounded-xl" />
                    <Skeleton className="mt-4 h-3.5 w-full rounded-full" />
                    <Skeleton className="mt-2.5 h-3.5 w-4/5 rounded-full" />
                    <div className="mt-7 grid gap-4 md:grid-cols-2">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={index} className="rounded-xl border border-slate-100 bg-slate-50/60 p-5">
                                <Skeleton className="size-10 rounded-xl" />
                                <Skeleton className="mt-4 h-4 w-2/3 rounded-md" />
                                <Skeleton className="mt-2.5 h-3.5 w-full rounded-full" />
                                <Skeleton className="mt-2 h-3.5 w-4/5 rounded-full" />
                            </div>
                        ))}
                    </div>
                </div>
            </Container>
        </section>
    );
}

export function AdminListSkeleton({ rows = 4 }) {
    return (
        <div className="space-y-3" role="status" aria-label="Memuat data">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="rounded-2xl border border-slate-200/80 bg-white p-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-2">
                            <Skeleton className="h-4 w-1/3 rounded-md" />
                            <Skeleton className="h-3 w-1/2 rounded-full" />
                        </div>
                        <Skeleton className="h-9 w-24 rounded-xl" />
                    </div>
                    <Skeleton className="mt-4 h-3.5 w-full rounded-full" />
                    <Skeleton className="mt-2 h-3.5 w-4/5 rounded-full" />
                </div>
            ))}
        </div>
    );
}

export function AdminSessionSkeleton() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-5" role="status" aria-label="Memverifikasi sesi admin">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-10 py-8 shadow-sm">
                <span className="size-7 animate-spin rounded-full border-[3px] border-blue-600 border-t-transparent" aria-hidden="true" />
                <div className="text-center">
                    <p className="text-sm font-extrabold text-slate-800">Memuat Dashboard Admin</p>
                    <p className="mt-1 text-xs text-slate-400">Memverifikasi sesi akun BMKG...</p>
                </div>
            </div>
        </main>
    );
}

export function PublicPageSkeleton({ tab = 'beranda', detail = false }) {
    if (tab === 'beranda') return <HomeSkeleton />;
    if (tab === 'berita') return detail ? <ArticleDetailSkeleton /> : <ArticleGridSkeleton />;
    if (tab === 'cuaca') return <MapPageSkeleton showTimeline wideTitle />;
    if (tab === 'penerbangan') return <MapPageSkeleton wideTitle />;
    if (tab === 'maritim') return <MapPageSkeleton wideTitle />;

    return <ContentPageSkeleton />;
}
