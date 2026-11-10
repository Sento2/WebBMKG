import React from 'react';

const BMKG_WEATHER_ICON_BASE_URL = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/';

const weatherIconPaths = {
    cerah: 'cerah-am.svg',
    'cerah-berawan': 'cerah%20berawan-am.svg',
    berawan: 'berawan-am.svg',
    haze: 'udara%20kabur.svg',
    'berawan-tebal': 'berawan%20tebal-am.svg',
    kabut: 'kabut-am.svg',
    'hujan-ringan': 'hujan%20ringan-am.svg',
    'hujan-sedang': 'hujan%20sedang-am.svg',
    'hujan-lebat': 'hujan%20lebat-am.svg',
    petir: 'hujan%20petir-am.svg',
};

/**
 * Weather condition classification helper.
 */
export function classifyWeather(desc = '') {
    const text = (desc || '').toLowerCase();

    if (text.includes('petir') || text.includes('thunder')) return 'petir';
    if (text.includes('lebat') || text.includes('heavy rain')) return 'hujan-lebat';
    if (text.includes('sedang') || text.includes('moderate rain')) return 'hujan-sedang';
    if (text.includes('gerimis') || text.includes('hujan tiba-tiba') || text.includes('ringan')) return 'hujan-ringan';
    if (text.includes('hujan')) return 'hujan-ringan';
    if (text.includes('kabut') || text.includes('halimun') || text.includes('fog')) return 'kabut';
    if (text.includes('asap') || text.includes('kabur') || text.includes('haze')) return 'haze';
    if (text.includes('berawan tebal') || text.includes('overcast')) return 'berawan-tebal';
    if (text.includes('cerah') && text.includes('berawan')) return 'cerah-berawan';
    if (text.includes('berawan') || text.includes('cloudy')) return 'berawan';
    if (text.includes('cerah') || text.includes('clear') || text.includes('sunny')) return 'cerah';

    return 'cerah-berawan';
}

export function getWeatherIconUrl(condition = '') {
    const type = classifyWeather(condition);

    return `${BMKG_WEATHER_ICON_BASE_URL}${weatherIconPaths[type] || weatherIconPaths['cerah-berawan']}`;
}

/**
 * Returns an HTML image string for Leaflet divIcon.
 */
export function getWeatherSvgString(condition = '', size = 28) {
    const iconUrl = getWeatherIconUrl(condition);

    return `<img src="${iconUrl}" alt="${condition || 'Ikon cuaca'}" width="${size}" height="${size}" style="width:${size}px;height:${size}px;object-fit:contain" />`;
}

/**
 * React component for rendering the official BMKG weather icon.
 */
export function WeatherIcon({ condition = '', className = 'w-8 h-8', size = 32 }) {
    return (
        <span className={`inline-flex items-center justify-center ${className}`}>
            <img src={getWeatherIconUrl(condition)} alt={condition || 'Ikon cuaca'} width={size} height={size} className="h-full w-full object-contain" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = getWeatherIconUrl('Cerah Berawan'); }} />
        </span>
    );
}
