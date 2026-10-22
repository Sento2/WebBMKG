import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowDownToLine, Check, ChevronDown, ChevronRight, Clock3, ExternalLink, FileSpreadsheet, Mail, MessageCircle, RefreshCw, Search, Send, X } from 'lucide-react';
import { fetchAdminGformDetail, fetchAdminGformInbox, fetchAdminGoogleFormConfig, downloadAdminGformExport, updateAdminGoogleForm } from '../../services/api';
import { maskPtspLink, ptspConfig } from '../../config/ptsp';

const STATUSES = ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim', 'Ditolak'];
const STATUS_STYLES = {
    Baru: 'bg-blue-50 text-blue-700 ring-blue-100',
    Diverifikasi: 'bg-violet-50 text-violet-700 ring-violet-100',
    'Billing dikirim': 'bg-amber-50 text-amber-700 ring-amber-100',
    Lunas: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    'Data dikirim': 'bg-cyan-50 text-cyan-700 ring-cyan-100',
    Ditolak: 'bg-red-50 text-red-700 ring-red-100',
};
const SERVICE_ORDER = ['data-akademik', 'klimatologi', 'cuaca-pelayaran', 'cuaca-pelabuhan', 'analisis-hujan', 'jasa-konsultasi'];

function safeHttpUrl(value) {
    try {
        const url = new URL(String(value || ''));
        return ['http:', 'https:'].includes(url.protocol) ? url.toString() : '';
    } catch {
        return '';
    }
}

function normaliseWhatsApp(value) {
    const digits = String(value || '').replace(/[\s\-().]/g, '');
    const normalised = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return /^\d{8,15}$/.test(normalised) ? normalised : '';
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Makassar' }).format(date);
}

function ageLabel(value) {
    if (value === 0) return 'Hari ini';
    if (value === 1) return 'Kemarin';
    if (value === null || value === undefined) return '—';
    return `${value} hari lalu`;
}

function answerLinks(value) {
    return String(value || '').split(/[\s,;]+/).map((part) => safeHttpUrl(part)).filter(Boolean);
}

function isFileAnswer(label) {
    return /berkas|dokumen|file|lampiran|surat|unggah|upload/i.test(label);
}

function statusBadge(status) {
    return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${STATUS_STYLES[status] || 'bg-slate-50 text-slate-600 ring-slate-100'}`}>{status || 'Baru'}</span>;
}

function SkeletonRows() {
    return <div className="space-y-3 p-5">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="grid grid-cols-5 gap-4 rounded-xl border border-slate-100 p-4"><div className="skeleton h-4 w-24" /><div className="skeleton h-4 w-32" /><div className="skeleton h-4 w-40" /><div className="skeleton h-4 w-28" /><div className="skeleton h-6 w-20" /></div>)}</div>;
}

function ContactButtons({ detail, templates, billingCode, onBillingCodeChange, onSaveBilling, saving }) {
    const [template, setTemplate] = useState('verified');
    const [emailHint, setEmailHint] = useState('');
    const selectedTemplate = templates?.[template] || {};
    const fill = (value) => String(value || '').replaceAll('{nama}', detail.nama || 'Pemohon').replaceAll('{layanan}', detail.layanan_label || detail.layanan || '');
    const body = fill(selectedTemplate.body).replaceAll('{kode_billing}', billingCode || '[KODE BILLING]');
    const emailAddress = detail.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(detail.email) ? detail.email : '';
    const email = emailAddress ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddress)}&su=${encodeURIComponent(fill(selectedTemplate.subject))}&body=${encodeURIComponent(body)}` : '';
    const whatsapp = normaliseWhatsApp(detail.whatsapp) ? `https://wa.me/${normaliseWhatsApp(detail.whatsapp)}?text=${encodeURIComponent(body)}` : '';
    const openEmail = (event) => {
        if (!email) {
            event.preventDefault();
            return;
        }
        setEmailHint('Membuka Gmail dengan draft pesan.');
    };
    return <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-bold text-slate-800">Hubungi pemohon</p><select value={template} onChange={(event) => setTemplate(event.target.value)} className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500">
            {Object.entries(templates || {}).map(([key, value]) => <option key={key} value={key}>{value.label || key}</option>)}
        </select></div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={billingCode} onChange={(event) => onBillingCodeChange(event.target.value)} maxLength={50} disabled={!detail.editable} placeholder="Kode billing" className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-base outline-none focus:border-blue-500 disabled:bg-slate-100" /><button type="button" onClick={onSaveBilling} disabled={saving || !detail.editable || !billingCode.trim()} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">{saving && <RefreshCw className="size-4 animate-spin" />}Simpan billing</button></div>
        <div className="mt-3 flex flex-wrap gap-2"><a aria-disabled={!email} onClick={openEmail} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold ${email ? 'bg-blue-600 text-white hover:bg-blue-700' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`} href={email || undefined}><Mail className="size-4" />Email</a><a aria-disabled={!whatsapp} onClick={(event) => !whatsapp && event.preventDefault()} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold ${whatsapp ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`} href={whatsapp || undefined}><MessageCircle className="size-4" />WhatsApp</a></div>
        {emailHint && <p className="mt-2 text-xs font-semibold text-blue-700">{emailHint}</p>}
        {!detail.email && !detail.whatsapp && <p className="mt-2 text-xs text-slate-500">Kolom kontak tidak ditemukan di Form.</p>}
    </div>;
}

function Stepper({ status }) {
    const active = status === 'Ditolak' ? 1 : Math.max(0, ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim'].indexOf(status));
    const steps = ['Isi Formulir', 'Verifikasi & Billing', 'Pembayaran', 'Terima Data'];
    return <div className="grid grid-cols-4 gap-1">{steps.map((step, index) => <div key={step} className="flex flex-col items-center gap-2 text-center"><span className={`flex size-8 items-center justify-center rounded-full text-xs font-black ${index <= active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{index < active ? <Check className="size-4" /> : index + 1}</span><span className="text-[10px] font-semibold leading-4 text-slate-500">{step}</span></div>)}</div>;
}

function DetailDrawer({ token, detail, config, onClose, onSaved }) {
    const [form, setForm] = useState({ status: detail.status || 'Baru', catatan: detail.catatan || '', kode_billing: detail.kode_billing || '' });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState('');

    useEffect(() => setForm({ status: detail.status || 'Baru', catatan: detail.catatan || '', kode_billing: detail.kode_billing || '' }), [detail]);
    const save = async (nextForm = form) => {
        if (nextForm.status !== detail.status && ['Billing dikirim', 'Lunas', 'Data dikirim'].indexOf(nextForm.status) - ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim'].indexOf(detail.status) > 1 && !window.confirm('Status melompati tahap. Lanjutkan?')) return;
        setSaving(true); setError(''); setSaved('');
        try {
            await updateAdminGoogleForm(token, detail.layanan, detail.key, { ...nextForm, token_versi: detail.token_versi });
            setSaved('Tersimpan di Google Sheet.');
            await onSaved();
        } catch (exception) {
            setError(exception.status === 409 ? 'Data berubah, muat ulang' : exception.message || 'Gagal menyimpan perubahan.');
        } finally { setSaving(false); }
    };
    const reload = async () => { setError(''); await onSaved(); };
    const billingVisible = ['Billing dikirim', 'Lunas'].includes(form.status) || detail.tanggal_billing;
    const fileAnswers = Object.entries(detail.answers || {}).filter(([label, value]) => isFileAnswer(label) && answerLinks(value).length);
    return <div className="fixed inset-0 z-[70] flex justify-end bg-slate-950/30" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <section className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5"><div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">{detail.layanan_label}</p><h2 className="mt-1 text-xl font-black text-slate-900">{detail.ticket_code}</h2><p className="mt-1 text-sm text-slate-500">Masuk {formatDate(detail.waktu_masuk)}</p></div><button type="button" onClick={onClose} className="flex size-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Tutup"><X className="size-5" /></button></header>
            <div className="flex-1 space-y-5 overflow-y-auto p-5"><Stepper status={form.status} />
                {fileAnswers.length > 0 && <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4"><p className="text-sm font-black text-slate-800">Berkas & dokumen</p><div className="mt-3 flex flex-wrap gap-2">{fileAnswers.flatMap(([label, value]) => answerLinks(value).map((url) => <a key={`${label}-${url}`} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-3 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-100">{label}<ExternalLink className="size-4" /></a>))}</div></div>}
                <div className="grid gap-3 sm:grid-cols-2">{Object.entries(detail.answers || {}).map(([label, value]) => { const urls = answerLinks(value); return <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>{urls.length ? <div className="mt-1 flex flex-wrap gap-2">{urls.map((url) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-blue-50 px-3 text-sm font-semibold text-blue-700 hover:bg-blue-100">Buka <ExternalLink className="size-3" /></a>)}</div> : <p className="mt-1 break-words text-sm font-semibold text-slate-700">{value || '—'}</p>}</div>; })}</div>
                <ContactButtons detail={detail} templates={config?.templates || {}} billingCode={form.kode_billing} onBillingCodeChange={(value) => setForm({ ...form, kode_billing: value })} onSaveBilling={() => save({ ...form, status: 'Billing dikirim' })} saving={saving} />
                <div className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-bold text-slate-800">Perbarui permohonan</p>{statusBadge(form.status)}</div><label className="mt-4 grid gap-2 text-sm font-semibold text-slate-700">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-base font-normal outline-none focus:border-blue-500">{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label className="mt-4 grid gap-2 text-sm font-semibold text-slate-700">Catatan<textarea maxLength={1000} value={form.catatan} onChange={(event) => setForm({ ...form, catatan: event.target.value })} className="min-h-24 rounded-lg border border-slate-200 px-3 py-2 text-base font-normal outline-none focus:border-blue-500" /></label>{billingVisible && <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-slate-700">Kode Billing<input maxLength={50} value={form.kode_billing} onChange={(event) => setForm({ ...form, kode_billing: event.target.value })} className="min-h-11 rounded-lg border border-slate-200 px-3 text-base font-normal outline-none focus:border-blue-500" /></label><div className="rounded-lg bg-slate-50 px-3 py-2 text-sm"><p className="text-xs font-semibold text-slate-400">Tanggal Billing</p><p className="mt-1 font-bold text-slate-700">{detail.tanggal_billing || 'Diisi otomatis saat kode billing berubah'}</p></div></div>}<div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" onClick={() => save()} disabled={saving || !detail.editable} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{saving && <RefreshCw className="size-4 animate-spin" />}Simpan</button>{!detail.editable && <span className="text-xs font-semibold text-amber-700">{detail.read_only_message || 'Mode hanya-baca'}</span>}{saved && <span className="text-sm font-semibold text-emerald-700">{saved}</span>}</div>{error && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="size-4" />{error}{error === 'Data berubah, muat ulang' && <button type="button" onClick={reload} className="font-bold underline">Muat ulang</button>}</div>}</div>
                <div><h3 className="text-sm font-black text-slate-800">Riwayat perubahan</h3><div className="mt-3 space-y-2">{detail.history?.length ? detail.history.map((item, index) => <div key={`${item.waktu}-${index}`} className="rounded-lg border border-slate-100 p-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><span className="font-bold text-slate-700">{item.dari || 'Baru'} → {item.ke}</span><span className="text-xs text-slate-400">{item.waktu} · {item.admin || 'Admin'}</span></div><p className="mt-1 text-xs text-slate-500">{item.catatan_singkat}</p></div>) : <p className="text-sm text-slate-400">Belum ada riwayat perubahan.</p>}</div></div>
            </div>
        </section>
    </div>;
}

export default function AdminGoogleFormPanel({ token }) {
    const [config, setConfig] = useState({ tabs: [], templates: {}, show_diagnostics: false });
    const [diagnostics, setDiagnostics] = useState(null);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilters] = useState({ layanan: '', status: '', q: '' });
    const [selected, setSelected] = useState(null);
    const [detail, setDetail] = useState(null);
    const [technicalOpen, setTechnicalOpen] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [lastVisit] = useState(() => { try { return Number(localStorage.getItem('bmkg_gform_last_visit') || 0); } catch { return 0; } });

    const loadConfig = async () => { try { const result = await fetchAdminGoogleFormConfig(token); setConfig(result.data || result); } catch (exception) { setError(exception.message || 'Gagal memuat konfigurasi Google Sheet.'); } };
    const load = async (params = {}) => { setLoading(true); setError(''); try { const result = await fetchAdminGformInbox(token, { ...filters, ...params }); setData(result); } catch (exception) { setError(exception.message || 'Gagal memuat kotak masuk.'); } finally { setLoading(false); } };
    useEffect(() => { loadConfig(); load(); try { localStorage.setItem('bmkg_gform_last_visit', String(Date.now())); } catch { /* localStorage may be disabled */ } }, []);
    useEffect(() => { if (config.show_diagnostics) fetch('/api/admin/gform/diagnostics', { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }).then((response) => response.ok ? response.json() : null).then((result) => setDiagnostics(result?.data || null)).catch(() => setDiagnostics(null)); }, [config.show_diagnostics]);
    const tabs = useMemo(() => SERVICE_ORDER.map((key) => config.tabs?.find((tab) => tab.key === key) || ptspConfig.serviceLinks.find((tab) => tab.key === key)).filter(Boolean), [config.tabs]);
    const counts = data?.summary?.statuses || {};
    const openDetail = async (item) => { setSelected(item); try { setDetail(await fetchAdminGformDetail(token, item.layanan, item.key)); } catch (exception) { setError(exception.message || 'Gagal memuat detail.'); setSelected(null); } };
    const refresh = () => load({ refresh: 1, page: 1 });
    const exportCsv = async () => { try { const blob = await downloadAdminGformExport(token, filters); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'permohonan-gform.csv'; anchor.click(); URL.revokeObjectURL(url); } catch (exception) { setError(exception.message); } };
    const saved = async () => { const refreshed = await fetchAdminGformDetail(token, selected.layanan, selected.key); setDetail(refreshed); await load(); };
    const technicalTabs = diagnostics?.tabs || config.tabs || [];
    return <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">Operasional PTSP</p><h2 className="mt-1 text-3xl font-black tracking-tight">Kotak Masuk Permohonan</h2><p className="mt-2 text-sm text-slate-500">Pantau, verifikasi, dan perbarui permohonan langsung dari Google Sheet.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={refresh} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><RefreshCw className="size-4" />Muat ulang</button><button type="button" onClick={exportCsv} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700"><ArrowDownToLine className="size-4" />Ekspor CSV</button></div></div>
        {error && <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {data?.from_cache && <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800"><Clock3 className="mr-2 inline size-4" />Data dari cache {data.cached_at ? `${data.cached_at} WITA` : ''}. {data.warning}</div>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">{STATUSES.map((status) => <button type="button" key={status} onClick={() => { setFilters({ ...filters, status: filters.status === status ? '' : status }); load({ status: filters.status === status ? '' : status, page: 1 }); }} className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 ${filters.status === status ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200'}`}><p className="text-xs font-bold text-slate-500">{status}</p><p className="mt-2 text-2xl font-black text-slate-900">{counts[status] || 0}</p></button>)}</div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="flex gap-2 overflow-x-auto pb-2">{[{ key: '', label: 'Semua layanan' }, ...tabs.map((tab) => ({ key: tab.key, label: tab.label }))].map((tab) => <button type="button" key={tab.key} onClick={() => { setFilters({ ...filters, layanan: tab.key }); load({ layanan: tab.key, page: 1 }); }} className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-bold ${filters.layanan === tab.key ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>{tab.label}</button>)}</div><div className="mt-3 grid gap-3 md:grid-cols-[1fr_180px_auto]"><label className="relative block"><Search className="absolute left-3 top-3.5 size-4 text-slate-400" /><input value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} onKeyDown={(event) => event.key === 'Enter' && load({ page: 1 })} placeholder="Cari tiket, nama, atau kontak" className="min-h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-base outline-none focus:border-blue-500" /></label><select value={filters.status} onChange={(event) => { setFilters({ ...filters, status: event.target.value }); load({ status: event.target.value, page: 1 }); }} className="min-h-11 rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-blue-500"><option value="">Semua status</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select><span className="flex items-center justify-end text-sm text-slate-500">{data?.meta?.total || 0} permohonan</span></div></div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="overflow-x-auto">{loading ? <SkeletonRows /> : data?.items?.length ? <table className="min-w-[1080px] w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-4">Kode tiket</th><th className="px-5 py-4">Layanan</th><th className="px-5 py-4">Nama</th><th className="px-5 py-4">Masuk</th><th className="px-5 py-4">Kontak</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{data.items.map((item) => { const attention = ['Baru', 'Diverifikasi'].includes(item.status) && (item.age_days || 0) >= 2; const isNew = lastVisit && new Date(item.waktu_masuk).getTime() > lastVisit; return <tr key={`${item.layanan}-${item.key}`} onClick={() => openDetail(item)} className="cursor-pointer hover:bg-blue-50/50"><td className="px-5 py-4 font-black text-blue-700">{item.ticket_code}{isNew ? <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Baru</span> : null}{attention ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">Perlu perhatian</span> : null}</td><td className="px-5 py-4 font-semibold text-slate-700">{item.layanan_label}</td><td className="max-w-[220px] truncate px-5 py-4 text-slate-700">{item.nama || '—'}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(item.waktu_masuk)}<span className="block text-xs text-slate-400">{ageLabel(item.age_days)}</span></td><td className="px-5 py-4 text-slate-600">{item.email || item.whatsapp || '—'}</td><td className="px-5 py-4">{statusBadge(item.status)}</td><td className="px-5 py-4 text-right"><button type="button" onClick={(event) => { event.stopPropagation(); openDetail(item); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white shadow-sm hover:bg-blue-700">Tangani <ChevronRight className="size-4" /></button></td></tr>; })}</tbody></table> : <div className="p-12 text-center"><FileSpreadsheet className="mx-auto size-10 text-slate-300" /><p className="mt-3 font-bold text-slate-700">Belum ada permohonan</p><p className="mt-1 text-sm text-slate-400">Coba muat ulang atau periksa tab layanan di Google Sheet.</p></div>}</div>{data?.meta?.last_page > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm"><button type="button" disabled={data.meta.page <= 1} onClick={() => load({ page: data.meta.page - 1 })} className="min-h-11 rounded-lg border border-slate-200 px-3 font-bold text-slate-600 disabled:opacity-40">Sebelumnya</button><span className="text-slate-500">Halaman {data.meta.page} dari {data.meta.last_page}</span><button type="button" disabled={data.meta.page >= data.meta.last_page} onClick={() => load({ page: data.meta.page + 1 })} className="min-h-11 rounded-lg border border-slate-200 px-3 font-bold text-slate-600 disabled:opacity-40">Berikutnya</button></div>}</div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><button type="button" onClick={() => setSheetOpen(!sheetOpen)} className="flex min-h-14 w-full items-center justify-between px-5 text-left font-bold text-slate-800"><span className="flex items-center gap-2"><FileSpreadsheet className="size-5 text-emerald-600" />Lihat Google Sheet asli</span>{sheetOpen ? <ChevronDown className="size-5" /> : <ChevronRight className="size-5" />}</button>{sheetOpen && <div className="border-t border-slate-100 p-5"><div className="flex flex-wrap gap-2">{tabs.map((tab) => <a key={tab.key} href={safeHttpUrl(tab.sheet_url || tab.sheetUrl) || undefined} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-bold text-blue-700">{tab.label}<ExternalLink className="size-4" /></a>)}</div><div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">Jika pratinjau tidak tersedia, gunakan tombol Google Sheet per layanan di atas.</div></div>}</div>
        {config.show_diagnostics && <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><button type="button" onClick={() => setTechnicalOpen(!technicalOpen)} className="flex min-h-14 w-full items-center justify-between px-5 text-left font-bold text-slate-800"><span className="flex items-center gap-2"><AlertCircle className="size-5 text-slate-500" />Info teknis</span>{technicalOpen ? <ChevronDown className="size-5" /> : <ChevronRight className="size-5" />}</button>{technicalOpen && <div className="space-y-5 border-t border-slate-100 p-5 text-sm"><p className="text-slate-600">Scope tulis: <code>{diagnostics?.write_scope || 'https://www.googleapis.com/auth/spreadsheets'}</code>. Tab log: <strong>{diagnostics?.log_exists ? 'tersedia' : 'tidak ditemukan'}</strong>.</p><div className="overflow-x-auto"><table className="min-w-[720px] w-full text-left"><thead><tr className="border-b text-xs uppercase text-slate-400"><th className="px-3 py-2">Layanan</th><th className="px-3 py-2">Link Sheet</th><th className="px-3 py-2">Kolom hilang</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{technicalTabs.map((tab) => <tr key={tab.key} className="border-b border-slate-100"><td className="px-3 py-3 font-semibold">{tab.label}</td><td className="px-3 py-3">{maskPtspLink(tab.sheet_url || tab.sheetUrl)}</td><td className="px-3 py-3">{tab.missing_columns?.length ? tab.missing_columns.join(', ') : '—'}</td><td className="px-3 py-3">{tab.editable === false || tab.status === 'gid_not_found' ? <span className="text-amber-700">Hanya-baca</span> : <span className="text-emerald-700">Siap</span>}</td></tr>)}</tbody></table></div></div>}</div>}
        {detail && <DetailDrawer token={token} detail={detail} config={config} onClose={() => { setDetail(null); setSelected(null); }} onSaved={saved} />}
    </section>;
}
