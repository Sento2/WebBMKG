import { createPtspLinkConfig, maskPtspLink, PTSP_SERVICE_DEFINITIONS, resolvePtspServiceLink } from './ptspLinks';

const env = import.meta.env;
const ptspLinks = createPtspLinkConfig(env);

export const ptspConfig = {
    mode: env.VITE_PTSP_MODE || 'internal',
    gformUrl: env.VITE_PTSP_GFORM_URL || '',
    sheetUrl: env.VITE_PTSP_SHEET_URL || '',
    sheetTabs: ptspLinks.serviceLinks,
    services: ptspLinks.serviceLinks,
    serviceForms: ptspLinks.serviceForms,
    serviceLinks: ptspLinks.serviceLinks,
    serviceDefinitions: PTSP_SERVICE_DEFINITIONS,
    envDiagnostics: ptspLinks.envDiagnostics,
};

export { createPtspLinkConfig, maskPtspLink, resolvePtspServiceLink };

export const isGformMode = ptspConfig.mode === 'gform';

export const kritikConfig = {
    mode: env.VITE_KRITIK_MODE || 'internal',
    formUrl: env.VITE_KRITIK_FORM_URL || '',
    sheetTab: env.VITE_KRITIK_SHEET_TAB || '',
};

export const isKritikGformMode = kritikConfig.mode === 'gform';
