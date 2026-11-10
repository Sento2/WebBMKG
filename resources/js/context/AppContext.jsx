import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchBeranda, fetchProfil, fetchCuacaPenerbangan, fetchCuacaMaritim, fetchCitraSatelit, fetchBeritaDetail } from '../services/api';

const AppContext = createContext();

export function AppProvider({ children }) {
    const initialPath = typeof window === 'undefined' ? '/' : window.location.pathname.replace(/\/+$/, '') || '/';
    const [activeTab, setActiveTab] = useState(initialPath === '/publikasi' || initialPath.startsWith('/publikasi/') ? 'berita' : initialPath === '/profil' ? 'profil' : 'beranda'); // 'beranda', 'cuaca', 'penerbangan', 'maritim', 'satelit', 'peringatan', 'berita', 'ptsp', 'kritik', 'profil'
    const [profil, setProfil] = useState(null);
    const [berandaData, setBerandaData] = useState(null);
    const [cuacaPenerbangan, setCuacaPenerbangan] = useState([]);
    const [cuacaMaritim, setCuacaMaritim] = useState([]);
    const [citraSatelit, setCitraSatelit] = useState(null);
    const [loading, setLoading] = useState(true);
    const [adminToken, setAdminToken] = useState(() => localStorage.getItem('bmkg_admin_token') || '');
    const [isAdminOpen, setIsAdminOpen] = useState(() => window.location.pathname.replace(/\/+$/, '') === '/bmkg-portal-sulteng');
    const [selectedBerita, setSelectedBerita] = useState(null);

    // Initial fetch of core data. Each request is independent so one slow
    // service cannot keep the whole public shell on its skeleton forever.
    useEffect(() => {
        let active = true;
        const timeoutMs = 5000;

        const withTimeout = (request, label) => Promise.race([
            request,
            new Promise((_, reject) => {
                window.setTimeout(() => reject(new Error(`${label} timeout setelah ${timeoutMs}ms`)), timeoutMs);
            }),
        ]);

        const loadResource = (request, setter, label) => request
            .then((data) => {
                if (active) setter(data);
            })
            .catch((error) => {
                console.warn(`Gagal memuat ${label}; halaman tetap ditampilkan:`, error.message);
            });

        setLoading(true);

        const profilRequest = withTimeout(fetchProfil(), 'profil');
        const berandaRequest = withTimeout(fetchBeranda(), 'beranda');
        const penerbanganRequest = withTimeout(fetchCuacaPenerbangan(), 'cuaca penerbangan');
        const maritimRequest = withTimeout(fetchCuacaMaritim(), 'cuaca maritim');
        const satelitRequest = withTimeout(fetchCitraSatelit(), 'citra satelit');

        loadResource(profilRequest, setProfil, 'profil');
        loadResource(berandaRequest, setBerandaData, 'beranda');
        loadResource(penerbanganRequest, setCuacaPenerbangan, 'cuaca penerbangan');
        loadResource(maritimRequest, setCuacaMaritim, 'cuaca maritim');
        loadResource(satelitRequest, setCitraSatelit, 'citra satelit');

        // Beranda only needs its own data to leave the global shell skeleton.
        // Other sections have their own loading states and can finish later.
        berandaRequest
            .then(() => undefined, () => undefined)
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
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

            if (path === '/publikasi') {
                setActiveTab('berita');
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
            window.history.pushState({}, '', '/publikasi');
        } else if (tab === 'profil') {
            window.history.pushState({}, '', '/profil');
        } else if (window.location.pathname.startsWith('/publikasi') || window.location.pathname === '/profil') {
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
