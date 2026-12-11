import React, { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HeroWeather from './components/sections/HeroWeather';
import HomeServiceHighlights from './components/sections/HomeServiceHighlights';
import HeroPublicationSlider from './components/sections/HeroPublicationSlider';
import PrakiraanCuacaSection from './components/sections/PrakiraanCuacaSection';
import CuacaPenerbanganSection from './components/sections/CuacaPenerbanganSection';
import CuacaMaritimSection from './components/sections/CuacaMaritimSection';
import CitraSatelitSection from './components/sections/CitraSatelitSection';
import PeringatanDiniSection from './components/sections/PeringatanDiniSection';
import PeringatanKarhutlaSection from './components/sections/PeringatanKarhutlaSection';
import LayananPtspSection from './components/sections/LayananPtspSection';
import BeritaSection from './components/sections/BeritaSection';
import ProfilSection from './components/sections/ProfilSection';
import StrukturOrganisasiSection from './components/sections/StrukturOrganisasiSection';
import AdminPortalModal from './components/sections/AdminPortalModal';
import BeritaDetail from './components/sections/BeritaDetail';
import PublicationNoticePopup from './components/sections/PublicationNoticePopup';
import AdminPage from './components/admin/AdminPage';
import Container from './components/layout/Container';
import { ArticleDetailSkeleton, PublicPageSkeleton } from './components/layout/LoadingSkeleton';

if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
}

function MainContent() {
    const { activeTab, setActiveTab, selectedBerita, loading } = useApp();
    const isBeritaDetail = /^\/publikasi\/[^/]+\/.+/.test(window.location.pathname);

    useLayoutEffect(() => {
        const resetScroll = () => {
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
        };

        resetScroll();
        const frame = window.requestAnimationFrame(() => {
            resetScroll();
            window.requestAnimationFrame(resetScroll);
        });
        const delayedReset = window.setTimeout(resetScroll, 160);
        window.addEventListener('pageshow', resetScroll);

        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(delayedReset);
            window.removeEventListener('pageshow', resetScroll);
        };
    }, [activeTab, loading]);

    if (loading) {
        return <PublicPageSkeleton tab={activeTab} detail={isBeritaDetail} />;
    }

    return (
        <>
            <main className="min-h-screen">
                {activeTab === 'beranda' && (
                    <>
                        <HeroPublicationSlider />
                        <Container>
                            <div className="relative z-20 -mt-10 sm:-mt-14 lg:-mt-16">
                                <HeroWeather />
                            </div>
                            <PrakiraanCuacaSection showWeatherGuide={false} />
                            <HomeServiceHighlights />
                        </Container>

                        <BeritaSection />

                        {/* PTSP Call to Action Banner on Homepage */}
                        <div className="py-12 bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white">
                            <Container className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                                <div className="max-w-2xl">
                                    <span className="text-amber-400 font-bold text-xs uppercase tracking-wider block mb-1">
                                        Pelayanan Terpadu Satu Pintu (PTSP)
                                    </span>
                                    <h3 className="text-2xl font-black">
                                        Membutuhkan Data Cuaca Resmi untuk Penelitian / Pekerjaan?
                                    </h3>
                                    <p className="text-xs sm:text-sm text-sky-100 mt-1">
                                        Ajukan permohonan data cuaca historis, curah hujan, dan data klimatologi secara online dengan tarif resmi atau tarif Rp0 khusus tugas akhir mahasiswa.
                                    </p>
                                </div>
                                <button
                                    onClick={() => setActiveTab('ptsp')}
                                    className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm shadow-xl transition shrink-0 transform hover:-translate-y-0.5"
                                >
                                    Ajukan Data Sekarang (PTSP)
                                </button>
                            </Container>
                        </div>
                    </>
                )}

                {activeTab === 'cuaca' && <PrakiraanCuacaSection />}
                {activeTab === 'penerbangan' && <CuacaPenerbanganSection />}
                {activeTab === 'maritim' && <CuacaMaritimSection />}
                {activeTab === 'satelit' && <CitraSatelitSection />}
                {activeTab === 'peringatan' && <PeringatanDiniSection />}
                {activeTab === 'karhutla' && <PeringatanKarhutlaSection />}
                {(activeTab === 'ptsp' || activeTab === 'kritik') && <LayananPtspSection initialServiceTab={activeTab === 'kritik' ? 'feedback' : 'ptsp'} />}
                {activeTab === 'berita' && (selectedBerita ? <BeritaDetail berita={selectedBerita} /> : isBeritaDetail ? <ArticleDetailSkeleton /> : <BeritaSection mode="artikel" />)}
                {activeTab === 'peraturan' && <BeritaSection mode="peraturan" />}
                {activeTab === 'profil' && <ProfilSection />}
                {activeTab === 'struktur-organisasi' && (
                    <section className="profile-page min-h-screen bg-slate-50 pb-12 pt-10 sm:pb-16 sm:pt-12">
                        <Container>
                            <StrukturOrganisasiSection standalone />
                        </Container>
                    </section>
                )}
            </main>
        </>
    );
}

export default function App() {
    if (window.location.pathname.startsWith('/admin')) {
        return <AdminPage />;
    }

    return (
        <AppProvider>
            <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-blue-600 selection:text-white">
                <Navbar />
                <div className="flex-1">
                    <MainContent />
                </div>
                <Footer />
                <PublicationNoticePopup />
                <AdminPortalModal />
            </div>
        </AppProvider>
    );
}

// Mount React app to DOM
const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            <App />
        </React.StrictMode>
    );
}
