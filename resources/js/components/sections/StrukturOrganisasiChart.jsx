import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Network, RefreshCw } from 'lucide-react';
import { fetchStrukturOrganisasi } from '../../services/api';

function initials(name) {
    return String(name || '').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function colorFor(name) {
    let hash = 0;
    for (const char of String(name || '')) hash = char.charCodeAt(0) + ((hash << 5) - hash);
    return `hsl(${Math.abs(hash) % 360} 68% 45%)`;
}

function PersonCard({ node, mobile = false }) {
    return <article className={`org-person-card ${mobile ? 'org-person-card-mobile' : ''}`}>
        {node.foto_url ? <img src={node.foto_url} alt={`Foto ${node.nama}`} loading="lazy" width="72" height="72" className="size-[72px] shrink-0 rounded-full object-cover ring-4 ring-blue-50" /> : <span aria-hidden="true" className="flex size-[72px] shrink-0 items-center justify-center rounded-full text-xl font-black text-white ring-4 ring-white" style={{ backgroundColor: colorFor(node.nama) }}>{initials(node.nama)}</span>}
        <div className="min-w-0">
            <h3 className="break-words text-base font-black leading-5 text-slate-950">{node.nama}</h3>
            <p className="mt-1 text-sm font-semibold leading-5 text-blue-700">{node.jabatan}</p>
            {node.unit && <p className="mt-1 text-xs leading-5 text-slate-500">{node.unit}</p>}
        </div>
    </article>;
}

function countNodes(nodes) {
    return nodes.reduce((total, node) => total + 1 + countNodes(node.children || []), 0);
}

function DesktopNode({ node }) {
    const children = node.children || [];
    const leafGrid = children.length > 5 && children.every((child) => !(child.children || []).length);

    return <li className="org-branch" role="treeitem" aria-label={`${node.nama}, ${node.jabatan}`}>
        <PersonCard node={node} />
        {children.length > 0 && <ul className={leafGrid ? 'org-leaf-grid' : 'org-children'} role="group">
            {children.map((child) => <DesktopNode key={`${child.nama}-${child.jabatan}`} node={child} />)}
        </ul>}
    </li>;
}

function MobileNode({ node, level, openAll }) {
    const children = node.children || [];
    const [open, setOpen] = useState(level === 0 || openAll);
    const hasChildren = children.length > 0;

    return <li className="org-mobile-node" role="treeitem" aria-expanded={hasChildren ? open : undefined}>
        <div className="flex items-center gap-2">
            {hasChildren ? <button type="button" onClick={() => setOpen((value) => !value)} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100" aria-label={`${open ? 'Tutup' : 'Buka'} bawahan ${node.nama}`}>{open ? <ChevronDown className="size-5" /> : <ChevronRight className="size-5" />}</button> : <span className="size-11 shrink-0" aria-hidden="true" />}
            <PersonCard node={node} mobile />
        </div>
        {hasChildren && open && <ul className="org-mobile-children" role="group">{children.map((child) => <MobileNode key={`${child.nama}-${child.jabatan}`} node={child} level={level + 1} openAll={openAll} />)}</ul>}
    </li>;
}

function SkeletonTree() {
    return <div className="grid gap-4 md:grid-cols-3"><div className="h-32 animate-pulse rounded-2xl bg-slate-100" /><div className="h-32 animate-pulse rounded-2xl bg-slate-100" /><div className="h-32 animate-pulse rounded-2xl bg-slate-100" /></div>;
}

export default function StrukturOrganisasiChart() {
    const [nodes, setNodes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const total = useMemo(() => countNodes(nodes), [nodes]);

    const load = () => {
        setLoading(true);
        setError('');
        fetchStrukturOrganisasi().then(setNodes).catch((exception) => setError(exception.message || 'Struktur organisasi belum dapat dimuat.')).finally(() => setLoading(false));
    };

    useEffect(load, []);

    return <section className="mt-14" aria-labelledby="struktur-organisasi-title"><div className="mb-6 text-center"><span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-700"><Network className="size-4" />Struktur Organisasi</span><h2 id="struktur-organisasi-title" className="mt-4 text-3xl font-black text-slate-950">Struktur Organisasi</h2><p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600">Kenali susunan pejabat dan pegawai dalam mendukung layanan Stasiun Meteorologi Mutiara Sis Al-Jufri.</p></div>
        <div className="profile-panel rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            {loading && <SkeletonTree />}
            {!loading && error && <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center"><p className="text-sm font-semibold text-red-700">Struktur organisasi belum dapat dimuat. Silakan coba lagi.</p><button type="button" onClick={load} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-100"><RefreshCw className="size-4" />Muat ulang</button></div>}
            {!loading && !error && nodes.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center text-sm font-semibold text-slate-500">Struktur organisasi belum tersedia.</p>}
            {!loading && !error && nodes.length > 0 && <div role="tree" aria-label="Bagan struktur organisasi"><div className="hidden overflow-x-auto pb-4 lg:block"><ul className="org-tree min-w-max justify-center" role="group">{nodes.map((node) => <DesktopNode key={`${node.nama}-${node.jabatan}`} node={node} />)}</ul></div><div className="lg:hidden"><ul className="space-y-3" role="group">{nodes.map((node) => <MobileNode key={`${node.nama}-${node.jabatan}`} node={node} level={0} openAll={total <= 15} />)}</ul></div></div>}
        </div>
    </section>;
}
