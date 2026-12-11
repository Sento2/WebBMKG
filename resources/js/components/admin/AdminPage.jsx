import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BarChart3, CheckCircle2, ClipboardList, CloudSun, FileSpreadsheet, FileText, KeyRound, LayoutDashboard, LogOut, Menu, MessageSquareText, Network, ShieldCheck, TriangleAlert, UserRound, Users, X } from 'lucide-react';
import AdminBeritaPanel from '../sections/AdminBeritaPanel';
import AdminAccountPanel from './AdminAccountPanel';
import AdminBiAnalyticsPanel from './AdminBiAnalyticsPanel';
import AdminFeedbackPanel from './AdminFeedbackPanel';
import AdminGoogleFormPanel from './AdminGoogleFormPanel';
import AdminPtspPanel from './AdminPtspPanel';
import AdminProfilPanel from './AdminProfilPanel';
import AdminErrorBoundary from './AdminErrorBoundary';
import AdminStrukturOrganisasiPanel from './AdminStrukturOrganisasiPanel';
import AdminUsersPanel from './AdminUsersPanel';
import { checkAdminAuth, clearAdminSession, fetchAdminDashboard, fetchAdminGformInbox, loginAdmin, logoutAdmin } from '../../services/api';
import { isGformMode } from '../../config/ptsp';
import { AdminSessionSkeleton, Skeleton } from '../layout/LoadingSkeleton';

const nav = [
    { key: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard, permission: 'dashboard' },
    { key: 'publikasi', label: 'Publikasi', icon: FileText, permission: 'publikasi' },
    { key: 'ptsp', label: isGformMode ? 'Permohonan PTSP (arsip)' : 'Permohonan PTSP', icon: ClipboardList, permission: 'ptsp' },
    { key: 'ptsp-gform', label: 'Kotak Masuk Permohonan', icon: FileSpreadsheet, permission: 'ptsp-gform' },
    { key: 'analitik-bi', label: 'Analitik & BI Layanan', icon: BarChart3, permission: 'analitik-bi' },
    { key: 'masukan', label: 'Kritik & Masukan', icon: MessageSquareText, permission: 'masukan' },
    { key: 'peringatan', label: 'Peringatan Dini', icon: TriangleAlert, permission: 'peringatan' },
    { key: 'profil', label: 'Profil Stasiun', icon: UserRound, permission: 'profil' },
    { key: 'struktur-organisasi', label: 'Struktur Organisasi', icon: Network, permission: 'struktur-organisasi' },
    { key: 'manajemen-akun', label: 'Manajemen Akun', icon: Users, permission: 'manajemen-akun' },
    { key: 'akun', label: 'Akun Saya', icon: KeyRound, permission: 'akun' },
];

// Sembunyikan sementara modul yang masih dalam tahap pengembangan dari sidebar.
// Modul dan route tetap dipertahankan agar bisa diaktifkan kembali nanti.
const baseVisibleNav = nav.filter((item) => !['peringatan'].includes(item.key) && !(isGformMode && item.key === 'ptsp'));

const statCards = [
    { key: 'total_berita', label: 'Total publikasi', caption: 'Seluruh artikel', icon: FileText, color: 'blue', permission: 'publikasi' },
    { key: 'berita_published', label: 'Terbit online', caption: 'Publikasi aktif', icon: CheckCircle2, color: 'emerald', permission: 'publikasi' },
    { key: 'data_menunggu', label: 'PTSP menunggu', caption: 'Perlu ditinjau', icon: ClipboardList, color: 'amber', permission: 'ptsp-gform' },
    { key: 'masukan_baru', label: 'Kritik & Masukan', caption: 'Masukan pengguna', icon: MessageSquareText, color: 'violet', permission: 'masukan' },
];

const quickAccessCards = [
    ['publikasi', 'Publikasi', FileText, 'publikasi'],
    ['profil', 'Profil Stasiun', UserRound, 'profil'],
    ['struktur-organisasi', 'Struktur Organisasi', Network, 'struktur-organisasi'],
    [isGformMode ? 'ptsp-gform' : 'ptsp', isGformMode ? 'Kotak Masuk Permohonan' : 'Permohonan PTSP', isGformMode ? FileSpreadsheet : ClipboardList, isGformMode ? 'ptsp-gform' : 'ptsp'],
    ['analitik-bi', 'Analitik & BI Layanan', BarChart3, 'analitik-bi'],
    ['masukan', 'Kritik & Masukan', MessageSquareText, 'masukan'],
    ['manajemen-akun', 'Manajemen Akun', Users, 'manajemen-akun'],
];

const colorClasses = { blue: 'bg-blue-50 text-blue-700 ring-blue-100', emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100', amber: 'bg-amber-50 text-amber-700 ring-amber-100', violet: 'bg-violet-50 text-violet-700 ring-violet-100' };

function readStoredUser() {
    try {
        const raw = localStorage.getItem('bmkg_admin_user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function LoginPage({ login, email, password, setEmail, setPassword, error }) {
    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden border-t-8 border-slate-700 bg-slate-50 px-4 py-12">
            <form onSubmit={login} className="relative w-full max-w-[468px] rounded-2xl border border-slate-200/80 bg-white px-8 py-10 shadow-xl shadow-slate-900/10 sm:px-9">
                <div className="mb-7 flex justify-center">
                    <img src="/images/logo-bmkg-optimized.png" alt="Logo BMKG" className="h-20 w-20 object-contain" />
                </div>
                <div className="text-center">
                    <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Admin Login</h1>
                    <p className="mt-1.5 text-sm text-slate-500">Stasiun Meteorologi Mutiara Sis Al-Jufri</p>
                </div>
                {error && <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-medium text-red-700">{error}</div>}
                <div className="mt-7 grid gap-5">
                    <label className="grid gap-2 text-sm font-bold text-slate-700">
                        <span>Email Resmi</span>
                        <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@bmkg.go.id" className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
                    </label>
                    <label className="grid gap-2 text-sm font-bold text-slate-700">
                        <span>Password</span>
                        <input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base font-normal tracking-widest text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
                    </label>
                </div>
                <button className="mt-5 flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-3 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200">
                    Masuk Dashboard
                </button>
                <p className="mt-5 text-center text-xs text-slate-500">
                    Lupa password? Hubungi <strong>Admin</strong> untuk reset password.
                </p>
                <p className="mt-2 text-center text-xs text-slate-400">Hanya personel berwenang yang diizinkan.</p>
            </form>
        </main>
    );
}

function DashboardStatCard({ card, dashboardLoading, metrics, onOpenPtsp, onOpenFeedback }) {
    const { key, label, caption, icon: Icon, color } = card;
    const isGformPtspCard = isGformMode && key === 'data_menunggu';
    const isGformFeedbackCard = isGformMode && key === 'masukan_baru';
    const archiveCount = Number(metrics[key] || 0);

    return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between"><div className={'flex size-11 items-center justify-center rounded-xl ring-4 ' + colorClasses[color]}><Icon className="size-5" /></div><ArrowUpRight className="size-4 text-slate-300" /></div>
        {isGformPtspCard ? <div className="mt-5 min-h-[92px]"><p className="text-sm font-bold leading-5 text-slate-800">Data permohonan ada di Google Sheet</p><button type="button" onClick={onOpenPtsp} className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100">Buka Permohonan</button>{!dashboardLoading && archiveCount > 0 && <p className="mt-2 text-xs text-slate-500">Arsip (database lama): <span className="font-bold text-slate-700">{archiveCount}</span></p>}</div> : isGformFeedbackCard ? <div className="mt-5 min-h-[92px]"><p className="text-sm font-bold leading-5 text-slate-800">Data masukan ada di Google Sheet</p><button type="button" onClick={onOpenFeedback} className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100">Buka Kritik & Masukan</button></div> : <p className="mt-5 text-2xl font-black tracking-tight text-slate-900">{dashboardLoading ? <Skeleton className="h-8 w-24" /> : metrics[key] ?? '—'}</p>}
        <p className="mt-1 text-sm font-bold text-slate-700">{label}</p>
        <p className="mt-1 text-xs text-slate-400">{caption}</p>
    </div>;
}

export default function AdminPage() {
    const [token, setToken] = useState(() => localStorage.getItem('bmkg_admin_token') || '');
    const [user, setUser] = useState(() => readStoredUser());
    const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(() => new URLSearchParams(window.location.search).get('session') === 'expired' ? 'Sesi Anda berakhir, silakan login kembali' : ''); const [active, setActive] = useState('dashboard'); const [menu, setMenu] = useState(false); const [dashboard, setDashboard] = useState(null); const [dashboardLoading, setDashboardLoading] = useState(false); const [dashboardError, setDashboardError] = useState(''); const [authChecking, setAuthChecking] = useState(() => Boolean(localStorage.getItem('bmkg_admin_token') && !readStoredUser())); const [newGformCount, setNewGformCount] = useState(0);

    const permissions = useMemo(() => user?.permissions || ['dashboard', 'akun'], [user]);
    const mustChangePassword = Boolean(user?.must_change_password);
    const hasPermission = (permission) => permissions.includes(permission);

    const visibleNav = useMemo(() => {
        if (mustChangePassword) {
            return baseVisibleNav.filter((item) => item.key === 'akun');
        }
        return baseVisibleNav.filter((item) => hasPermission(item.permission));
    }, [mustChangePassword, permissions]);

    const visibleStatCards = useMemo(() => statCards.filter((card) => hasPermission(card.permission)), [permissions]);
    const visibleQuickAccess = useMemo(() => quickAccessCards.filter(([, , , perm]) => hasPermission(perm)), [permissions]);

    useEffect(() => {
        const handleStorage = (event) => {
            if (event.key === 'bmkg_admin_token' && event.newValue === null) {
                setToken('');
                setUser(null);
                setDashboard(null);
                window.location.assign('/admin/login?session=expired');
            }
        };

        window.addEventListener('storage', handleStorage);

        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    useEffect(() => {
        if (!token) { setAuthChecking(false); return; }

        let cancelled = false;
        const hasCachedUser = Boolean(readStoredUser());
        if (!hasCachedUser) {
            setAuthChecking(true);
        }
        setDashboardLoading(true);
        setDashboardError('');

        const authPromise = checkAdminAuth(token);
        const dashboardPromise = fetchAdminDashboard(token);

        authPromise
            .then((freshUser) => {
                if (!cancelled && freshUser && typeof freshUser === 'object') {
                    setUser(freshUser);
                    localStorage.setItem('bmkg_admin_user', JSON.stringify(freshUser));
                    if (freshUser.must_change_password) {
                        setActive('akun');
                    }
                }
            })
            .catch((exception) => {
                if (!cancelled && [401, 403].includes(exception.status)) {
                    clearAdminSession(exception.message || 'Sesi Anda berakhir, silakan login kembali');
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setAuthChecking(false);
                }
            });

        dashboardPromise
            .then((result) => {
                if (!cancelled && result) {
                    setDashboard(result.data || result);
                }
            })
            .catch((exception) => {
                if (!cancelled) {
                    setDashboard(null);
                    setDashboardError(exception.message || 'Gagal memuat ringkasan admin');
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setDashboardLoading(false);
                }
            });

        return () => { cancelled = true; };
    }, [token]);

    useEffect(() => {
        if (mustChangePassword) {
            setActive('akun');
            return;
        }
        if (visibleNav.length > 0 && !visibleNav.some((item) => item.key === active)) {
            setActive(visibleNav[0].key);
        }
    }, [mustChangePassword, visibleNav, active]);

    const canViewPtspGform = permissions.includes('ptsp-gform');

    useEffect(() => {
        if (!token || authChecking || !isGformMode || mustChangePassword || !canViewPtspGform) {
            setNewGformCount(0);
            return;
        }
        let cancelled = false;
        fetchAdminGformInbox(token, { status: 'Baru', cache_only: 1 })
            .then((result) => {
                if (!cancelled) setNewGformCount(result.meta?.total || 0);
            })
            .catch(() => {
                if (!cancelled) setNewGformCount(0);
            });
        return () => { cancelled = true; };
    }, [token, authChecking, mustChangePassword, canViewPtspGform]);

    const [visited, setVisited] = useState(() => new Set());
    useEffect(() => {
        setVisited((current) => (current.has(active) ? current : new Set(current).add(active)));
    }, [active]);

    // Panel yang sudah pernah dibuka tetap ter-mount (disembunyikan) agar pindah menu instan tanpa memuat ulang data.
    const keepAlivePanels = [
        { key: 'publikasi', permission: 'publikasi', render: () => <AdminBeritaPanel token={token} /> },
        { key: 'ptsp', permission: 'ptsp', render: () => <AdminPtspPanel token={token} /> },
        { key: 'masukan', permission: 'masukan', render: () => <AdminFeedbackPanel token={token} /> },
        { key: 'ptsp-gform', permission: 'ptsp-gform', render: () => <AdminGoogleFormPanel token={token} onNewCountChange={setNewGformCount} /> },
        { key: 'analitik-bi', permission: 'analitik-bi', render: () => <AdminBiAnalyticsPanel token={token} /> },
        { key: 'profil', permission: 'profil', render: () => <AdminProfilPanel token={token} /> },
        { key: 'struktur-organisasi', permission: 'struktur-organisasi', render: () => <AdminStrukturOrganisasiPanel token={token} /> },
        { key: 'manajemen-akun', permission: 'manajemen-akun', render: () => <AdminUsersPanel token={token} currentUser={user} /> },
    ];

    const handleUserUpdated = (nextUser) => {
        setUser(nextUser);
        localStorage.setItem('bmkg_admin_user', JSON.stringify(nextUser || {}));
    };

    const handleTokenRotated = (nextToken) => {
        localStorage.setItem('bmkg_admin_token', nextToken);
        setToken(nextToken);
    };

    const login = async (event) => {
        event.preventDefault();
        setError('');
        try {
            const result = await loginAdmin(email, password);
            localStorage.setItem('bmkg_admin_token', result.token);
            localStorage.setItem('bmkg_admin_user', JSON.stringify(result.user || {}));
            setUser(result.user || null);
            setActive(result.user?.must_change_password ? 'akun' : 'dashboard');
            setToken(result.token);
            window.history.replaceState({}, '', '/admin');
        } catch (err) {
            setError(err.message);
        }
    };

    const logout = async () => {
        await logoutAdmin(token);
        localStorage.removeItem('bmkg_admin_token');
        localStorage.removeItem('bmkg_admin_user');
        sessionStorage.removeItem('bmkg_admin_token');
        sessionStorage.removeItem('bmkg_admin_user');
        setToken('');
        setUser(null);
        setEmail('');
        setPassword('');
        setActive('dashboard');
        window.history.replaceState({}, '', '/admin/login');
    };

    if (!token || authChecking) return token ? <AdminSessionSkeleton /> : <LoginPage {...{ login, email, password, setEmail, setPassword, error }} />;

    const current = visibleNav.find((item) => item.key === active) || visibleNav[0];
    const CurrentIcon = current.icon;
    const metrics = dashboard || {};
    const displayName = user?.name || 'Petugas BMKG';
    const displayRole = user?.role_label || 'Admin';
    const avatarInitial = displayName.trim().charAt(0).toUpperCase() || 'A';

    return (
        <main className="admin-shell min-h-screen bg-[#f5f7fb] text-slate-900 print:min-h-0 print:bg-white">
            <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-[#0b1730] text-white shadow-2xl transition-transform lg:translate-x-0 print:hidden ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex h-24 items-center gap-3 border-b border-white/10 px-6"><div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-blue-700 shadow-lg shadow-blue-950/40"><CloudSun className="size-6" /></div><div><p className="font-black tracking-tight">BMKG Admin</p><p className="text-xs text-blue-200/60">Portal Manajemen</p></div><button onClick={() => setMenu(false)} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"><X className="size-5" /></button></div>
                <div className="px-6 pb-3 pt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Menu utama</div>
                <nav className="space-y-1 overflow-y-auto px-3">
                    {visibleNav.map(({ key, label, icon: Icon }) => (
                        <button key={key} onClick={() => { setActive(key); setMenu(false); }} className={`group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${active === key ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
                            <Icon className={`size-[18px] ${active === key ? 'text-blue-100' : 'text-slate-500 group-hover:text-blue-300'}`} />
                            <span className="min-w-0 flex-1">{label}</span>
                            {key === 'ptsp-gform' && isGformMode && newGformCount > 0 && <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${active === key ? 'bg-white text-blue-700' : 'bg-blue-500 text-white'}`}>{newGformCount}</span>}
                        </button>
                    ))}
                </nav>
                <div className="mt-auto border-t border-white/10 p-4">
                    <button type="button" onClick={() => { setActive('akun'); setMenu(false); }} className="mb-3 flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left transition hover:bg-white/10">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-sm font-black text-blue-200">{avatarInitial}</div>
                        <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white">{displayName}</p>
                            <p className="truncate text-[10px] text-slate-400">{displayRole}</p>
                        </div>
                    </button>
                    <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"><LogOut className="size-[18px]" />Keluar</button>
                </div>
            </aside>
            <div className="lg:pl-72 print:pl-0">
                <header className="sticky top-0 z-30 flex h-24 items-center justify-between border-b border-slate-200/80 bg-white/85 px-5 backdrop-blur-xl sm:px-8 print:hidden">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setMenu(true)} className="rounded-xl p-2.5 hover:bg-slate-100 lg:hidden"><Menu className="size-5" /></button>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600">Dashboard admin</p>
                            <h1 className="mt-1 text-xl font-black tracking-tight text-slate-950">{current.label}</h1>
                        </div>
                    </div>
                    <button type="button" onClick={() => setActive('akun')} className="hidden items-center gap-3 rounded-xl p-1.5 text-right transition hover:bg-slate-100 sm:flex">
                        <div>
                            <p className="text-sm font-bold text-slate-800">{displayName}</p>
                            <p className="text-xs text-slate-400">{displayRole}</p>
                        </div>
                        <div className="flex size-11 items-center justify-center rounded-full border-4 border-blue-50 bg-blue-600 font-black text-white">{avatarInitial}</div>
                    </button>
                </header>
                <div className="mx-auto max-w-7xl p-5 sm:p-8">
                    <AdminErrorBoundary key={active}>
                        {active === 'dashboard' && !mustChangePassword && (
                            <>
                                <section className="relative mb-7 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#123b88] via-[#1658bd] to-[#1685c5] p-7 text-white shadow-xl shadow-blue-900/10 sm:p-9">
                                    <div className="relative z-10 max-w-xl">
                                        <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-blue-100"><ShieldCheck className="size-3.5" />{displayRole}</p>
                                        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Selamat datang, {displayName}</h2>
                                        <p className="mt-3 text-sm leading-6 text-blue-100">Pantau modul yang sesuai dengan tugas divisi Anda di Stasiun Meteorologi Mutiara Sis Al-Jufri Palu.</p>
                                    </div>
                                    <div className="absolute -right-10 -top-24 size-80 rounded-full border-[28px] border-white/10" />
                                    <div className="absolute -bottom-32 right-24 size-72 rounded-full border-[22px] border-cyan-300/10" />
                                </section>
                                {dashboardError && <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{dashboardError}</div>}
                                {visibleStatCards.length > 0 && (
                                    <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                        {visibleStatCards.map((card) => (
                                            <DashboardStatCard
                                                key={card.key}
                                                card={card}
                                                dashboardLoading={dashboardLoading}
                                                metrics={metrics}
                                                onOpenPtsp={() => setActive('ptsp-gform')}
                                                onOpenFeedback={() => setActive('masukan')}
                                            />
                                        ))}
                                    </div>
                                )}
                                <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
                                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Akses cepat</p>
                                                <h3 className="mt-1 text-lg font-black">Kelola modul utama</h3>
                                            </div>
                                            <LayoutDashboard className="size-5 text-blue-500" />
                                        </div>
                                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                                            {visibleQuickAccess.map(([key, label, Icon]) => (
                                                <button key={key} onClick={() => setActive(key)} className="group rounded-xl border border-slate-200 p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/50">
                                                    <Icon className="size-5 text-blue-600" />
                                                    <p className="mt-4 text-sm font-bold text-slate-800">{label}</p>
                                                    <p className="mt-1 text-xs text-slate-400">Buka modul <span className="text-blue-600 transition group-hover:ml-1">→</span></p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Keamanan akun</p>
                                        <div className="mt-5 flex items-center gap-3">
                                            <span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="size-5" /></span>
                                            <div>
                                                <p className="text-sm font-bold">Sesi admin aktif</p>
                                                <p className="text-xs text-slate-400">Role: {displayRole}</p>
                                            </div>
                                        </div>
                                        <button type="button" onClick={() => setActive('akun')} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50">
                                            <KeyRound className="size-3.5 text-blue-600" />
                                            Lengkapi Profil & Ganti Password
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </AdminErrorBoundary>
                    {!mustChangePassword && keepAlivePanels.map(({ key, permission, render }) => (
                        visited.has(key) && hasPermission(permission) ? (
                            <div key={key} hidden={active !== key}>
                                <AdminErrorBoundary>{render()}</AdminErrorBoundary>
                            </div>
                        ) : null
                    ))}
                    {active === 'akun' && (
                        <AdminErrorBoundary>
                            <AdminAccountPanel token={token} user={user} onUserUpdated={handleUserUpdated} onTokenRotated={handleTokenRotated} />
                        </AdminErrorBoundary>
                    )}
                </div>
            </div>
        </main>
    );
}
