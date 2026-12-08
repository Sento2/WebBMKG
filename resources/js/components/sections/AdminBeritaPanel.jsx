import React, { useEffect, useState } from 'react';
import { FileText, ImagePlus, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import RichTextEditor from '../admin/RichTextEditor';
import { deleteAdminBerita, fetchAdminBerita, saveAdminBerita } from '../../services/api';
import { getPeraturanSubCategoryLabel, PERATURAN_SUB_CATEGORIES, PUBLICATION_CATEGORIES } from '../../config/publikasi';
import { AdminListSkeleton } from '../layout/LoadingSkeleton';

const emptyForm = { judul: '', kategori: 'berita', sub_kategori: '', ringkasan: '', isi: '', status: 'draft', gambar_sampul_url: '' };
const statusLabels = { draft: 'Draft', published: 'Terbit' };

export default function AdminBeritaPanel({ token }) {
    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1 });
    const [form, setForm] = useState(emptyForm);
    const [file, setFile] = useState(null);
    const [removeCover, setRemoveCover] = useState(false);
    const [editing, setEditing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState(null);
    const [filters, setFilters] = useState({ q: '', kategori: '', sub_kategori: '', status: '' });
    const [page, setPage] = useState(1);

    const load = async () => {
        setLoading(true);
        setError('');
        try {
            const queryParams = {
                q: filters.q,
                kategori: filters.kategori,
                status: filters.status,
                page,
                per_page: 10,
            };
            if (filters.kategori === 'peraturan' && filters.sub_kategori) {
                queryParams.sub_kategori = filters.sub_kategori;
            }
            const result = await fetchAdminBerita(token, queryParams);
            setItems(result.data || []);
            setMeta(result.meta || { current_page: page, last_page: 1 });
        } catch (exception) {
            setError(exception.message || 'Gagal memuat publikasi');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, [token, page, filters.q, filters.kategori, filters.sub_kategori, filters.status]);
    useEffect(() => {
        if (file) {
            const url = URL.createObjectURL(file);
            setForm((current) => ({ ...current, gambar_sampul_url: url }));
            return () => URL.revokeObjectURL(url);
        }
    }, [file]);

    const changeFilter = (key, value) => {
        setPage(1);
        setFilters((current) => {
            const next = { ...current, [key]: value };
            if (key === 'kategori' && value !== 'peraturan') {
                next.sub_kategori = '';
            }
            return next;
        });
    };

    const resetForm = () => {
        setEditing(null);
        setForm(emptyForm);
        setFile(null);
        setRemoveCover(false);
    };

    const edit = (item) => {
        setEditing(item.id);
        setForm({
            judul: item.judul || '',
            kategori: item.kategori || 'berita',
            sub_kategori: item.kategori === 'peraturan' ? (item.sub_kategori || '') : '',
            ringkasan: item.ringkasan || '',
            isi: item.isi || item.konten || '',
            status: item.status?.value || item.status || 'draft',
            gambar_sampul_url: item.gambar_sampul_url || item.thumbnail_url || '',
        });
        setFile(null);
        setRemoveCover(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCategoryChange = (nextCategory) => {
        setForm((current) => ({
            ...current,
            kategori: nextCategory,
            sub_kategori: nextCategory === 'peraturan' ? current.sub_kategori : '',
        }));
    };

    const chooseCover = (event) => { setFile(event.target.files?.[0] || null); setRemoveCover(false); };
    const clearCover = () => { setFile(null); setForm((current) => ({ ...current, gambar_sampul_url: '' })); setRemoveCover(Boolean(editing)); };

    const save = async (status) => {
        if (form.kategori === 'peraturan' && !form.sub_kategori) {
            setNotice({ type: 'error', text: 'Sub kategori peraturan wajib dipilih.' });
            return;
        }
        if (!form.isi.replace(/<[^>]+>/g, '').trim()) {
            setNotice({ type: 'error', text: 'Isi artikel wajib diisi.' });
            return;
        }
        setSaving(true);
        setError('');
        setNotice(null);
        const data = new FormData();
        data.append('judul', form.judul);
        data.append('kategori', form.kategori);
        data.append('sub_kategori', form.kategori === 'peraturan' ? form.sub_kategori : '');
        data.append('ringkasan', form.ringkasan);
        data.append('isi', form.isi);
        data.append('status', status);
        data.append('penulis', 'Admin BMKG');
        if (file) data.append('gambar_sampul', file);
        if (removeCover) data.append('hapus_gambar_sampul', '1');
        try {
            await saveAdminBerita(token, data, editing);
            setNotice({ type: 'success', text: editing ? 'Publikasi berhasil diperbarui.' : 'Publikasi berhasil disimpan.' });
            resetForm();
            await load();
        } catch (exception) {
            setNotice({ type: 'error', text: exception.message || 'Publikasi gagal disimpan.' });
        } finally {
            setSaving(false);
        }
    };

    const remove = async (id) => {
        if (!window.confirm('Hapus publikasi ini? File gambar sampul juga akan dihapus.')) return;
        setNotice(null);
        try {
            await deleteAdminBerita(token, id);
            setNotice({ type: 'success', text: 'Publikasi berhasil dihapus.' });
            await load();
        } catch (exception) {
            setNotice({ type: 'error', text: exception.message || 'Publikasi gagal dihapus.' });
        }
    };

    return (
        <div className="space-y-6">
            {notice && (
                <div className={`rounded-xl border p-4 text-sm ${notice.type === 'success' ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-red-100 bg-red-50 text-red-700'}`}>
                    {notice.text}
                </div>
            )}

            <form onSubmit={(event) => { event.preventDefault(); save(form.status); }} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-start justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Manajemen konten</p>
                        <h2 className="mt-1 text-xl font-black">{editing ? 'Edit publikasi' : 'Publikasi baru'}</h2>
                    </div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <FileText className="size-5" />
                    </div>
                </div>

                <label className="text-xs font-bold text-slate-500">Judul artikel</label>
                <input
                    required
                    value={form.judul}
                    onChange={(event) => setForm({ ...form, judul: event.target.value })}
                    placeholder="Tulis judul publikasi"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />

                <div className={`mt-4 grid gap-3 ${form.kategori === 'peraturan' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                    <div>
                        <label className="text-xs font-bold text-slate-500">Kategori</label>
                        <select
                            value={form.kategori}
                            onChange={(event) => handleCategoryChange(event.target.value)}
                            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none"
                        >
                            {PUBLICATION_CATEGORIES.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </div>

                    {form.kategori === 'peraturan' && (
                        <div>
                            <label className="text-xs font-bold text-slate-500">Sub Kategori Peraturan</label>
                            <select
                                required
                                value={form.sub_kategori}
                                onChange={(event) => setForm({ ...form, sub_kategori: event.target.value })}
                                className="mt-2 w-full rounded-xl border border-blue-200 bg-blue-50/40 p-3 text-sm outline-none focus:border-blue-500 focus:bg-white"
                            >
                                <option value="">Pilih sub kategori...</option>
                                {PERATURAN_SUB_CATEGORIES.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label className="text-xs font-bold text-slate-500">Ringkasan</label>
                        <input
                            value={form.ringkasan}
                            onChange={(event) => setForm({ ...form, ringkasan: event.target.value })}
                            placeholder="Otomatis dari isi jika kosong"
                            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none"
                        />
                    </div>
                </div>

                <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-3">
                    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-500 transition hover:text-blue-600">
                        <ImagePlus className="size-5 text-blue-500" />
                        <span className="flex-1 truncate">{file ? file.name : 'Pilih gambar sampul (JPG, PNG, WEBP, maksimal 2 MB)'}</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseCover} className="hidden" />
                    </label>
                    {form.gambar_sampul_url && (
                        <div className="relative mt-3 overflow-hidden rounded-xl bg-slate-100">
                            <img src={form.gambar_sampul_url} alt="Pratinjau gambar sampul" className="max-h-72 w-full object-contain" />
                            <button
                                type="button"
                                onClick={clearCover}
                                className="absolute right-3 top-3 rounded-lg bg-white/90 px-3 py-2 text-xs font-bold text-red-600 shadow-sm transition hover:bg-red-50"
                            >
                                Hapus gambar
                            </button>
                        </div>
                    )}
                    {file && !form.gambar_sampul_url && <p className="mt-2 text-xs text-emerald-600">Pratinjau gambar siap setelah dipilih.</p>}
                </div>

                <label className="mt-4 block text-xs font-bold text-slate-500">Isi artikel</label>
                <div className="mt-2"><RichTextEditor value={form.isi} onChange={(isi) => setForm({ ...form, isi })} token={token} /></div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => save('draft')}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <Save className="size-4" />
                        Simpan Draft
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => save('published')}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Plus className="size-4" />
                        {saving ? 'Menyimpan...' : 'Terbitkan'}
                    </button>
                    {editing && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="flex items-center gap-1 rounded-xl px-3 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100"
                        >
                            <X className="size-4" />
                            Batal
                        </button>
                    )}
                </div>
            </form>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Konten tersimpan</p>
                        <h2 className="mt-1 text-xl font-black">Daftar publikasi</h2>
                    </div>
                    <button
                        type="button"
                        onClick={resetForm}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                    >
                        <Plus className="size-4" />
                        Publikasi Baru
                    </button>
                </div>

                <div className={`mb-5 grid gap-3 ${filters.kategori === 'peraturan' ? 'md:grid-cols-[1fr_170px_180px_150px]' : 'md:grid-cols-[1fr_180px_160px]'}`}>
                    <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400">
                        <Search className="size-4" />
                        <input
                            value={filters.q}
                            onChange={(event) => changeFilter('q', event.target.value)}
                            placeholder="Cari publikasi..."
                            className="w-full bg-transparent outline-none"
                        />
                    </label>
                    <select
                        value={filters.kategori}
                        onChange={(event) => changeFilter('kategori', event.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                        <option value="">Semua kategori</option>
                        {PUBLICATION_CATEGORIES.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                    {filters.kategori === 'peraturan' && (
                        <select
                            value={filters.sub_kategori}
                            onChange={(event) => changeFilter('sub_kategori', event.target.value)}
                            className="rounded-xl border border-blue-200 bg-blue-50/40 px-3 py-2 text-sm"
                        >
                            <option value="">Semua sub kategori</option>
                            {PERATURAN_SUB_CATEGORIES.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    )}
                    <select
                        value={filters.status}
                        onChange={(event) => changeFilter('status', event.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                        <option value="">Semua status</option>
                        <option value="draft">Draft</option>
                        <option value="terbit">Terbit</option>
                    </select>
                </div>

                {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
                {loading && <AdminListSkeleton rows={4} />}
                {!loading && !error && items.length === 0 && <div className="admin-empty">Belum ada data</div>}
                {!loading && !error && items.length > 0 && (
                    <div className="space-y-3">
                        {items.map((item) => {
                            const subLabel = getPeraturanSubCategoryLabel(item);

                            return (
                                <div key={item.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/30 sm:flex-row sm:items-center">
                                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                        {item.thumbnail_url ? (
                                            <img src={item.thumbnail_url} alt={item.judul} className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-[10px] text-slate-400">Tanpa gambar</div>
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-slate-800">{item.judul}</p>
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                                            <span className="capitalize">{item.kategori || 'berita'}</span>
                                            {subLabel && (
                                                <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                                                    {subLabel}
                                                </span>
                                            )}
                                            <span className={`rounded-full px-2 py-1 font-bold ${String(item.status?.value || item.status) === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                                {statusLabels[item.status?.value || item.status] || item.status}
                                            </span>
                                            <span>{item.penulis || 'Admin BMKG'}</span>
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 gap-1">
                                        <button
                                            type="button"
                                            onClick={() => edit(item)}
                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-100 hover:text-blue-700"
                                            aria-label="Ubah publikasi"
                                        >
                                            <Pencil className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => remove(item.id)}
                                            className="rounded-lg p-2 text-slate-400 hover:bg-red-100 hover:text-red-600"
                                            aria-label="Hapus publikasi"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {!loading && meta.last_page > 1 && (
                    <div className="mt-5 flex items-center justify-between text-sm">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage((current) => current - 1)}
                            className="rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-600 disabled:opacity-40"
                        >
                            Sebelumnya
                        </button>
                        <span className="text-slate-500">Halaman {meta.current_page} dari {meta.last_page}</span>
                        <button
                            type="button"
                            disabled={page >= meta.last_page}
                            onClick={() => setPage((current) => current + 1)}
                            className="rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-600 disabled:opacity-40"
                        >
                            Berikutnya
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}
