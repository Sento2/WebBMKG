import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, KeyRound, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { updateAdminAccountPassword, updateAdminAccountProfile } from '../../services/api';

const roleBadgeStyles = {
    super_admin: 'bg-blue-50 text-blue-700 border-blue-200',
    operasional: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    layanan: 'bg-violet-50 text-violet-700 border-violet-200',
};

const roleAccessDescriptions = {
    super_admin: 'Akses penuh ke seluruh fitur portal admin serta manajemen akun admin.',
    operasional: 'Akses ke Publikasi, Profil Stasiun, dan Struktur Organisasi.',
    layanan: 'Akses ke Kotak Masuk Permohonan (PTSP) dan Kritik & Masukan.',
};

export default function AdminAccountPanel({ token, user, onUserUpdated, onTokenRotated }) {
    const [name, setName] = useState(user?.name || '');
    const [position, setPosition] = useState(user?.position || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileNotice, setProfileNotice] = useState(null);

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPasswords, setShowPasswords] = useState(false);
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordNotice, setPasswordNotice] = useState(null);

    useEffect(() => {
        setName(user?.name || '');
        setPosition(user?.position || '');
        setPhone(user?.phone || '');
    }, [user]);

    const handleProfileSubmit = async (event) => {
        event.preventDefault();
        setProfileSaving(true);
        setProfileNotice(null);

        try {
            const result = await updateAdminAccountProfile(token, { name, position, phone });
            if (result.data) {
                onUserUpdated?.(result.data);
            }
            setProfileNotice({ type: 'success', text: result.message || 'Data diri berhasil diperbarui.' });
        } catch (error) {
            setProfileNotice({ type: 'error', text: error.message || 'Gagal memperbarui data diri.' });
        } finally {
            setProfileSaving(false);
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();
        setPasswordNotice(null);

        if (newPassword !== confirmPassword) {
            setPasswordNotice({ type: 'error', text: 'Konfirmasi password baru tidak cocok.' });
            return;
        }

        setPasswordSaving(true);

        try {
            const result = await updateAdminAccountPassword(token, {
                current_password: currentPassword,
                password: newPassword,
                password_confirmation: confirmPassword,
            });
            if (result.token) {
                onTokenRotated?.(result.token);
            }
            if (result.data) {
                onUserUpdated?.(result.data);
            }
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setPasswordNotice({ type: 'success', text: result.message || 'Password berhasil diperbarui.' });
        } catch (error) {
            setPasswordNotice({ type: 'error', text: error.message || 'Gagal memperbarui password.' });
        } finally {
            setPasswordSaving(false);
        }
    };

    const roleKey = user?.role || 'super_admin';

    return (
        <div className="space-y-6">
            {user?.must_change_password && (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 shadow-sm">
                    <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
                    <div>
                        <p className="text-sm font-extrabold">Ganti Password Diperlukan</p>
                        <p className="mt-1 text-sm leading-relaxed text-amber-800">
                            Akun Anda sedang menggunakan password awal atau password sementara hasil reset. Silakan buat password pribadi Anda pada formulir <strong>Ganti Password</strong> di bawah ini sebelum mengakses menu dashboard lainnya.
                        </p>
                    </div>
                </div>
            )}

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-600 text-xl font-black text-white shadow-sm">
                            {(user?.name || 'A').trim().charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h2 className="text-lg font-black text-slate-900">{user?.name || 'Petugas BMKG'}</h2>
                            <p className="text-sm text-slate-500">{user?.email}</p>
                        </div>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${roleBadgeStyles[roleKey] || roleBadgeStyles.super_admin}`}>
                        <ShieldCheck className="size-3.5" />
                        {user?.role_label || 'Teknisi / Kepala Stasiun'}
                    </span>
                </div>
                <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                    {roleAccessDescriptions[roleKey] || roleAccessDescriptions.super_admin}
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <form onSubmit={handleProfileSubmit} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <UserRound className="size-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-slate-900">Data Diri Admin</h3>
                            <p className="text-xs text-slate-500">Lengkapi identitas dan nomor HP untuk koordinasi internal.</p>
                        </div>
                    </div>

                    {profileNotice && (
                        <div className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-sm font-medium ${profileNotice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                            {profileNotice.type === 'success' ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertTriangle className="size-4 shrink-0" />}
                            <span>{profileNotice.text}</span>
                        </div>
                    )}

                    <div className="mt-5 grid gap-4">
                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Email Login</span>
                            <input
                                type="email"
                                value={user?.email || ''}
                                disabled
                                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-normal text-slate-500"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Nama Lengkap</span>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Nama lengkap petugas"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Jabatan / Unit</span>
                            <input
                                type="text"
                                value={position}
                                onChange={(event) => setPosition(event.target.value)}
                                placeholder="Contoh: Teknisi, Prakirawan, Petugas PTSP"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="size-3.5 text-slate-400" />
                                Nomor HP / WhatsApp
                            </span>
                            <input
                                type="text"
                                value={phone}
                                onChange={(event) => setPhone(event.target.value)}
                                placeholder="Contoh: 0812-xxxx-xxxx"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                            <span className="text-xs font-normal text-slate-400">Digunakan sebagai kontak verifikasi internal oleh Teknisi / Kepala Stasiun jika suatu saat perlu reset password.</span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={profileSaving}
                        className="mt-5 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                    >
                        {profileSaving ? 'Menyimpan...' : 'Simpan Data Diri'}
                    </button>
                </form>

                <form onSubmit={handlePasswordSubmit} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                <KeyRound className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-slate-900">Ganti Password</h3>
                                <p className="text-xs text-slate-500">Minimal 8 karakter dengan kombinasi huruf dan angka.</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowPasswords((visible) => !visible)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            {showPasswords ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                            {showPasswords ? 'Sembunyikan' : 'Tampilkan'}
                        </button>
                    </div>

                    {passwordNotice && (
                        <div className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-sm font-medium ${passwordNotice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                            {passwordNotice.type === 'success' ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertTriangle className="size-4 shrink-0" />}
                            <span>{passwordNotice.text}</span>
                        </div>
                    )}

                    <div className="mt-5 grid gap-4">
                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Password Saat Ini</span>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                value={currentPassword}
                                onChange={(event) => setCurrentPassword(event.target.value)}
                                placeholder="Masukkan password saat ini"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Password Baru</span>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={(event) => setNewPassword(event.target.value)}
                                placeholder="Minimal 8 karakter, huruf & angka"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>

                        <label className="grid gap-1.5 text-sm font-bold text-slate-700">
                            <span>Konfirmasi Password Baru</span>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                placeholder="Ulangi password baru"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                            />
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={passwordSaving}
                        className="mt-5 inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
                    >
                        {passwordSaving ? 'Memperbarui...' : 'Perbarui Password'}
                    </button>
                </form>
            </div>
        </div>
    );
}
