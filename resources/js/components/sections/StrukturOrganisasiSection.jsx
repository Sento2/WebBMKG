import React from 'react';
import StrukturOrganisasiChart from './StrukturOrganisasiChart';
import StrukturOrganisasiDirectory from './StrukturOrganisasiDirectory';

const view = String(import.meta.env.VITE_STRUKTUR_VIEW || 'daftar').toLowerCase();

export default function StrukturOrganisasiSection({ standalone = false }) {
    return view === 'bagan'
        ? <StrukturOrganisasiChart standalone={standalone} />
        : <StrukturOrganisasiDirectory standalone={standalone} />;
}
