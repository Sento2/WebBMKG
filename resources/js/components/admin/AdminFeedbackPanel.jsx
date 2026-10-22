import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clipboard, ExternalLink, Mail, MessageSquareText, RefreshCw, X } from 'lucide-react';
import { fetchAdminKritikMasukanSheet } from '../../services/api';
import { isGformMode, isKritikGformMode, kritikConfig } from '../../config/ptsp';
import { AdminListSkeleton } from '../layout/LoadingSkeleton';

function sheetCellValue(row, header) {
    return row?.answers?.[header] ?? '';
}

function findAnswer(row, pattern) {
    const answer = Object.entries(row?.answers || {}).find(([header, value]) => pattern.test(header) && String(value).trim() !== '');

    return answer?.[1] || '';
}

function normaliseEmail(value) {
    return String(value || '').trim();
}

function localDateKey(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const values = Object.fromEntries(parts.map(({ type, value: partValue }) => [type, partValue]));

    return Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day));
}

function ageLabel(value, fallbackDays = null) {
    if (Number.isInteger(fallbackDays)) {
        if (fallbackDays === 0) return 'Hari ini';
        if (fallbackDays === 1) return 'Kemarin';
        return `${fallbackDays} hari lalu`;
    }
    const dateKey = localDateKey(value);
    const todayKey = localDateKey(new Date());
    if (dateKey === null || todayKey === null) return '';
    const days = Math.round((todayKey - dateKey) / 86400000);
    if (days === 0) return 'Hari ini';
    if (days === 1) return 'Kemarin';
    if (days > 1) return `${days} hari lalu`;

    return 'Mendatang';
}

function gmailUrl(row) {
    const email = normaliseEmail(row.email);
    if (!email) return '';

    const name = row.nama || findAnswer(row, /nama|name/i) || 'Bapak/Ibu';
    const message = findAnswer(row, /pesan|kritik|saran|keluhan|pertanyaan|masukan/i);
    const body = `Halo ${name},\n\nTerima kasih telah menyampaikan kritik dan masukan kepada BMKG Palu.\n\nMenanggapi pesan Anda:\n${message || '[Isi tanggapan di sini]'}\n\nTanggapan kami:\n[Isi tanggapan di sini]\n\nSalam,\nBMKG Palu`;
    const params = new URLSearchParams({ view: 'cm', fs: '1', to: email, su: 'Tanggapan Kritik & Masukan BMKG Palu', body });

    return `https://mail.google.com/mail/?${params.toString()}`;
}

function ActionDialog({ row, onClose }) {
    const [copied, setCopied] = useState(false);
    const email = normaliseEmail(row.email);
    const message = findAnswer(row, /pesan|kritik|saran|keluhan|pertanyaan|masukan/i);
    const emailLink = gmailUrl(row);

    const copyMessage = async () => {
        if (!message || !navigator.clipboard) return;
        await navigator.clipboard.writeText(message);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
    };

    return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="feedback-action-title" className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-3xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
                <div><p className="admin-eyebrow">Tindakan admin</p><h2 id="feedback-action-title" className="mt-1 text-xl font-black text-slate-950">Tanggapi kritik & masukan</h2><p className="mt-1 text-sm text-slate-500">Periksa isi masukan dan pilih kanal tanggapan yang tersedia.</p></div>
                <button type="button" onClick={onClose} aria-label="Tutup" className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><X className="size-5" /></button>
            </div>
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm"><span className="font-bold text-slate-950">{row.nama || findAnswer(row, /nama|name/i) || 'Nama tidak diisi'}</span>{row.waktu_masuk && <span className="text-slate-400">· {row.waktu_masuk}</span>}</div>
                <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-700">{message || 'Kolom pesan tidak terdeteksi. Lihat jawaban lengkap pada tabel Google Sheet.'}</p>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Email pengisi</p><p className="mt-2 break-all text-sm font-semibold text-slate-700">{email || 'Tidak dicantumkan'}</p></div>
                <div className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Kontak lain</p><p className="mt-2 break-all text-sm font-semibold text-slate-700">{row.whatsapp || 'Tidak dicantumkan'}</p></div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
                {emailLink ? <a href={emailLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-700"><Mail className="size-4" />Balas via Gmail</a> : <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-bold text-slate-400"><Mail className="size-4" />Email tidak tersedia</span>}
                {message && <button type="button" onClick={copyMessage} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"><Clipboard className="size-4" />{copied ? 'Pesan disalin' : 'Salin pesan'}</button>}
            </div>
            {!email && <p className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm leading-6 text-amber-800">Pengisi tidak mencantumkan email, sehingga balasan langsung tidak dapat dikirim. Gunakan informasi kontak lain jika tersedia.</p>}
        </section>
    </div>;
}

function SheetInbox({ data, loading, error, onRefresh, onAction }) {
    const headers = data?.headers || [];
    const rows = data?.rows || [];

    return <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
                <div className="flex flex-wrap items-center gap-2"><p className="admin-eyebrow">Data terbaru</p><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Google Sheet</span></div>
                <h2 className="mt-1 text-xl font-black text-slate-950">Kritik & masukan masuk</h2>
                <p className="admin-muted mt-1">Data berasal dari tab {data?.title || 'Kritik & Masukan'}.</p>
            </div>
            <button type="button" onClick={onRefresh} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-wait disabled:opacity-60"><RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />Muat ulang</button>
        </div>
        {error && <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {loading && <div className="mt-5"><AdminListSkeleton rows={3} /></div>}
        {!loading && !error && rows.length === 0 && <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Belum ada kritik atau masukan di Google Sheet.</div>}
        {!loading && !error && rows.length > 0 && <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{headers.map((header, index) => <th key={`${header}-${index}`} className="whitespace-nowrap px-4 py-3 font-bold">{header || `Kolom ${index + 1}`}</th>)}<th className="whitespace-nowrap px-4 py-3 font-bold">Aksi</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{rows.map((row, rowIndex) => <tr key={`${row.key || 'feedback'}-${rowIndex}`} className="align-top hover:bg-slate-50">
                    {headers.map((header, headerIndex) => { const value = sheetCellValue(row, header); const isDateColumn = /timestamp|waktu|tanggal|masuk/i.test(header); return <td key={`${header}-${headerIndex}`} className="max-w-[280px] whitespace-pre-line px-4 py-3 text-slate-700">{value || <span className="text-slate-300">—</span>}{isDateColumn && value && <span className="mt-1 block text-xs text-slate-400">{ageLabel(value, row.age_days)}</span>}</td>; })}
                    <td className="px-4 py-3"><button type="button" onClick={() => onAction(row)} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-bold text-white transition hover:bg-blue-700"><MessageSquareText className="size-4" />Tanggapi</button></td>
                </tr>)}</tbody>
            </table>
        </div>}
    </section>;
}

export default function AdminFeedbackPanel({ token }) {
    const [sheetData, setSheetData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedRow, setSelectedRow] = useState(null);
    const sheetEnabled = isKritikGformMode || (isGformMode && kritikConfig.sheetTab);

    const load = useCallback(async (refresh = false) => {
        if (!sheetEnabled) return;
        setLoading(true);
        setError('');
        try {
            setSheetData(await fetchAdminKritikMasukanSheet(token, refresh));
        } catch (exception) {
            setError(exception.message || 'Gagal mengambil kritik dan masukan dari Google Sheet');
        } finally {
            setLoading(false);
        }
    }, [sheetEnabled, token]);

    useEffect(() => { load(); }, [load]);

    const sheetLink = useMemo(() => kritikConfig.sheetTab || '', []);

    return <section>
        <div className="mb-6 flex items-start justify-between gap-4"><div><p className="admin-eyebrow">Suara pengguna</p><h1 className="admin-title">Kritik & Masukan</h1><p className="admin-muted mt-1">Pantau masukan langsung dari Google Sheet dan tanggapi jika kontak tersedia.</p></div><div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><MessageSquareText className="size-5" /></div></div>
        {sheetEnabled && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-800"><p>Masukan dikelola di Google Sheet. Data lama database tidak ditampilkan di panel ini.</p>{sheetLink && <a href={sheetLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-700"><ExternalLink className="size-4" />Buka di Google Sheets</a>}</div>}
        {!sheetEnabled && <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">Mode Google Sheet Kritik & Masukan belum aktif.</div>}
        {sheetEnabled && <SheetInbox data={sheetData} loading={loading} error={error} onRefresh={() => load(true)} onAction={setSelectedRow} />}
        {selectedRow && <ActionDialog row={selectedRow} onClose={() => setSelectedRow(null)} />}
    </section>;
}
