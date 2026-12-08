import React from 'react';
import { ArrowRight, Building2, CheckCircle2, Eye, FileText, Network, ShieldCheck, Target } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Container from '../layout/Container';

const fallbackProfile = {
    nama_stasiun: 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu',
    kelas: 'Stasiun Meteorologi Kelas I',
    alamat: '3WM4+F47, Jl. Abdurahman Saleh, Biroboli, Komplek Bandara Mutiara Palu, Birobuli Utara, Kec. Palu Selatan, Kota Palu, Sulawesi Tengah 94111',
    kode_wmo: '97180', latitude: '-0.918133', longitude: '119.909978', telepon: '+62 851-7756-8820', email: 'stamet.mutiarapalu@bmkg.go.id', jam_operasional: '24 Jam Nonstop (Senin - Minggu)',
    visi: 'Mewujudkan BMKG yang handal, tanggap dan mampu dalam rangka mendukung keselamatan masyarakat serta keberhasilan pembangunan nasional, dan berperan aktif di tingkat Internasional.',
    misi: 'Mengamati dan memahami fenomena meteorologi, klimatologi, kualitas udara dan geofisika.\nMenyediakan data, informasi dan jasa meteorologi, klimatologi, kualitas udara dan geofisika yang handal dan terpercaya.\nMengkoordinasikan dan memfasilitasi kegiatan di bidang meteorologi, klimatologi, kualitas udara dan geofisika.\nBerpartisipasi aktif dalam kegiatan internasional di bidang meteorologi, klimatologi, kualitas udara dan geofisika.',
    tugas_pokok: 'Melaksanakan pengamatan, pengumpulan dan penyebaran data, pengolahan, analisa dan prakiraan dalam bidang meteorologi.',
    fungsi: 'Pengamatan unsur-unsur meteorologi permukaan dan penerbangan.\nPengelolaan dan transmisi data meteorologi.\nPelayanan jasa meteorologi untuk penerbangan sipil dan masyarakat umum.\nPemeliharaan dan kalibrasi peralatan instrumentasi meteorologi.',
};

const lines = (value) => String(value || '').split(/\r?\n/).map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);

export default function ProfilSection() {
    const { profil, setActiveTab } = useApp();
    const data = { ...fallbackProfile, ...(profil || {}) };
    const missions = lines(data.misi);
    const functions = lines(data.fungsi);

    return <section className="profile-page min-h-screen bg-slate-50 pb-10 pt-10 sm:pb-14 sm:pt-12"><Container>
        <header className="mx-auto max-w-3xl text-center"><span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-700"><Building2 className="size-4" />Tentang Stasiun</span><h1 className="mt-5 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">Profil {data.nama_stasiun}</h1><p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600">Mengenal peran, visi, misi, dan layanan {data.nama_lengkap || data.nama_stasiun}.</p></header>
        <div className="profile-panel mt-12 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"><div className="flex flex-col gap-6 sm:flex-row sm:items-start"><div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 p-3"><img src="/images/logo-bmkg-optimized.png" alt="Logo BMKG" className="size-full object-contain" /></div><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Tentang Unit</p><h2 className="mt-2 text-xl font-black text-slate-950 sm:text-2xl">{data.nama_stasiun}</h2><p className="mt-1 text-sm font-semibold text-slate-500">{data.kelas}</p><p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-700">{data.sejarah_singkat || 'Dalam rangka mendukung keselamatan masyarakat dan pembangunan nasional, BMKG menyediakan informasi meteorologi yang cepat, tepat, akurat, dan mudah diakses oleh masyarakat.'}</p></div></div></div>
        <section className="mt-14"><div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4"><Eye className="size-6 text-blue-600" /><h2 className="text-2xl font-black text-slate-950">Visi BMKG</h2></div><div className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 px-7 py-9 text-center shadow-lg shadow-blue-200 sm:px-16"><p className="text-lg font-bold leading-8 text-white sm:text-2xl">“{data.visi}”</p></div></section>
        <section className="mt-14"><div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-4"><Target className="size-6 text-emerald-600" /><h2 className="text-2xl font-black text-slate-950">Misi BMKG</h2></div><p className="mb-6 text-sm leading-7 text-slate-600">Langkah strategis BMKG dalam menyediakan layanan meteorologi, klimatologi, kualitas udara, dan geofisika yang terpercaya.</p><div className="grid gap-4 md:grid-cols-2">{missions.map((mission, index) => <article key={`${mission}-${index}`} className="profile-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-lg font-black text-slate-300">{String(index + 1).padStart(2, '0')}</span><div><h3 className="font-black leading-6 text-slate-900">{mission}</h3><div className="mt-3 h-1 w-10 rounded-full bg-blue-600" /></div></div></article>)}</div></section>
        <section className="mt-14"><div className="mb-6 text-center"><span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-indigo-700"><FileText className="size-4" />Tugas & Fungsi</span><h2 className="mt-4 text-3xl font-black text-slate-950">Tugas Pokok Operasional</h2></div><div className="grid gap-6 lg:grid-cols-2"><article className="profile-panel rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h3 className="flex items-center gap-3 text-lg font-black text-slate-900"><ShieldCheck className="size-6 text-blue-600" />Tugas Pokok</h3><p className="mt-5 text-sm leading-7 text-slate-700">{data.tugas_pokok}</p></article><article className="profile-panel rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h3 className="flex items-center gap-3 text-lg font-black text-slate-900"><CheckCircle2 className="size-6 text-emerald-600" />Fungsi Stasiun</h3><ul className="mt-5 space-y-3">{functions.map((item, index) => <li key={`${item}-${index}`} className="flex gap-3 text-sm leading-6 text-slate-700"><CheckCircle2 className="mt-1 size-4 shrink-0 text-blue-500" />{item}</li>)}</ul></article></div></section>
        <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Network className="size-6" /></span>
                <div>
                    <p className="text-base font-black text-slate-900">Struktur Organisasi Stasiun</p>
                    <p className="mt-1 text-sm text-slate-500">Lihat susunan pimpinan, pejabat, dan pegawai Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu.</p>
                </div>
            </div>
            <button type="button" onClick={() => setActiveTab('struktur-organisasi')} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">
                Lihat Struktur Organisasi <ArrowRight className="size-4" />
            </button>
        </div>
    </Container></section>;
}
