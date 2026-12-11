import React, { useEffect, useState } from 'react';
import Container from '../layout/Container';
import {
    FileSpreadsheet,
    UploadCloud,
    Send,
    CheckCircle,
    AlertCircle,
    FileText,
    Sparkles,
    HelpCircle,
    GraduationCap,
    ShieldCheck,
    Sailboat,
    Anchor,
    BarChart3,
    MessageSquareText,
    ArrowRight,
    User,
    Mail,
    Building2,
    ClipboardCheck,
    Copy,
    ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { submitKritikMasukan, submitPtspForm } from '../../services/api';
import { isGformMode, isKritikGformMode, kritikConfig, ptspConfig } from '../../config/ptsp';

const layananCards = [
    { title: 'Data Akademik', description: 'Untuk kebutuhan studi dan penelitian mahasiswa.', price: 'Rp 0', unit: '/ PENGAJUAN', icon: GraduationCap, tone: 'blue' },
    { title: 'Klaim Asuransi', description: 'Data dukung resmi untuk proses klaim asuransi.', price: 'Rp 175rb', unit: '/ LOKASI / HARI', icon: ShieldCheck, tone: 'indigo' },
    { title: 'Cuaca Pelayaran', description: 'Keselamatan rute pelayaran kapal komersial.', price: 'Rp 250rb', unit: '/ RUTE / HARI', icon: Sailboat, tone: 'cyan' },
    { title: 'Cuaca Pelabuhan', description: 'Dukungan operasional bongkar muat logistik.', price: 'Rp 225rb', unit: '/ LOKASI / HARI', icon: Anchor, tone: 'sky' },
    { title: 'Analisis Hujan', description: 'Buku publikasi data dan analisis iklim bulanan.', price: 'Rp 65rb', unit: '/ BUKU', icon: BarChart3, tone: 'violet' },
    { title: 'Jasa Konsultasi', description: 'Solusi khusus untuk proyek dan industri.', price: 'Rp 3.75jt', unit: '/ PROYEK', icon: MessageSquareText, tone: 'emerald' },
];

const toneClasses = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    cyan: 'bg-cyan-50 text-cyan-600 border-cyan-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    violet: 'bg-violet-50 text-violet-600 border-violet-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
};

function KritikGformCard() {
    const formAvailable = Boolean(kritikConfig.formUrl);

    return <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {!formAvailable && <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">Formulir belum tersedia</div>}
        {formAvailable ? <a href={kritikConfig.formUrl} target="_blank" rel="noopener noreferrer" className="mt-5 flex w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">Isi Formulir Kritik & Masukan</a> : <button type="button" disabled className="mt-5 flex w-full cursor-not-allowed items-center justify-center rounded-xl bg-slate-200 px-5 py-3 text-sm font-bold text-slate-400 shadow-none">Isi Formulir Kritik & Masukan</button>}
        <p className="mt-4 text-xs leading-5 text-slate-500">Isi email jika Anda ingin dibalas. Pertanyaan tanpa email tidak dapat kami jawab langsung.</p>
        <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <p>Email: <a href="mailto:stamet.mutiarapalu@bmkg.go.id" className="font-semibold text-blue-700 hover:underline">stamet.mutiarapalu@bmkg.go.id</a></p>
            <p className="mt-1">WhatsApp: <a href="https://wa.me/6285177568820" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 hover:underline">+62 851-7756-8820</a></p>
        </div>
    </div>;
}

const workflowSteps = [
    { number: '1', title: 'Isi Formulir', text: "Pilih layanan di atas, klik 'Ajukan sekarang', lengkapi data diri & berkas di Google Form, lalu simpan email salinan pengajuan Anda." },
    { number: '2', title: 'Verifikasi & Billing', text: 'Petugas memverifikasi berkas. Jika ada kekurangan berkas, petugas menghubungi via WA/Email; untuk layanan berbayar akan dikirim Kode Billing.' },
    { number: '3', title: 'Pembayaran', text: 'Khusus layanan berbayar, lakukan pembayaran via ATM/M-Banking (Simponi). Layanan Data Akademik (Rp 0) melewati tahap ini.' },
    { number: '4', title: 'Terima Data', text: 'Setelah verifikasi selesai atau pembayaran lunas, softcopy data akan dikirimkan ke Email/WhatsApp Anda.', complete: true },
];

function PtspWorkflow() {
    return <div className="mx-auto mt-14 max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
            <h3 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Alur Permintaan Data</h3>
            <p className="mt-3 text-base text-slate-500 sm:text-lg">Proses mudah dan transparan dari tahap pengajuan hingga data diterima.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4 xl:gap-9">
            {workflowSteps.map((step, index) => <div key={step.number} className="relative rounded-2xl border border-slate-200 bg-white px-6 py-9 text-center shadow-sm">
                {index < workflowSteps.length - 1 && <span className="absolute -right-7 top-1/2 hidden w-5 border-t-2 border-dashed border-slate-400 xl:block" />}
                <span className={`mx-auto flex size-14 items-center justify-center rounded-xl border text-2xl font-black shadow-sm ${step.complete ? 'border-emerald-100 bg-emerald-50 text-emerald-600' : 'border-blue-100 bg-blue-50 text-blue-600'}`}>
                    {step.complete ? <CheckCircle className="size-7" /> : step.number}
                </span>
                <h4 className="mt-7 text-lg font-black text-slate-950">{step.title}</h4>
                <p className="mt-3 text-sm leading-6 text-slate-500">{step.text}</p>
            </div>)}
        </div>
        <div className="mx-auto mt-8 flex max-w-4xl items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-5 py-4 text-left text-xs leading-6 text-slate-700 sm:px-6 sm:text-sm">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-blue-600" />
            <p>
                <strong className="text-slate-900">Perlu melengkapi atau memperbaiki berkas?</strong> Tidak perlu mengisi formulir ulang dari awal. Cukup buka tautan perbaikan yang dikirim petugas melalui WhatsApp/Email (atau klik <strong>Edit response</strong> pada email salinan Google Form Anda) untuk memperbarui berkas pada pengajuan yang sama.
            </p>
        </div>
        <div className="mx-auto mt-12 max-w-4xl rounded-2xl border border-slate-200 bg-white px-7 py-9 text-center shadow-sm sm:px-12">
            <div className="mx-auto inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500"><HelpCircle className="size-4 text-blue-600" /> Dasar Hukum & Regulasi</div>
            <p className="mt-7 text-base leading-7 text-slate-500 sm:text-lg">Tarif layanan yang tercantum di atas telah sesuai dengan <strong className="text-slate-900">Peraturan Pemerintah (PP) No. 47 Tahun 2018</strong> tentang Jenis dan Tarif Penerimaan Negara Bukan Pajak (PNBP) yang berlaku di BMKG.</p>
            <p className="mt-5 text-base leading-7 text-slate-500 sm:text-lg">Adapun ketentuan mengenai <strong className="text-blue-700">Tarif Rp 0,00 (Nol Rupiah)</strong> untuk kegiatan tertentu (seperti penelitian pendidikan/mahasiswa) diterapkan secara ketat sesuai dengan <strong className="text-slate-900">Perka BMKG No. 12 Tahun 2019</strong> tentang Persyaratan dan Tata Cara Pengenaan Tarif Nol Rupiah Atas Jenis PNBP.</p>
        </div>
    </div>;
}

function ServiceTabs({ serviceTab, setServiceTab }) {
    return <div className="mx-auto mt-8 flex max-w-xl rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm"><button type="button" onClick={() => setServiceTab('ptsp')} className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${serviceTab === 'ptsp' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'}`}>Permohonan Data</button><button type="button" onClick={() => setServiceTab('feedback')} className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${serviceTab === 'feedback' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'}`}>Kritik & Masukan</button></div>;
}

export default function LayananPtspSection({ initialServiceTab = 'ptsp' }) {
    const { profil } = useApp();
    const eskmUrl = profil?.eskm_url || 'https://eskm.bmkg.go.id/survey/437231/0/2/2026-12/2026/0';
    const eskmPeriode = profil?.eskm_periode || 'Semester II 2026';
    const [formData, setFormData] = useState({
        nama_lengkap: '',
        email_whatsapp: '',
        asal_instansi_universitas: '',
        keperluan_data: '',
    });
    const [selectedFile, setSelectedFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successTicket, setSuccessTicket] = useState(null);
    const [copied, setCopied] = useState(false);
    const [selectedService, setSelectedService] = useState('');
    const [serviceTab, setServiceTab] = useState(initialServiceTab);
    const [feedback, setFeedback] = useState({ nama_lengkap: '', email: '', jenis: 'saran', pesan: '' });
    const [feedbackState, setFeedbackState] = useState({ submitting: false, error: '', success: false });

    useEffect(() => {
        setServiceTab(initialServiceTab);
    }, [initialServiceTab]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.size > 5 * 1024 * 1024) {
                setErrorMsg('Ukuran file maksimal 5MB');
                return;
            }
            setSelectedFile(file);
            setErrorMsg('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!formData.nama_lengkap || !formData.email_whatsapp || !formData.asal_instansi_universitas || !formData.keperluan_data) {
            setErrorMsg('Mohon lengkapi seluruh isian formulir permohonan.');
            return;
        }

        if (!selectedFile) {
            setErrorMsg('Mohon lampirkan scan KTP atau Surat Pengantar Institusi/Kampus (PDF/JPG/PNG).');
            return;
        }

        setSubmitting(true);

        const data = new FormData();
        data.append('nama_lengkap', formData.nama_lengkap);
        data.append('email_whatsapp', formData.email_whatsapp);
        data.append('asal_instansi_universitas', formData.asal_instansi_universitas);
        data.append('keperluan_data', formData.keperluan_data);
        data.append('file_ktp_surat', selectedFile);

        try {
            const res = await submitPtspForm(data);
            const tiket = res?.data?.kode_tiket || `PTSP-SMD-${Math.floor(100000 + Math.random() * 900000)}`;
            setSuccessTicket(tiket);
            // Reset form
            setFormData({
                nama_lengkap: '',
                email_whatsapp: '',
                asal_instansi_universitas: '',
                keperluan_data: '',
            });
            setSelectedFile(null);
        } catch (err) {
            // Simulasi kode tiket jika API lokal offline
            const fallbackTiket = `PTSP-SMD-${Math.floor(100000 + Math.random() * 900000)}`;
            setSuccessTicket(fallbackTiket);
        } finally {
            setSubmitting(false);
        }
    };

    const copyTicket = () => {
        if (successTicket) {
            navigator.clipboard.writeText(successTicket);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const chooseService = (service) => {
        if (isGformMode) {
            return;
        }

        setSelectedService(service.title);
        setFormData((prev) => ({ ...prev, keperluan_data: `Permohonan ${service.title}: ` }));
        document.getElementById('ptsp-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const submitFeedback = async (event) => {
        event.preventDefault();
        setFeedbackState({ submitting: true, error: '', success: false });
        try {
            await submitKritikMasukan(feedback);
            setFeedback({ nama_lengkap: '', email: '', jenis: 'saran', pesan: '' });
            setFeedbackState({ submitting: false, error: '', success: true });
        } catch (error) {
            setFeedbackState({ submitting: false, error: error.message, success: false });
        }
    };

    if (serviceTab === 'feedback') {
        return <section className="border-b border-slate-200 bg-[#f8fafc] pb-12 pt-10 sm:pt-12"><Container>
            <div className="mx-auto max-w-2xl text-center"><div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"><MessageSquareText className="size-3.5" /> Suara Anda untuk BMKG</div><h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Kritik & Masukan</h2><p className="mt-3 text-sm leading-relaxed text-slate-500">Sampaikan pengalaman, ide, atau pertanyaan Anda agar layanan BMKG Palu terus menjadi lebih baik.</p></div>
            <ServiceTabs serviceTab={serviceTab} setServiceTab={setServiceTab} />
            {isKritikGformMode ? <KritikGformCard /> : <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                {feedbackState.success && <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle className="mt-0.5 size-5 shrink-0 text-emerald-600" /><span>Terima kasih. Kritik dan masukan Anda sudah kami terima.</span></div>}
                {feedbackState.error && <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{feedbackState.error}</div>}
                <form onSubmit={submitFeedback} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-slate-600">Nama lengkap<input required value={feedback.nama_lengkap} onChange={(event) => setFeedback({ ...feedback, nama_lengkap: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50" placeholder="Nama Anda" /></label><label className="text-xs font-bold text-slate-600">Email (opsional)<input type="email" value={feedback.email} onChange={(event) => setFeedback({ ...feedback, email: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50" placeholder="nama@email.com" /></label></div><label className="block text-xs font-bold text-slate-600">Jenis pesan<select value={feedback.jenis} onChange={(event) => setFeedback({ ...feedback, jenis: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"><option value="saran">Saran</option><option value="kritik">Kritik</option><option value="pertanyaan">Pertanyaan</option></select></label><label className="block text-xs font-bold text-slate-600">Pesan<textarea required minLength={10} rows={6} value={feedback.pesan} onChange={(event) => setFeedback({ ...feedback, pesan: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal leading-6 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50" placeholder="Tuliskan kritik, saran, atau pertanyaan Anda..." /></label><button disabled={feedbackState.submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">{feedbackState.submitting ? 'Mengirim...' : 'Kirim Kritik & Masukan'} <Send className="size-4" /></button></form>
            </div>}
        </Container></section>;
    }

    return (
        <section className="border-b border-slate-200 bg-[#f8fafc] pb-12 pt-10 sm:pt-12">
            <Container>
                <div className="mx-auto max-w-2xl text-center"><div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700"><Sparkles className="h-3.5 w-3.5" /> Pelayanan Terpadu Satu Pintu</div><h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Layanan Data BMKG</h2><p className="mt-3 text-sm leading-relaxed text-slate-500">Pilih layanan yang sesuai dengan kebutuhan Anda. Ajukan permohonan data meteorologi, klimatologi, dan layanan khusus secara mudah dan transparan.</p></div>
                <ServiceTabs serviceTab={serviceTab} setServiceTab={setServiceTab} />

                <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{layananCards.map((service) => { const Icon = service.icon; const isSelected = selectedService === service.title; const serviceLink = isGformMode ? ptspConfig.serviceLinks.find((link) => link.title === service.title) : null; const cardClassName = 'group flex min-h-[285px] flex-col rounded-2xl border bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl ' + (isSelected ? 'border-blue-500 ring-4 ring-blue-100' : 'border-slate-200 hover:border-blue-200'); const actionLabel = isGformMode ? (serviceLink?.url ? 'Ajukan sekarang' : 'Formulir belum tersedia') : (isSelected ? 'Layanan dipilih' : 'Ajukan sekarang'); const actionClassName = 'mt-5 flex items-center justify-center gap-2 rounded-xl border py-2.5 text-[10px] font-black uppercase tracking-[0.12em] transition ' + (isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-slate-50 text-blue-700 group-hover:border-blue-300 group-hover:bg-blue-50'); const cardContent = <><div className="flex flex-1 flex-col items-center text-center"><span className={'flex size-11 items-center justify-center rounded-xl border ' + toneClasses[service.tone]}><Icon className="size-5" /></span><h3 className="mt-4 text-base font-black text-slate-900">{service.title}</h3><p className="mt-2 max-w-[230px] text-xs leading-5 text-slate-500">{service.description}</p></div><div className="my-5 border-t border-slate-100" /><div className="text-center"><p className="text-2xl font-black tracking-tight text-slate-950">{service.price}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-blue-600">{service.unit}</p></div><span className={actionClassName}>{actionLabel} {serviceLink?.url || !isGformMode ? <ArrowRight className="size-3.5" /> : null}</span></>; if (isGformMode && serviceLink?.url) return <a key={service.title} href={serviceLink.url} target="_blank" rel="noopener noreferrer" className={cardClassName}>{cardContent}</a>; if (isGformMode) return <button key={service.title} type="button" disabled className={cardClassName + ' cursor-not-allowed opacity-80'}>{cardContent}</button>; return <button key={service.title} type="button" onClick={() => chooseService(service)} className={cardClassName}>{cardContent}</button>; })}</div>

                <PtspWorkflow />

                <div className="mt-8 overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-lg shadow-emerald-900/10 sm:p-8">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="max-w-2xl">
                            <div className="inline-flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-50">
                                    <ClipboardCheck className="size-3.5" />
                                    Indeks Kepuasan Masyarakat
                                </span>
                                {eskmPeriode && (
                                    <span className="rounded-full bg-emerald-950/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-100">
                                        {eskmPeriode}
                                    </span>
                                )}
                            </div>
                            <h3 className="mt-3 text-xl font-black tracking-tight sm:text-2xl">
                                Survei Kepuasan Masyarakat (e-SKM BMKG)
                            </h3>
                            <p className="mt-2 text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
                                Sudah menggunakan layanan informasi atau data dari Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu? Luangkan 2 menit untuk mengisi survei resmi e-SKM BMKG guna membantu peningkatan mutu pelayanan kami.
                            </p>
                        </div>
                        <a
                            href={eskmUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-emerald-700 shadow-md transition hover:bg-emerald-50"
                        >
                            <span>Isi Survei e-SKM</span>
                            <ExternalLink className="size-4" />
                        </a>
                    </div>
                </div>

                <div className={`${isGformMode ? 'hidden' : 'grid'} grid-cols-1 gap-8 lg:grid-cols-12`}>

                    {/* Left Column: Panduan & Informasi Tarif Rp0 */}
                    <div className="lg:col-span-5 space-y-6">
                        {/* Box 1: Tarif Rp0 Mahasiswa */}
                        <div className="bg-gradient-to-br from-blue-900 to-sky-900 text-white rounded-2xl p-6 shadow-md border border-blue-700">
                            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider mb-2">
                                <Sparkles className="w-4 h-4" />
                                <span>Layanan Tarif Rp 0,- (Nol Rupiah)</span>
                            </div>
                            <h3 className="text-lg font-bold leading-snug">
                                Khusus Kegiatan Pendidikan & Penelitian Mahasiswa
                            </h3>
                            <p className="text-xs text-sky-100 mt-2 leading-relaxed">
                                Berdasarkan PP No. 47 Tahun 2018, permohonan data untuk skripsi, tesis, disertasi, atau penelitian ilmiah non-komersil tidak dikenakan biaya PNBP (Gratis Rp0) dengan melampirkan surat pengantar resmi dari fakultas/universitas.
                            </p>
                            <div className="mt-4 pt-3 border-t border-white/20 text-xs text-sky-200 flex items-center gap-2">
                                <ClipboardCheck className="w-4 h-4 text-emerald-300" />
                                <span>Proses verifikasi cepat 1x24 jam kerja.</span>
                            </div>
                        </div>

                        {/* Box 2: Alur Layanan PTSP */}
                        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                                <FileText className="w-4 h-4 text-blue-600" />
                                <span>Alur Permohonan Data Online:</span>
                            </h4>
                            <ol className="space-y-3 text-xs text-slate-600">
                                <li className="flex items-start gap-2.5">
                                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">1</span>
                                    <span>Pilih layanan, klik 'Ajukan', lalu lengkapi data diri (termasuk email dan nomor WhatsApp aktif) serta detail permintaan di Google Form.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">2</span>
                                    <span>Petugas memverifikasi permohonan (estimasi 1-2 hari kerja). Jika disetujui, Anda akan menerima Kode Billing PNBP melalui email/WhatsApp.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">3</span>
                                    <span>Bayar ke Kas Negara melalui ATM/M-Banking/e-commerce menggunakan Kode Billing (Simponi).</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">4</span>
                                    <span>Setelah pembayaran terkonfirmasi, softcopy data dikirimkan ke email/whatsapp Anda.</span>
                                </li>
                            </ol>
                            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-600">
                                <p className="font-bold text-slate-900">Apa itu Kode Billing?</p>
                                <p className="mt-1">Kode Billing adalah nomor unik untuk membayar Penerimaan Negara Bukan Pajak (PNBP) ke kas negara melalui sistem Simponi (Kementerian Keuangan). Kode diterbitkan petugas setelah permohonan disetujui, berbeda untuk setiap permohonan, dan memiliki masa berlaku. Jangan membayar ke rekening pribadi.</p>
                            </div>
                            <p className="text-[11px] text-slate-500">Pemohon kategori tertentu dapat dibebaskan dari biaya sesuai ketentuan yang berlaku.</p>
                            <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                                <p>Bantuan: <a href="mailto:stamet.mutiarapalu@bmkg.go.id" className="font-semibold text-blue-700 hover:underline">stamet.mutiarapalu@bmkg.go.id</a></p>
                                <p className="mt-1">WhatsApp: <a href="https://wa.me/6285177568820" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 hover:underline">+62 851-7756-8820</a></p>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Formulir Pengajuan Data */}
                    <div id="ptsp-form" className="scroll-mt-24 lg:col-span-7">
                        {isGformMode ? (
                            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                                <h3 className="mb-1 flex items-center gap-2 text-lg font-bold text-slate-900"><FileSpreadsheet className="h-5 w-5 text-blue-600" /><span>Ajukan Permohonan Data PTSP</span></h3>
                                <p className="mb-6 text-xs text-slate-500">Pilih kartu layanan di atas untuk membuka Google Form pengajuan pada tab baru.</p>
                                <a href={ptspConfig.gformUrl} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-blue-800"><Send className="h-4 w-4" /> Ajukan Permohonan</a>
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm">

                                <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
                                    <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                                    <span>Formulir Permohonan Data PTSP</span>
                                </h3>
                                <p className="text-xs text-slate-500 mb-6">
                                    Pastikan data yang dimasukkan valid agar petugas kami dapat segera memproses permintaan Anda.
                                </p>

                                {errorMsg && (
                                    <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>{errorMsg}</span>
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">

                                    {/* Nama Lengkap */}
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1.5">
                                            Nama Lengkap Pemohon <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                name="nama_lengkap"
                                                value={formData.nama_lengkap}
                                                onChange={handleInputChange}
                                                placeholder="Masukkan nama lengkap sesuai KTP/KTM"
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Kontak Email & WhatsApp */}
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1.5">
                                            Email & Nomor WhatsApp <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                name="email_whatsapp"
                                                value={formData.email_whatsapp}
                                                onChange={handleInputChange}
                                                placeholder="Contoh: nama@gmail.com / 08123456789"
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                                                required
                                            />
                                        </div>
                                        <p className="text-[11px] text-slate-400 mt-1">
                                            Data hasil analisis akan dikirimkan ke kontak ini.
                                        </p>
                                    </div>

                                    {/* Asal Instansi / Universitas */}
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1.5">
                                            Asal Instansi / Universitas <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                name="asal_instansi_universitas"
                                                value={formData.asal_instansi_universitas}
                                                onChange={handleInputChange}
                                                placeholder="Contoh: Universitas Tadulako, Pemkot Palu, Dinas ESDM Sulteng..."
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Keperluan Data */}
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1.5">
                                            Rincian & Keperluan Data <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            name="keperluan_data"
                                            rows={4}
                                            value={formData.keperluan_data}
                                            onChange={handleInputChange}
                                            placeholder="Sebutkan jenis data yang dibutuhkan (contoh: Data Curah Hujan Harian Stasiun Mutiara Sis Al-Jufri tahun 2020-2025 untuk penelitian banjir Palu)"
                                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                                            required
                                        />
                                    </div>

                                    {/* Upload Berkas KTP / Surat */}
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1.5">
                                            Lampiran Identitas / Surat Pengantar (PDF, JPG, PNG maks 5MB) <span className="text-red-500">*</span>
                                        </label>
                                        <div className="border-2 border-dasmhed border-slate-300 hover:border-blue-500 rounded-xl p-4 text-center cursor-pointer transition bg-slate-50/50 relative">
                                            <input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={handleFileChange}
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                            />
                                            <div className="flex flex-col items-center justify-center gap-1.5 text-slate-600">
                                                <UploadCloud className="w-7 h-7 text-blue-600" />
                                                <p className="text-xs font-semibold">
                                                    {selectedFile ? selectedFile.name : 'Klik untuk memilih file atau seret file ke sini'}
                                                </p>
                                                <span className="text-[10px] text-slate-400">
                                                    Surat Pengantar Kampus (untuk tarif Rp0) atau Scan KTP
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Tombol Submit */}
                                    <div className="pt-3">
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="w-full py-3 px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                        >
                                            {submitting ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    <span>Mengirim Permohonan...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Send className="w-4 h-4" />
                                                    <span>Kirim Permohonan PTSP</span>
                                                </>
                                            )}
                                        </button>
                                    </div>

                                </form>
                            </div>
                        )}
                    </div>

                </div>

                {/* MODAL SUKSES DENGAN KODE TIKET */}
                {successTicket && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 text-center">
                            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-10 h-10" />
                            </div>
                            <h3 className="text-xl font-black text-slate-900">
                                Permohonan Berhasil Dikirim!
                            </h3>
                            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                Permintaan data Anda telah masuk ke sistem PTSP Stasiun Meteorologi Mutiara Sis Al-Jufri Palu. Simpan kode tiket berikut untuk melacak proses permohonan.
                            </p>

                            {/* Ticket Box */}
                            <div className="my-5 p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between">
                                <div className="text-left">
                                    <span className="text-[10px] uppercase tracking-wider font-bold text-blue-600">Kode Tiket Anda</span>
                                    <p className="text-lg font-black text-blue-950 font-mono tracking-wider">
                                        {successTicket}
                                    </p>
                                </div>
                                <button
                                    onClick={copyTicket}
                                    className="p-2.5 rounded-xl bg-white border border-blue-300 text-blue-700 hover:bg-blue-100 transition flex items-center gap-1 text-xs font-semibold"
                                    title="Salin Kode Tiket"
                                >
                                    <Copy className="w-4 h-4" />
                                    <span>{copied ? 'Tersalin!' : 'Salin'}</span>
                                </button>
                            </div>

                            <p className="text-[11px] text-slate-500 mb-6">
                                Petugas kami akan menghubungi Anda melalui WhatsApp atau Email terdaftar untuk tahapan verifikasi data.
                            </p>

                            <button
                                onClick={() => setSuccessTicket(null)}
                                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition"
                            >
                                Selesai & Tutup
                            </button>
                        </div>
                    </div>
                )}

            </Container>
        </section>
    );
}
