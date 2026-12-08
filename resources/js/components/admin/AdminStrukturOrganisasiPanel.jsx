import React, { useState } from 'react';
import { Eye, ImagePlus, Network, Pencil, Plus, Trash2, X } from 'lucide-react';
import { deleteAdminStrukturOrganisasi, fetchAdminStrukturOrganisasi, saveAdminStrukturOrganisasi } from '../../services/api';

const emptyForm = {
    nama: '',
    jabatan: '',
    unit: '',
    peran: 'anggota',
    kategori: 'jabatan_fungsional',
    parent_id: '',
    tampil: true,
    hapus_foto: false,
    photo: null,
    photoPreview: null,
};

function descendants(node, result = []) {
    (node.children || []).forEach((child) => {
        result.push(child.id);
        descendants(child, result);
    });

    return result;
}

function AdminRow({ node, level, onEdit, onAdd, onDelete }) {
    const hasChildren = (node.children || []).length > 0;

    return <li>
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center" style={{ marginLeft: `${Math.min(level, 5) * 1.25}rem` }}>
            {node.foto_url ? <img src={node.foto_url} alt={`Foto ${node.nama}`} width="48" height="48" className="size-12 shrink-0 rounded-xl object-cover" /> : <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-black text-blue-700">{String(node.nama).split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>}
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-black text-slate-900">{node.nama}</h3>
                    {node.peran === 'ketua_tim' && <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">Ketua Tim</span>}
                    {node.kategori === 'kelompok_ppnpn' && <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">Kelompok PPNPN</span>}
                    {!node.tampil && <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">Disembunyikan</span>}
                </div>
                <p className="text-sm font-semibold text-blue-700">{node.jabatan}</p>
                {node.unit && <p className="text-xs text-slate-500">{node.unit}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => onEdit(node)} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"><Pencil className="size-3.5" />Ubah</button>
                <button type="button" onClick={() => onAdd(node)} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"><Plus className="size-3.5" />Bawahan</button>
                <button type="button" onClick={() => onDelete(node)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"><Trash2 className="size-3.5" />Hapus</button>
            </div>
        </div>
        {hasChildren && <ul className="mt-3 space-y-3">{node.children.map((child) => <AdminRow key={child.id} node={child} level={level + 1} onEdit={onEdit} onAdd={onAdd} onDelete={onDelete} />)}</ul>}
    </li>;
}

function FormDialog({ form, editing, saving, error, onChange, onFile, onClose, onSave, onRemovePhoto }) {
    const changeCategory = (event) => {
        const category = event.target.value;
        onChange('kategori', category);
        if (category !== 'jabatan_fungsional') {
            onChange('peran', 'anggota');
        }
    };

    return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="struktur-form-title">
        <form onSubmit={onSave} className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7">
            <div className="flex items-start justify-between">
                <div><p className="text-xs font-bold uppercase tracking-wider text-blue-600">{editing ? 'Ubah simpul' : 'Simpul baru'}</p><h2 id="struktur-form-title" className="mt-1 text-2xl font-black text-slate-950">{editing ? 'Ubah Struktur Organisasi' : 'Tambah Struktur Organisasi'}</h2></div>
                <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100" aria-label="Tutup"><X className="size-5" /></button>
            </div>
            {error && <p className="mt-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-bold text-slate-700"><span>Nama *</span><input required maxLength="120" value={form.nama} onChange={(event) => onChange('nama', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" /></label>
                <label className="grid gap-2 text-sm font-bold text-slate-700"><span>Jabatan *</span><input required maxLength="160" value={form.jabatan} onChange={(event) => onChange('jabatan', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" /></label>
                <label className="grid gap-2 text-sm font-bold text-slate-700"><span>Unit</span><input maxLength="160" value={form.unit} onChange={(event) => onChange('unit', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" /></label>
                <label className="grid gap-2 text-sm font-bold text-slate-700"><span>Kategori jabatan *</span><select required value={form.kategori} onChange={changeCategory} className="rounded-xl border border-slate-300 bg-white px-3 py-3 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"><option value="kepala_stasiun">Kepala Stasiun</option><option value="kepala_tata_usaha">Jabatan Struktural</option><option value="jabatan_fungsional">Jabatan Fungsional</option><option value="kelompok_ppnpn">Kelompok PPNPN</option></select></label>
                {form.kategori === 'jabatan_fungsional' && <label className="grid gap-2 text-sm font-bold text-slate-700"><span>Peran fungsional</span><select value={form.peran} onChange={(event) => onChange('peran', event.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-3 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"><option value="anggota">Anggota</option><option value="ketua_tim">Ketua Tim</option></select><small className="font-normal text-slate-500">Pilih Ketua Tim hanya untuk pimpinan tim fungsional.</small></label>}
                <label className="flex items-center gap-3 self-end rounded-xl border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700"><input type="checkbox" checked={form.tampil} onChange={(event) => onChange('tampil', event.target.checked)} className="size-5 accent-blue-600" />Tampilkan di website</label>
            </div>
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-4"><label className="flex cursor-pointer items-center gap-3 text-sm font-bold text-slate-600"><ImagePlus className="size-5 text-blue-600" /><span className="flex-1">{form.photo ? form.photo.name : 'Unggah foto (JPG, PNG, WEBP, maksimal 2 MB)'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="hidden" /></label>{form.photoPreview && <div className="relative mt-4 inline-block"><img src={form.photoPreview} alt="Pratinjau foto" width="160" height="160" className="size-40 rounded-2xl object-cover" /><button type="button" onClick={onRemovePhoto} className="absolute right-2 top-2 rounded-lg bg-white px-2 py-1 text-xs font-bold text-red-700 shadow">Hapus foto</button></div>}{editing && !form.photo && form.photoPreview === null && <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-500"><input type="checkbox" checked={form.hapus_foto} onChange={(event) => onChange('hapus_foto', event.target.checked)} className="accent-red-600" />Hapus foto yang tersimpan</label>}</div>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Batal</button><button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 hover:bg-blue-700 disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
        </form>
    </div>;
}

function DeleteDialog({ node, options, value, loading, onChange, onClose, onConfirm }) {
    const hasChildren = (node.children || []).length > 0;

    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-5" role="dialog" aria-modal="true" aria-labelledby="struktur-delete-title"><div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"><h2 id="struktur-delete-title" className="text-xl font-black text-slate-950">Hapus {node.nama}?</h2><p className="mt-2 text-sm leading-6 text-slate-600">{hasChildren ? 'Simpul ini masih memiliki bawahan. Pilih atasan baru untuk memindahkan mereka sebelum menghapus.' : 'Data dan foto yang tersimpan akan dihapus.'}</p>{hasChildren && <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"><option value="">Pilih atasan pengganti</option>{options.map((option) => <option key={option.id} value={option.id}>{option.nama} - {option.jabatan}</option>)}</select>}<div className="mt-6 flex justify-end gap-3"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600">Batal</button><button type="button" disabled={loading || (hasChildren && !value)} onClick={onConfirm} className="rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{loading ? 'Menghapus...' : 'Hapus'}</button></div></div></div>;
}

export default function AdminStrukturOrganisasiPanel({ token }) {
    const [data, setData] = useState({ items: [], tree: [], warnings: [] });
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [form, setForm] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteParent, setDeleteParent] = useState('');
    const [saving, setSaving] = useState(false);

    const load = () => { setLoading(true); fetchAdminStrukturOrganisasi(token).then((result) => setData(result.data || { items: [], tree: [], warnings: [] })).catch((exception) => setError(exception.message)).finally(() => setLoading(false)); };
    React.useEffect(load, [token]);
    const items = data.items || [];
    const openForm = (node = null) => setForm({ ...emptyForm, editing: node, nama: node?.nama || '', jabatan: node?.jabatan || '', unit: node?.unit || '', peran: node?.peran || 'anggota', kategori: node?.kategori || 'jabatan_fungsional', tampil: node?.tampil ?? true, photoPreview: node?.foto_url || null });
    const closeForm = () => setForm(null);
    const changeForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));
    const choosePhoto = (event) => { const file = event.target.files?.[0]; if (!file) return; setForm((current) => ({ ...current, photo: file, photoPreview: URL.createObjectURL(file), hapus_foto: false })); };
    const removePhoto = () => setForm((current) => ({ ...current, photo: null, photoPreview: null, hapus_foto: Boolean(current.editing) }));
    const save = async (event) => { event.preventDefault(); setSaving(true); setError(''); const payload = new FormData(); ['nama', 'jabatan', 'unit', 'peran', 'kategori'].forEach((key) => payload.append(key, form[key] ?? '')); payload.append('tampil', form.tampil ? '1' : '0'); if (form.hapus_foto) payload.append('hapus_foto', '1'); if (form.photo) payload.append('foto', form.photo); try { const result = await saveAdminStrukturOrganisasi(token, payload, form.editing?.id || null); setMessage(result.message || 'Perubahan berhasil disimpan.'); closeForm(); load(); } catch (exception) { setError(exception.message); } finally { setSaving(false); } };
    const remove = async () => { setSaving(true); setError(''); try { const result = await deleteAdminStrukturOrganisasi(token, deleteTarget.id, deleteParent || null); setMessage(result.message || 'Simpul berhasil dihapus.'); setDeleteTarget(null); load(); } catch (exception) { setError(exception.message); } finally { setSaving(false); } };
    const deleteOptions = deleteTarget ? items.filter((item) => item.id !== deleteTarget.id && !descendants(deleteTarget).includes(item.id)) : [];

    return <section className="space-y-6"><div className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-[#123b88] via-[#1658bd] to-[#1685c5] p-6 text-white shadow-xl shadow-blue-900/10 sm:flex-row sm:items-center sm:justify-between sm:p-8"><div><p className="text-xs font-bold uppercase tracking-wider text-blue-100">Profil Stasiun</p><h2 className="mt-2 text-3xl font-black">Struktur Organisasi</h2><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">Kelola kategori jabatan dan tandai pimpinan tim fungsional.</p></div><div className="flex flex-wrap gap-3"><button type="button" onClick={() => window.open('/profil/struktur-organisasi', '_blank', 'noopener,noreferrer')} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white hover:bg-white/25"><Eye className="size-4" />Lihat di website</button><button type="button" onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"><Plus className="size-4" />Tambah simpul</button></div></div>{message && <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">{message}</div>}{error && <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div>}{data.warnings?.map((warning) => <div key={warning} className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm font-semibold text-amber-800">{warning}</div>)}<div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 flex items-center gap-3"><Network className="size-5 text-blue-600" /><div><h3 className="font-black text-slate-950">Struktur jabatan</h3><p className="text-xs text-slate-500">Struktur ditampilkan berdasarkan kategori jabatan.</p></div></div>{loading ? <div className="grid gap-3"><div className="h-20 animate-pulse rounded-2xl bg-slate-100" /><div className="h-20 animate-pulse rounded-2xl bg-slate-100" /></div> : data.tree.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center text-sm text-slate-500">Belum ada data. Tambahkan simpul pertama.</p> : <ul className="space-y-3">{data.tree.map((node) => <AdminRow key={node.id} node={node} level={0} onEdit={openForm} onAdd={() => openForm()} onDelete={(nodeToDelete) => { setDeleteTarget(nodeToDelete); setDeleteParent(''); }} />)}</ul>}</div>{form && <FormDialog form={form} editing={form.editing} saving={saving} error={error} onChange={changeForm} onFile={choosePhoto} onClose={closeForm} onSave={save} onRemovePhoto={removePhoto} />}{deleteTarget && <DeleteDialog node={deleteTarget} options={deleteOptions} value={deleteParent} loading={saving} onChange={setDeleteParent} onClose={() => setDeleteTarget(null)} onConfirm={remove} />}</section>;
}
