import React, { useEffect, useState } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { fetchAdminPtsp, updateAdminPtspStatus } from '../../services/api';
import { AdminListSkeleton } from '../layout/LoadingSkeleton';

const statusLabels = { menunggu: 'Menunggu', diproses: 'Diproses', selesai: 'Selesai' };

function formatDate(value) {
    if (!value) return 'Tanggal tidak tersedia';

    return new Date(value).toLocaleString('id-ID');
}

export default function AdminPtspPanel({ token }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = async () => {
        setLoading(true);
        setError('');

        try {
            const result = await fetchAdminPtsp(token);
            setItems(result.data || []);
        } catch (exception) {
            setError(exception.message || 'Gagal memuat data permohonan PTSP');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, [token]);

    const updateStatus = async (id, status) => {
        try {
            await updateAdminPtspStatus(token, id, status);
            setItems((current) => current.map((item) => item.id === id ? { ...item, status_permohonan: status } : item));
        } catch (exception) {
            setError(exception.message || 'Gagal memperbarui status permohonan');
        }
    };

    return <section className="admin-card">
        <div className="mb-6 flex items-start justify-between gap-4">
            <div><p className="admin-eyebrow">Arsip layanan</p><h2 className="admin-title">Permohonan PTSP (arsip)</h2><p className="admin-muted mt-1">Kelola permohonan data yang masuk melalui formulir internal.</p></div>
            <button type="button" onClick={load} disabled={loading} className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50" title="Muat ulang" aria-label="Muat ulang"><RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
        {error && <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {loading && <AdminListSkeleton rows={4} />}
        {!loading && !error && items.length === 0 && <div className="admin-empty">Belum ada data</div>}
        {!loading && items.length > 0 && <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">{item.kategori_pemohon || 'Pemohon'}</span><span className="text-xs text-slate-400">{formatDate(item.created_at)}</span></div><h3 className="mt-2 text-sm font-bold text-slate-900">{item.nama_lengkap || 'Nama tidak tersedia'}</h3><p className="text-xs text-slate-400">{item.email_whatsapp || item.email || item.nomor_telepon || 'Kontak tidak tersedia'}</p></div><select value={item.status_permohonan || 'menunggu'} onChange={(event) => updateStatus(item.id, event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 outline-none focus:border-blue-500">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{item.keperluan_data || item.jenis_data || 'Detail permohonan tidak tersedia.'}</p>
        </article>)}</div>}
        <div className="mt-5 flex items-center gap-2 text-xs text-slate-400"><ClipboardList className="size-4" /> Data berasal dari endpoint admin PTSP.</div>
    </section>;
}
