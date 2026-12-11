import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AlertTriangle, Building2, ChevronDown, CloudRain, Menu, Network, Plane, Radio, Ship, X } from 'lucide-react';
import Container from './Container';

const profileItems = [
    { tab: 'profil', label: 'Tentang Stasiun', icon: Building2 },
    { tab: 'struktur-organisasi', label: 'Struktur Organisasi', icon: Network },
];

const weatherItems = [
    { tab: 'cuaca', label: 'Prakiraan Cuaca', icon: CloudRain },
    { tab: 'penerbangan', label: 'Cuaca Penerbangan', icon: Plane },
    { tab: 'maritim', label: 'Cuaca Maritim', icon: Ship },
    { tab: 'satelit', label: 'Citra Satelit', icon: Radio },
    { tab: 'karhutla', label: 'Peringatan Karhutla', icon: AlertTriangle },
];
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar',
});
const timeFormatter = (timeZone) => new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone,
});
const localTimeFormatter = timeFormatter('Asia/Makassar');
const utcTimeFormatter = timeFormatter('UTC');

function TimeBar() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div className="border-b border-slate-100 bg-slate-100/80 text-[10px] text-slate-500 sm:text-[11px]">
            <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5">
                <span className="uppercase tracking-wide">{dateFormatter.format(now)}</span>
                <div className="flex items-center gap-3">
                    <span className="hidden uppercase tracking-wide md:inline">Waktu Indonesia Tengah</span>
                    <time dateTime={now.toISOString()} className="whitespace-nowrap font-mono font-semibold tabular-nums text-emerald-700">
                        {localTimeFormatter.format(now).replaceAll('.', ':')} WITA
                        <span className="px-2 text-slate-400">/</span>
                        {utcTimeFormatter.format(now).replaceAll('.', ':')} UTC
                    </time>
                    </div>
                </Container>
            </div>
    );
}

export default function Navbar() {
    const { activeTab, setActiveTab, profil } = useApp();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
    const [cuacaDropdownOpen, setCuacaDropdownOpen] = useState(false);
    const mobileButton = useRef(null);
    const profileCloseTimer = useRef(null);
    const dropdownCloseTimer = useRef(null);
    const pendingProfileFocus = useRef(null);
    const pendingWeatherFocus = useRef(null);
    const stationName = profil?.nama_lengkap || 'Stasiun Meteorologi Kelas I Mutiara Sis Al-Jufri Palu';
    const stationParts = stationName.match(/^(Stasiun Meteorologi Kelas \S+)\s+(.+)$/);
    const isProfileActive = profileItems.some(({ tab }) => tab === activeTab);
    const isWeatherActive = weatherItems.some(({ tab }) => tab === activeTab);

    useEffect(() => () => {
        window.clearTimeout(profileCloseTimer.current);
        window.clearTimeout(dropdownCloseTimer.current);
    }, []);

    useEffect(() => {
        if (!profileDropdownOpen || !pendingProfileFocus.current) return undefined;

        let focusFrame;
        const frame = window.requestAnimationFrame(() => {
            focusFrame = window.requestAnimationFrame(() => {
                pendingProfileFocus.current?.querySelector('.weather-dropdown button')?.focus();
                pendingProfileFocus.current = null;
            });
        });

        return () => {
            window.cancelAnimationFrame(frame);
            window.cancelAnimationFrame(focusFrame);
        };
    }, [profileDropdownOpen]);

    useEffect(() => {
        if (!cuacaDropdownOpen || !pendingWeatherFocus.current) return undefined;

        let focusFrame;
        const frame = window.requestAnimationFrame(() => {
            focusFrame = window.requestAnimationFrame(() => {
                pendingWeatherFocus.current?.querySelector('.weather-dropdown button')?.focus();
                pendingWeatherFocus.current = null;
            });
        });

        return () => {
            window.cancelAnimationFrame(frame);
            window.cancelAnimationFrame(focusFrame);
        };
    }, [cuacaDropdownOpen]);

    const openProfileDropdown = () => {
        window.clearTimeout(profileCloseTimer.current);
        window.clearTimeout(dropdownCloseTimer.current);
        setCuacaDropdownOpen(false);
        setProfileDropdownOpen(true);
    };

    const openWeatherDropdown = () => {
        window.clearTimeout(dropdownCloseTimer.current);
        window.clearTimeout(profileCloseTimer.current);
        setProfileDropdownOpen(false);
        setCuacaDropdownOpen(true);
    };

    useEffect(() => {
        if (typeof document === 'undefined') return undefined;
        document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';

        return () => {
            document.body.style.overflow = '';
        };
    }, [mobileMenuOpen]);

    const navigateTo = (tab) => {
        window.clearTimeout(profileCloseTimer.current);
        window.clearTimeout(dropdownCloseTimer.current);
        setActiveTab(tab);
        setMobileMenuOpen(false);
        setProfileDropdownOpen(false);
        setCuacaDropdownOpen(false);
    };
    const navItemClass = (isActive, isMobile = false) => `flex min-h-11 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:min-h-0 lg:gap-1.5 lg:rounded-lg lg:px-3 lg:py-2 lg:text-[13px] ${
        isMobile ? 'w-full' : ''
    } ${
        isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50 hover:text-blue-700 lg:text-slate-600'
    }`;

    const navigation = (isMobile) => (
        <>
            <button type="button" onClick={() => navigateTo('beranda')} className={navItemClass(activeTab === 'beranda', isMobile)} aria-current={activeTab === 'beranda' ? 'page' : undefined}>Beranda</button>
            <div className="relative" onPointerEnter={(event) => {
                if (!isMobile && event.pointerType !== 'touch') openProfileDropdown();
            }} onPointerLeave={(event) => {
                if (!isMobile && event.pointerType !== 'touch') {
                    window.clearTimeout(profileCloseTimer.current);
                    profileCloseTimer.current = window.setTimeout(() => setProfileDropdownOpen(false), 200);
                }
            }} onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    window.clearTimeout(profileCloseTimer.current);
                    setProfileDropdownOpen(false);
                }
            }} onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && event.target === event.currentTarget.querySelector('button')) {
                    event.preventDefault();
                    if (profileDropdownOpen) {
                        event.currentTarget.querySelector('.weather-dropdown button')?.focus();
                    } else {
                        pendingProfileFocus.current = event.currentTarget;
                    }
                    openProfileDropdown();
                }
                if (event.key === 'Escape') {
                    event.stopPropagation();
                    pendingProfileFocus.current = null;
                    setProfileDropdownOpen(false);
                    event.currentTarget.querySelector('button').focus();
                }
            }}>
                <button type="button" onClick={() => { window.clearTimeout(profileCloseTimer.current); setCuacaDropdownOpen(false); setProfileDropdownOpen(!profileDropdownOpen); }} className={`${navItemClass(isProfileActive || profileDropdownOpen, isMobile)} ${isMobile ? 'justify-between' : ''}`} aria-expanded={profileDropdownOpen} aria-controls={isMobile ? 'mobile-profile-navigation' : 'profile-navigation'}>
                    Profil<ChevronDown className={`size-4 transition-transform lg:size-3.5 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                <div id={isMobile ? 'mobile-profile-navigation' : 'profile-navigation'} aria-hidden={!profileDropdownOpen} inert={!profileDropdownOpen} className={`weather-dropdown ${isMobile ? 'weather-dropdown-mobile' : 'weather-dropdown-desktop absolute left-0 top-full z-50 w-60 pt-2'} ${profileDropdownOpen ? 'is-open' : ''}`}>
                    <div className={isMobile ? 'min-h-0 overflow-hidden' : ''}>
                        <div className={isMobile ? 'mt-1 space-y-1 border-l-2 border-blue-100 pl-3 ml-2' : 'space-y-1 rounded-2xl border border-blue-100 bg-white p-2 shadow-xl shadow-blue-950/10'}>
                            {profileItems.map(({ tab, label, icon: Icon }) => (
                                <button key={tab} type="button" onClick={() => navigateTo(tab)} className={`${navItemClass(activeTab === tab, isMobile)} w-full text-left`} aria-current={activeTab === tab ? 'page' : undefined}><Icon className="size-4 shrink-0 text-blue-600" />{label}</button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            <div className="relative" onPointerEnter={(event) => {
                if (!isMobile && event.pointerType !== 'touch') openWeatherDropdown();
            }} onPointerLeave={(event) => {
                if (!isMobile && event.pointerType !== 'touch') {
                    window.clearTimeout(dropdownCloseTimer.current);
                    dropdownCloseTimer.current = window.setTimeout(() => setCuacaDropdownOpen(false), 200);
                }
            }} onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    window.clearTimeout(dropdownCloseTimer.current);
                    setCuacaDropdownOpen(false);
                }
            }} onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && event.target === event.currentTarget.querySelector('button')) {
                    event.preventDefault();
                    if (cuacaDropdownOpen) {
                        event.currentTarget.querySelector('.weather-dropdown button')?.focus();
                    } else {
                        pendingWeatherFocus.current = event.currentTarget;
                    }
                    openWeatherDropdown();
                }
                if (event.key === 'Escape') {
                    event.stopPropagation();
                    pendingWeatherFocus.current = null;
                    setCuacaDropdownOpen(false);
                    event.currentTarget.querySelector('button').focus();
                }
            }}>
                <button type="button" onClick={() => { window.clearTimeout(dropdownCloseTimer.current); setProfileDropdownOpen(false); setCuacaDropdownOpen(!cuacaDropdownOpen); }} className={`${navItemClass(isWeatherActive || cuacaDropdownOpen, isMobile)} ${isMobile ? 'justify-between' : ''}`} aria-expanded={cuacaDropdownOpen} aria-controls={isMobile ? 'mobile-weather-navigation' : 'weather-navigation'}>
                    Cuaca<ChevronDown className={`size-4 transition-transform lg:size-3.5 ${cuacaDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                <div id={isMobile ? 'mobile-weather-navigation' : 'weather-navigation'} aria-hidden={!cuacaDropdownOpen} inert={!cuacaDropdownOpen} className={`weather-dropdown ${isMobile ? 'weather-dropdown-mobile' : 'weather-dropdown-desktop absolute left-0 top-full z-50 w-64 pt-2'} ${cuacaDropdownOpen ? 'is-open' : ''}`}>
                    <div className={isMobile ? 'min-h-0 overflow-hidden' : ''}>
                    <div className={isMobile ? 'mt-1 space-y-1 border-l-2 border-blue-100 pl-3 ml-2' : 'space-y-1 rounded-2xl border border-blue-100 bg-white p-2 shadow-xl shadow-blue-950/10'}>
                        {weatherItems.map(({ tab, label, icon: Icon }) => (
                            <button key={tab} type="button" onClick={() => navigateTo(tab)} className={`${navItemClass(activeTab === tab, isMobile)} w-full text-left`} aria-current={activeTab === tab ? 'page' : undefined}><Icon className="size-4 shrink-0 text-blue-600" />{label}</button>
                        ))}
                    </div>
                    </div>
                </div>
            </div>
            {[{ tab: 'berita', label: 'Publikasi' }, { tab: 'ptsp', label: 'Layanan' }].map(({ tab, label }) => (
                <button key={tab} type="button" onClick={() => navigateTo(tab)} className={navItemClass(activeTab === tab, isMobile)} aria-current={activeTab === tab ? 'page' : undefined}>{label}</button>
            ))}
        </>
    );
    const contactLink = (isMobile = false) => (
        <a
            href="#kontak"
            onClick={() => { setMobileMenuOpen(false); setProfileDropdownOpen(false); setCuacaDropdownOpen(false); }}
            className={isMobile
                ? 'flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700'
                : 'inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'}
        >
            Kontak Kami
        </a>
    );

    return (
        <header className="sticky top-0 z-[1000] border-b border-slate-200 bg-white shadow-sm" onKeyDown={(event) => {
            if (event.key === 'Escape' && mobileMenuOpen) {
                setMobileMenuOpen(false);
                mobileButton.current?.focus();
            }
        }}>
            <TimeBar />
            <Container className="flex min-h-15 items-center justify-between gap-4 py-2 lg:grid lg:grid-cols-[1fr_auto_1fr]">
                <button type="button" onClick={() => navigateTo('beranda')} title="Kembali ke Beranda" className="flex min-w-0 cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-blue-600" aria-label={`${stationName} — Beranda`}>
                    <img src="/images/logo-bmkg-optimized.png" alt="Logo BMKG" width="32" height="40" fetchPriority="high" decoding="async" className="h-10 w-8 shrink-0 object-contain transition-transform duration-200 hover:scale-110 motion-reduce:transition-none" />
                    <span className="min-w-0 text-xs leading-snug xl:text-[13px]">
                        <span className="block font-bold text-slate-700">{stationParts?.[1] || stationName}</span>
                        {stationParts && <span className="mt-0.5 block font-medium text-slate-500">{stationParts[2]}</span>}
                    </span>
                </button>
                <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">{navigation(false)}</nav>
                <div className="hidden justify-self-end lg:block">{contactLink(false)}</div>
                <button ref={mobileButton} type="button" onClick={() => { setMobileMenuOpen(!mobileMenuOpen); setCuacaDropdownOpen(false); }} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 lg:hidden" aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation">
                    {mobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
                </button>
            </Container>
            {mobileMenuOpen && (
                <>
                    <div
                        className="fixed inset-0 top-[96px] z-[998] bg-slate-950/35 backdrop-blur-[1px] lg:hidden"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-hidden="true"
                    />
                    <nav id="mobile-navigation" aria-label="Navigasi seluler" className="relative z-[999] max-h-[calc(100dvh-6.5rem)] space-y-1.5 overflow-y-auto border-t border-slate-100 bg-white px-4 pb-5 pt-3 shadow-2xl lg:hidden">
                        {navigation(true)}
                        <div className="mt-3 border-t border-slate-100 pt-3">{contactLink(true)}</div>
                    </nav>
                </>
            )}
        </header>
    );
}
