import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, KeyRound, Pencil, Plus, ShieldCheck, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { createAdminUser, fetchAdminUsers, resetAdminUserPassword, updateAdminUser } from '../../services/api';

const ROLE_OPTIONS = [
    {
        value: 'super_admin',
        label: 'Admin',
        description: 'Akses penuh semua fitur + Manajemen Akun',
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
        value: 'operasional',
        label: 'Operator Operasional',
        description: 'Publikasi, Profil Stasiun, Struktur Organisasi',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
        value: 'layanan',
        label: 'Operator Layanan',
        description: 'Kotak Masuk Permohonan, Kritik & Masukan',
        badge: 'bg-violet-50 text-violet-700 border-violet-200',
    },
];

const roleMap = Object.fromEntries(ROLE_OPTIONS.map((item) => [item.value, item]));

const emptyForm = {
    name: '',
    email: '',
    role: 'operasional',
    position: '',
    phone: '',
    password: '',
};

export default function AdminUsersPanel({ token, currentUser }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState(null);
    const [tempCredential, setTempCredential] = useState(null);
    const [copied, setCopied] = useState(false);

    const [formOpen, setFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [submitting, setSubmitting] = useState(false);
    const [busyUserId, setBusyUserId] = useState(null);

    const loadUsers = async () => {
        setLoading(true);
        setError('');
        try {
            const result = await fetchAdminUsers(token);
            setUsers(result.data || []);
        } catch (err) {
            setError(err.message || 'Gagal memuat daftar akun admin.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, [token]);

    const openCreate = () => {
        setEditingUser(null);
        setForm(emptyForm);
        setNotice(null);
        setFormOpen(true);
    };

    const openEdit = (user) => {
        setEditingUser(user);
        setForm({
            name: user.name || '',
            email: user.email || '',
            role: user.role || 'operasional',
            position: user.position || '',
            phone: user.phone || '',
            password: '',
        });
        setNotice(null);
        setFormOpen(true);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setNotice(null);

        try {
            if (editingUser) {
                const result = await updateAdminUser(token, editingUser.id, {
                    name: form.name,
                    email: form.email,
                    role: form.role,
                    position: form.position,
                    phone: form.phone,
                });
                setNotice({ type: 'success', text: result.message || 'Data akun berhasil diperbarui.' });
            } else {
                const payload = {
                    name: form.name,
                    email: form.email,
                    role: form.role,
                    position: form.position,
                    phone: form.phone,
                };
                if (form.password.trim() !== '') {
                    payload.password = form.password;
                }
                const result = await createAdminUser(token, payload);
                setTempCredential({
                    name: result.data?.name || form.name,
                    email: result.data?.email || form.email,
                    password: result.temporary_password,
                    action: 'Akun admin baru dibuat',
                });
                setNotice({ type: 'success', text: result.message || 'Akun admin baru berhasil dibuat.' });
            }

            setFormOpen(false);
            setEditingUser(null);
            setForm(emptyForm);
            await loadUsers();
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal menyimpan data akun.' });
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetPassword = async (user) => {
        if (!window.confirm(`Reset password untuk ${user.name} (${user.email})? Sesi login aktif pengguna tersebut akan langsung dikeluarkan.`)) {
            return;
        }

        setBusyUserId(user.id);
        setNotice(null);

        try {
            const result = await resetAdminUserPassword(token, user.id);
            setTempCredential({
                name: user.name,
                email: user.email,
                password: result.temporary_password,
                action: 'Password sementara hasil reset',
            });
            setNotice({ type: 'success', text: result.message || 'Password sementara berhasil dibuat.' });
            await loadUsers();
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal mereset password.' });
        } finally {
            setBusyUserId(null);
        }
    };

    const handleToggleActive = async (user) => {
        const nextActive = !user.is_active;
        const verb = nextActive ? 'mengaktifkan kembali' : 'menonaktifkan';
        if (!window.confirm(`Yakin ingin ${verb} akun ${user.name} (${user.email})?`)) {
            return;
        }

        setBusyUserId(user.id);
        setNotice(null);

        try {
            const result = await updateAdminUser(token, user.id, { is_active: nextActive });
            setNotice({ type: 'success', text: result.message || 'Status akun diperbarui.' });
            await loadUsers();
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal mengubah status akun.' });
        } finally {
            setBusyUserId(null);
        }
    };

    const copyTempPassword = () => {
        if (!tempCredential?.password) return;
        navigator.clipboard?.writeText(tempCredential.password);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-black text-slate-900">Manajemen Akun Admin</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Atur hak akses personel BMKG berdasarkan divisi (Admin, Operator Operasional, dan Operator Layanan) serta reset password jika ada petugas lupa password.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
                >
                    <Plus className="size-4" />
                    Tambah Akun Admin
                </button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
                {ROLE_OPTIONS.map((role) => (
                    <div key={role.value} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${role.badge}`}>
                            <ShieldCheck className="size-3.5" />
                            {role.label}
                        </span>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{role.description}</p>
                    </div>
                ))}
            </div>

            {tempCredential && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                            <KeyRound className="mt-0.5 size-5 shrink-0 text-emerald-700" />
                            <div>
                                <p className="text-sm font-extrabold">{tempCredential.action}</p>
                                <p className="mt-1 text-xs text-emerald-800">
                                    Catat atau kirimkan password sementara ini secara privat ke <strong>{tempCredential.name}</strong> ({tempCredential.email}). Password ini hanya ditampilkan <strong>satu kali</strong> dan pemilik akun wajib menggantinya saat login.
                                </p>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <code className="rounded-lg border border-emerald-300 bg-white px-3.5 py-2 font-mono text-sm font-bold tracking-wider text-slate-900">
                                        {tempCredential.password}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={copyTempPassword}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                                    >
                                        <Copy className="size-3.5" />
                                        {copied ? 'Tersalin!' : 'Salin Password'}
                                    </button>
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setTempCredential(null)}
                            className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100"
                            aria-label="Tutup informasi password sementara"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>
            )}

            {notice && (
                <div className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm font-medium ${notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    {notice.type === 'success' ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertTriangle className="size-4 shrink-0" />}
                    <span>{notice.text}</span>
                </div>
            )}

            {formOpen && (
                <form onSubmit={handleSubmit} className="rounded-2xl border border-blue-200 bg-white p-6 shadow-md">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <div className="flex items-center gap-2.5">
                            <UserPlus className="size-5 text-blue-600" />
                            <h3 className="text-base font-black text-slate-900">
                                {editingUser ? `Edit Akun: ${editingUser.name}` : 'Tambah Akun Admin Baru'}
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setFormOpen(false); setEditingUser(null); }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Nama Lengkap</span>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                                placeholder="Nama petugas"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Email Login</span>
                            <input
                                type="email"
                                required
                                value={form.email}
                                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                                placeholder="petugas@bmkg.go.id"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Role / Hak Akses</span>
                            <select
                                value={form.role}
                                onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
                                disabled={editingUser && editingUser.id === currentUser?.id}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500"
                            >
                                {ROLE_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Jabatan / Unit (Opsional)</span>
                            <input
                                type="text"
                                value={form.position}
                                onChange={(event) => setForm((prev) => ({ ...prev, position: event.target.value }))}
                                placeholder="Contoh: Kepala Stasiun, Teknisi, Tim Layanan"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Nomor HP / WhatsApp (Opsional)</span>
                            <input
                                type="text"
                                value={form.phone}
                                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                                placeholder="0812-xxxx-xxxx"
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        {!editingUser && (
                            <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                                <span>Password Awal (Opsional)</span>
                                <input
                                    type="text"
                                    value={form.password}
                                    onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                                    placeholder="Kosongkan untuk generate otomatis"
                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                                />
                                <span className="text-xs font-normal text-slate-400">Pengguna wajib mengganti password saat login pertama.</span>
                            </label>
                        )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                        >
                            {submitting ? 'Menyimpan...' : editingUser ? 'Simpan Perubahan' : 'Buat Akun Admin'}
                        </button>
                        <button
                            type="button"
                            onClick={() => { setFormOpen(false); setEditingUser(null); }}
                            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
                        >
                            Batal
                        </button>
                    </div>
                </form>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                {error && <div className="border-b border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
                {loading ? (
                    <div className="p-8 text-center text-sm text-slate-400">Memuat daftar akun admin...</div>
                ) : users.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-400">Belum ada akun admin terdaftar.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-5 py-3.5">Petugas</th>
                                    <th className="px-5 py-3.5">Role</th>
                                    <th className="px-5 py-3.5">Kontak Internal</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.map((user) => {
                                    const isSelf = user.id === currentUser?.id;
                                    const roleMeta = roleMap[user.role] || roleMap.super_admin;
                                    const isBusy = busyUserId === user.id;

                                    return (
                                        <tr key={user.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-bold text-slate-900">{user.name}</p>
                                                    {isSelf && (
                                                        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                                            Anda
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500">{user.email}</p>
                                                {user.position && <p className="mt-0.5 text-xs text-slate-400">{user.position}</p>}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${roleMeta.badge}`}>
                                                    {user.role_label || roleMeta.label}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                {user.phone || <span className="text-slate-400">Belum diisi</span>}
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex flex-col items-start gap-1">
                                                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${user.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                                        {user.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                    {user.must_change_password && (
                                                        <span className="text-[11px] font-semibold text-amber-600">
                                                            Wajib ganti password
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex flex-wrap justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => openEdit(user)}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                                    >
                                                        <Pencil className="size-3.5" />
                                                        Edit
                                                    </button>
                                                    {!isSelf && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() => handleResetPassword(user)}
                                                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                                            >
                                                                <KeyRound className="size-3.5" />
                                                                Reset Password
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() => handleToggleActive(user)}
                                                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold disabled:opacity-50 ${user.is_active ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                                                            >
                                                                {user.is_active ? <UserX className="size-3.5" /> : <UserCheck className="size-3.5" />}
                                                                {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
