import React, { useEffect, useMemo, useState } from 'react';
import { Award, BriefcaseBusiness, ChevronDown, Network, RefreshCw, Users } from 'lucide-react';
import { fetchStrukturOrganisasi } from '../../services/api';

function initials(name) {
    return String(name || '').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function colorFor(name) {
    let hash = 0;
    for (const char of String(name || '')) hash = char.charCodeAt(0) + ((hash << 5) - hash);
    return `hsl(${Math.abs(hash) % 360} 68% 45%)`;
}

function childrenOf(node) {
    return Array.isArray(node?.children) ? node.children : [];
}

function flattenPeople(node) {
    return [node, ...childrenOf(node).flatMap(flattenPeople)];
}

function countPeople(nodes) {
    return nodes.reduce((total, node) => total + flattenPeople(node).length, 0);
}

function findHead(nodes) {
    return nodes.find((node) => /kepala\s+stasiun/i.test(`${node.nama || ''} ${node.jabatan || ''}`)) || nodes[0] || null;
}

function categoryForNode(node) {
    if (node.kategori === 'kepala_stasiun' || /kepala\s+stasiun/i.test(node.jabatan || '')) {
        return 'kepala_stasiun';
    }
    if (node.kategori === 'kepala_tata_usaha' || /kepala\s+(sub\s+bagian\s+)?tata\s+usaha/i.test(node.jabatan || '')) {
        return 'kepala_tata_usaha';
    }
    if (node.kategori === 'kelompok_ppnpn' || /\bppnpn\b/i.test(node.jabatan || '')) {
        return 'kelompok_ppnpn';
    }

    return 'jabatan_fungsional';
}

function buildSections(nodes) {
    const head = nodes.find((node) => categoryForNode(node) === 'kepala_stasiun') || findHead(nodes);
    if (!head) return { head: null, categories: [] };

    const people = [...childrenOf(head).flatMap(flattenPeople), ...nodes.filter((node) => node !== head).flatMap(flattenPeople)];
    const structuralPeople = people.filter((person) => categoryForNode(person) === 'kepala_tata_usaha');
    const functionalPeople = people.filter((person) => categoryForNode(person) === 'jabatan_fungsional').map((person) => ({
        ...person,
        teamLeader: person.peran === 'ketua_tim',
    })).sort((first, second) => Number(second.teamLeader) - Number(first.teamLeader) || first.nama.localeCompare(second.nama, 'id'));
    const ppnpnPeople = people
        .filter((person) => categoryForNode(person) === 'kelompok_ppnpn')
        .sort((first, second) => first.nama.localeCompare(second.nama, 'id'));

    const categories = [
        { key: 'structural', title: 'Jabatan Struktural', icon: Award, iconClass: 'text-blue-600', groups: structuralPeople.length > 0 ? [{ title: 'Jabatan Struktural', people: structuralPeople }] : [] },
        { key: 'functional', title: 'Jabatan Fungsional', icon: BriefcaseBusiness, iconClass: 'text-blue-600', groups: functionalPeople.length > 0 ? [{ title: 'Jabatan Fungsional', people: functionalPeople }] : [] },
        { key: 'ppnpn', title: 'Kelompok PPNPN', icon: Users, iconClass: 'text-emerald-600', groups: ppnpnPeople.length > 0 ? [{ title: 'Kelompok PPNPN', people: ppnpnPeople }] : [] },
    ].filter((category) => category.groups.length > 0);

    return { head, categories };
}

function DirectoryAvatar({ person, head = false }) {
    const [imageFailed, setImageFailed] = useState(false);
    const showPhoto = Boolean(person.foto_url) && !imageFailed;

    if (!showPhoto) return <span aria-hidden="true" className="flex size-full items-center justify-center font-black text-white" style={{ backgroundColor: colorFor(person.nama) }}>{initials(person.nama)}</span>;

    return <img src={person.foto_url} alt={`Foto ${person.nama}`} loading="lazy" width={head ? 160 : 128} height={head ? 160 : 128} onError={() => setImageFailed(true)} className="size-full object-cover" />;
}

function DirectoryPersonCard({ person, head = false }) {
    return <article className={`org-directory-profile ${head ? 'org-directory-profile--head' : ''}`}>
        <div className="org-directory-avatar"><DirectoryAvatar person={person} head={head} /></div>
        <div className="mt-4 min-w-0 max-w-full">
            <h3 className={`org-directory-name text-center font-black leading-6 text-slate-950 ${head ? 'text-2xl sm:text-3xl' : 'text-lg'}`} title={person.nama}>{person.nama}</h3>
            {person.teamLeader && <span className="org-directory-leader-badge"><span aria-hidden="true">★</span>Ketua Tim</span>}
            <p className={head ? 'org-directory-position-pill' : 'org-directory-role mt-2 text-center text-sm font-semibold leading-5 text-slate-600'} title={person.jabatan}>{person.jabatan}</p>
        </div>
    </article>;
}

function DirectoryCategory({ category, selectedUnit }) {
    const [open, setOpen] = useState(true);
    const Icon = category.icon;
    const visibleGroups = category.groups.map((group) => ({
        ...group,
        people: group.people.filter((person) => !selectedUnit || person.unit === selectedUnit),
    })).filter((group) => group.people.length > 0);
    const people = visibleGroups.flatMap((group) => group.people);
    const totalVisiblePeople = people.length;
    const canCollapse = totalVisiblePeople > 6;

    if (visibleGroups.length === 0) return null;

    return <section className={`org-directory-category org-directory-category--${category.key}`} aria-labelledby={`org-category-${category.key}`}>
        <div className="mb-8 flex min-w-0 items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <h2 id={`org-category-${category.key}`} className="flex min-w-0 items-center gap-3 text-xl font-black text-slate-950 sm:text-2xl"><Icon className={`size-6 shrink-0 ${category.iconClass || 'text-blue-600'}`} /><span>{category.title}</span></h2>
            {canCollapse && <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-50 focus:outline-none focus:ring-4 focus:ring-blue-100 md:hidden" aria-expanded={open}>{open ? 'Tutup' : 'Buka'}<ChevronDown className={`size-4 transition ${open ? '' : '-rotate-90'}`} /></button>}
        </div>
        <div className={`org-directory-card-grid ${!open && canCollapse ? 'hidden md:grid' : ''}`}>
            {people.map((person, index) => <DirectoryPersonCard key={`${person.nama}-${person.jabatan}-${index}`} person={person} />)}
        </div>
    </section>;
}

function DirectorySkeleton() {
    return <div className="space-y-12" aria-label="Memuat struktur organisasi" aria-busy="true"><div className="mx-auto flex max-w-xs flex-col items-center"><div className="size-40 animate-pulse rounded-2xl bg-slate-100" /><div className="mt-5 h-7 w-48 animate-pulse rounded bg-slate-100" /><div className="mt-3 h-5 w-32 animate-pulse rounded-full bg-slate-100" /></div><div><div className="mb-8 h-8 w-64 animate-pulse rounded bg-slate-100" /><div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-4"><div className="h-48 animate-pulse rounded-2xl bg-slate-100" /><div className="h-48 animate-pulse rounded-2xl bg-slate-100" /><div className="h-48 animate-pulse rounded-2xl bg-slate-100" /><div className="h-48 animate-pulse rounded-2xl bg-slate-100" /></div></div></div>;
}

export default function StrukturOrganisasiDirectory({ standalone = false }) {
    const [nodes, setNodes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedUnit, setSelectedUnit] = useState('');
    const totalPeople = useMemo(() => countPeople(nodes), [nodes]);
    const { head, categories } = useMemo(() => buildSections(nodes), [nodes]);
    const unitOptions = Array.from(new Set(categories.flatMap((category) => category.groups.flatMap((group) => group.people.map((person) => person.unit).filter(Boolean))))).sort((first, second) => first.localeCompare(second, 'id'));
    const headVisible = head && !selectedUnit;
    const hasVisibleCategory = categories.some((category) => category.groups.some((group) => group.people.some((person) => !selectedUnit || person.unit === selectedUnit)));

    const load = () => {
        setLoading(true);
        setError('');
        fetchStrukturOrganisasi().then(setNodes).catch((exception) => setError(exception.message || 'Struktur organisasi belum dapat dimuat.')).finally(() => setLoading(false));
    };

    useEffect(load, []);

    return <section className={standalone ? '' : 'mt-14'} aria-labelledby="struktur-organisasi-title"><div className="mb-10 text-center"><span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-700"><Network className="size-4" />Struktur Organisasi</span><h1 id="struktur-organisasi-title" className={`mt-4 font-black tracking-tight text-slate-950 ${standalone ? 'text-4xl sm:text-5xl' : 'text-3xl'}`}>Struktur Organisasi</h1><p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Kenali susunan pejabat dan pegawai dalam mendukung layanan Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu.</p></div>
        <div className="profile-panel rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8 lg:p-10">
            {loading && <DirectorySkeleton />}
            {!loading && error && <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center"><p className="text-sm font-semibold text-red-700">Struktur organisasi belum dapat dimuat. Silakan coba lagi.</p><button type="button" onClick={load} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-100"><RefreshCw className="size-4" />Muat ulang</button></div>}
            {!loading && !error && nodes.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center text-sm font-semibold text-slate-500">Struktur organisasi belum tersedia</p>}
            {!loading && !error && nodes.length > 0 && <div className="space-y-14">
                {(headVisible || !selectedUnit) && <section className="org-directory-head-section" aria-label="Pimpinan Stasiun"><DirectoryPersonCard person={head} head /></section>}
                {totalPeople > 12 && <div className="flex justify-end rounded-2xl border border-slate-200 bg-slate-50/60 p-4"><label className="w-full sm:w-64"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">Filter unit</span><select value={selectedUnit} onChange={(event) => setSelectedUnit(event.target.value)} className="h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"><option value="">Semua unit</option>{unitOptions.map((unit) => <option key={unit} value={unit}>{unit}</option>)}</select></label></div>}
                {hasVisibleCategory ? <div className="space-y-14">{categories.map((category) => <DirectoryCategory key={category.key} category={category} selectedUnit={selectedUnit} />)}</div> : <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center text-sm font-semibold text-slate-500">Struktur organisasi belum tersedia</p>}
            </div>}
        </div>
    </section>;
}
