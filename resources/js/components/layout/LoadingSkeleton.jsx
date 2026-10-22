import React from 'react';
import Container from './Container';

export function Skeleton({ className = '' }) {
    return <span aria-hidden="true" className={`block animate-pulse rounded bg-slate-200/80 ${className}`} />;
}

function PageHeadingSkeleton({ wide = false }) {
    return <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-10">
        <Skeleton className="mx-auto h-7 w-44 rounded-full" />
        <Skeleton className={`mx-auto mt-4 h-10 ${wide ? 'w-80' : 'w-64'} max-w-full sm:h-12`} />
        <Skeleton className="mx-auto mt-4 h-4 w-full max-w-2xl" />
        <Skeleton className="mx-auto mt-2 h-4 w-3/4 max-w-xl" />
    </div>;
}

function SidebarSkeleton({ rows = 6 }) {
    return <aside className="hidden w-full shrink-0 border-r border-slate-200 bg-white p-4 lg:block lg:w-[320px]">
        <Skeleton className="h-11 w-full rounded-xl" />
        <div className="mt-4 grid grid-cols-3 gap-2"><Skeleton className="h-9" /><Skeleton className="h-9" /><Skeleton className="h-9" /></div>
        <div className="mt-6 flex items-center justify-between"><Skeleton className="h-3 w-28" /><Skeleton className="h-3 w-12" /></div>
        <div className="mt-3 space-y-3">{Array.from({ length: rows }).map((_, index) => <div key={index} className="rounded-xl border border-slate-100 p-3"><Skeleton className="h-4 w-3/4" /><Skeleton className="mt-2 h-3 w-1/2" /><Skeleton className="mt-3 h-3 w-2/5" /></div>)}</div>
    </aside>;
}

export function MapLoadingOverlay() {
    return <div className="absolute inset-0 z-[60] overflow-hidden bg-slate-100/95 p-4 backdrop-blur-[2px]" role="status" aria-label="Memuat peta dan data cuaca">
        <div className="flex h-full min-h-[420px] flex-col justify-between">
            <div className="flex items-start justify-between gap-3"><div className="rounded-xl bg-white/90 p-3 shadow-sm"><Skeleton className="h-3 w-28" /><Skeleton className="mt-2 h-4 w-36" /></div><Skeleton className="size-11 rounded-xl" /></div>
            <div className="relative flex-1"><Skeleton className="absolute left-[28%] top-[30%] size-12 rounded-full" /><Skeleton className="absolute left-[52%] top-[45%] size-12 rounded-full" /><Skeleton className="absolute right-[18%] top-[24%] size-12 rounded-full" /><Skeleton className="absolute bottom-[18%] left-[44%] h-10 w-32 rounded-full" /></div>
            <div className="flex justify-end"><div className="w-full max-w-[430px] rounded-2xl bg-white/95 p-4 shadow-lg"><Skeleton className="h-4 w-2/3" /><Skeleton className="mt-3 h-3 w-1/2" /><div className="mt-4 grid grid-cols-2 gap-2"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div></div></div>
        </div>
    </div>;
}

export function MapPageSkeleton({ showTimeline = false, wideTitle = false }) {
    return <section className="border-b border-slate-200 bg-slate-50 pb-10 pt-10 sm:pb-14 sm:pt-12">
        <Container>
            <PageHeadingSkeleton wide={wideTitle} />
            <div className="relative flex min-h-[560px] overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-xl sm:min-h-[650px]">
                <SidebarSkeleton />
                <div className="relative min-h-[560px] flex-1 bg-slate-200/70 sm:min-h-[650px]"><Skeleton className="absolute inset-0 h-full rounded-none bg-slate-200/70" /><div className="absolute inset-0 z-10 flex items-end justify-end p-4"><div className="w-full max-w-[430px] rounded-2xl bg-white/95 p-4 shadow-lg"><Skeleton className="h-4 w-2/3" /><Skeleton className="mt-3 h-3 w-1/2" /><div className="mt-4 grid grid-cols-2 gap-2"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div></div></div></div>
            </div>
            {showTimeline && <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><Skeleton className="size-11 shrink-0 rounded-full" /><div className="min-w-0 flex-1"><Skeleton className="h-3 w-20" /><div className="mt-3 flex gap-3 overflow-hidden">{Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="h-14 min-w-24 rounded-xl" />)}</div></div></div></div>}
        </Container>
    </section>;
}

export function HomeSkeleton() {
    return <main className="min-h-screen bg-slate-50">
        <section className="bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950 py-12 lg:py-16"><Container><div className="grid gap-8 lg:grid-cols-12"><div className="space-y-6 lg:col-span-7"><Skeleton className="h-7 w-64 rounded-full bg-white/20" /><Skeleton className="h-14 w-full max-w-xl bg-white/20" /><Skeleton className="h-4 w-full max-w-2xl bg-white/20" /><Skeleton className="h-4 w-4/5 max-w-xl bg-white/20" /><div className="rounded-2xl border border-white/10 bg-white/10 p-5"><Skeleton className="h-5 w-2/3 bg-white/20" /><Skeleton className="mt-5 h-20 w-full bg-white/20" /><div className="mt-5 grid grid-cols-2 gap-3"><Skeleton className="h-14 bg-white/20" /><Skeleton className="h-14 bg-white/20" /><Skeleton className="h-14 bg-white/20" /><Skeleton className="h-14 bg-white/20" /></div></div></div><div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="rounded-2xl border border-white/10 bg-white/10 p-4"><Skeleton className="size-10 bg-white/20" /><Skeleton className="mt-4 h-4 w-3/4 bg-white/20" /><Skeleton className="mt-2 h-10 w-full bg-white/20" /></div>)}</div></div></Container></section>
        <MapPageSkeleton showTimeline />
        <ArticleGridSkeleton />
    </main>;
}

export function ArticleCardsSkeleton() {
    return <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <article key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><Skeleton className="h-52 w-full rounded-none" /><div className="p-5"><div className="flex justify-between gap-3"><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="h-4 w-28" /></div><Skeleton className="mt-5 h-6 w-full" /><Skeleton className="mt-2 h-6 w-4/5" /><Skeleton className="mt-4 h-4 w-full" /><Skeleton className="mt-2 h-4 w-2/3" /><Skeleton className="mt-6 h-4 w-36" /></div></article>)}</div>;
}

export function ArticleGridSkeleton() {
    return <section className="bg-slate-50 py-10 sm:py-12"><Container><div className="mx-auto mb-8 max-w-2xl text-center"><Skeleton className="mx-auto h-5 w-36" /><Skeleton className="mx-auto mt-3 h-9 w-72 max-w-full" /><Skeleton className="mx-auto mt-3 h-4 w-full" /></div><div className="mb-8 flex gap-4 border-b border-slate-200 pb-4"><Skeleton className="h-11 w-24 shrink-0" /><Skeleton className="h-11 w-24 shrink-0" /><Skeleton className="h-11 w-28 shrink-0" /><Skeleton className="ml-auto hidden h-11 w-48 sm:block" /></div><ArticleCardsSkeleton /></Container></section>;
}

export function ArticleDetailSkeleton() {
    return <section className="min-h-screen bg-slate-50 py-10 sm:py-12"><Container><Skeleton className="h-5 w-48" /><div className="mt-8 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_300px]"><article><div className="flex gap-3"><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="h-5 w-32" /></div><Skeleton className="mt-6 h-12 w-full max-w-3xl" /><Skeleton className="mt-2 h-12 w-4/5 max-w-2xl" /><Skeleton className="mt-8 aspect-video w-full rounded-xl" /><Skeleton className="mt-8 h-4 w-full" /><Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-3 h-4 w-5/6" /></article><aside className="rounded-2xl bg-white p-4 shadow-sm"><Skeleton className="h-5 w-32" />{Array.from({ length: 3 }).map((_, index) => <div key={index} className="mt-5 flex gap-3"><Skeleton className="size-14 shrink-0 rounded-lg" /><div className="min-w-0 flex-1"><Skeleton className="h-4 w-full" /><Skeleton className="mt-2 h-3 w-2/3" /></div></div>)}</aside></div></Container></section>;
}

export function ContentPageSkeleton() {
    return <section className="min-h-screen bg-slate-50 py-10 sm:py-12"><Container><PageHeadingSkeleton /><div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"><Skeleton className="h-8 w-1/2 max-w-md" /><Skeleton className="mt-5 h-4 w-full" /><Skeleton className="mt-3 h-4 w-5/6" /><div className="mt-8 grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="rounded-2xl border border-slate-100 p-5"><Skeleton className="size-11 rounded-xl" /><Skeleton className="mt-4 h-5 w-3/4" /><Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-2 h-4 w-5/6" /></div>)}</div></div></Container></section>;
}

export function AdminListSkeleton({ rows = 4 }) {
    return <div className="space-y-3" role="status" aria-label="Memuat data"><Skeleton className="h-10 w-full rounded-xl" />{Array.from({ length: rows }).map((_, index) => <div key={index} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-4"><div className="min-w-0 flex-1"><Skeleton className="h-4 w-1/3" /><Skeleton className="mt-2 h-3 w-1/2" /></div><Skeleton className="h-9 w-24 rounded-xl" /></div><Skeleton className="mt-4 h-4 w-full" /><Skeleton className="mt-2 h-4 w-4/5" /></div>)}</div>;
}

export function AdminSessionSkeleton() {
    return <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-5"><div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"><Skeleton className="mx-auto size-16 rounded-2xl" /><Skeleton className="mx-auto mt-6 h-7 w-48" /><Skeleton className="mx-auto mt-3 h-4 w-64 max-w-full" /><Skeleton className="mt-8 h-12 w-full rounded-xl" /><Skeleton className="mt-4 h-12 w-full rounded-xl" /><Skeleton className="mt-5 h-12 w-full rounded-xl" /></div></main>;
}

export function PublicPageSkeleton({ tab = 'beranda', detail = false }) {
    if (tab === 'beranda') return <HomeSkeleton />;
    if (tab === 'berita') return detail ? <ArticleDetailSkeleton /> : <ArticleGridSkeleton />;
    if (tab === 'cuaca') return <MapPageSkeleton showTimeline wideTitle />;
    if (tab === 'penerbangan') return <MapPageSkeleton wideTitle />;
    if (tab === 'maritim') return <MapPageSkeleton wideTitle />;

    return <ContentPageSkeleton />;
}
