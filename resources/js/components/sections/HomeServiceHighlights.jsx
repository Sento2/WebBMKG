import React from 'react';
import { ArrowRight, Plane, Ship } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function HomeServiceHighlights() {
    const { setActiveTab } = useApp();

    return (
        <section className="home-service-highlights py-10 sm:py-12" aria-labelledby="home-services-title">
            <div className="mb-6 flex flex-col gap-2">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700"><span className="h-0.5 w-6 bg-cyan-500" aria-hidden="true" />Layanan meteorologi</p>
                <h2 id="home-services-title" className="text-2xl font-extrabold tracking-tight text-blue-950 sm:text-3xl">Informasi untuk setiap perjalanan</h2>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-500">Akses informasi penerbangan dan maritim untuk membantu merencanakan perjalanan Anda.</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
                <article className="group relative isolate flex flex-col overflow-hidden rounded-2xl border border-blue-700 bg-linear-to-br from-blue-900 via-blue-800 to-blue-600 p-6 text-white shadow-lg shadow-blue-900/15 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none sm:p-8">
                    <Plane className="pointer-events-none absolute -right-6 top-8 -z-10 size-52 -rotate-12 text-white/10" strokeWidth={1} aria-hidden="true" />
                    <div className="mb-6 flex items-center gap-3">
                        <span className="flex size-12 items-center justify-center rounded-xl border border-white/20 bg-white/10"><Plane className="size-6" aria-hidden="true" /></span>
                        <span className="text-xs font-bold uppercase tracking-widest text-sky-100">Penerbangan</span>
                    </div>
                    <h3 className="max-w-sm text-2xl font-extrabold leading-tight tracking-tight">Cuaca penerbangan<br />Bandara Mutiara Palu</h3>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100">Pantau pengamatan METAR, kondisi angin, jarak pandang, dan tekanan udara untuk mendukung keselamatan penerbangan.</p>
                    <div className="mt-auto pt-7">
                        <button type="button" onClick={() => setActiveTab('penerbangan')} className="inline-flex min-h-11 items-center justify-between gap-5 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-800 shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Lihat cuaca penerbangan <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></button>
                    </div>
                </article>
                <article className="group relative isolate flex flex-col overflow-hidden rounded-2xl border border-blue-200 bg-linear-to-br from-sky-50 via-white to-blue-50 p-6 text-blue-950 shadow-lg shadow-blue-900/5 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none sm:p-8">
                    <span className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-blue-600 to-cyan-400" aria-hidden="true" />
                    <Ship className="pointer-events-none absolute -right-6 top-8 -z-10 size-52 text-blue-600/10" strokeWidth={1} aria-hidden="true" />
                    <div className="mb-6 flex items-center gap-3">
                        <span className="flex size-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm"><Ship className="size-6" aria-hidden="true" /></span>
                        <span className="text-xs font-bold uppercase tracking-widest text-blue-700">Maritim</span>
                    </div>
                    <h3 className="max-w-sm text-2xl font-extrabold leading-tight tracking-tight">Kenali kondisi laut<br />sebelum berlayar</h3>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">Lihat prakiraan gelombang, kondisi angin, dan informasi cuaca perairan untuk aktivitas pelayaran dan masyarakat pesisir.</p>
                    <div className="mt-auto pt-7">
                        <button type="button" onClick={() => setActiveTab('maritim')} className="inline-flex min-h-11 items-center justify-between gap-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">Lihat cuaca maritim <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></button>
                    </div>
                </article>
            </div>
        </section>
    );
}
