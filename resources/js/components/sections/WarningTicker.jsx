import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function WarningTicker() {
    const { berandaData, setActiveTab } = useApp();
    const peringatan = berandaData?.peringatan;
    const isActive = Boolean(peringatan?.tampilkan_di_web);
    const message = isActive
        ? [peringatan.judul_peringatan, peringatan.deskripsi_wilayah, peringatan.berlaku_mulai && `Berlaku: ${peringatan.berlaku_mulai}`, peringatan.berlaku_sampai && `hingga ${peringatan.berlaku_sampai}`, 'Klik untuk detail peringatan dini.'].filter(Boolean).join(' · ')
        : 'Pantau informasi cuaca dan pembaruan peringatan dini resmi BMKG.';
    const Icon = isActive ? AlertTriangle : Info;

    return (
        <button type="button" onClick={() => setActiveTab('peringatan')} className={`flex w-full items-stretch overflow-hidden text-left text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-sm ${isActive ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'}`} aria-label={`${isActive ? 'Peringatan dini' : 'Info terkini'}: ${message}`}>
            <span className="relative z-10 flex shrink-0 items-center gap-2 bg-black/15 px-3 py-3 sm:px-5">
                <Icon className="size-4 shrink-0" />
                <span className="uppercase">{isActive ? 'Peringatan Dini' : 'Info Terkini'}:</span>
            </span>
            <span className="flex min-w-0 flex-1 items-center overflow-hidden" aria-hidden="true">
                <span className="animate-marquee motion-reduce:animate-none">
                    {[0, 1].map((copy) => <span key={copy} className="shrink-0 whitespace-nowrap px-6">{message}</span>)}
                </span>
            </span>
        </button>
    );
}
