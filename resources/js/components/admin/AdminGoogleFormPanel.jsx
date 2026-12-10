import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ArrowDownToLine, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, Copy, ExternalLink, Eye, FileSpreadsheet, Info, Mail, MessageCircle, Pencil, RefreshCw, Search, X } from 'lucide-react';
import { fetchAdminDriveFile, fetchAdminGformDetail, fetchAdminGformInbox, fetchAdminGoogleFormConfig, downloadAdminGformExport, updateAdminGoogleForm } from '../../services/api';
import { maskPtspLink, ptspConfig } from '../../config/ptsp';

const STATUSES = ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim', 'Ditolak'];
const FREE_SERVICE_STATUSES = ['Baru', 'Diverifikasi', 'Data dikirim', 'Ditolak'];
const STATUS_STYLES = {
    Baru: 'bg-blue-50 text-blue-700 ring-blue-100',
    Diverifikasi: 'bg-violet-50 text-violet-700 ring-violet-100',
    'Billing dikirim': 'bg-amber-50 text-amber-700 ring-amber-100',
    Lunas: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    'Data dikirim': 'bg-cyan-50 text-cyan-700 ring-cyan-100',
    Ditolak: 'bg-red-50 text-red-700 ring-red-100',
};
const SERVICE_ORDER = ['data-akademik', 'klimatologi', 'cuaca-pelayaran', 'cuaca-pelabuhan', 'analisis-hujan', 'jasa-konsultasi'];

function isFreeAcademicService(layanan) {
    return layanan === 'data-akademik';
}

function templateKeyForStatus(status) {
    switch (status) {
        case 'Billing dikirim':
            return 'billing';
        case 'Lunas':
            return 'paid';
        case 'Data dikirim':
            return 'sent';
        case 'Ditolak':
            return 'rejected';
        default:
            return 'verified';
    }
}

function safeHttpUrl(value) {
    try {
        const url = new URL(String(value || ''));
        return ['http:', 'https:'].includes(url.protocol) ? url.toString() : '';
    } catch {
        return '';
    }
}

function normaliseWhatsApp(value) {
    const digits = String(value || '').replace(/[\s\-().]/g, '');
    const normalised = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return /^\d{8,15}$/.test(normalised) ? normalised : '';
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Makassar' }).format(date);
}

function ageLabel(value) {
    if (value === 0) return 'Hari ini';
    if (value === 1) return 'Kemarin';
    if (value === null || value === undefined) return '—';
    return `${value} hari lalu`;
}

function answerLinks(value) {
    return String(value || '').split(/[\s,;]+/).map((part) => safeHttpUrl(part)).filter(Boolean);
}

function isFileAnswer(label) {
    return /berkas|dokumen|file|lampiran|surat|unggah|upload|ktp|scan|foto/i.test(label);
}

function isInternalAnswerColumn(label) {
    const normalized = String(label || '').trim().toLowerCase();
    return [
        'status',
        'catatan',
        'keterangan',
        'kode billing',
        'billing',
        'tanggal billing',
        'diubah oleh',
        'diubah pada',
        'link edit',
        'edit url',
        'url edit',
        'tautan edit',
        'link perbaikan',
        'edit response',
    ].includes(normalized);
}

    function extractGoogleDriveFileId(url) {
        const safe = safeHttpUrl(url);
        if (!safe) return '';
        try {
            const parsed = new URL(safe);
                if (!parsed.hostname.includes('drive.google.com') && !parsed.hostname.includes('docs.google.com')) {
                    return '';
                }
                const idFromQuery = parsed.searchParams.get('id');
                if (idFromQuery) return idFromQuery;
                const pathMatch = parsed.pathname.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{10,})/);
                return pathMatch?.[1] || '';
            } catch {
                return '';
            }
        }

            function FilePreviewModal({ token, file, onClose }) {
                const [loading, setLoading] = useState(false);
                const [loadError, setLoadError] = useState('');
                const [proxied, setProxied] = useState(null);

                useEffect(() => {
                    const onKeyDown = (event) => {
                        if (event.key === 'Escape') onClose();
                    };
                    window.addEventListener('keydown', onKeyDown);
                    return () => window.removeEventListener('keydown', onKeyDown);
                }, [onClose]);

                const driveFileId = file ? extractGoogleDriveFileId(file.url) : '';

                useEffect(() => {
                    if (!file || !driveFileId || !token) {
                        setProxied(null);
                        setLoadError('');
                        setLoading(false);
                        return undefined;
                    }

                    let cancelled = false;
                    let createdUrl = '';
                    setLoading(true);
                    setLoadError('');
                    setProxied(null);

                    fetchAdminDriveFile(token, driveFileId)
                        .then(({ blob, contentType, filename }) => {
                            if (cancelled) return;
                            createdUrl = URL.createObjectURL(blob);
                            setProxied({ url: createdUrl, contentType, filename });
                        })
                        .catch((err) => {
                            if (!cancelled) {
                                setLoadError(err.message || 'Gagal memuat berkas dari Google Drive.');
                            }
                        })
                        .finally(() => {
                            if (!cancelled) {
                                setLoading(false);
                            }
                        });

                    return () => {
                        cancelled = true;
                        if (createdUrl) URL.revokeObjectURL(createdUrl);
                    };
                }, [file, driveFileId, token]);

                if (!file) return null;

    const isImage = Boolean(proxied?.contentType?.startsWith('image/'));
    const isPdf = Boolean(proxied?.contentType?.includes('pdf'));
    const isNonDrive = !driveFileId;

    return createPortal(
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
                        onMouseDown={(event) => event.target === event.currentTarget && onClose()}
                    >
                            <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                                <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Pratinjau Berkas</p>
                                        <h3 className="truncate text-sm font-black text-slate-900 sm:text-base">{file.label}</h3>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        {proxied && (
                                            <a
                                                href={proxied.url}
                                                download={proxied.filename}
                                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700"
                                            >
                                                <ArrowDownToLine className="size-3.5" />
                                                Unduh
                                            </a>
                                        )}
                                        <a
                                            href={file.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
                                        >
                                            Buka di Drive
                                            <ExternalLink className="size-3.5" />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={onClose}
                                            className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                            aria-label="Tutup pratinjau"
                                        >
                                            <X className="size-5" />
                                        </button>
                                    </div>
                                </header>
                                    <div className="relative flex flex-1 items-center justify-center overflow-auto bg-slate-100">
                                        {loading && (
                                            <div className="flex flex-col items-center gap-3 p-8 text-center text-slate-500">
                                                <RefreshCw className="size-7 animate-spin text-blue-600" />
                                                <p className="text-sm font-semibold">Memuat berkas dari Google Drive BMKG...</p>
                                            </div>
                                        )}
                                        {!loading && loadError && (
                                            <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
                                                <AlertCircle className="mx-auto size-8 text-red-500" />
                                                <p className="mt-3 text-sm font-bold text-slate-900">Berkas belum dapat ditampilkan</p>
                                                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{loadError}</p>
                                            </div>
                                        )}
                                        {!loading && !loadError && proxied && isImage && (
                                            <img
                                                src={proxied.url}
                                                alt={file.label}
                                                className="max-h-full max-w-full object-contain p-4"
                                            />
                                        )}
                                        {!loading && !loadError && proxied && isPdf && (
                                            <iframe
                                                src={proxied.url}
                                                title={file.label}
                                                className="h-full w-full border-0"
                                            />
                                        )}
                                        {!loading && !loadError && proxied && !isImage && !isPdf && (
                                            <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
                                                <p className="text-sm font-bold text-slate-900">{proxied.filename}</p>
                                                <p className="mt-1 text-xs text-slate-500">Format berkas ini tidak dapat dipratinjau langsung di browser.</p>
                                                <a
                                                    href={proxied.url}
                                                    download={proxied.filename}
                                                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                                                >
                                                    <ArrowDownToLine className="size-4" />
                                                    Unduh Berkas
                                                </a>
                                            </div>
                                        )}
                                        {!loading && isNonDrive && (
                                            <iframe
                                                src={safeHttpUrl(file.url)}
                                                title={file.label}
                                                className="h-full w-full border-0"
                                            />
                                        )}
                                    </div>
                                    <footer className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[11px] text-slate-500">
                                        Berkas dimuat secara aman melalui akun layanan internal BMKG — hanya dapat diakses oleh admin yang masuk ke panel ini.
                                    </footer>
                                </div>
                        </div>,
                        document.body
                        );
}

                        function statusBadge(status) {
    return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${STATUS_STYLES[status] || 'bg-slate-50 text-slate-600 ring-slate-100'}`}>{status || 'Baru'}</span>;
}

                        function SkeletonRows() {
    return <div className="space-y-3 p-5">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="grid grid-cols-5 gap-4 rounded-xl border border-slate-100 p-4"><div className="skeleton h-4 w-24" /><div className="skeleton h-4 w-32" /><div className="skeleton h-4 w-40" /><div className="skeleton h-4 w-28" /><div className="skeleton h-6 w-20" /></div>)}</div>;
}

                        function ContactButtons({detail, templates, currentStatus, billingCode, note}) {
    const [template, setTemplate] = useState(() => templateKeyForStatus(currentStatus));
                        const [emailHint, setEmailHint] = useState('');
                        const [copiedMessage, setCopiedMessage] = useState(false);

    useEffect(() => {
                            setTemplate(templateKeyForStatus(currentStatus));
    }, [currentStatus]);

    const availableTemplates = useMemo(() => {
        const entries = Object.entries(templates || { });
                        if (isFreeAcademicService(detail.layanan)) {
            return entries.filter(([key]) => !['billing', 'paid'].includes(key));
        }
                        return entries;
    }, [templates, detail.layanan]);

                        const selectedTemplate = templates?.[template] || availableTemplates[0]?.[1] || { };
                        const trimmedNote = String(note || '').trim();
                        const editUrl = safeHttpUrl(detail.edit_url);
                        const linkEditText = editUrl
                        ? `Silakan lengkapi atau perbaiki langsung melalui tautan formulir Anda berikut (tanpa mengisi ulang dari awal): ${editUrl}`
                        : 'Silakan lengkapi berkas dengan klik "Edit response" pada email salinan Google Form Anda, atau kirimkan berkas revisi melalui balasan pesan ini.';
    const fill = (value) => String(value || '')
                        .replaceAll('{nama}', detail.nama || 'Pemohon')
                        .replaceAll('{layanan}', detail.layanan_label || detail.layanan || '')
                        .replaceAll('{kode_tiket}', detail.ticket_code || '')
                        .replaceAll('{kode_billing}', billingCode || '[KODE BILLING]')
                        .replaceAll('{catatan}', trimmedNote ? `Catatan: ${trimmedNote}. ` : '')
                        .replaceAll('{link_edit}', linkEditText);

                        const subject = fill(selectedTemplate.subject);
                        const body = fill(selectedTemplate.body);
                        const missingBilling = template === 'billing' && !String(billingCode || '').trim();
                        const emailAddress = detail.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(detail.email) ? detail.email : '';
                        const email = emailAddress ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddress)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : '';
                        const whatsapp = normaliseWhatsApp(detail.whatsapp) ? `https://wa.me/${normaliseWhatsApp(detail.whatsapp)}?text=${encodeURIComponent(body)}` : '';

    const openEmail = (event) => {
        if (!email) {
                            event.preventDefault();
                        return;
        }
                        setEmailHint('Membuka Gmail dengan draft pesan.');
    };

    const copyBody = () => {
                            navigator.clipboard?.writeText(body);
                        setCopiedMessage(true);
        window.setTimeout(() => setCopiedMessage(false), 2000);
    };

                        return (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-bold text-slate-800">Hubungi pemohon</p>
                                    <p className="text-xs text-slate-500">Template otomatis menyesuaikan status permohonan di atas.</p>
                                </div>
                                <select
                                    value={template}
                                    onChange={(event) => setTemplate(event.target.value)}
                                    className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                                >
                                    {availableTemplates.map(([key, value]) => <option key={key} value={key}>{value.label || key}</option>)}
                                </select>
                            </div>

                            <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Pratinjau pesan</p>
                                    <button
                                        type="button"
                                        onClick={copyBody}
                                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                                    >
                                        <Copy className="size-3" />
                                        {copiedMessage ? 'Tersalin!' : 'Salin teks'}
                                    </button>
                                </div>
                                <p className="mt-1.5 whitespace-pre-wrap text-xs leading-5 text-slate-700">{body}</p>
                            </div>

                            {template === 'revision' && editUrl && (
                                <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                    <CheckCircle2 className="size-3.5 shrink-0" />
                                    Tautan perbaikan Google Form (Link Edit) otomatis dilampirkan di pesan.
                                </p>
                            )}

                            {missingBilling && (
                                <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                    <AlertCircle className="size-3.5 shrink-0" />
                                    Isi dan simpan Kode Billing pada kotak &ldquo;Perbarui permohonan&rdquo; di atas agar kode otomatis masuk ke pesan.
                                </p>
                            )}

                            <div className="mt-3 flex flex-wrap gap-2">
                                <a
                                    aria-disabled={!email}
                                    onClick={openEmail}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-bold ${email ? 'bg-blue-600 text-white hover:bg-blue-700' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`}
                                    href={email || undefined}
                                >
                                    <Mail className="size-4" />
                                    Kirim via Gmail
                                </a>
                                <a
                                    aria-disabled={!whatsapp}
                                    onClick={(event) => !whatsapp && event.preventDefault()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-bold ${whatsapp ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`}
                                    href={whatsapp || undefined}
                                >
                                    <MessageCircle className="size-4" />
                                    Kirim via WhatsApp
                                </a>
                            </div>
                            {emailHint && <p className="mt-2 text-xs font-semibold text-blue-700">{emailHint}</p>}
                            {!detail.email && !detail.whatsapp && <p className="mt-2 text-xs text-slate-500">Kolom kontak tidak ditemukan di Form.</p>}
                        </div>
                        );
}

                        function Stepper({status, layanan}) {
    const isFree = isFreeAcademicService(layanan);
                        const steps = isFree
                        ? [
                        {status: 'Baru', label: 'Masuk' },
                        {status: 'Diverifikasi', label: 'Diverifikasi' },
                        {status: 'Data dikirim', label: 'Data Dikirim' },
                        ]
                        : [
                        {status: 'Baru', label: 'Masuk' },
                        {status: 'Diverifikasi', label: 'Diverifikasi' },
                        {status: 'Billing dikirim', label: 'Billing' },
                        {status: 'Lunas', label: 'Lunas' },
                        {status: 'Data dikirim', label: 'Data Dikirim' },
                        ];

                        if (status === 'Ditolak') {
        return (
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                            <div className="flex items-center gap-2.5 text-red-700">
                                <span className="flex size-7 items-center justify-center rounded-full bg-red-600 text-white">
                                    <X className="size-4" />
                                </span>
                                <div>
                                    <p className="text-xs font-black uppercase tracking-wide">Permohonan Ditolak</p>
                                    <p className="text-xs text-red-600">Pastikan catatan alasan penolakan diisi sebelum menghubungi pemohon.</p>
                                </div>
                            </div>
                        </div>
                        );
    }

    const active = Math.max(0, steps.findIndex((step) => step.status === status));

                        return (
                        <div className={`grid gap-1 ${isFree ? 'grid-cols-3' : 'grid-cols-5'}`}>
                            {steps.map((step, index) => {
                                const isDone = index < active || (index === active && status === 'Data dikirim');
                                const isCurrent = index === active && status !== 'Data dikirim';
                                return (
                                    <div key={step.status} className="flex flex-col items-center gap-1.5 text-center">
                                        <span className={`flex size-8 items-center justify-center rounded-full text-xs font-black ${isDone ? 'bg-emerald-600 text-white' : isCurrent ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-slate-100 text-slate-400'}`}>
                                            {isDone ? <Check className="size-4" /> : index + 1}
                                        </span>
                                        <span className={`text-[10px] font-semibold leading-4 ${isCurrent ? 'text-blue-700' : isDone ? 'text-emerald-700' : 'text-slate-500'}`}>
                                            {step.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                        );
}

                        function DetailDrawer({token, detail, config, onClose, onSaved}) {
    const [form, setForm] = useState({status: detail.status || 'Baru', catatan: detail.catatan || '', kode_billing: detail.kode_billing || '' });
                        const [manualMode, setManualMode] = useState(false);
                        const [rejecting, setRejecting] = useState(false);
                        const [saving, setSaving] = useState(false);
                        const [error, setError] = useState('');
                        const [saved, setSaved] = useState('');
                        const [previewFile, setPreviewFile] = useState(null);

    useEffect(() => {
                            setForm({ status: detail.status || 'Baru', catatan: detail.catatan || '', kode_billing: detail.kode_billing || '' });
                        setManualMode(false);
                        setRejecting(false);
    }, [detail]);

                        const currentStatus = detail.status || 'Baru';
                        const isFree = isFreeAcademicService(detail.layanan);
                        const statusOptions = isFree && !['Billing dikirim', 'Lunas'].includes(form.status) ? FREE_SERVICE_STATUSES : STATUSES;
                        const progressOrder = isFree
                        ? ['Baru', 'Diverifikasi', 'Data dikirim']
                        : ['Baru', 'Diverifikasi', 'Billing dikirim', 'Lunas', 'Data dikirim'];

                        const save = async (nextForm = form, {skipJumpConfirm = false} = { }) => {
        const prevIndex = progressOrder.indexOf(currentStatus);
                        const nextIndex = progressOrder.indexOf(nextForm.status);
        if (!skipJumpConfirm && nextForm.status !== currentStatus && prevIndex >= 0 && nextIndex - prevIndex > 1 && !window.confirm('Status melompati tahap. Lanjutkan?')) {
            return;
        }
                        if (nextForm.status === 'Billing dikirim' && !String(nextForm.kode_billing || '').trim()) {
                            setError('Masukkan Kode Billing PNBP terlebih dahulu sebelum menandai Billing dikirim.');
                        return;
        }
                        if (nextForm.status === 'Ditolak' && !String(nextForm.catatan || '').trim()) {
                            setError('Tuliskan alasan penolakan pada kolom catatan terlebih dahulu.');
                        return;
        }

                        setSaving(true); setError(''); setSaved('');
                        try {
                            await updateAdminGoogleForm(token, detail.layanan, detail.key, { ...nextForm, token_versi: detail.token_versi });
                        setSaved('Tersimpan di Google Sheet.');
                        setRejecting(false);
                        setManualMode(false);
                        await onSaved();
        } catch (exception) {
                            setError(exception.status === 409 ? 'Data berubah, muat ulang' : exception.message || 'Gagal menyimpan perubahan.');
        } finally {setSaving(false); }
    };

    const reload = async () => {setError(''); await onSaved(); };
                        const billingVisibleInManual = !isFree && (['Billing dikirim', 'Lunas', 'Data dikirim'].includes(form.status) || Boolean(detail.tanggal_billing) || Boolean(form.kode_billing));
                        const answerEntries = Object.entries(detail.answers || { });
    const fileAnswers = answerEntries.filter(([label, value]) => isFileAnswer(label) && answerLinks(value).length);
    const hasFilledEmailColumn = answerEntries.some(([label, value]) => /e[-\s]?mail|surel/i.test(label) && String(value || '').trim() !== '');
    const visibleAnswers = answerEntries.filter(([label, value]) => {
        if (isInternalAnswerColumn(label)) return false;
        if (isFileAnswer(label) && answerLinks(value).length > 0) return false;
                        if (/e[-\s]?mail|surel/i.test(label) && String(value || '').trim() === '' && hasFilledEmailColumn) return false;
                        return true;
    });
                        const hasUnsavedNote = String(form.catatan || '') !== String(detail.catatan || '');

                        const stepGuide = {
                            Baru: 'Periksa berkas dan detail permintaan di atas, lalu klik Verifikasi jika lengkap atau Tolak jika tidak memenuhi syarat.',
                        Diverifikasi: isFree
                        ? 'Siapkan data yang diminta, kirimkan ke pemohon, lalu klik Tandai Data Dikirim.'
                        : 'Buat kode billing PNBP di portal Simponi, masukkan kodenya di bawah, lalu simpan dan kirim ke pemohon.',
                        'Billing dikirim': 'Menunggu pembayaran pemohon. Setelah pembayaran terkonfirmasi di Simponi / bukti transfer, klik Konfirmasi Pembayaran Lunas.',
                        Lunas: 'Pembayaran sudah lunas. Kirimkan softcopy data ke pemohon via Gmail/WhatsApp di bawah, lalu klik Tandai Data Dikirim.',
                        'Data dikirim': 'Permohonan selesai. Data telah dikirimkan kepada pemohon.',
                        Ditolak: 'Permohonan ini telah ditolak.',
    }[currentStatus] || 'Kelola status permohonan sesuai tahap layanan.';

                        const canReject = ['Baru', 'Diverifikasi', 'Billing dikirim'].includes(currentStatus);

                        return (
                        <div className="fixed inset-0 z-[70] flex justify-end bg-slate-950/30" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
                            <section className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
                                <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">{detail.layanan_label}</p>
                                        <h2 className="mt-1 text-xl font-black text-slate-900">{detail.ticket_code}</h2>
                                        <p className="mt-1 text-sm text-slate-500">Masuk {formatDate(detail.waktu_masuk)}</p>
                                    </div>
                                    <button type="button" onClick={onClose} className="flex size-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Tutup">
                                        <X className="size-5" />
                                    </button>
                                </header>

                                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                                    <Stepper status={manualMode ? form.status : currentStatus} layanan={detail.layanan} />

                                    {isFree && (
                                        <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-800">
                                            <Info className="mt-0.5 size-4 shrink-0 text-blue-600" />
                                            <span><strong>Layanan Tarif Rp 0 (Data Akademik):</strong> tidak memerlukan Kode Billing maupun pembayaran. Setelah berkas diverifikasi, dapat langsung ditandai <strong>Data dikirim</strong>.</span>
                                        </div>
                                    )}

                                    {fileAnswers.length > 0 && (
                                        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-sm font-black text-slate-800">Berkas &amp; dokumen</p>
                                                <span className="text-[11px] font-medium text-slate-500">Klik untuk pratinjau langsung</span>
                                            </div>
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                {fileAnswers.flatMap(([label, value]) => answerLinks(value).map((url, idx) => (
                                                    <button
                                                        key={`${label}-${url}`}
                                                        type="button"
                                                        onClick={() => setPreviewFile({ label: answerLinks(value).length > 1 ? `${label} (${idx + 1})` : label, url })}
                                                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-3.5 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-100"
                                                    >
                                                        <Eye className="size-4 shrink-0" />
                                                        <span>{label}</span>
                                                    </button>
                                                )))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {visibleAnswers.map(([label, value]) => {
                                            const urls = answerLinks(value);
                                            return (
                                                <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                                                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
                                                    {urls.length ? (
                                                        <div className="mt-1 flex flex-wrap gap-2">
                                                            {urls.map((url) => (
                                                                <button
                                                                    key={url}
                                                                    type="button"
                                                                    onClick={() => setPreviewFile({ label, url })}
                                                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-50 px-3 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                                                                >
                                                                    <Eye className="size-3.5" />
                                                                    Pratinjau
                                                                </button>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="mt-1 break-words text-sm font-semibold text-slate-700">{value || '—'}</p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="rounded-xl border border-slate-200 p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-bold text-slate-800">
                                                    {manualMode ? 'Koreksi status manual' : 'Tindakan permohonan'}
                                                </p>
                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    {manualMode ? 'Gunakan hanya bila terjadi salah klik. Perubahan tetap tercatat di Riwayat Perubahan.' : stepGuide}
                                                </p>
                                            </div>
                                            {statusBadge(manualMode ? form.status : currentStatus)}
                                        </div>

                                        {!manualMode ? (
                                            <div className="mt-4 space-y-4">
                                                {!isFree && currentStatus === 'Diverifikasi' && (
                                                    <div className="grid gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 sm:grid-cols-2">
                                                        <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                                                            <span>Kode Billing PNBP <span className="text-red-500">*</span></span>
                                                            <input
                                                                maxLength={50}
                                                                disabled={!detail.editable}
                                                                value={form.kode_billing}
                                                                onChange={(event) => { setForm({ ...form, kode_billing: event.target.value }); setError(''); }}
                                                                placeholder="Masukkan kode billing Simponi"
                                                                className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-base font-normal outline-none focus:border-blue-500 disabled:bg-slate-100"
                                                            />
                                                        </label>
                                                        <div className="rounded-lg bg-white px-3 py-2 text-sm">
                                                            <p className="text-xs font-semibold text-slate-400">Tanggal Billing</p>
                                                            <p className="mt-1 font-bold text-slate-700">{detail.tanggal_billing || 'Diisi otomatis saat disimpan'}</p>
                                                        </div>
                                                    </div>
                                                )}

                                                {!isFree && ['Billing dikirim', 'Lunas', 'Data dikirim'].includes(currentStatus) && (detail.kode_billing || detail.tanggal_billing) && (
                                                    <div className="grid gap-3 rounded-xl bg-slate-50 p-3.5 text-sm sm:grid-cols-2">
                                                        <div>
                                                            <p className="text-xs font-semibold text-slate-400">Kode Billing PNBP</p>
                                                            <p className="mt-1 font-mono font-bold text-slate-800">{detail.kode_billing || '—'}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-semibold text-slate-400">Tanggal Billing</p>
                                                            <p className="mt-1 font-bold text-slate-700">{detail.tanggal_billing || '—'}</p>
                                                        </div>
                                                    </div>
                                                )}

                                                <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                                                    <span>{rejecting ? 'Alasan penolakan (wajib diisi)' : 'Catatan petugas (opsional)'}</span>
                                                    <textarea
                                                        maxLength={1000}
                                                        disabled={!detail.editable}
                                                        value={form.catatan}
                                                        onChange={(event) => { setForm({ ...form, catatan: event.target.value }); setError(''); }}
                                                        placeholder={rejecting ? 'Contoh: Surat pengantar instansi belum terlampir atau periode data belum jelas...' : 'Tambahkan catatan internal bila diperlukan...'}
                                                        className={`min-h-20 rounded-lg border px-3 py-2 text-sm font-normal outline-none focus:border-blue-500 disabled:bg-slate-100 ${rejecting ? 'border-red-300 bg-red-50/30' : 'border-slate-200'}`}
                                                    />
                                                </label>

                                                {rejecting ? (
                                                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
                                                        <button
                                                            type="button"
                                                            disabled={saving || !detail.editable}
                                                            onClick={() => save({ ...form, status: 'Ditolak' }, { skipJumpConfirm: true })}
                                                            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                                                        >
                                                            {saving && <RefreshCw className="size-4 animate-spin" />}
                                                            Konfirmasi Tolak Permohonan
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={saving}
                                                            onClick={() => { setRejecting(false); setError(''); }}
                                                            className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600 hover:bg-slate-50"
                                                        >
                                                            Batal
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-wrap items-center gap-2.5">
                                                        {currentStatus === 'Baru' && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => save({ ...form, status: 'Diverifikasi' }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                                                                Verifikasi Permohonan
                                                            </button>
                                                        )}

                                                        {currentStatus === 'Diverifikasi' && !isFree && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable || !String(form.kode_billing || '').trim()}
                                                                onClick={() => save({ ...form, status: 'Billing dikirim' }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                                                                Simpan & Tandai Billing Dikirim
                                                            </button>
                                                        )}

                                                        {currentStatus === 'Diverifikasi' && isFree && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => save({ ...form, status: 'Data dikirim' }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                                                                Tandai Data Dikirim
                                                            </button>
                                                        )}

                                                        {currentStatus === 'Billing dikirim' && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => save({ ...form, status: 'Lunas' }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                                                                Konfirmasi Pembayaran Lunas
                                                            </button>
                                                        )}

                                                        {currentStatus === 'Lunas' && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => save({ ...form, status: 'Data dikirim' }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {saving ? <RefreshCw className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                                                                Tandai Data Dikirim
                                                            </button>
                                                        )}

                                                        {currentStatus === 'Data dikirim' && (
                                                            <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700">
                                                                <CheckCircle2 className="size-4" />
                                                                Permohonan selesai diproses
                                                            </span>
                                                        )}

                                                        {currentStatus === 'Ditolak' && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => save({ ...form, status: 'Baru' }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {saving ? <RefreshCw className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                                                                Tinjau Ulang (Kembalikan ke Baru)
                                                            </button>
                                                        )}

                                                        {canReject && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => { setRejecting(true); setError(''); }}
                                                                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 text-sm font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                <X className="size-4" />
                                                                Tolak
                                                            </button>
                                                        )}

                                                        {hasUnsavedNote && (
                                                            <button
                                                                type="button"
                                                                disabled={saving || !detail.editable}
                                                                onClick={() => save({ ...form, status: currentStatus }, { skipJumpConfirm: true })}
                                                                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                                            >
                                                                Simpan catatan saja
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="mt-4 space-y-4">
                                                <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                                                    Status
                                                    <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-base font-normal outline-none focus:border-blue-500">
                                                        {statusOptions.map((status) => <option key={status}>{status}</option>)}
                                                    </select>
                                                </label>
                                                {billingVisibleInManual && (
                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                                                            Kode Billing PNBP
                                                            <input
                                                                maxLength={50}
                                                                value={form.kode_billing}
                                                                onChange={(event) => setForm({ ...form, kode_billing: event.target.value })}
                                                                placeholder="Masukkan kode billing Simponi"
                                                                className="min-h-11 rounded-lg border border-slate-200 px-3 text-base font-normal outline-none focus:border-blue-500"
                                                            />
                                                        </label>
                                                        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                                            <p className="text-xs font-semibold text-slate-400">Tanggal Billing</p>
                                                            <p className="mt-1 font-bold text-slate-700">{detail.tanggal_billing || 'Diisi otomatis saat kode billing disimpan'}</p>
                                                        </div>
                                                    </div>
                                                )}
                                                <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                                                    Catatan petugas
                                                    <textarea
                                                        maxLength={1000}
                                                        value={form.catatan}
                                                        onChange={(event) => setForm({ ...form, catatan: event.target.value })}
                                                        placeholder="Jelaskan alasan koreksi status atau keterangan tambahan..."
                                                        className="min-h-24 rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-blue-500"
                                                    />
                                                </label>
                                                <div className="flex flex-wrap items-center gap-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => save()}
                                                        disabled={saving || !detail.editable}
                                                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {saving && <RefreshCw className="size-4 animate-spin" />}
                                                        Simpan Koreksi
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={saving}
                                                        onClick={() => {
                                                            setForm({ status: currentStatus, catatan: detail.catatan || '', kode_billing: detail.kode_billing || '' });
                                                            setManualMode(false);
                                                            setError('');
                                                        }}
                                                        className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-4 text-sm font-bold text-slate-600 hover:bg-slate-50"
                                                    >
                                                        Kembali ke mode bertahap
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                            <div className="flex flex-wrap items-center gap-3">
                                                {!detail.editable && <span className="text-xs font-semibold text-amber-700">{detail.read_only_message || 'Mode hanya-baca'}</span>}
                                                {saved && <span className="text-xs font-bold text-emerald-700">{saved}</span>}
                                            </div>
                                            {detail.editable && !manualMode && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setManualMode(true); setRejecting(false); setError(''); }}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition hover:text-slate-700"
                                                >
                                                    <Pencil className="size-3" />
                                                    Koreksi status manual
                                                </button>
                                            )}
                                        </div>

                                        {error && (
                                            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                                <AlertCircle className="size-4 shrink-0" />
                                                <span>{error}</span>
                                                {error === 'Data berubah, muat ulang' && <button type="button" onClick={reload} className="font-bold underline">Muat ulang</button>}
                                            </div>
                                        )}
                                    </div>

                                    <ContactButtons
                                        detail={detail}
                                        templates={config?.templates || {}}
                                        currentStatus={manualMode ? form.status : currentStatus}
                                        billingCode={form.kode_billing}
                                        note={form.catatan}
                                    />

                                    <div>
                                        <h3 className="text-sm font-black text-slate-800">Riwayat perubahan</h3>
                                        <div className="mt-3 space-y-2">
                                            {detail.history?.length ? detail.history.map((item, index) => (
                                                <div key={`${item.waktu}-${index}`} className="rounded-lg border border-slate-100 p-3 text-sm">
                                                    <div className="flex flex-wrap justify-between gap-2">
                                                        <span className="font-bold text-slate-700">{item.dari || 'Baru'} → {item.ke}</span>
                                                        <span className="text-xs text-slate-400">{item.waktu} · {item.admin || 'Admin'}</span>
                                                    </div>
                                                    <p className="mt-1 text-xs text-slate-500">{item.catatan_singkat}</p>
                                                </div>
                                            )) : <p className="text-sm text-slate-400">Belum ada riwayat perubahan.</p>}
                                        </div>
                                    </div>
                                </div>
                            </section>
                            <FilePreviewModal token={token} file={previewFile} onClose={() => setPreviewFile(null)} />
                        </div>
                        );
}

                        export default function AdminGoogleFormPanel({token, onNewCountChange}) {
    const [config, setConfig] = useState({tabs: [], templates: { }, show_diagnostics: false });
                        const [diagnostics, setDiagnostics] = useState(null);
                        const [data, setData] = useState(null);
                        const [loading, setLoading] = useState(true);
                        const [loadingDetailKey, setLoadingDetailKey] = useState('');
                        const [error, setError] = useState('');
                        const [filters, setFilters] = useState({layanan: '', status: '', q: '' });
                        const [selected, setSelected] = useState(null);
                        const [detail, setDetail] = useState(null);
                        const [technicalOpen, setTechnicalOpen] = useState(false);
                        const [sheetOpen, setSheetOpen] = useState(false);
    const [lastVisit] = useState(() => { try { return Number(localStorage.getItem('bmkg_gform_last_visit') || 0); } catch { return 0; } });

    const loadConfig = async () => { try { const result = await fetchAdminGoogleFormConfig(token); setConfig(result.data || result); } catch (exception) {setError(exception.message || 'Gagal memuat konfigurasi Google Sheet.'); } };
                        const load = async (params = { }) => {setLoading(true); setError(''); try { const result = await fetchAdminGformInbox(token, {...filters, ...params }); setData(result); if (typeof result?.summary?.statuses?.Baru === 'number') {onNewCountChange?.(result.summary.statuses.Baru); } } catch (exception) {setError(exception.message || 'Gagal memuat kotak masuk.'); } finally {setLoading(false); } };
    useEffect(() => {loadConfig(); load(); try {localStorage.setItem('bmkg_gform_last_visit', String(Date.now())); } catch { /* localStorage may be disabled */} }, []);
    useEffect(() => { if (config.show_diagnostics) fetch('/api/admin/gform/diagnostics', {headers: {Authorization: `Bearer ${token}`, Accept: 'application/json' } }).then((response) => response.ok ? response.json() : null).then((result) => setDiagnostics(result?.data || null)).catch(() => setDiagnostics(null)); }, [config.show_diagnostics]);
    const tabs = useMemo(() => SERVICE_ORDER.map((key) => config.tabs?.find((tab) => tab.key === key) || ptspConfig.serviceLinks.find((tab) => tab.key === key)).filter(Boolean), [config.tabs]);
                        const counts = data?.summary?.statuses || { };

    const openDetail = async (item) => {
        const rowKey = `${item.layanan}-${item.key}`;
                        if (loadingDetailKey) return;
                        setLoadingDetailKey(rowKey);
                        setSelected(item);
                        setError('');
                        try {
                            setDetail(await fetchAdminGformDetail(token, item.layanan, item.key));
        } catch (exception) {
                            setError(exception.message || 'Gagal memuat detail.');
                        setSelected(null);
        } finally {
                            setLoadingDetailKey('');
        }
    };

    const refresh = () => load({refresh: 1, page: 1 });
    const exportCsv = async () => { try { const blob = await downloadAdminGformExport(token, filters); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'permohonan-gform.csv'; anchor.click(); URL.revokeObjectURL(url); } catch (exception) {setError(exception.message); } };
    const saved = async () => { const refreshed = await fetchAdminGformDetail(token, selected.layanan, selected.key); setDetail(refreshed); await load(); };
                        const technicalTabs = diagnostics?.tabs || config.tabs || [];

                        return <section className="space-y-6">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">Operasional PTSP</p><h2 className="mt-1 text-3xl font-black tracking-tight">Kotak Masuk Permohonan</h2><p className="mt-2 text-sm text-slate-500">Pantau, verifikasi, dan perbarui permohonan langsung dari Google Sheet.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={refresh} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><RefreshCw className="size-4" />Muat ulang</button><button type="button" onClick={exportCsv} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700"><ArrowDownToLine className="size-4" />Ekspor CSV</button></div></div>
                            {error && <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
                            {data?.from_cache && <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800"><Clock3 className="mr-2 inline size-4" />Data dari cache {data.cached_at ? `${data.cached_at} WITA` : ''}. {data.warning}</div>}
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">{STATUSES.map((status) => <button type="button" key={status} onClick={() => { setFilters({ ...filters, status: filters.status === status ? '' : status }); load({ status: filters.status === status ? '' : status, page: 1 }); }} className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 ${filters.status === status ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200'}`}><p className="text-xs font-bold text-slate-500">{status}</p><p className="mt-2 text-2xl font-black text-slate-900">{counts[status] || 0}</p></button>)}</div>
                            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="flex gap-2 overflow-x-auto pb-2">{[{ key: '', label: 'Semua layanan' }, ...tabs.map((tab) => ({ key: tab.key, label: tab.label }))].map((tab) => <button type="button" key={tab.key} onClick={() => { setFilters({ ...filters, layanan: tab.key }); load({ layanan: tab.key, page: 1 }); }} className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-bold ${filters.layanan === tab.key ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>{tab.label}</button>)}</div><div className="mt-3 grid gap-3 md:grid-cols-[1fr_180px_auto]"><label className="relative block"><Search className="absolute left-3 top-3.5 size-4 text-slate-400" /><input value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} onKeyDown={(event) => event.key === 'Enter' && load({ page: 1 })} placeholder="Cari tiket, nama, atau kontak" className="min-h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-base outline-none focus:border-blue-500" /></label><select value={filters.status} onChange={(event) => { setFilters({ ...filters, status: event.target.value }); load({ status: event.target.value, page: 1 }); }} className="min-h-11 rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-blue-500"><option value="">Semua status</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select><span className="flex items-center justify-end text-sm text-slate-500">{data?.meta?.total || 0} permohonan</span></div></div>
                            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="overflow-x-auto">{loading ? <SkeletonRows /> : data?.items?.length ? <table className="min-w-[1080px] w-full text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-4">Kode tiket</th><th className="px-5 py-4">Layanan</th><th className="px-5 py-4">Nama</th><th className="px-5 py-4">Masuk</th><th className="px-5 py-4">Kontak</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{data.items.map((item) => { const rowKey = `${item.layanan}-${item.key}`; const isLoadingRow = loadingDetailKey === rowKey; const attention = ['Baru', 'Diverifikasi'].includes(item.status) && (item.age_days || 0) >= 2; const isNew = lastVisit && new Date(item.waktu_masuk).getTime() > lastVisit; return <tr key={rowKey} onClick={() => openDetail(item)} className="cursor-pointer hover:bg-blue-50/50"><td className="px-5 py-4 font-black text-blue-700">{item.ticket_code}{isNew ? <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Baru</span> : null}{attention ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">Perlu perhatian</span> : null}</td><td className="px-5 py-4 font-semibold text-slate-700">{item.layanan_label}</td><td className="max-w-[220px] truncate px-5 py-4 text-slate-700">{item.nama || '—'}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(item.waktu_masuk)}<span className="block text-xs text-slate-400">{ageLabel(item.age_days)}</span></td><td className="px-5 py-4 text-slate-600">{item.email || item.whatsapp || '—'}</td><td className="px-5 py-4">{statusBadge(item.status)}</td><td className="px-5 py-4 text-right"><button type="button" disabled={Boolean(loadingDetailKey)} onClick={(event) => { event.stopPropagation(); openDetail(item); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60">{isLoadingRow ? <><RefreshCw className="size-3.5 animate-spin" />Memuat...</> : <>Tangani <ChevronRight className="size-4" /></>}</button></td></tr>; })}</tbody></table> : <div className="p-12 text-center"><FileSpreadsheet className="mx-auto size-10 text-slate-300" /><p className="mt-3 font-bold text-slate-700">Belum ada permohonan</p><p className="mt-1 text-sm text-slate-400">Coba muat ulang atau periksa tab layanan di Google Sheet.</p></div>}</div>{data?.meta?.last_page > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm"><button type="button" disabled={data.meta.page <= 1} onClick={() => load({ page: data.meta.page - 1 })} className="min-h-11 rounded-lg border border-slate-200 px-3 font-bold text-slate-600 disabled:opacity-40">Sebelumnya</button><span className="text-slate-500">Halaman {data.meta.page} dari {data.meta.last_page}</span><button type="button" disabled={data.meta.page >= data.meta.last_page} onClick={() => load({ page: data.meta.page + 1 })} className="min-h-11 rounded-lg border border-slate-200 px-3 font-bold text-slate-600 disabled:opacity-40">Berikutnya</button></div>}</div>
                            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><button type="button" onClick={() => setSheetOpen(!sheetOpen)} className="flex min-h-14 w-full items-center justify-between px-5 text-left font-bold text-slate-800"><span className="flex items-center gap-2"><FileSpreadsheet className="size-5 text-emerald-600" />Lihat Google Sheet asli</span>{sheetOpen ? <ChevronDown className="size-5" /> : <ChevronRight className="size-5" />}</button>{sheetOpen && <div className="border-t border-slate-100 p-5"><div className="flex flex-wrap gap-2">{tabs.map((tab) => <a key={tab.key} href={safeHttpUrl(tab.sheet_url || tab.sheetUrl) || undefined} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-bold text-blue-700">{tab.label}<ExternalLink className="size-4" /></a>)}</div><div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">Jika pratinjau tidak tersedia, gunakan tombol Google Sheet per layanan di atas.</div></div>}</div>
                            {config.show_diagnostics && <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><button type="button" onClick={() => setTechnicalOpen(!technicalOpen)} className="flex min-h-14 w-full items-center justify-between px-5 text-left font-bold text-slate-800"><span className="flex items-center gap-2"><AlertCircle className="size-5 text-slate-500" />Info teknis</span>{technicalOpen ? <ChevronDown className="size-5" /> : <ChevronRight className="size-5" />}</button>{technicalOpen && <div className="space-y-5 border-t border-slate-100 p-5 text-sm"><p className="text-slate-600">Scope tulis: <code>{diagnostics?.write_scope || 'https://www.googleapis.com/auth/spreadsheets'}</code>. Tab log: <strong>{diagnostics?.log_exists ? 'tersedia' : 'tidak ditemukan'}</strong>.</p><div className="overflow-x-auto"><table className="min-w-[720px] w-full text-left"><thead><tr className="border-b text-xs uppercase text-slate-400"><th className="px-3 py-2">Layanan</th><th className="px-3 py-2">Link Sheet</th><th className="px-3 py-2">Kolom hilang</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{technicalTabs.map((tab) => <tr key={tab.key} className="border-b border-slate-100"><td className="px-3 py-3 font-semibold">{tab.label}</td><td className="px-3 py-3">{maskPtspLink(tab.sheet_url || tab.sheetUrl)}</td><td className="px-3 py-3">{tab.missing_columns?.length ? tab.missing_columns.join(', ') : '—'}</td><td className="px-3 py-3">{tab.editable === false || tab.status === 'gid_not_found' ? <span className="text-amber-700">Hanya-baca</span> : <span className="text-emerald-700">Siap</span>}</td></tr>)}</tbody></table></div></div>}</div>}
                            {detail && <DetailDrawer token={token} detail={detail} config={config} onClose={() => { setDetail(null); setSelected(null); }} onSaved={saved} />}
                        </section>;
}
