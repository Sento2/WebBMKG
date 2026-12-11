import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchBeranda, fetchProfil, fetchCuacaPenerbangan, fetchCuacaMaritim, fetchCitraSatelit, fetchBeritaDetail } from '../services/api';

const AppContext = createContext();

export function AppProvider({ children }) {
    const initialPath = typeof window === 'undefined' ? '/' : window.location.pathname.replace(/\/+$/, '') || '/';
    const [activeTab, setActiveTab] = useState(
    initialPath === '/publikasi/peraturan'
        ? 'peraturan'
        : initialPath === '/publikasi' || initialPath.startsWith('/publikasi/')
            ? 'berita'
            : initialPath === '/profil/struktur-organisasi'
                ? 'struktur-organisasi'
                : initialPath === '/profil'
                    ? 'profil'
                    : 'beranda'
    ); // 'beranda', 'cuaca', 'penerbangan', 'maritim', 'satelit', 'peringatan', 'berita', 'peraturan', 'ptsp', 'kritik', 'profil', 'struktur-organisasi'
    const [profil, setProfil] = useState(null);
    const [berandaData, setBerandaData] = useState(null);
    const [cuacaPenerbangan, setCuacaPenerbangan] = useState([]);
    const [cuacaMaritim, setCuacaMaritim] = useState([]);
    const [citraSatelit, setCitraSatelit] = useState(null);
    const [loading, setLoading] = useState(true);
    const [adminToken, setAdminToken] = useState(() => localStorage.getItem('bmkg_admin_token') || '');
    const [isAdminOpen, setIsAdminOpen] = useState(() => window.location.pathname.replace(/\/+$/, '') === '/bmkg-portal-sulteng');
    const [selectedBerita, setSelectedBerita] = useState(null);

    // Initial fetch of core data. Prioritise /api/beranda first so the above-the-fold
    // weather slider renders immediately, and never discard data if a slow local server
    // takes longer than the shell skeleton timeout.
    useEffect(() => {
        let active = true;
        const shellTimeoutMs = 4000;

        const loadResource = (request, setter, label) => request
            .then((data) => {
                if (active) setter(data);
            })
            .catch((error) => {
                console.warn(`Gagal memuat ${label}; halaman tetap ditampilkan:`, error.message);
            });

        setLoading(true);

        const berandaRequest = fetchBeranda();
        loadResource(berandaRequest, setBerandaData, 'beranda');

        const secondaryTimer = window.setTimeout(() => {
            if (!active) return;
            loadResource(fetchProfil(), setProfil, 'profil');
            loadResource(fetchCuacaPenerbangan(), setCuacaPenerbangan, 'cuaca penerbangan');
            loadResource(fetchCuacaMaritim(), setCuacaMaritim, 'cuaca maritim');
            loadResource(fetchCitraSatelit(), setCitraSatelit, 'citra satelit');
        }, 120);

        // Leave the global skeleton as soon as beranda responds (or after shellTimeoutMs).
        Promise.race([
            berandaRequest.then(() => undefined, () => undefined),
            new Promise((resolve) => window.setTimeout(resolve, shellTimeoutMs)),
        ]).finally(() => {
            if (active) setLoading(false);
        });

        return () => {
            active = false;
            window.clearTimeout(secondaryTimer);
        };
    }, []);

    useEffect(() => {
        let active = true;

        const syncPublicationRoute = () => {
            const path = window.location.pathname.replace(/\/+$/, '') || '/';
            const match = path.match(/^\/publikasi\/[^/]+\/(.+)$/);

            if (match) {
                setActiveTab('berita');
                fetchBeritaDetail(match[1]).then((item) => {
                    if (active) setSelectedBerita(item);
                }).catch(() => {
                    if (active) setSelectedBerita(null);
                });
                return;
            }

                if (path === '/publikasi/peraturan') {
                    setActiveTab('peraturan');
                    setSelectedBerita(null);
                    return;
                }

                if (path === '/publikasi' || path === '/publikasi/berita-kegiatan') {
                    setActiveTab('berita');
                    setSelectedBerita(null);
                    return;
                }

                if (path === '/profil/struktur-organisasi') {
                    setActiveTab('struktur-organisasi');
                    setSelectedBerita(null);
                    return;
                }

                if (path === '/profil') {
                    setActiveTab('profil');
                    setSelectedBerita(null);
                    return;
                }

                if (path === '/') {
                    setActiveTab('beranda');
                    setSelectedBerita(null);
                }
            };

            syncPublicationRoute();
            window.addEventListener('popstate', syncPublicationRoute);

            return () => {
                active = false;
                window.removeEventListener('popstate', syncPublicationRoute);
            };
        }, []);

    const navigateTo = (tab) => {
        if (tab === 'berita') {
            window.history.pushState({}, '', '/publikasi/berita-kegiatan');
        } else if (tab === 'peraturan') {
            window.history.pushState({}, '', '/publikasi/peraturan');
        } else if (tab === 'profil') {
            window.history.pushState({}, '', '/profil');
        } else if (tab === 'struktur-organisasi') {
            window.history.pushState({}, '', '/profil/struktur-organisasi');
        } else if (window.location.pathname.startsWith('/publikasi') || window.location.pathname.startsWith('/profil')) {
            window.history.pushState({}, '', '/');
        }

        setSelectedBerita(null);
        setActiveTab(tab);
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };

    const openBerita = (berita) => {
        window.history.pushState({}, '', `/publikasi/berita-kegiatan/${berita.slug}`);
        setSelectedBerita(berita);
        setActiveTab('berita');
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };

    return (
        <AppContext.Provider
            value={{
                activeTab,
                setActiveTab: navigateTo,
                profil,
                setProfil,
                berandaData,
                setBerandaData,
                cuacaPenerbangan,
                setCuacaPenerbangan,
                cuacaMaritim,
                setCuacaMaritim,
                citraSatelit,
                setCitraSatelit,
                loading,
                adminToken,
                setAdminToken,
                isAdminOpen,
                setIsAdminOpen,
                selectedBerita,
                setSelectedBerita,
                openBerita,
            }}
        >
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}
