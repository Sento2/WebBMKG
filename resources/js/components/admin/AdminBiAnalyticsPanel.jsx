import React, { useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    ArrowDownToLine,
    BarChart3,
    CheckCircle2,
    Clock3,
    Database,
    FileSpreadsheet,
    Filter,
    Lightbulb,
    Pencil,
    Plus,
    Printer,
    RefreshCw,
    Search,
    Trash2,
    TrendingDown,
    TrendingUp,
    UploadCloud,
    Wallet,
    X,
} from 'lucide-react';
import {
    createAdminBiRecord,
    deleteAdminBiRecord,
    downloadAdminBiFile,
    fetchAdminBiRecords,
    fetchAdminBiSummary,
    importAdminBiCsv,
    syncAdminBiGoogleSheets,
    updateAdminBiRecord,
} from '../../services/api';

const SOURCE_LABELS = {
    google_sheet: 'Google Sheet',
    csv_import: 'Rekap Excel (CSV)',
    manual: 'Input Manual',
};

const SOURCE_BADGES = {
    google_sheet: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    csv_import: 'bg-blue-50 text-blue-700 border-blue-200',
    manual: 'bg-slate-100 text-slate-700 border-slate-200',
};

const INSIGHT_STYLES = {
    blue: 'border-blue-200 bg-blue-50/70 text-blue-950',
    amber: 'border-amber-200 bg-amber-50/80 text-amber-950',
    emerald: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
    red: 'border-red-200 bg-red-50/80 text-red-950',
    info: 'border-slate-200 bg-slate-50 text-slate-800',
};

const STATUS_BADGES = {
    Baru: 'bg-blue-50 text-blue-700',
    Diverifikasi: 'bg-violet-50 text-violet-700',
    'Billing dikirim': 'bg-amber-50 text-amber-700',
    Lunas: 'bg-emerald-50 text-emerald-700',
    'Data dikirim': 'bg-cyan-50 text-cyan-700',
    Ditolak: 'bg-red-50 text-red-700',
};

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));
}

function formatCompactRupiah(amount) {
    const value = Math.round(Number(amount || 0));
    if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(1)}M`;
    if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(1)}jt`;
    if (value >= 1_000) return `Rp ${Math.round(value / 1_000)}rb`;
    return `Rp ${value}`;
}

function GrowthBadge({ value, previousYear }) {
    if (value === null || value === undefined) return null;
    const positive = value >= 0;
    const Icon = positive ? TrendingUp : TrendingDown;

    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${positive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
            <Icon className="size-3" />
            {positive ? '+' : ''}{value}% vs {previousYear}
        </span>
    );
}

function niceAxisMax(rawMax, fallbackMax) {
    if (!rawMax || rawMax <= 0) return fallbackMax;
    const rawStep = rawMax / 4;
    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const normalized = rawStep / magnitude;
    let niceStep = magnitude;
    if (normalized > 5) niceStep = 10 * magnitude;
    else if (normalized > 2) niceStep = 5 * magnitude;
    else if (normalized > 1) niceStep = 2 * magnitude;
    return Math.max(4, Math.ceil(rawMax / (niceStep * 4)) * niceStep * 4);
}

function roundedTopBarPath(x, y, width, height, radius = 8) {
    const r = Math.min(radius, width / 2, height);
    const right = x + width;
    const bottom = y + height;
    return `M ${x} ${bottom} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} L ${right - r} ${y} Q ${right} ${y} ${right} ${y + r} L ${right} ${bottom} Z`;
}

function ServiceComparisonChart({ items, metric, selectedService, onSelectService }) {
    const [hovered, setHovered] = useState(null);
    const isPnbp = metric === 'pnbp';
    const sorted = useMemo(() => {
        const list = [...(items || [])];
        if (isPnbp) {
            return list.sort((a, b) => (b.realized_pnbp - a.realized_pnbp) || (b.requests - a.requests));
        }
        return list.sort((a, b) => (b.requests - a.requests) || (b.realized_pnbp - a.realized_pnbp));
    }, [items, isPnbp]);

    const rawMax = Math.max(0, ...sorted.map((item) => (isPnbp ? item.realized_pnbp : item.requests) || 0));
    const maxVal = niceAxisMax(rawMax, isPnbp ? 400_000 : 4);
    const hasAnyData = rawMax > 0;

    const width = 760;
    const height = 276;
    const padLeft = isPnbp ? 68 : 42;
    const padRight = 24;
    const padTop = 32;
    const padBottom = 56;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const slotW = sorted.length > 0 ? plotW / sorted.length : plotW;
    const barW = Math.min(54, Math.max(28, slotW * 0.48));
    const baseY = padTop + plotH;

    const bars = sorted.map((item, idx) => {
        const value = Number((isPnbp ? item.realized_pnbp : item.requests) || 0);
        const sharePct = isPnbp ? item.share_pnbp_pct : item.share_requests_pct;
        const barH = (value / maxVal) * plotH;
        const cx = padLeft + slotW * idx + slotW / 2;
        const isSelected = Boolean(selectedService) && selectedService === item.service_key;
        const words = String(item.service_label || '').split(' ');
        const line1 = words.length > 1 ? words.slice(0, Math.ceil(words.length / 2)).join(' ') : item.service_label;
        const line2 = words.length > 1 ? words.slice(Math.ceil(words.length / 2)).join(' ') : '';
        return { ...item, value, sharePct, barH, cx, isSelected, line1, line2 };
    });

    const activeBar = hovered !== null
        ? bars[hovered]
        : (selectedService ? bars.find((b) => b.isSelected) || null : null);

    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className={`inline-block size-2.5 rounded-sm ${isPnbp ? 'bg-emerald-500' : 'bg-blue-600'}`} />
                    {isPnbp ? 'Realisasi PNBP per Layanan (Rp)' : 'Jumlah Permohonan per Layanan'}
                </span>
                {activeBar ? (
                    <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-slate-800">
                        <strong>{activeBar.service_label}</strong>: {activeBar.requests} permohonan ({activeBar.share_requests_pct}%) · PNBP <strong className="text-emerald-700">{formatRupiah(activeBar.realized_pnbp)}</strong> ({activeBar.share_pnbp_pct}%)
                    </div>
                ) : (
                    <span>Klik batang layanan untuk filter data sesuai layanan tersebut</span>
                )}
            </div>

            <div className="relative overflow-x-auto">
                <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[560px] w-full select-none">
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                        const y = padTop + plotH * (1 - ratio);
                        return (
                            <g key={ratio}>
                                <line x1={padLeft} x2={width - padRight} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray={ratio === 0 ? undefined : '4 4'} />
                                <text x={padLeft - 10} y={y + 4} textAnchor="end" fontSize="10" fill={isPnbp ? '#059669' : '#64748b'}>
                                    {isPnbp ? formatCompactRupiah(maxVal * ratio) : Math.round(maxVal * ratio)}
                                </text>
                            </g>
                        );
                    })}

                    {bars.map((bar, idx) => {
                        const isHovered = hovered === idx;
                        const dimmed = Boolean(selectedService) && !bar.isSelected && !isHovered;
                        const isLeader = idx === 0 && bar.value > 0;
                        const fill = isPnbp
                            ? (bar.isSelected || isHovered ? '#047857' : dimmed ? '#a7f3d0' : isLeader ? '#059669' : '#34d399')
                            : (bar.isSelected || isHovered ? '#1d4ed8' : dimmed ? '#bfdbfe' : isLeader ? '#2563eb' : '#60a5fa');

                        const barHeight = bar.value > 0 ? Math.max(6, bar.barH) : 0;
                        const barTop = baseY - barHeight;

                        return (
                            <g
                                key={bar.service_key}
                                onMouseEnter={() => setHovered(idx)}
                                onMouseLeave={() => setHovered(null)}
                                onClick={() => onSelectService && onSelectService(bar.isSelected ? '' : bar.service_key)}
                                className="cursor-pointer"
                            >
                                <rect
                                    x={bar.cx - slotW / 2 + 6}
                                    y={padTop}
                                    width={Math.max(16, slotW - 12)}
                                    height={plotH}
                                    rx="10"
                                    fill={bar.isSelected ? (isPnbp ? '#ecfdf5' : '#eff6ff') : isHovered ? '#f8fafc' : 'transparent'}
                                />

                                {barHeight > 0 && (
                                    <path
                                        d={roundedTopBarPath(bar.cx - barW / 2, barTop, barW, barHeight, 8)}
                                        fill={fill}
                                    />
                                )}

                                <text
                                    x={bar.cx}
                                    y={barHeight > 0 ? barTop - 8 : baseY - 8}
                                    textAnchor="middle"
                                    fontSize="11"
                                    fontWeight="700"
                                    fill={bar.value > 0 ? (isPnbp ? '#047857' : '#0f172a') : '#94a3b8'}
                                >
                                    {isPnbp
                                        ? (bar.value > 0 ? formatCompactRupiah(bar.value) : 'Rp 0')
                                        : (bar.value > 0 ? `${bar.value} (${bar.sharePct}%)` : '0')}
                                </text>

                                <text
                                    x={bar.cx}
                                    y={baseY + 20}
                                    textAnchor="middle"
                                    fontSize="11"
                                    fontWeight={bar.isSelected || isHovered || isLeader ? '700' : '500'}
                                    fill={bar.isSelected ? (isPnbp ? '#047857' : '#1d4ed8') : isHovered ? '#0f172a' : '#475569'}
                                >
                                    <tspan x={bar.cx} dy="0">{bar.line1}</tspan>
                                    {bar.line2 && <tspan x={bar.cx} dy="14">{bar.line2}</tspan>}
                                </text>
                            </g>
                        );
                    })}
                </svg>

                {!hasAnyData && (
                    <div className="pointer-events-none absolute inset-x-0 top-[42%] flex justify-center">
                        <span className="rounded-full border border-slate-200 bg-white/95 px-3.5 py-1 text-xs font-semibold text-slate-500 shadow-sm">
                            Belum ada data untuk dibandingkan pada filter ini
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

const biCache = new Map();

const emptyRecordForm = {
    request_date: new Date().toISOString().slice(0, 10),
    service_key: 'klimatologi',
    applicant_name: '',
    organization: '',
    applicant_segment: 'Asuransi',
    status: 'Data dikirim',
    quantity: 1,
    pnbp_amount: 175000,
    billing_code: '',
    completed_at: '',
    ticket_code: '',
    notes: '',
};

export default function AdminBiAnalyticsPanel({ token }) {
    const initialFilters = { year: '', service: '', source: '', status: '', q: '' };
    const initialCache = biCache.get(JSON.stringify({ filters: initialFilters, page: 1 }));
    const [filters, setFilters] = useState(initialFilters);
    const [chartMetric, setChartMetric] = useState('requests');
    const [summary, setSummary] = useState(() => initialCache?.summary || null);
    const [recordsData, setRecordsData] = useState(() => initialCache?.recordsData || { items: [], meta: { page: 1, last_page: 1, total: 0 } });
    const [loading, setLoading] = useState(() => !initialCache);
    const [recordsLoading, setRecordsLoading] = useState(() => !initialCache);
    const [syncing, setSyncing] = useState(false);
    const [notice, setNotice] = useState(null);

    const [importOpen, setImportOpen] = useState(false);
    const [csvFile, setCsvFile] = useState(null);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState(null);

    const [recordModalOpen, setRecordModalOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [recordForm, setRecordForm] = useState(emptyRecordForm);
    const [savingRecord, setSavingRecord] = useState(false);

    const loadAll = async (nextFilters = filters, page = 1, { force = false } = {}) => {
        const cacheKey = JSON.stringify({ filters: nextFilters, page });
        const cached = !force ? biCache.get(cacheKey) : null;
        if (cached) {
            setSummary(cached.summary);
            setRecordsData(cached.recordsData);
            setLoading(false);
            setRecordsLoading(false);
        } else {
            if (!summary) setLoading(true);
            setRecordsLoading(true);
        }

        try {
            const [sumRes, recRes] = await Promise.all([
                fetchAdminBiSummary(token, nextFilters),
                fetchAdminBiRecords(token, { ...nextFilters, page }),
            ]);
            const nextSummary = sumRes.data || sumRes;
            const nextRecords = {
                items: recRes.data || [],
                meta: recRes.meta || { page: 1, last_page: 1, total: 0 },
            };
            biCache.set(cacheKey, { summary: nextSummary, recordsData: nextRecords });
            setSummary(nextSummary);
            setRecordsData(nextRecords);
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal memuat dashboard analitik BI.' });
        } finally {
            setLoading(false);
            setRecordsLoading(false);
        }
    };

    const loadRecordsPage = async (page) => {
        setRecordsLoading(true);
        try {
            const recRes = await fetchAdminBiRecords(token, { ...filters, page });
            setRecordsData({
                items: recRes.data || [],
                meta: recRes.meta || { page, last_page: 1, total: 0 },
            });
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal memuat tabel transaksi.' });
        } finally {
            setRecordsLoading(false);
        }
    };

    useEffect(() => {
        loadAll(filters, 1);
    }, [token]);

    const applyFilterChange = (patch) => {
        const next = { ...filters, ...patch };
        setFilters(next);
        loadAll(next, 1);
    };

    const handleSyncSheets = async () => {
        setSyncing(true);
        setNotice(null);
        try {
            const result = await syncAdminBiGoogleSheets(token);
            biCache.clear();
            setNotice({ type: 'success', text: result.message || 'Sinkronisasi Google Sheet berhasil.' });
            await loadAll(filters, 1, { force: true });
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Sinkronisasi Google Sheet gagal.' });
        } finally {
            setSyncing(false);
        }
    };

    const handleDownloadFile = async (endpoint, filename, withFilters = false) => {
        try {
            const blob = await downloadAdminBiFile(token, endpoint, withFilters ? filters : {});
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = filename;
            anchor.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal mengunduh file.' });
        }
    };

    const handleImportSubmit = async (event) => {
        event.preventDefault();
        if (!csvFile) return;
        setImporting(true);
        setImportResult(null);
        setNotice(null);
        try {
            const result = await importAdminBiCsv(token, csvFile);
            biCache.clear();
            setImportResult(result.data || null);
            setNotice({ type: 'success', text: result.message || 'Import CSV berhasil.' });
            setCsvFile(null);
            await loadAll(filters, 1, { force: true });
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Import CSV gagal.' });
        } finally {
            setImporting(false);
        }
    };

    const catalog = summary?.catalog || [];
    const availableYears = summary?.available_years || [new Date().getFullYear()];
    const catalogByKey = useMemo(() => Object.fromEntries(catalog.map((item) => [item.key, item])), [catalog]);

    const openCreateModal = () => {
        setEditingRecord(null);
        setRecordForm(emptyRecordForm);
        setRecordModalOpen(true);
    };

    const openEditModal = (record) => {
        setEditingRecord(record);
        setRecordForm({
            request_date: String(record.request_date || '').slice(0, 10),
            service_key: record.service_key || 'klimatologi',
            applicant_name: record.applicant_name || '',
            organization: record.organization || '',
            applicant_segment: record.applicant_segment || 'Umum',
            status: record.status || 'Baru',
            quantity: record.quantity || 1,
            pnbp_amount: record.pnbp_amount ?? 0,
            billing_code: record.billing_code || '',
            completed_at: record.completed_at ? String(record.completed_at).slice(0, 10) : '',
            ticket_code: record.ticket_code || '',
            notes: record.notes || '',
        });
        setRecordModalOpen(true);
    };

    const handleServiceChangeInForm = (serviceKey) => {
        const meta = catalogByKey[serviceKey];
        const qty = Math.max(1, Number(recordForm.quantity || 1));
        setRecordForm((prev) => ({
            ...prev,
            service_key: serviceKey,
            applicant_segment: meta?.default_segment || prev.applicant_segment,
            pnbp_amount: serviceKey === 'data-akademik' ? 0 : (meta ? meta.unit_price * qty : prev.pnbp_amount),
        }));
    };

    const handleSaveRecord = async (event) => {
        event.preventDefault();
        setSavingRecord(true);
        setNotice(null);
        try {
            const payload = {
                ...recordForm,
                quantity: Math.max(1, Number(recordForm.quantity || 1)),
                pnbp_amount: recordForm.service_key === 'data-akademik' ? 0 : Math.max(0, Number(recordForm.pnbp_amount || 0)),
                completed_at: recordForm.completed_at || null,
            };
            if (editingRecord) {
                const res = await updateAdminBiRecord(token, editingRecord.id, payload);
                setNotice({ type: 'success', text: res.message || 'Data transaksi diperbarui.' });
            } else {
                const res = await createAdminBiRecord(token, payload);
                setNotice({ type: 'success', text: res.message || 'Data transaksi ditambahkan.' });
            }
            biCache.clear();
            setRecordModalOpen(false);
            setEditingRecord(null);
            await loadAll(filters, recordsData.meta.page || 1, { force: true });
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal menyimpan data transaksi.' });
        } finally {
            setSavingRecord(false);
        }
    };

    const handleDeleteRecord = async (record) => {
        if (!window.confirm(`Hapus catatan analitik ${record.service_label} (${record.applicant_name || record.ticket_code || '#' + record.id})?`)) {
            return;
        }
        try {
            await deleteAdminBiRecord(token, record.id);
            biCache.clear();
            setNotice({ type: 'success', text: 'Data transaksi berhasil dihapus.' });
            await loadAll(filters, 1, { force: true });
        } catch (err) {
            setNotice({ type: 'error', text: err.message || 'Gagal menghapus data transaksi.' });
        }
    };

    const kpis = summary?.kpis || {};
    const byService = summary?.by_service || [];
    const bySegment = summary?.by_segment || [];
    const funnelStages = summary?.funnel?.stages || [];
    const quarters = summary?.seasonality?.by_quarter || [];
    const insights = summary?.insights || [];
    const maxServiceReq = Math.max(1, ...byService.map((item) => item.requests || 0));
    const maxServicePnbp = Math.max(1, ...byService.map((item) => item.realized_pnbp || 0));

    const activeFilterLabel = [
        filters.year ? `Tahun ${filters.year}` : 'Semua Tahun',
        filters.service ? (catalog.find((item) => item.key === filters.service)?.label || filters.service) : 'Semua Layanan',
        filters.status ? `Status: ${filters.status}` : null,
    ].filter(Boolean).join(' · ');

    const printedAtLabel = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
    }).format(new Date());

    return (
        <section className="bi-print-root space-y-6 print:space-y-4">
            {/* Official BMKG Kop Laporan (hanya muncul saat Cetak / Simpan PDF) */}
            <div className="hidden items-center justify-between gap-4 border-b-2 border-slate-900 pb-3 print:flex">
                <div className="flex items-center gap-3">
                    <img src="/images/logo-bmkg-optimized.png" alt="Logo BMKG" className="h-12 w-10 object-contain" />
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
                            Badan Meteorologi, Klimatologi, dan Geofisika
                        </p>
                        <p className="text-sm font-black uppercase text-slate-950">
                            Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu
                        </p>
                        <p className="text-[11px] font-semibold text-blue-700">
                            Laporan Analitik & Performa Layanan Data (PTSP)
                        </p>
                    </div>
                </div>
                <div className="text-right text-[10px] text-slate-500">
                    <p className="font-bold text-slate-800">{activeFilterLabel}</p>
                    <p className="mt-0.5">Dicetak: {printedAtLabel} WITA</p>
                </div>
            </div>

            {/* Header & ETL Controls */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm xl:flex-row xl:items-center print:hidden">
                <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">Kecerdasan Bisnis (BI) · PTSP BMKG Palu</p>
                    <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Analitik & Performa Layanan Data</h2>
                    <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                        Gabungkan rekap historis Excel dan data berjalan Google Sheet untuk melihat produk data paling diminati, realisasi PNBP, pola musiman, dan dukungan keputusan layanan.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                    <button
                        type="button"
                        onClick={handleSyncSheets}
                        disabled={syncing}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                    >
                        <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />
                        {syncing ? 'Menyinkronkan...' : 'Sinkron Google Sheet'}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setImportOpen(true); setImportResult(null); }}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <UploadCloud className="size-4" />
                        Import Excel (.xlsx / .csv)
                    </button>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                        <Plus className="size-4" />
                        Catat Manual
                    </button>
                    <button
                        type="button"
                        onClick={() => handleDownloadFile('export.csv', 'laporan-bi-layanan-bmkg.csv', true)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                        <ArrowDownToLine className="size-4" />
                        Ekspor CSV
                    </button>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                        <Printer className="size-4" />
                        Cetak / PDF
                    </button>
                </div>
            </div>

            {notice && (
                <div className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-sm font-medium ${notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    <div className="flex items-center gap-2">
                        {notice.type === 'success' ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
                        <span>{notice.text}</span>
                    </div>
                    <button type="button" onClick={() => setNotice(null)} className="rounded p-1 hover:bg-black/5"><X className="size-4" /></button>
                </div>
            )}

            {/* OLAP Filter Bar */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm print:hidden">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-400">
                        <Filter className="size-3.5" />
                        Filter OLAP
                    </span>
                    <select
                        value={filters.year}
                        onChange={(event) => applyFilterChange({ year: event.target.value })}
                        className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
                    >
                        <option value="">Semua Tahun</option>
                        {availableYears.map((year) => (
                            <option key={year} value={year}>Tahun {year}</option>
                        ))}
                    </select>
                    <select
                        value={filters.service}
                        onChange={(event) => applyFilterChange({ service: event.target.value })}
                        className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
                    >
                        <option value="">Semua Produk Layanan</option>
                        {catalog.map((item) => (
                            <option key={item.key} value={item.key}>{item.label}</option>
                        ))}
                    </select>
                    <select
                        value={filters.source}
                        onChange={(event) => applyFilterChange({ source: event.target.value })}
                        className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
                    >
                        <option value="">Semua Sumber Data</option>
                        <option value="google_sheet">Google Sheet (Berjalan)</option>
                        <option value="csv_import">Rekap Excel / CSV (Historis)</option>
                        <option value="manual">Input Manual</option>
                    </select>
                    <select
                        value={filters.status}
                        onChange={(event) => applyFilterChange({ status: event.target.value })}
                        className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
                    >
                        <option value="">Semua Status</option>
                        {(summary?.statuses || []).map((status) => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                    {(filters.year || filters.service || filters.source || filters.status || filters.q) && (
                        <button
                            type="button"
                            onClick={() => {
                                const reset = { year: '', service: '', source: '', status: '', q: '' };
                                setFilters(reset);
                                loadAll(reset, 1);
                            }}
                            className="text-xs font-bold text-blue-600 hover:underline"
                        >
                            Reset filter
                        </button>
                    )}
                    <div className="ml-auto flex items-center gap-2 text-xs text-slate-400">
                        <Database className="size-3.5" />
                        <span>
                            GSheet: <strong>{summary?.sources_breakdown?.google_sheet || 0}</strong> · Excel/CSV: <strong>{summary?.sources_breakdown?.csv_import || 0}</strong> · Manual: <strong>{summary?.sources_breakdown?.manual || 0}</strong>
                        </span>
                    </div>
                </div>
            </div>

            {/* 4 Executive KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-4 print:gap-2.5 print:break-inside-avoid">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm print:rounded-xl print:p-3 print:shadow-none">
                    <div className="flex items-center justify-between">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Wallet className="size-5" /></span>
                        <GrowthBadge value={kpis.yoy?.pnbp_growth_pct} previousYear={kpis.yoy?.previous_year} />
                    </div>
                    <p className="mt-4 text-2xl font-black tracking-tight text-slate-950">{loading ? '—' : formatRupiah(kpis.realized_pnbp)}</p>
                    <p className="mt-1 text-sm font-bold text-slate-700">Realisasi PNBP</p>
                    <p className="mt-1 text-xs text-slate-500">
                        Tertunda (Billing): <strong className="text-amber-700">{formatRupiah(kpis.pending_pnbp)}</strong> ({kpis.pending_billing_count || 0})
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><BarChart3 className="size-5" /></span>
                        <GrowthBadge value={kpis.yoy?.requests_growth_pct} previousYear={kpis.yoy?.previous_year} />
                    </div>
                    <p className="mt-4 text-2xl font-black tracking-tight text-slate-950">{loading ? '—' : (kpis.total_requests || 0)}</p>
                    <p className="mt-1 text-sm font-bold text-slate-700">Total Permohonan</p>
                    <p className="mt-1 text-xs text-slate-500">
                        Berbayar: <strong className="text-slate-800">{kpis.paid_service_requests || 0}</strong> · Gratis Rp 0: <strong className="text-blue-700">{kpis.free_service_requests || 0}</strong>
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600"><CheckCircle2 className="size-5" /></span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                            {kpis.completed_count || 0} selesai
                        </span>
                    </div>
                    <p className="mt-4 text-2xl font-black tracking-tight text-slate-950">{loading ? '—' : `${kpis.completion_rate || 0}%`}</p>
                    <p className="mt-1 text-sm font-bold text-slate-700">Tingkat Penyelesaian</p>
                    <p className="mt-1 text-xs text-slate-500">
                        Ditolak: <strong className="text-red-600">{kpis.rejected_count || 0}</strong> ({kpis.rejection_rate || 0}%)
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Clock3 className="size-5" /></span>
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">SLA PTSP</span>
                    </div>
                    <p className="mt-4 text-2xl font-black tracking-tight text-slate-950">
                        {loading ? '—' : (kpis.avg_lead_time_days !== null && kpis.avg_lead_time_days !== undefined ? `${kpis.avg_lead_time_days} hari` : '—')}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-700">Rata-rata Waktu Layanan</p>
                    <p className="mt-1 text-xs text-slate-500">Durasi dari masuk hingga selesai</p>
                </div>
            </div>

            {/* Diagnostic & Prescriptive BI Insights */}
            {insights.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                        <Lightbulb className="size-5 text-amber-500" />
                        <h3 className="text-base font-black text-slate-900">Insight & Rekomendasi Keputusan Bisnis</h3>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                        {insights.map((item, index) => (
                            <div key={index} className={`rounded-xl border p-4 ${INSIGHT_STYLES[item.tone] || INSIGHT_STYLES.info}`}>
                                <p className="text-xs font-black uppercase tracking-wide">{item.title}</p>
                                <p className="mt-1.5 text-sm leading-relaxed opacity-90">{item.detail}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Service Comparison Bar Chart */}
            {byService.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Perbandingan Antar Layanan</p>
                            <h3 className="mt-0.5 text-lg font-black text-slate-900">
                                {chartMetric === 'pnbp' ? 'Perbandingan Kontribusi PNBP per Layanan' : 'Perbandingan Volume Permohonan per Layanan'}
                            </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 print:hidden">
                            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1" role="tablist" aria-label="Pilih metrik perbandingan layanan">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={chartMetric === 'requests'}
                                    onClick={() => setChartMetric('requests')}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-bold outline-none transition focus-visible:ring-2 focus-visible:ring-blue-500 ${chartMetric === 'requests' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                                >
                                    Volume Permohonan
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={chartMetric === 'pnbp'}
                                    onClick={() => setChartMetric('pnbp')}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-bold outline-none transition focus-visible:ring-2 focus-visible:ring-emerald-500 ${chartMetric === 'pnbp' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                                >
                                    Kontribusi PNBP
                                </button>
                            </div>
                            {filters.service && (
                                <button
                                    type="button"
                                    onClick={() => applyFilterChange({ service: '' })}
                                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                                >
                                    <span>Layanan: {catalogByKey[filters.service]?.label || filters.service}</span>
                                    <X className="size-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                    <ServiceComparisonChart
                        items={byService}
                        metric={chartMetric}
                        selectedService={filters.service}
                        onSelectService={(service) => applyFilterChange({ service })}
                    />
                </div>
            )}

            {/* Product Volume vs PNBP + Funnel */}
            <div className="grid gap-6 lg:grid-cols-[1.35fr_0.95fr]">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Analisis Produk Layanan</p>
                    <h3 className="mt-0.5 text-lg font-black text-slate-900">Volume Permintaan vs Kontribusi PNBP</h3>
                    <div className="mt-5 space-y-4">
                        {byService.map((item) => (
                            <div key={item.service_key} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-black text-slate-900">{item.service_label}</p>
                                        <p className="text-[11px] text-slate-400">
                                            Tarif dasar: {item.unit_price === 0 ? 'Rp 0 (Gratis)' : `${formatRupiah(item.unit_price)} / ${item.unit}`}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-black text-emerald-700">{formatRupiah(item.realized_pnbp)}</p>
                                        <p className="text-[11px] font-semibold text-slate-500">{item.requests} permohonan ({item.share_requests_pct}%)</p>
                                    </div>
                                </div>
                                <div className="mt-3 space-y-1.5">
                                    <div className="flex items-center gap-2 text-[11px]">
                                        <span className="w-16 shrink-0 font-semibold text-slate-500">Volume</span>
                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                                            <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.max(item.requests > 0 ? 4 : 0, (item.requests / maxServiceReq) * 100)}%` }} />
                                        </div>
                                        <span className="w-10 text-right font-bold text-slate-700">{item.share_requests_pct}%</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px]">
                                        <span className="w-16 shrink-0 font-semibold text-slate-500">PNBP</span>
                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(item.realized_pnbp > 0 ? 4 : 0, (item.realized_pnbp / maxServicePnbp) * 100)}%` }} />
                                        </div>
                                        <span className="w-10 text-right font-bold text-emerald-700">{item.share_pnbp_pct}%</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Funnel */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Diagnostik Proses</p>
                        <h3 className="mt-0.5 text-lg font-black text-slate-900">Funnel Konversi Layanan</h3>
                        <div className="mt-5 space-y-3">
                            {funnelStages.map((stage) => (
                                <div key={stage.key}>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-slate-700">
                                            {stage.label}
                                            {stage.scope && <span className="ml-1.5 font-normal text-slate-400">({stage.scope})</span>}
                                        </span>
                                        <span className="font-black text-slate-900">{stage.count} <span className="font-semibold text-slate-400">({stage.pct}%)</span></span>
                                    </div>
                                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                                        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style={{ width: `${Math.max(stage.count > 0 ? 5 : 0, stage.pct)}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Segments & Quarterly */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Segmentasi & Kuartal</p>
                        <h3 className="mt-0.5 text-lg font-black text-slate-900">Segmen Pemohon</h3>
                        <div className="mt-4 space-y-2.5">
                            {bySegment.length === 0 ? (
                                <p className="text-sm text-slate-400">Belum ada data segmen.</p>
                            ) : bySegment.map((seg) => (
                                <div key={seg.segment} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                                    <div>
                                        <p className="font-bold text-slate-800">{seg.segment}</p>
                                        <p className="text-slate-400">{seg.requests} permohonan ({seg.share_pct}%)</p>
                                    </div>
                                    <span className="font-black text-emerald-700">{formatRupiah(seg.realized_pnbp)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-4">
                            <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-400">Ringkasan Kuartalan</p>
                            <div className="grid grid-cols-2 gap-2">
                                {quarters.map((q) => (
                                    <div key={q.quarter} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                        <p className="text-[11px] font-bold text-slate-500">{q.label}</p>
                                        <p className="mt-1 text-base font-black text-slate-900">{q.requests} <span className="text-[11px] font-normal text-slate-400">req</span></p>
                                        <p className="text-xs font-bold text-emerald-700">{formatCompactRupiah(q.realized_pnbp)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Drill-down Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
                    <div>
                        <h3 className="text-base font-black text-slate-900">Data Transaksi Analitik (Drill-Down)</h3>
                        <p className="text-xs text-slate-500">Klik Edit untuk melengkapi nominal PNBP riil dari Simponi atau tanggal selesai.</p>
                    </div>
                    <label className="relative block w-full sm:w-72 print:hidden">
                        <Search className="absolute left-3 top-3 size-4 text-slate-400" />
                        <input
                            value={filters.q}
                            onChange={(event) => setFilters((prev) => ({ ...prev, q: event.target.value }))}
                            onKeyDown={(event) => event.key === 'Enter' && loadRecordsPage(1)}
                            placeholder="Cari nama, instansi, tiket..."
                            className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white"
                        />
                    </label>
                </div>

                <div className="overflow-x-auto">
                    {recordsLoading ? (
                        <div className="p-8 text-center text-sm text-slate-400">Memuat data transaksi...</div>
                    ) : recordsData.items.length === 0 ? (
                        <div className="p-10 text-center">
                            <FileSpreadsheet className="mx-auto size-10 text-slate-300" />
                            <p className="mt-3 text-sm font-bold text-slate-700">Belum ada data di gudang analitik</p>
                            <p className="mt-1 text-xs text-slate-400">Klik &ldquo;Sinkron Google Sheet&rdquo;, &ldquo;Import Rekap Excel (CSV)&rdquo;, atau &ldquo;Catat Manual&rdquo; di atas untuk memulai.</p>
                        </div>
                    ) : (
                        <table className="min-w-[960px] w-full text-left text-sm">
                            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-3.5">Tanggal</th>
                                    <th className="px-5 py-3.5">Layanan</th>
                                    <th className="px-5 py-3.5">Pemohon & Segmen</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Nominal PNBP</th>
                                    <th className="px-5 py-3.5">Sumber</th>
                                    <th className="px-5 py-3.5 text-right print:hidden">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recordsData.items.map((row) => (
                                    <tr key={row.id} className="hover:bg-slate-50/70">
                                        <td className="whitespace-nowrap px-5 py-3.5">
                                            <p className="font-bold text-slate-800">{String(row.request_date || '').slice(0, 10)}</p>
                                            {row.ticket_code && <p className="text-xs font-mono text-blue-600">{row.ticket_code}</p>}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <p className="font-bold text-slate-800">{row.service_label}</p>
                                            <p className="text-xs text-slate-400">Qty: {row.quantity}{row.lead_time_days !== null ? ` · SLA ${row.lead_time_days} hr` : ''}</p>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-slate-800">{row.applicant_name || '—'}</p>
                                            <p className="text-xs text-slate-400">{row.organization ? `${row.organization} · ` : ''}{row.applicant_segment}</p>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGES[row.status] || 'bg-slate-100 text-slate-600'}`}>
                                                {row.status}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                            <p className="font-black text-slate-900">{formatRupiah(row.pnbp_amount)}</p>
                                            {row.is_estimated_amount && (
                                                <span className="text-[10px] font-semibold text-amber-600">Estimasi tarif</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${SOURCE_BADGES[row.source] || SOURCE_BADGES.manual}`}>
                                                {SOURCE_LABELS[row.source] || row.source}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-right print:hidden">
                                            <div className="flex justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(row)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                                                >
                                                    <Pencil className="size-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteRecord(row)}
                                                    className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                                                    aria-label="Hapus catatan"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {recordsData.meta.last_page > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs print:hidden">
                        <button
                            type="button"
                            disabled={recordsData.meta.page <= 1}
                            onClick={() => loadRecordsPage(recordsData.meta.page - 1)}
                            className="rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-600 disabled:opacity-40"
                        >
                            Sebelumnya
                        </button>
                        <span className="text-slate-500">
                            Halaman {recordsData.meta.page} dari {recordsData.meta.last_page} ({recordsData.meta.total} data)
                        </span>
                        <button
                            type="button"
                            disabled={recordsData.meta.page >= recordsData.meta.last_page}
                            onClick={() => loadRecordsPage(recordsData.meta.page + 1)}
                            className="rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-600 disabled:opacity-40"
                        >
                            Berikutnya
                        </button>
                    </div>
                )}
            </div>

            {/* Modal Import CSV */}
            {importOpen && (
                <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && setImportOpen(false)}>
                    <form onSubmit={handleImportSubmit} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <div className="flex items-center gap-2.5">
                                <UploadCloud className="size-5 text-blue-600" />
                                <h3 className="text-base font-black text-slate-900">Import Rekap Excel (.xlsx / .csv)</h3>
                            </div>
                            <button type="button" onClick={() => setImportOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button>
                        </div>

                        <div className="mt-4 space-y-4 text-sm">
                            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-relaxed text-blue-900">
                                <p className="font-bold">Cara memasukkan rekapan Excel layanan:</p>
                                <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                                    <li>Langsung unggah file Excel asli (<strong>.xlsx</strong>) milik staf layanan — format <em>Daftar Permintaan Pelayanan Jasa</em> BMKG Palu otomatis dikenali tanpa perlu diubah.</li>
                                    <li>Atau gunakan file <strong>.csv</strong> dengan minimal kolom tanggal (<code>TANGGAL TERIMA SURAT</code> / <code>tanggal</code>) dan layanan (<code>JENIS DATA</code> / <code>layanan</code>).</li>
                                    <li>Data yang sama aman di-import ulang tanpa membuat duplikat.</li>
                                </ol>
                                <button
                                    type="button"
                                    onClick={() => handleDownloadFile('template.csv', 'template-rekap-layanan-bmkg.csv')}
                                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm hover:bg-blue-100"
                                >
                                    <ArrowDownToLine className="size-3.5" />
                                    Unduh Template CSV
                                </button>
                            </div>

                            <label className="block">
                                <span className="text-xs font-bold text-slate-700">Pilih File Excel (.xlsx) atau CSV (.csv)</span>
                                <input
                                    type="file"
                                    accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain"
                                    required
                                    onChange={(event) => setCsvFile(event.target.files?.[0] || null)}
                                    className="mt-2 block w-full rounded-xl border border-slate-300 p-2.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:font-bold file:text-blue-700 hover:file:bg-blue-100"
                                />
                            </label>

                            {importResult && (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                                    <p className="font-bold">Hasil ETL Import:</p>
                                    <p className="mt-1">Total baris: {importResult.total_rows} · Ditambah: <strong>{importResult.inserted}</strong> · Diperbarui: <strong>{importResult.updated}</strong> · Dilewati: <strong>{importResult.skipped}</strong></p>
                                    {importResult.errors?.length > 0 && (
                                        <ul className="mt-2 list-disc space-y-0.5 pl-4 text-red-700">
                                            {importResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                                        </ul>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button type="button" onClick={() => setImportOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Tutup</button>
                            <button type="submit" disabled={!csvFile || importing} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50">
                                {importing && <RefreshCw className="size-3.5 animate-spin" />}
                                {importing ? 'Memproses ETL...' : 'Mulai Import'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal Tambah / Edit Manual */}
            {recordModalOpen && (
                <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && setRecordModalOpen(false)}>
                    <form onSubmit={handleSaveRecord} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3 className="text-base font-black text-slate-900">
                                {editingRecord ? 'Edit Data Transaksi Analitik' : 'Catat Transaksi Layanan Manual'}
                            </h3>
                            <button type="button" onClick={() => setRecordModalOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Tanggal Permohonan *
                                <input type="date" required value={recordForm.request_date} onChange={(e) => setRecordForm({ ...recordForm, request_date: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Produk Layanan *
                                <select value={recordForm.service_key} onChange={(e) => handleServiceChangeInForm(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                                    {catalog.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
                                </select>
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Nama Pemohon
                                <input type="text" value={recordForm.applicant_name} onChange={(e) => setRecordForm({ ...recordForm, applicant_name: e.target.value })} placeholder="Nama pemohon" className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Instansi / Universitas
                                <input type="text" value={recordForm.organization} onChange={(e) => setRecordForm({ ...recordForm, organization: e.target.value })} placeholder="Contoh: Untad / PT Asuransi..." className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Segmen Pemohon
                                <select value={recordForm.applicant_segment} onChange={(e) => setRecordForm({ ...recordForm, applicant_segment: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                                    {(summary?.segments || []).map((seg) => <option key={seg} value={seg}>{seg}</option>)}
                                </select>
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Status *
                                <select value={recordForm.status} onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                                    {(summary?.statuses || []).map((st) => <option key={st} value={st}>{st}</option>)}
                                </select>
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Jumlah Unit (hari/lokasi/buku)
                                <input type="number" min={1} value={recordForm.quantity} onChange={(e) => setRecordForm({ ...recordForm, quantity: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Nominal PNBP Riil (Rp)
                                <input
                                    type="number"
                                    min={0}
                                    disabled={recordForm.service_key === 'data-akademik'}
                                    value={recordForm.service_key === 'data-akademik' ? 0 : recordForm.pnbp_amount}
                                    onChange={(e) => setRecordForm({ ...recordForm, pnbp_amount: e.target.value })}
                                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal disabled:bg-slate-100"
                                />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Kode Billing (Opsional)
                                <input type="text" value={recordForm.billing_code} onChange={(e) => setRecordForm({ ...recordForm, billing_code: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                                Tanggal Selesai (untuk SLA)
                                <input type="date" value={recordForm.completed_at} onChange={(e) => setRecordForm({ ...recordForm, completed_at: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                            <label className="grid gap-1.5 text-xs font-bold text-slate-700 sm:col-span-2">
                                Catatan
                                <textarea rows={2} value={recordForm.notes} onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                            </label>
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button type="button" onClick={() => setRecordModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Batal</button>
                            <button type="submit" disabled={savingRecord} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50">
                                {savingRecord && <RefreshCw className="size-3.5 animate-spin" />}
                                Simpan Data
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
}
