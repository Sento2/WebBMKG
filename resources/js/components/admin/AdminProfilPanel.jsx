import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, ExternalLink, FileText, Globe2, LoaderCircle, MapPin, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { FALLBACK_PROFIL, fetchAdminProfil, updateAdminProfil } from '../../services/api';

const fieldClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100';

function emptyProfile() {
    return {
        ...FALLBACK_PROFIL,
        sosial_media: { ...(FALLBACK_PROFIL.sosial_media || {}) },
        eskm_url: FALLBACK_PROFIL.eskm_url || 'https://eskm.bmkg.go.id/survey/437231/0/2/2026-12/2026/0',
        eskm_periode: FALLBACK_PROFIL.eskm_periode || 'Semester II 2026',
        sejarah_singkat: '',
        foto_kantor: '',
        struktur_organisasi: '',
        fax: '',
    };
}

function Field({ label, value, onChange, required = false, type = 'text', placeholder = '', className = '' }) {
    return <label className={`grid gap-2 text-sm font-bold text-slate-700 ${className}`}>
        <span>{label}{required && ' *'}</span>
        <input type={type} required={required} value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={fieldClass} />
    </label>;
}

function TextAreaField({ label, value, onChange, required = false, rows = 5, className = '', hint = '' }) {
    return <label className={`grid gap-2 text-sm font-bold text-slate-700 ${className}`}>
        <span>{label}{required && ' *'}</span>
        <textarea required={required} rows={rows} value={value || ''} onChange={(event) => onChange(event.target.value)} className={`${fieldClass} resize-y leading-6`} />
        {hint && <small className="font-normal leading-5 text-slate-500">{hint}</small>}
    </label>;
}

function PanelHeader({ icon: Icon, title, description }) {
    return <div className="mb-5 flex items-start gap-3 border-b border-slate-200 pb-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Icon className="size-5" /></span>
        <div><h3 className="font-black text-slate-950">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>
    </div>;
}

export default function AdminProfilPanel({ token }) {
    const [form, setForm] = useState(emptyProfile);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const load = () => {
        setLoading(true);
        setError('');
        fetchAdminProfil(token)
            .then((profile) => setForm({ ...emptyProfile(), ...profile, sosial_media: { ...emptyProfile().sosial_media, ...(profile.sosial_media || {}) } }))
            .catch((exception) => setError(exception.message || 'Profil stasiun gagal dimuat.'))
            .finally(() => setLoading(false));
    };

    useEffect(load, [token]);

    const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value }));
    const updateSocial = (key, value) => setForm((current) => ({ ...current, sosial_media: { ...(current.sosial_media || {}), [key]: value } }));

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setMessage('');

        try {
            await updateAdminProfil(token, form);
            setMessage('Profil stasiun berhasil diperbarui dan akan tampil di website.');
        } catch (exception) {
            setError(exception.message || 'Profil stasiun gagal disimpan.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="flex min-h-64 items-center justify-center rounded-3xl border border-slate-200/80 bg-white shadow-sm"><LoaderCircle className="size-7 animate-spin text-blue-600" /><span className="ml-3 text-sm font-semibold text-slate-500">Memuat profil stasiun...</span></div>;
    }

    return <section className="space-y-6">
        <div className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-[#123b88] via-[#1658bd] to-[#1685c5] p-6 text-white shadow-xl shadow-blue-900/10 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div><p className="text-xs font-bold uppercase tracking-wider text-blue-100">Konten website</p><h2 className="mt-2 text-3xl font-black">Profil Stasiun</h2><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">Kelola identitas, informasi kontak, visi-misi, serta informasi operasional yang tampil pada halaman profil publik.</p></div>
            <a href="/profil" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/25"><ExternalLink className="size-4" />Lihat di website</a>
        </div>

        {error && <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700"><span className="flex-1">{error}</span><button type="button" onClick={load} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"><RefreshCw className="size-3.5" />Muat ulang</button></div>}
        {message && <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"><CheckCircle2 className="size-5 shrink-0" />{message}</div>}

        <form onSubmit={save} className="space-y-6">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <PanelHeader icon={ShieldCheck} title="Identitas stasiun" description="Informasi utama yang ditampilkan pada bagian pembuka profil." />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nama stasiun" value={form.nama_stasiun} onChange={(value) => updateField('nama_stasiun', value)} required className="sm:col-span-2" />
                    <Field label="Nama lengkap" value={form.nama_lengkap} onChange={(value) => updateField('nama_lengkap', value)} />
                    <Field label="Kelas stasiun" value={form.kelas} onChange={(value) => updateField('kelas', value)} />
                    <Field label="Kode WMO" value={form.kode_wmo} onChange={(value) => updateField('kode_wmo', value)} />
                    <Field label="Jam operasional" value={form.jam_operasional} onChange={(value) => updateField('jam_operasional', value)} />
                </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <PanelHeader icon={MapPin} title="Alamat dan kontak" description="Data kontak publik dan koordinat lokasi stasiun." />
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextAreaField label="Alamat" value={form.alamat} onChange={(value) => updateField('alamat', value)} required rows={4} className="sm:col-span-2" />
                    <Field label="Telepon" value={form.telepon} onChange={(value) => updateField('telepon', value)} />
                    <Field label="Fax" value={form.fax} onChange={(value) => updateField('fax', value)} />
                    <Field label="Email" type="email" value={form.email} onChange={(value) => updateField('email', value)} />
                    <Field label="Website" type="url" value={form.website} onChange={(value) => updateField('website', value)} placeholder="https://" />
                    <Field label="Latitude" type="number" value={form.latitude} onChange={(value) => updateField('latitude', value)} />
                    <Field label="Longitude" type="number" value={form.longitude} onChange={(value) => updateField('longitude', value)} />
                </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <PanelHeader icon={FileText} title="Narasi profil" description="Konten visi, misi, tugas pokok, fungsi, dan sejarah singkat stasiun." />
                <div className="grid gap-4">
                    <TextAreaField label="Visi" value={form.visi} onChange={(value) => updateField('visi', value)} required rows={4} />
                    <TextAreaField label="Misi" value={form.misi} onChange={(value) => updateField('misi', value)} required rows={7} hint="Gunakan baris baru untuk memisahkan setiap misi." />
                    <TextAreaField label="Tugas pokok" value={form.tugas_pokok} onChange={(value) => updateField('tugas_pokok', value)} required rows={5} />
                    <TextAreaField label="Fungsi stasiun" value={form.fungsi} onChange={(value) => updateField('fungsi', value)} required rows={7} hint="Gunakan baris baru untuk memisahkan setiap fungsi." />
                    <TextAreaField label="Sejarah singkat" value={form.sejarah_singkat} onChange={(value) => updateField('sejarah_singkat', value)} rows={5} />
                </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <PanelHeader
                    icon={ClipboardCheck}
                    title="Survei Kepuasan Masyarakat (e-SKM BMKG)"
                    description="Tautan survei resmi dari BMKG Pusat yang diperbarui setiap 6 bulan. Perubahan di sini otomatis memperbarui tombol e-SKM di menu Layanan dan halaman PTSP."
                />
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field
                        label="Link Survei e-SKM BMKG"
                        type="url"
                        value={form.eskm_url}
                        onChange={(value) => updateField('eskm_url', value)}
                        placeholder="https://eskm.bmkg.go.id/survey/..."
                        className="sm:col-span-2"
                    />
                    <Field
                        label="Label Periode (Opsional)"
                        value={form.eskm_periode}
                        onChange={(value) => updateField('eskm_periode', value)}
                        placeholder="Contoh: Semester II 2026"
                    />
                </div>
                {form.eskm_url && (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-2.5 text-xs">
                        <span className="truncate text-emerald-800">Link aktif: <strong>{form.eskm_url}</strong></span>
                        <a
                            href={form.eskm_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 font-bold text-emerald-700 hover:underline"
                        >
                            Uji link <ExternalLink className="size-3.5" />
                        </a>
                    </div>
                )}
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <PanelHeader icon={Globe2} title="Media sosial" description="Tautan media sosial resmi yang dapat dikelola dari profil stasiun." />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Instagram" type="url" value={form.sosial_media?.instagram} onChange={(value) => updateSocial('instagram', value)} placeholder="https://www.instagram.com/..." />
                    <Field label="TikTok" type="url" value={form.sosial_media?.tiktok} onChange={(value) => updateSocial('tiktok', value)} placeholder="https://www.tiktok.com/@..." />
                </div>
            </div>

            <div className="sticky bottom-4 flex flex-col gap-3 rounded-2xl border border-blue-100 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-slate-500">Perubahan akan tersimpan pada profil publik setelah berhasil disimpan.</p>
                <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"><Save className="size-4" />{saving ? 'Menyimpan...' : 'Simpan profil stasiun'}</button>
            </div>
        </form>
    </section>;
}
