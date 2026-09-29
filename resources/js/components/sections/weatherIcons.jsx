import React from 'react';

/**
 * Weather condition classification helper
 */
export function classifyWeather(desc = '') {
    const text = (desc || '').toLowerCase();
    if (text.includes('petir') || text.includes('thunder')) return 'petir';
    if (text.includes('lebat') || text.includes('heavy rain')) return 'hujan-lebat';
    if (text.includes('sedang') || text.includes('hujan')) return 'hujan-ringan';
    if (text.includes('kabut') || text.includes('fog')) return 'kabut';
    if (text.includes('asap') || text.includes('kabur') || text.includes('haze')) return 'haze';
    if (text.includes('berawan tebal') || text.includes('overcast')) return 'berawan-tebal';
    if (text.includes('cerah berawan') || text.includes('partly cloudy')) return 'cerah-berawan';
    if (text.includes('berawan') || text.includes('cloudy')) return 'berawan';
    if (text.includes('cerah') || text.includes('clear') || text.includes('sunny')) return 'cerah';
    return 'cerah-berawan';
}

/**
 * Returns raw SVG string for Leaflet divIcon
 */
export function getWeatherSvgString(condition = '', size = 28) {
    const type = classifyWeather(condition);

    switch (type) {
        case 'cerah':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <radialGradient id="sunGrad-${size}" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="#FDE047" />
                        <stop offset="70%" stop-color="#F59E0B" />
                        <stop offset="100%" stop-color="#D97706" />
                    </radialGradient>
                </defs>
                <circle cx="24" cy="24" r="11" fill="url(#sunGrad-${size})" />
                <g stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round" opacity="0.9">
                    <line x1="24" y1="4" x2="24" y2="8" />
                    <line x1="24" y1="40" x2="24" y2="44" />
                    <line x1="4" y1="24" x2="8" y2="24" />
                    <line x1="40" y1="24" x2="44" y2="24" />
                    <line x1="9.8" y1="9.8" x2="12.8" y2="12.8" />
                    <line x1="35.2" y1="35.2" x2="38.2" y2="38.2" />
                    <line x1="9.8" y1="38.2" x2="12.8" y2="35.2" />
                    <line x1="35.2" y1="12.8" x2="38.2" y2="9.8" />
                </g>
            </svg>`;

        case 'cerah-berawan':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="sunHalf-${size}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#FDE047" />
                        <stop offset="100%" stop-color="#F59E0B" />
                    </linearGradient>
                    <linearGradient id="cloudGrad-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#FFFFFF" />
                        <stop offset="100%" stop-color="#E2E8F0" />
                    </linearGradient>
                </defs>
                <circle cx="31" cy="17" r="8" fill="url(#sunHalf-${size})" />
                <g stroke="#F59E0B" stroke-width="2" stroke-linecap="round" opacity="0.85">
                    <line x1="31" y1="4" x2="31" y2="7" />
                    <line x1="41" y1="17" x2="44" y2="17" />
                    <line x1="38.5" y1="9.5" x2="40.8" y2="7.2" />
                    <line x1="23.5" y1="9.5" x2="21.2" y2="7.2" />
                </g>
                <path d="M19 22C19 18.13 22.13 15 26 15C29.28 15 32.04 17.26 32.8 20.33C33.47 20.12 34.22 20 35 20C38.87 20 42 23.13 42 27C42 30.87 38.87 34 35 34H17C12.58 34 9 30.42 9 26C9 21.75 12.31 18.28 16.5 18.02C17.2 19.5 18 20.8 19 22Z" fill="url(#cloudGrad-${size})" />
            </svg>`;

        case 'berawan':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="cloudRear-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#CBD5E1" />
                        <stop offset="100%" stop-color="#94A3B8" />
                    </linearGradient>
                    <linearGradient id="cloudFront-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#FFFFFF" />
                        <stop offset="100%" stop-color="#E2E8F0" />
                    </linearGradient>
                </defs>
                <path d="M25 18C25 14.7 27.7 12 31 12C33.8 12 36.1 13.9 36.8 16.5C37.4 16.3 38 16.2 38.7 16.2C42 16.2 44.7 18.9 44.7 22.2C44.7 25.5 42 28.2 38.7 28.2H30C26.7 28.2 24 25.5 24 22.2C24 20.5 24.7 19 25 18Z" fill="url(#cloudRear-${size})" opacity="0.85" />
                <path d="M16 22C16 18.13 19.13 15 23 15C26.28 15 29.04 17.26 29.8 20.33C30.47 20.12 31.22 20 32 20C35.87 20 39 23.13 39 27C39 30.87 35.87 34 32 34H14C9.58 34 6 30.42 6 26C6 21.75 9.31 18.28 13.5 18.02C14.2 19.5 15 20.8 16 22Z" fill="url(#cloudFront-${size})" />
            </svg>`;

        case 'berawan-tebal':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="cloudThick-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#94A3B8" />
                        <stop offset="100%" stop-color="#475569" />
                    </linearGradient>
                </defs>
                <path d="M17 21C17 16.58 20.58 13 25 13C28.75 13 31.9 15.58 32.77 19.09C33.54 18.85 34.39 18.71 35.28 18.71C39.7 18.71 43.28 22.29 43.28 26.71C43.28 31.13 39.7 34.71 35.28 34.71H14.71C9.66 34.71 5.57 30.62 5.57 25.57C5.57 20.71 9.35 16.74 14.14 16.45C14.94 18.14 15.86 19.63 17 21Z" fill="url(#cloudThick-${size})" />
            </svg>`;

        case 'hujan-ringan':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="cRain-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#F1F5F9" />
                        <stop offset="100%" stop-color="#94A3B8" />
                    </linearGradient>
                </defs>
                <path d="M16 19C16 15.69 18.69 13 22 13C24.8 13 27.16 14.93 27.81 17.56C28.38 17.38 29.02 17.27 29.69 17.27C33 17.27 35.69 19.96 35.69 23.27C35.69 26.58 33 29.27 29.69 29.27H14.31C10.53 29.27 7.46 26.21 7.46 22.42C7.46 18.79 10.29 15.82 13.87 15.6C14.47 16.87 15.16 17.98 16 19Z" fill="url(#cRain-${size})" />
                <g stroke="#0284C7" stroke-width="2.5" stroke-linecap="round">
                    <line x1="16" y1="33" x2="13" y2="40" />
                    <line x1="24" y1="33" x2="21" y2="40" />
                    <line x1="32" y1="33" x2="29" y2="40" />
                </g>
            </svg>`;

        case 'hujan-lebat':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="cHeavy-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#64748B" />
                        <stop offset="100%" stop-color="#334155" />
                    </linearGradient>
                </defs>
                <path d="M16 19C16 15.69 18.69 13 22 13C24.8 13 27.16 14.93 27.81 17.56C28.38 17.38 29.02 17.27 29.69 17.27C33 17.27 35.69 19.96 35.69 23.27C35.69 26.58 33 29.27 29.69 29.27H14.31C10.53 29.27 7.46 26.21 7.46 22.42C7.46 18.79 10.29 15.82 13.87 15.6C14.47 16.87 15.16 17.98 16 19Z" fill="url(#cHeavy-${size})" />
                <g stroke="#0284C7" stroke-width="2.5" stroke-linecap="round">
                    <line x1="14" y1="32" x2="11" y2="42" />
                    <line x1="21" y1="32" x2="18" y2="42" />
                    <line x1="28" y1="32" x2="25" y2="42" />
                    <line x1="35" y1="32" x2="32" y2="42" />
                </g>
            </svg>`;

        case 'petir':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="cStorm-${size}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#475569" />
                        <stop offset="100%" stop-color="#1E293B" />
                    </linearGradient>
                </defs>
                <path d="M16 18C16 15.24 18.24 13 21 13C23.33 13 25.3 14.61 25.84 16.8C26.32 16.65 26.85 16.56 27.41 16.56C30.17 16.56 32.41 18.8 32.41 21.56C32.41 24.32 30.17 26.56 27.41 26.56H14.59C11.44 26.56 8.89 24.01 8.89 20.85C8.89 17.83 11.25 15.35 14.23 15.17C14.73 16.23 15.3 17.15 16 18Z" fill="url(#cStorm-${size})" />
                <polygon points="25,24 19,34 24,34 21,43 31,31 25,31" fill="#EAB308" stroke="#CA8A04" stroke-width="1" />
                <g stroke="#38BDF8" stroke-width="2" stroke-linecap="round">
                    <line x1="13" y1="30" x2="11" y2="36" />
                    <line x1="33" y1="30" x2="31" y2="36" />
                </g>
            </svg>`;

        case 'kabut':
        case 'haze':
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <g stroke="#94A3B8" stroke-width="3" stroke-linecap="round">
                    <line x1="10" y1="18" x2="38" y2="18" opacity="0.7" />
                    <line x1="6" y1="24" x2="42" y2="24" />
                    <line x1="12" y1="30" x2="36" y2="30" opacity="0.9" />
                    <line x1="15" y1="36" x2="33" y2="36" opacity="0.6" />
                </g>
            </svg>`;

        default:
            return `
            <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="24" cy="24" r="11" fill="#F59E0B" />
            </svg>`;
    }
}

/**
 * React Component for rendering weather icon
 */
export function WeatherIcon({ condition = '', className = 'w-8 h-8', size = 32 }) {
    const svgHtml = getWeatherSvgString(condition, size);
    return (
        <span
            className={`inline-flex items-center justify-center ${className}`}
            dangerouslySetInnerHTML={{ __html: svgHtml }}
        />
    );
}
