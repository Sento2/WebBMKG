export const PTSP_SERVICE_DEFINITIONS = [
    { key: 'data-akademik', title: 'Data Akademik', specialEnv: 'VITE_PTSP_LINK_DATA_AKADEMIK', sheetEnv: 'VITE_PTSP_SHEET_TAB_DATA_AKADEMIK', gidEnv: 'GOOGLE_PTSP_GID_DATA_AKADEMIK' },
    { key: 'klimatologi', title: 'Klaim Asuransi', specialEnv: 'VITE_PTSP_LINK_KLIMATOLOGI', sheetEnv: 'VITE_PTSP_SHEET_TAB_KLIMATOLOGI', gidEnv: 'GOOGLE_PTSP_GID_KLIMATOLOGI' },
    { key: 'cuaca-pelayaran', title: 'Cuaca Pelayaran', specialEnv: 'VITE_PTSP_LINK_CUACA_PELAYARAN', sheetEnv: 'VITE_PTSP_SHEET_TAB_CUACA_PELAYARAN', gidEnv: 'GOOGLE_PTSP_GID_CUACA_PELAYARAN' },
    { key: 'cuaca-pelabuhan', title: 'Cuaca Pelabuhan', specialEnv: 'VITE_PTSP_LINK_CUACA_PELABUHAN', sheetEnv: 'VITE_PTSP_SHEET_TAB_CUACA_PELABUHAN', gidEnv: 'GOOGLE_PTSP_GID_CUACA_PELABUHAN' },
    { key: 'analisis-hujan', title: 'Analisis Hujan', specialEnv: 'VITE_PTSP_LINK_ANALISIS_HUJAN', sheetEnv: 'VITE_PTSP_SHEET_TAB_ANALISIS_HUJAN', gidEnv: 'GOOGLE_PTSP_GID_ANALISIS_HUJAN' },
    { key: 'jasa-konsultasi', title: 'Jasa Konsultasi', specialEnv: 'VITE_PTSP_LINK_JASA_KONSULTASI', sheetEnv: 'VITE_PTSP_SHEET_TAB_JASA_KONSULTASI', gidEnv: 'GOOGLE_PTSP_GID_JASA_KONSULTASI' },
];

export const PUBLIC_ENV_DIAGNOSTIC_KEYS = [
    'VITE_PTSP_MODE',
    'VITE_PTSP_GFORM_URL',
    ...PTSP_SERVICE_DEFINITIONS.flatMap((service) => [service.specialEnv, service.sheetEnv]),
    'VITE_PTSP_SHEET_URL',
    'VITE_KRITIK_MODE',
    'VITE_KRITIK_FORM_URL',
    'VITE_KRITIK_SHEET_TAB',
];

function envValue(values, key) {
    return typeof values?.[key] === 'string' ? values[key].trim() : '';
}

export function resolvePtspServiceLink(title, values = {}) {
    const definition = PTSP_SERVICE_DEFINITIONS.find((service) => service.title === title);
    const fallbackUrl = envValue(values, 'VITE_PTSP_GFORM_URL');
    if (!definition) return { title, key: '', url: '', source: 'empty', sourceLabel: 'Belum diisi' };

    const specificUrl = envValue(values, definition.specialEnv);
    const url = specificUrl || fallbackUrl;

    return {
        key: definition.key,
        title,
        url,
        source: specificUrl ? 'specific' : fallbackUrl ? 'fallback' : 'empty',
        sourceLabel: specificUrl ? 'Khusus kartu' : fallbackUrl ? 'Cadangan' : 'Belum diisi',
    };
}

export function createPtspLinkConfig(values = {}) {
    const serviceLinks = PTSP_SERVICE_DEFINITIONS.map((definition) => ({
        ...resolvePtspServiceLink(definition.title, values),
        sheetUrl: envValue(values, definition.sheetEnv),
        sheetSource: envValue(values, definition.sheetEnv) ? 'configured' : 'empty',
        sheetLabel: definition.title,
        sheetEnv: definition.sheetEnv,
        gidEnv: definition.gidEnv,
    }));

    return {
        serviceLinks,
        serviceForms: Object.fromEntries(serviceLinks.map((service) => [service.title, service.url])),
        envDiagnostics: PUBLIC_ENV_DIAGNOSTIC_KEYS.map((key) => ({ key, configured: Boolean(envValue(values, key)) })),
    };
}

export function maskPtspLink(url) {
    if (!url) return '—';

    try {
        const parsed = new URL(url);
        const suffix = url.replace(/\/+$/, '').slice(-6);
        return `${parsed.host}…${suffix}`;
    } catch {
        return `…${url.slice(-6)}`;
    }
}
