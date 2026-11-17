import assert from 'node:assert/strict';
import test from 'node:test';
import { createPtspLinkConfig, resolvePtspServiceLink } from '../../resources/js/config/ptspLinks.js';

test('resolves PTSP links as specific card, fallback, then empty', () => {
    const specific = resolvePtspServiceLink('Data Akademik', {
        VITE_PTSP_LINK_DATA_AKADEMIK: 'https://special.example/data',
        VITE_PTSP_GFORM_URL: 'https://fallback.example/form',
    });
    assert.equal(specific.url, 'https://special.example/data');
    assert.equal(specific.sourceLabel, 'Khusus kartu');

    const fallback = resolvePtspServiceLink('Klaim Asuransi', {
        VITE_PTSP_GFORM_URL: 'https://fallback.example/form',
    });
    assert.equal(fallback.url, 'https://fallback.example/form');
    assert.equal(fallback.sourceLabel, 'Cadangan');

    const empty = resolvePtspServiceLink('Cuaca Pelabuhan', {});
    assert.equal(empty.url, '');
    assert.equal(empty.sourceLabel, 'Belum diisi');
});

test('builds six independent service and sheet mappings', () => {
    const config = createPtspLinkConfig({
        VITE_PTSP_LINK_DATA_AKADEMIK: 'https://forms.example/data',
        VITE_PTSP_SHEET_TAB_DATA_AKADEMIK: 'https://sheet.example/data',
    });

    assert.equal(config.serviceLinks.length, 6);
    assert.equal(config.serviceLinks.find((service) => service.title === 'Data Akademik').sheetSource, 'configured');
    assert.equal(config.serviceLinks.find((service) => service.title === 'Klaim Asuransi').sheetSource, 'empty');
});
