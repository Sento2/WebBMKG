import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

function formatWarningDate(value) {
    if (!value) return '';

    const normalizedValue = String(value)
        .trim()
        .replace(' ', 'T')
        .replace(/\.(\d{3})\d+(?=Z$)/, '.$1');
    const date = new Date(normalizedValue);

    if (Number.isNaN(date.getTime())) return value;

    const parts = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Makassar',
    }).formatToParts(date);
    const formatted = Object.fromEntries(parts.map((part) => [part.type, part.value]));

    return `${formatted.day} ${formatted.month} ${formatted.year}, ${formatted.hour}:${formatted.minute} WITA`;
}

export default function WarningTicker() {
    const { berandaData } = useApp();
    const peringatan = berandaData?.peringatan;
    const isActive = Boolean(peringatan?.tampilkan_di_web);
    const level = peringatan?.level_bahaya?.toLowerCase();
    const isCritical = isActive && level === 'awas';
    const isAlert = isActive && !isCritical;
    const message = isActive
        ? [peringatan.judul_peringatan, peringatan.deskripsi_wilayah, peringatan.berlaku_mulai && `Berlaku: ${formatWarningDate(peringatan.berlaku_mulai)}`, peringatan.berlaku_sampai && `hingga ${formatWarningDate(peringatan.berlaku_sampai)}`].filter(Boolean).join(' | ')
        : 'Tidak ada peringatan dini cuaca saat ini. Seluruh wilayah Sulawesi Tengah terpantau aman.';
    const Icon = isActive ? AlertTriangle : CheckCircle2;
    const theme = isCritical
        ? { bar: 'bg-[#f04438] text-white', label: 'bg-[#c92f27]/85', title: 'Peringatan dini' }
        : isAlert
            ? { bar: 'bg-amber-500 text-white', label: 'bg-amber-600/70', title: 'Peringatan dini' }
            : { bar: 'bg-emerald-50 text-emerald-800', label: 'bg-emerald-100/60', title: 'Info terkini' };

    return (
        <div className={`flex min-h-11 w-full items-stretch overflow-hidden text-left text-xs font-medium ${theme.bar}`} role="status" aria-label={`${theme.title}: ${message}`}>
            <span className={`relative z-10 flex shrink-0 items-center gap-2 px-3 py-3 sm:px-5 ${theme.label}`}>
                <Icon className="size-4 shrink-0" />
                <span className="whitespace-nowrap uppercase">{theme.title}:</span>
            </span>
            {isActive ? <span className="flex min-w-0 flex-1 items-center overflow-hidden" aria-hidden="true">
                <span className="animate-marquee motion-reduce:animate-none">
                    {[0, 1].map((copy) => <span key={copy} className="shrink-0 whitespace-nowrap px-6">{message}</span>)}
                </span>
            </span> : <span className="flex min-w-0 flex-1 items-center px-4 py-2.5 text-[11px] leading-relaxed sm:text-xs" aria-hidden="true">{message}</span>}
        </div>
    );
}
