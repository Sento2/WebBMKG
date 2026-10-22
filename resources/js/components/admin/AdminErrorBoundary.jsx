import React from 'react';

export default class AdminErrorBoundary extends React.Component {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.error('Admin page failed to render:', error);
    }

    render() {
        if (!this.state.hasError) return this.props.children;

        return <div className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center">
            <p className="text-sm font-bold text-red-800">Terjadi kesalahan memuat halaman</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-700">Muat ulang</button>
        </div>;
    }
}
