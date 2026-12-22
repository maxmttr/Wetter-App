/**
 * Wetter & Tagesplan App
 * Open-Meteo API — kostenlos, kein API-Key
 * V1.1: Sonnenaufgang/Sonnenuntergang, Min/Max-Temperatur, Windrichtung
 * V1.2: Stundenvorhersage, Temperaturchart (Chart.js), Städte-Vergleich, Niederschlagswahrscheinlichkeit
 * V1.3: UX & Fehlerzustände, Autocomplete, Favoriten, Cache (siehe storage.js / autocomplete.js)
 * V1.4: UV-Index, Tag/Nacht-Icons, 24h-Stundenverlauf, Vergleichschart, Reverse-Geocoding, Refresh, Contrast & XSS-Fixes
 */

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_GEO_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

const elements = {
    cityInput: document.getElementById('cityInput'),
    searchBtn: document.getElementById('searchBtn'),
    locationBtn: document.getElementById('locationBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    celsiusBtn: document.getElementById('celsiusBtn'),
    fahrenheitBtn: document.getElementById('fahrenheitBtn'),
    loading: document.getElementById('loading'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText'),
    errorSuggestion: document.getElementById('errorSuggestion'),
    errorSuggestionBtn: document.getElementById('errorSuggestionBtn'),
    weatherSection: document.getElementById('weatherSection'),
    emptyState: document.getElementById('emptyState'),
    skeleton: document.getElementById('skeleton'),
    cityName: document.getElementById('cityName'),
    weatherDate: document.getElementById('weatherDate'),
    weatherIcon: document.getElementById('weatherIcon'),
    temperature: document.getElementById('temperature'),
    weatherDescription: document.getElementById('weatherDescription'),
    humidity: document.getElementById('humidity'),
    wind: document.getElementById('wind'),
    windDirection: document.getElementById('windDirection'),
    windGusts: document.getElementById('windGusts'),
    feelsLike: document.getElementById('feelsLike'),
    uvIndex: document.getElementById('uvIndex'),
    uvBadge: document.getElementById('uvBadge'),
    sunrise: document.getElementById('sunrise'),
    sunset: document.getElementById('sunset'),
    todayRange: document.getElementById('todayRange'),
    todayPrecip: document.getElementById('todayPrecip'),
    todayDaylight: document.getElementById('todayDaylight'),
    todayPressure: document.getElementById('todayPressure'),
    summaryHeadline: document.getElementById('summaryHeadline'),
    summaryText: document.getElementById('summaryText'),
    recommendationsList: document.getElementById('recommendationsList'),
    forecastList: document.getElementById('forecastList'),
    updatedAt: document.getElementById('updatedAt'),
    favoriteBtn: document.getElementById('favoriteBtn'),
    autocompleteList: document.getElementById('autocompleteList'),
    favoritesList: document.getElementById('favoritesList'),
    recentList: document.getElementById('recentList'),
    clearRecentBtn: document.getElementById('clearRecentBtn'),
    hourlyList: document.getElementById('hourlyList'),
    tempChartCanvas: document.getElementById('tempChart'),
    compareBtn: document.getElementById('compareBtn'),
    compareCloseBtn: document.getElementById('compareCloseBtn'),
    compareSection: document.getElementById('compareSection'),
    compareInput: document.getElementById('compareInput'),
    compareAutocompleteList: document.getElementById('compareAutocompleteList'),
    compareSearchBtn: document.getElementById('compareSearchBtn'),
    compareResult: document.getElementById('compareResult'),
    compareChartWrap: document.getElementById('compareChartWrap'),
    compareChartCanvas: document.getElementById('compareChart'),
};

let currentUnit = typeof getUnit === 'function' ? getUnit() : 'celsius';
let currentWeatherData = null;
let currentLocationName = '';
let currentCity = null;
let currentCompareName = '';
let currentCompareData = null;
let tempChart = null;
let compareChart = null;
let weatherFetchController = null;
let requestSeq = 0;
let updatedAtTimer = null;
let lastUpdatedTimestamp = null;

const WEATHER_THEMES = [
    'weather-sunny',
    'weather-cloudy',
    'weather-rainy',
    'weather-stormy',
    'weather-snowy',
    'weather-fog',
];

const WEATHER_ICONS = {
    sunny: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="12" fill="#FFD600"/><g stroke="#FFD600" stroke-width="3" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="58"/><line x1="6" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="58" y2="32"/><line x1="13.4" y1="13.4" x2="19.3" y2="19.3"/><line x1="44.7" y1="44.7" x2="50.6" y2="50.6"/><line x1="50.6" y1="13.4" x2="44.7" y2="19.3"/><line x1="19.3" y1="44.7" x2="13.4" y2="50.6"/></g></svg>`,
    clearNight: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><path d="M40 12a18 18 0 1 0 12 31.4A15 15 0 0 1 40 12z" fill="#FDE047"/><circle cx="46" cy="18" r="2" fill="#FEF08A"/><circle cx="52" cy="26" r="1.4" fill="#FEF08A"/><circle cx="38" cy="12" r="1.2" fill="#FEF08A"/></svg>`,
    cloudy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="24" cy="30" r="10" fill="#B0BEC5"/><circle cx="36" cy="26" r="12" fill="#CFD8DC"/><circle cx="46" cy="32" r="8" fill="#CFD8DC"/><rect x="14" y="32" width="40" height="10" rx="5" fill="#CFD8DC"/></svg>`,
    cloudyNight: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><path d="M40 12a12 12 0 1 0 8 20.9A10 10 0 0 1 40 12z" fill="#FDE047" opacity="0.9"/><circle cx="24" cy="34" r="9" fill="#94A3B8"/><circle cx="34" cy="30" r="11" fill="#CBD5E1"/><circle cx="44" cy="36" r="7" fill="#CBD5E1"/><rect x="15" y="35" width="36" height="9" rx="4.5" fill="#CBD5E1"/></svg>`,
    rainy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="24" cy="24" r="9" fill="#90A4AE"/><circle cx="36" cy="20" r="11" fill="#B0BEC5"/><circle cx="46" cy="26" r="7" fill="#B0BEC5"/><rect x="14" y="26" width="38" height="9" rx="4.5" fill="#B0BEC5"/><g stroke="#42A5F5" stroke-width="2.5" stroke-linecap="round"><line x1="22" y1="40" x2="19" y2="52"/><line x1="32" y1="40" x2="29" y2="52"/><line x1="42" y1="40" x2="39" y2="52"/></g></svg>`,
    snowy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="24" cy="24" r="9" fill="#B0BEC5"/><circle cx="36" cy="20" r="11" fill="#CFD8DC"/><circle cx="46" cy="26" r="7" fill="#CFD8DC"/><rect x="14" y="26" width="38" height="9" rx="4.5" fill="#CFD8DC"/><g fill="#60A5FA"><circle cx="22" cy="46" r="3"/><circle cx="32" cy="50" r="3"/><circle cx="42" cy="46" r="3"/></g></svg>`,
    stormy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="22" cy="22" r="9" fill="#607D8B"/><circle cx="35" cy="18" r="12" fill="#78909C"/><circle cx="46" cy="24" r="8" fill="#78909C"/><rect x="12" y="24" width="40" height="10" rx="5" fill="#78909C"/><polyline points="34,36 28,46 33,46 27,58" stroke="#FFD600" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>`,
    fog: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><g stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"><line x1="10" y1="22" x2="54" y2="22"/><line x1="14" y1="31" x2="50" y2="31"/><line x1="10" y1="40" x2="54" y2="40"/><line x1="18" y1="49" x2="46" y2="49"/></g></svg>`,
    default: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="22" cy="30" r="10" fill="#FFD600" opacity="0.8"/><circle cx="36" cy="26" r="12" fill="#CFD8DC"/><circle cx="46" cy="32" r="8" fill="#CFD8DC"/><rect x="14" y="32" width="40" height="10" rx="5" fill="#CFD8DC"/></svg>`,
};

function getWeatherIconSVG(type, isDay = 1) {
    if (isDay === 0) {
        if (type === 'sunny') return WEATHER_ICONS.clearNight;
        if (type === 'cloudy') return WEATHER_ICONS.cloudyNight;
    }
    return WEATHER_ICONS[type] || WEATHER_ICONS.default;
}

const WMO_CODES = {
    0: { type: 'sunny', desc: 'Klar' },
    1: { type: 'sunny', desc: 'Überwiegend klar' },
    2: { type: 'cloudy', desc: 'Teilweise bewölkt' },
    3: { type: 'cloudy', desc: 'Bewölkt' },
    45: { type: 'fog', desc: 'Neblig' },
    48: { type: 'fog', desc: 'Reifnebel' },
    51: { type: 'rainy', desc: 'Leichter Nieselregen' },
    53: { type: 'rainy', desc: 'Nieselregen' },
    55: { type: 'rainy', desc: 'Starker Nieselregen' },
    56: { type: 'rainy', desc: 'Gefrierender Nieselregen' },
    57: { type: 'rainy', desc: 'Starker gefrierender Nieselregen' },
    61: { type: 'rainy', desc: 'Leichter Regen' },
    63: { type: 'rainy', desc: 'Mäßiger Regen' },
    65: { type: 'rainy', desc: 'Starker Regen' },
    66: { type: 'rainy', desc: 'Gefrierender Regen' },
    67: { type: 'rainy', desc: 'Starker gefrierender Regen' },
    71: { type: 'snowy', desc: 'Leichter Schneefall' },
    73: { type: 'snowy', desc: 'Mäßiger Schneefall' },
    75: { type: 'snowy', desc: 'Starker Schneefall' },
    77: { type: 'snowy', desc: 'Schneekörner' },
    80: { type: 'rainy', desc: 'Leichter Regenschauer' },
    81: { type: 'rainy', desc: 'Regenschauer' },
    82: { type: 'rainy', desc: 'Starke Regenschauer' },
    85: { type: 'snowy', desc: 'Leichter Schneeschauer' },
    86: { type: 'snowy', desc: 'Schneeschauer' },
    95: { type: 'stormy', desc: 'Gewitter' },
    96: { type: 'stormy', desc: 'Gewitter mit leichtem Hagel' },
    99: { type: 'stormy', desc: 'Gewitter mit Hagel' },
};

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        };
        return map[ch];
    });
}

function formatLocationLabel(name, country) {
    return [name, country].filter(Boolean).join(', ');
}

function degreesToCompass(deg) {
    if (deg == null) return '–';
    const dirs = [
        'N',
        'NNO',
        'NO',
        'ONO',
        'O',
        'OSO',
        'SO',
        'SSO',
        'S',
        'SSW',
        'SW',
        'WSW',
        'W',
        'WNW',
        'NW',
        'NNW',
    ];
    return dirs[Math.round(deg / 22.5) % 16];
}

function getUvLabel(uv) {
    if (uv == null || !Number.isFinite(Number(uv))) return { label: '–', level: 'low' };
    const val = Number(uv);
    if (val < 3) return { label: 'Niedrig', level: 'low' };
    if (val < 6) return { label: 'Mäßig', level: 'moderate' };
    if (val < 8) return { label: 'Hoch', level: 'high' };
    if (val < 11) return { label: 'Sehr hoch', level: 'very-high' };
    return { label: 'Extrem', level: 'very-high' };
}

function parseIsoDateLocal(dateStr) {
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    }
    return new Date(dateStr);
}

function formatTime(isoString) {
    if (!isoString) return '–';
    const match = typeof isoString === 'string' ? isoString.match(/T(\d{2}:\d{2})/) : null;
    if (match) return match[1];
    return new Date(isoString).toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatDaylightDuration(sunriseIso, sunsetIso) {
    if (!sunriseIso || !sunsetIso) return '–';
    const diffMs = new Date(sunsetIso).getTime() - new Date(sunriseIso).getTime();
    if (!Number.isFinite(diffMs) || diffMs <= 0) return '–';
    const totalMinutes = Math.round(diffMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours} Std. ${minutes} Min.`;
}

function formatDate(date) {
    return date.toLocaleDateString('de-DE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function formatDay(dateStr, referenceDateStr = null) {
    const date = parseIsoDateLocal(dateStr);
    const today = referenceDateStr ? parseIsoDateLocal(referenceDateStr) : new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const check = new Date(date);
    check.setHours(0, 0, 0, 0);
    if (check.getTime() === today.getTime()) return 'Heute';
    if (check.getTime() === tomorrow.getTime()) return 'Morgen';
    return date.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
}

function toFahrenheit(c) {
    return Math.round((c * 9) / 5 + 32);
}

function convertTemp(c) {
    return currentUnit === 'fahrenheit' ? toFahrenheit(c) : Math.round(c);
}

function unitSymbol() {
    return currentUnit === 'celsius' ? '°C' : '°F';
}

function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            dp[i][j] =
                a[i - 1] === b[j - 1]
                    ? dp[i - 1][j - 1]
                    : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
    }
    return dp[m][n];
}

class WeatherAppError extends Error {
    constructor(message, suggestion, suggestedCity = null) {
        super(message);
        this.name = 'WeatherAppError';
        this.suggestion = suggestion;
        this.suggestedCity = suggestedCity;
    }
}

function syncUnitButtons() {
    if (elements.celsiusBtn) {
        const isC = currentUnit === 'celsius';
        elements.celsiusBtn.classList.toggle('active', isC);
        elements.celsiusBtn.setAttribute('aria-pressed', String(isC));
    }
    if (elements.fahrenheitBtn) {
        const isF = currentUnit === 'fahrenheit';
        elements.fahrenheitBtn.classList.toggle('active', isF);
        elements.fahrenheitBtn.setAttribute('aria-pressed', String(isF));
    }
}

function toggleCompareSection(forceState = null) {
    if (!elements.compareSection) return;
    const isCurrentlyHidden = elements.compareSection.classList.contains('hidden');
    const shouldShow = forceState !== null ? forceState : isCurrentlyHidden;
    elements.compareSection.classList.toggle('hidden', !shouldShow);
    if (elements.compareBtn) {
        elements.compareBtn.setAttribute('aria-expanded', String(shouldShow));
    }
    if (shouldShow && elements.compareInput) {
        elements.compareInput.focus();
    }
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        syncUnitButtons();

        if (elements.searchBtn) {
            elements.searchBtn.addEventListener('click', () => handleSearch());
        }
        if (elements.cityInput) {
            elements.cityInput.addEventListener('keydown', e => {
                if (e.key === 'Enter' && !e.defaultPrevented) handleSearch();
            });
        }
        if (elements.locationBtn) {
            elements.locationBtn.addEventListener('click', handleLocationRequest);
        }
        if (elements.refreshBtn) {
            elements.refreshBtn.addEventListener('click', handleRefresh);
        }
        if (elements.celsiusBtn) {
            elements.celsiusBtn.addEventListener('click', () => switchUnit('celsius'));
        }
        if (elements.fahrenheitBtn) {
            elements.fahrenheitBtn.addEventListener('click', () => switchUnit('fahrenheit'));
        }
        if (elements.favoriteBtn) {
            elements.favoriteBtn.addEventListener('click', handleToggleFavorite);
        }
        if (elements.clearRecentBtn) {
            elements.clearRecentBtn.addEventListener('click', () => {
                clearRecentCities();
                renderRecent();
            });
        }
        if (elements.autocompleteList && typeof CityAutocomplete !== 'undefined') {
            new CityAutocomplete(
                elements.cityInput,
                elements.autocompleteList,
                city => {
                    handleSearch(city);
                },
                { geocodingUrl: GEOCODING_URL, idPrefix: 'city-ac' }
            );
        }
        if (
            elements.compareInput &&
            elements.compareAutocompleteList &&
            typeof CityAutocomplete !== 'undefined'
        ) {
            new CityAutocomplete(
                elements.compareInput,
                elements.compareAutocompleteList,
                city => {
                    handleCompareSearch(city);
                },
                { geocodingUrl: GEOCODING_URL, idPrefix: 'compare-ac' }
            );
        }
        if (elements.compareBtn) {
            elements.compareBtn.addEventListener('click', () => toggleCompareSection());
        }
        if (elements.compareCloseBtn) {
            elements.compareCloseBtn.addEventListener('click', () => toggleCompareSection(false));
        }
        if (elements.compareSearchBtn) {
            elements.compareSearchBtn.addEventListener('click', () => handleCompareSearch());
        }
        if (elements.compareInput) {
            elements.compareInput.addEventListener('keydown', e => {
                if (e.key === 'Enter' && !e.defaultPrevented) handleCompareSearch();
            });
        }
        document.addEventListener('keydown', e => {
            if (
                e.key === 'Escape' &&
                elements.compareSection &&
                !elements.compareSection.classList.contains('hidden')
            ) {
                toggleCompareSection(false);
            }
        });

        renderFavorites();
        renderRecent();
        initInitialCity();
    });
}

async function initInitialCity() {
    const params =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const cityParam = params ? params.get('city')?.trim() : '';
    if (cityParam) {
        if (elements.cityInput) elements.cityInput.value = cityParam;
        await handleSearch();
        return;
    }
    await restoreLastCity();
}

async function restoreLastCity() {
    const last = getLastCity();
    if (!last) {
        showEmptyState();
        return;
    }
    if (elements.cityInput) elements.cityInput.value = last.name;
    await handleSearch(last);
}

function showEmptyState() {
    if (elements.emptyState) elements.emptyState.classList.remove('hidden');
    showWeatherSection(false);
}

function hideEmptyState() {
    if (elements.emptyState) elements.emptyState.classList.add('hidden');
}

async function handleRefresh() {
    if (!currentCity) return;
    invalidateCachedWeather(currentCity.key);
    if (elements.refreshBtn) elements.refreshBtn.classList.add('spinning');
    try {
        await handleSearch(currentCity, true);
    } finally {
        if (elements.refreshBtn) elements.refreshBtn.classList.remove('spinning');
    }
}

async function handleSearch(presetCity = null, bypassCache = false) {
    const city = presetCity ? presetCity.name : elements.cityInput?.value.trim() || '';
    if (!city) {
        showError(
            'Bitte gib eine Stadt ein.',
            'Tipp: Tippe z. B. „Ingolstadt“ oder „Berlin“ und wähle einen Vorschlag aus.'
        );
        return;
    }

    hideEmptyState();
    hideError();
    showLoading(true);
    const mySeq = ++requestSeq;

    try {
        let geo = presetCity;
        if (!geo) {
            geo = await geocodeCity(city);
        }
        if (!geo) {
            const suggestion = await suggestCorrection(city);
            throw new WeatherAppError(
                `Stadt „${city}“ wurde nicht gefunden.`,
                suggestion
                    ? `Meintest du „${suggestion}“?`
                    : 'Bitte überprüfe die Schreibweise oder versuche eine größere Stadt in der Nähe.',
                suggestion
            );
        }
        if (mySeq !== requestSeq) return;

        currentLocationName = formatLocationLabel(geo.name, geo.country);
        currentCity = { ...geo, key: cityKey(geo) };
        await fetchWeatherData(geo.latitude, geo.longitude, mySeq, bypassCache);
        addRecentCity(currentCity);
        setLastCity(currentCity);
        renderRecent();
        updateFavoriteButton();
    } catch (err) {
        if (mySeq !== requestSeq) return;
        showLoading(false);
        if (err && err.name === 'AbortError') return;
        if (err instanceof WeatherAppError) {
            showError(err.message, err.suggestion, err.suggestedCity);
        } else if (err instanceof TypeError) {
            showError(
                'Die Wetterdaten konnten nicht geladen werden.',
                'Bitte prüfe deine Internetverbindung und versuche es erneut.'
            );
        } else {
            showError(
                err?.message || 'Unbekannter Fehler.',
                'Bitte versuche es in einem Moment erneut.'
            );
        }
    }
}

async function suggestCorrection(query) {
    const candidates = [...getFavorites(), ...getRecentCities()].map(c => c.name);
    let best = null;
    let bestDist = Infinity;
    for (const name of candidates) {
        const dist = levenshtein(query.toLowerCase(), name.toLowerCase());
        if (dist < bestDist) {
            bestDist = dist;
            best = name;
        }
    }
    return best && bestDist <= 2 ? best : null;
}

function handleLocationRequest() {
    if (!navigator.geolocation) {
        showError(
            'Geolocation wird von diesem Browser nicht unterstützt.',
            'Nutze stattdessen die Stadtsuche oben.'
        );
        return;
    }
    hideEmptyState();
    hideError();
    showLoading(true);
    const mySeq = ++requestSeq;

    navigator.geolocation.getCurrentPosition(
        async pos => {
            if (mySeq !== requestSeq) return;
            try {
                const { latitude, longitude } = pos.coords;
                const loc = await reverseGeocode(latitude, longitude);
                currentLocationName = formatLocationLabel(loc.name, loc.country);
                currentCity = {
                    name: loc.name,
                    latitude,
                    longitude,
                    country: loc.country || '',
                };
                currentCity.key = cityKey(currentCity);
                if (elements.cityInput) elements.cityInput.value = currentCity.name;
                await fetchWeatherData(latitude, longitude, mySeq);
                addRecentCity(currentCity);
                setLastCity(currentCity);
                renderRecent();
                updateFavoriteButton();
            } catch {
                if (mySeq !== requestSeq) return;
                showLoading(false);
                showError(
                    'Standort-Wetterdaten konnten nicht geladen werden.',
                    'Bitte versuche es erneut oder nutze die Stadtsuche.'
                );
            }
        },
        err => {
            if (mySeq !== requestSeq) return;
            showLoading(false);
            const msgs = {
                1: {
                    m: 'Standort-Zugriff wurde verweigert.',
                    s: 'Erlaube den Zugriff in den Browser-Einstellungen oder nutze die Stadtsuche.',
                },
                2: {
                    m: 'Standort-Informationen sind derzeit nicht verfügbar.',
                    s: 'Prüfe, ob GPS/Ortungsdienste aktiviert sind, oder nutze die Stadtsuche.',
                },
                3: {
                    m: 'Zeitüberschreitung bei der Standortabfrage.',
                    s: 'Versuche es erneut oder nutze die Stadtsuche.',
                },
            };
            const info = msgs[err.code] || {
                m: 'Unbekannter Fehler bei der Standortabfrage.',
                s: 'Bitte nutze die Stadtsuche.',
            };
            showError(info.m, info.s);
        },
        { timeout: 10000 }
    );
}

function switchUnit(unit) {
    if (currentUnit === unit) return;
    currentUnit = typeof setUnit === 'function' ? setUnit(unit) : unit;
    syncUnitButtons();
    if (currentWeatherData) {
        displayCurrentWeather(currentWeatherData);
        displayTodaySummary(currentWeatherData);
        displayForecast(currentWeatherData);
        displayHourly(currentWeatherData);
        renderTempChart(currentWeatherData);
    }
    if (currentWeatherData && currentCompareData) {
        renderCompare(
            currentLocationName,
            currentWeatherData,
            currentCompareName,
            currentCompareData
        );
    }
}

async function handleCompareSearch(presetCity = null) {
    const city = presetCity ? presetCity.name : elements.compareInput?.value.trim() || '';
    if (!city) return;
    if (!currentWeatherData) {
        showError('Bitte zuerst eine Hauptstadt suchen.', '');
        return;
    }
    try {
        if (elements.compareResult) {
            elements.compareResult.innerHTML =
                '<p class="compare-status">Wetterdaten werden geladen…</p>';
        }
        const geo = presetCity || (await geocodeCity(city));
        if (!geo) {
            if (elements.compareResult) {
                elements.compareResult.innerHTML =
                    '<p class="compare-status compare-error">Stadt nicht gefunden. Überprüfe die Schreibweise.</p>';
            }
            if (elements.compareChartWrap) elements.compareChartWrap.classList.add('hidden');
            return;
        }
        const res = await fetch(buildWeatherURL(geo.latitude, geo.longitude));
        if (!res.ok) throw new Error('API-Fehler');
        const data = await res.json();
        if (!data.current) {
            if (elements.compareResult) {
                elements.compareResult.innerHTML =
                    '<p class="compare-status">Keine Wetterdaten verfügbar.</p>';
            }
            if (elements.compareChartWrap) elements.compareChartWrap.classList.add('hidden');
            return;
        }
        currentCompareName = formatLocationLabel(geo.name, geo.country);
        currentCompareData = data;
        renderCompare(
            currentLocationName,
            currentWeatherData,
            currentCompareName,
            currentCompareData
        );
    } catch {
        if (elements.compareResult) {
            elements.compareResult.innerHTML =
                '<p class="compare-status compare-error">Der Vergleich konnte nicht geladen werden. Bitte versuche es erneut.</p>';
        }
        if (elements.compareChartWrap) elements.compareChartWrap.classList.add('hidden');
    }
}

function renderCompare(nameA, dataA, nameB, dataB) {
    if (!elements.compareResult) return;
    const unit = unitSymbol();
    const cA = dataA.current;
    const cB = dataB.current;
    const dA = dataA.daily;
    const dB = dataB.daily;
    const wA = WMO_CODES[cA.weather_code] || { type: 'default', desc: 'Unbekannt' };
    const wB = WMO_CODES[cB.weather_code] || { type: 'default', desc: 'Unbekannt' };

    const col = (name, data, wInfo, daily) => `
        <div class="compare-col glass-panel">
            <div class="compare-icon">${getWeatherIconSVG(wInfo.type, data.is_day)}</div>
            <h4>${escapeHtml(name)}</h4>
            <p class="compare-temp">${convertTemp(data.temperature_2m)}${unit}</p>
            <p class="compare-desc">${escapeHtml(wInfo.desc)}</p>
            <ul class="compare-details">
                <li><span>Gefühlt</span><strong>${convertTemp(data.apparent_temperature)}${unit}</strong></li>
                <li><span>Feuchtigkeit</span><strong>${data.relative_humidity_2m}%</strong></li>
                <li><span>Wind</span><strong>${Math.round(data.wind_speed_10m)} km/h ${degreesToCompass(data.wind_direction_10m)}</strong></li>
                <li><span>Max heute</span><strong>${convertTemp(daily.temperature_2m_max[0])}${unit}</strong></li>
                <li><span>Min heute</span><strong>${convertTemp(daily.temperature_2m_min[0])}${unit}</strong></li>
                <li><span>Regen</span><strong>${daily.precipitation_probability_max ? `${daily.precipitation_probability_max[0]}%` : '–'}</strong></li>
            </ul>
        </div>`;

    elements.compareResult.innerHTML = `
        <div class="compare-grid">
            ${col(nameA, cA, wA, dA)}
            <div class="compare-vs" aria-hidden="true">VS</div>
            ${col(nameB, cB, wB, dB)}
        </div>`;

    renderCompareChart(nameA, dataA, nameB, dataB);
}

function renderCompareChart(nameA, dataA, nameB, dataB) {
    if (!elements.compareChartCanvas || !elements.compareChartWrap) return;
    if (typeof Chart === 'undefined' || !dataA.daily || !dataB.daily) return;

    elements.compareChartWrap.classList.remove('hidden');
    const unit = unitSymbol();
    const refDate = dataA.daily.time[0];
    const labels = dataA.daily.time.slice(0, 6).map(d => formatDay(d, refDate));
    const maxA = dataA.daily.temperature_2m_max.slice(0, 6).map(t => convertTemp(t));
    const maxB = dataB.daily.temperature_2m_max.slice(0, 6).map(t => convertTemp(t));
    const palette = getChartThemePalette();

    if (compareChart) {
        compareChart.destroy();
        compareChart = null;
    }

    compareChart = new Chart(elements.compareChartCanvas, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: `${nameA} (Max ${unit})`,
                    data: maxA,
                    borderColor: '#0f766e',
                    backgroundColor: 'rgba(15,118,110,0.12)',
                    fill: false,
                    tension: 0.35,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    borderWidth: 2.5,
                },
                {
                    label: `${nameB} (Max ${unit})`,
                    data: maxB,
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249,115,22,0.12)',
                    fill: false,
                    tension: 0.35,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    borderWidth: 2.5,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    labels: { color: palette.text, font: { family: 'Inter', weight: '600' } },
                },
                tooltip: {
                    callbacks: {
                        label: ctx => `${ctx.dataset.label.split(' (')[0]}: ${ctx.parsed.y}${unit}`,
                    },
                },
            },
            scales: {
                x: { ticks: { color: palette.muted }, grid: { color: palette.grid } },
                y: {
                    grace: '12%',
                    ticks: { color: palette.muted, callback: v => `${v}${unit}` },
                    grid: { color: palette.grid },
                },
            },
        },
    });
}

async function geocodeCity(name) {
    const res = await fetch(
        `${GEOCODING_URL}?name=${encodeURIComponent(name)}&count=1&language=de&format=json`
    );
    if (!res.ok) {
        throw new WeatherAppError(
            'Die Stadtsuche ist derzeit nicht erreichbar.',
            'Bitte versuche es in einem Moment erneut.'
        );
    }
    const data = await res.json();
    return data.results?.[0] ?? null;
}

async function reverseGeocode(lat, lon) {
    try {
        const res = await fetch(
            `${REVERSE_GEO_URL}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=de`
        );
        if (res.ok) {
            const data = await res.json();
            const cityName = data.city || data.locality || data.principalSubdivision;
            if (cityName) {
                return { name: cityName, country: data.countryName || '' };
            }
        }
    } catch {
        // Fallback auf Koordinaten
    }
    return { name: `Standort (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`, country: '' };
}

function buildWeatherURL(lat, lon) {
    return (
        `${WEATHER_URL}?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure,is_day,uv_index` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,uv_index_max` +
        `&hourly=temperature_2m,weather_code,precipitation_probability,is_day` +
        `&timezone=auto&forecast_days=6`
    );
}

async function fetchWeatherData(lat, lon, mySeq, bypassCache = false) {
    const key = cityKey({ latitude: lat, longitude: lon });
    const cached = bypassCache ? null : getCachedWeather(key);

    if (cached) {
        if (mySeq !== requestSeq) return;
        applyWeatherData(cached.data, cached.timestamp, true);
        showLoading(false);
        return;
    }

    if (weatherFetchController) weatherFetchController.abort();
    weatherFetchController = new AbortController();

    let data;
    try {
        const res = await fetch(buildWeatherURL(lat, lon), {
            signal: weatherFetchController.signal,
        });
        if (!res.ok) {
            throw new WeatherAppError(
                'Der Wetterdienst ist derzeit nicht erreichbar.',
                'Bitte versuche es in ein paar Minuten erneut.'
            );
        }
        data = await res.json();
    } catch (err) {
        if (err && err.name === 'AbortError') throw err;
        if (err instanceof WeatherAppError) throw err;
        throw new WeatherAppError(
            'Der Wetterdienst ist derzeit nicht erreichbar.',
            'Bitte prüfe deine Internetverbindung und versuche es erneut.'
        );
    }

    if (mySeq !== requestSeq) return;

    if (!data || !data.current || !data.daily) {
        throw new WeatherAppError(
            'Für diesen Ort liegen keine vollständigen Wetterdaten vor.',
            'Bitte versuche eine andere, größere Stadt in der Nähe.'
        );
    }

    const timestamp = Date.now();
    setCachedWeather(key, data);
    applyWeatherData(data, timestamp, false);
    showLoading(false);
}

function applyWeatherData(data, timestamp, fromCache = false) {
    currentWeatherData = data;
    lastUpdatedTimestamp = timestamp;
    updateBackgroundTheme(data.current.weather_code);
    displayCurrentWeather(data);
    displayTodaySummary(data);
    displayForecast(data);
    displayHourly(data);
    renderTempChart(data);
    const recs = generateRecommendations(data);
    updateSummaryCard(data, recs);
    if (currentCompareData) {
        renderCompare(
            currentLocationName,
            currentWeatherData,
            currentCompareName,
            currentCompareData
        );
    }
    showWeatherSection(true);
    startUpdatedAtTimer(timestamp, fromCache);
}

function displayCurrentWeather(data) {
    const c = data.current;
    const d = data.daily;
    if (elements.cityName) elements.cityName.textContent = currentLocationName || 'Unbekannter Ort';
    if (elements.weatherDate) elements.weatherDate.textContent = formatDate(new Date());

    const info = WMO_CODES[c.weather_code] || { type: 'default', desc: 'Unbekannt' };
    if (elements.weatherIcon) {
        elements.weatherIcon.innerHTML = getWeatherIconSVG(info.type, c.is_day);
        elements.weatherIcon.setAttribute('aria-label', info.desc);
    }
    if (elements.temperature) {
        elements.temperature.textContent = `${convertTemp(c.temperature_2m)}${unitSymbol()}`;
    }
    if (elements.weatherDescription) elements.weatherDescription.textContent = info.desc;
    if (elements.humidity) elements.humidity.textContent = `${c.relative_humidity_2m}%`;
    if (elements.wind) elements.wind.textContent = `${Math.round(c.wind_speed_10m)} km/h`;
    if (elements.windDirection) {
        elements.windDirection.textContent = degreesToCompass(c.wind_direction_10m);
    }
    if (elements.windGusts) {
        const gusts = c.wind_gusts_10m;
        if (gusts != null && gusts > c.wind_speed_10m + 8) {
            elements.windGusts.textContent = `Böen bis ${Math.round(gusts)} km/h`;
            elements.windGusts.classList.remove('hidden');
        } else {
            elements.windGusts.textContent = '';
            elements.windGusts.classList.add('hidden');
        }
    }
    if (elements.feelsLike) {
        elements.feelsLike.textContent = `${convertTemp(c.apparent_temperature)}${unitSymbol()}`;
    }
    if (elements.uvIndex) {
        const uv = c.uv_index ?? d?.uv_index_max?.[0] ?? null;
        if (uv != null && Number.isFinite(Number(uv))) {
            const uvVal = Number(uv);
            const uvInfo = getUvLabel(uvVal);
            elements.uvIndex.textContent = uvVal.toFixed(1).replace('.0', '');
            if (elements.uvBadge) {
                elements.uvBadge.textContent = uvInfo.label;
                elements.uvBadge.className = `uv-badge uv-${uvInfo.level}`;
            }
        } else {
            elements.uvIndex.textContent = '–';
            if (elements.uvBadge) elements.uvBadge.className = 'uv-badge hidden';
        }
    }
    if (elements.sunrise && d?.sunrise) elements.sunrise.textContent = formatTime(d.sunrise[0]);
    if (elements.sunset && d?.sunset) elements.sunset.textContent = formatTime(d.sunset[0]);
    updateFavoriteButton();
}

function displayTodaySummary(data) {
    const d = data.daily;
    const c = data.current;
    if (elements.todayRange && d?.temperature_2m_max && d?.temperature_2m_min) {
        elements.todayRange.textContent = `${convertTemp(d.temperature_2m_max[0])}${unitSymbol()} / ${convertTemp(d.temperature_2m_min[0])}${unitSymbol()}`;
    }
    if (elements.todayPrecip && d) {
        const prob = d.precipitation_probability_max?.[0];
        const sum = d.precipitation_sum?.[0];
        if (prob != null && sum != null && sum > 0) {
            elements.todayPrecip.textContent = `${prob}% (${sum.toFixed(1).replace('.', ',')} mm)`;
        } else if (prob != null) {
            elements.todayPrecip.textContent = `${prob}%`;
        } else {
            elements.todayPrecip.textContent = '–';
        }
    }
    if (elements.todayDaylight && d?.sunrise && d?.sunset) {
        elements.todayDaylight.textContent = formatDaylightDuration(d.sunrise[0], d.sunset[0]);
    }
    if (elements.todayPressure) {
        elements.todayPressure.textContent =
            c.surface_pressure != null ? `${Math.round(c.surface_pressure)} hPa` : '–';
    }
}

function updateSummaryCard(data, recs) {
    if (!elements.summaryHeadline || !elements.summaryText) return;
    const info = WMO_CODES[data.current.weather_code] || { type: 'default', desc: 'Wechselhaft' };
    const headlines = {
        sunny: data.current.is_day === 0 ? 'Klare Nacht' : 'Viel Sonne heute',
        cloudy: 'Ruhige Bewölkung',
        rainy: 'Regen einplanen',
        snowy: 'Winterliche Verhältnisse',
        stormy: 'Vorsicht vor Gewitter',
        fog: 'Eingeschränkte Sicht',
        default: info.desc,
    };
    elements.summaryHeadline.textContent = headlines[info.type] || headlines.default;
    elements.summaryText.textContent =
        recs[0]?.text || 'Behalte Temperatur, Wind und Niederschlag für deinen Tag im Blick.';
}

function startUpdatedAtTimer(timestamp, fromCache = false) {
    if (updatedAtTimer) clearInterval(updatedAtTimer);
    const render = () => {
        if (!elements.updatedAt) return;
        const text = formatRelativeTime(timestamp);
        elements.updatedAt.textContent = fromCache ? `${text} · aus Cache` : text;
    };
    render();
    updatedAtTimer = setInterval(render, 30000);
}

function updateFavoriteButton() {
    if (!elements.favoriteBtn || !currentCity) return;
    const active = isFavorite(currentCity.key);
    elements.favoriteBtn.classList.toggle('active', active);
    elements.favoriteBtn.setAttribute('aria-pressed', String(active));
    elements.favoriteBtn.setAttribute(
        'aria-label',
        active ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'
    );
    elements.favoriteBtn.setAttribute(
        'title',
        active ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'
    );
}

function handleToggleFavorite() {
    if (!currentCity) return;
    toggleFavorite(currentCity);
    updateFavoriteButton();
    renderFavorites();
}

function renderFavorites() {
    if (!elements.favoritesList) return;
    const favs = getFavorites();
    elements.favoritesList.innerHTML = '';
    if (favs.length === 0) {
        elements.favoritesList.innerHTML =
            '<li class="chip-empty">Noch keine Favoriten gespeichert.</li>';
        return;
    }
    favs.forEach(city => {
        const li = document.createElement('li');
        li.className = 'chip';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.textContent = city.name;
        btn.addEventListener('click', () => {
            if (elements.cityInput) elements.cityInput.value = city.name;
            handleSearch(city);
        });
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'chip-remove';
        removeBtn.setAttribute('aria-label', `${city.name} aus Favoriten entfernen`);
        removeBtn.innerHTML = '&times;';
        removeBtn.addEventListener('click', e => {
            e.stopPropagation();
            removeFavorite(city.key);
            renderFavorites();
            updateFavoriteButton();
        });
        li.appendChild(btn);
        li.appendChild(removeBtn);
        elements.favoritesList.appendChild(li);
    });
}

function renderRecent() {
    if (!elements.recentList) return;
    const recent = getRecentCities();
    if (elements.clearRecentBtn) {
        elements.clearRecentBtn.classList.toggle('hidden', recent.length === 0);
    }
    elements.recentList.innerHTML = '';
    if (recent.length === 0) {
        elements.recentList.innerHTML = '<li class="chip-empty">Noch keine Suchen vorhanden.</li>';
        return;
    }
    recent.forEach(city => {
        const li = document.createElement('li');
        li.className = 'chip';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.textContent = city.name;
        btn.addEventListener('click', () => {
            if (elements.cityInput) elements.cityInput.value = city.name;
            handleSearch(city);
        });
        li.appendChild(btn);
        elements.recentList.appendChild(li);
    });
}

function displayForecast(data) {
    if (!elements.forecastList) return;
    elements.forecastList.innerHTML = '';
    const daily = data.daily;
    if (!daily || !Array.isArray(daily.time)) return;

    const refDate = daily.time[0];
    const endIdx = Math.min(6, daily.time.length);
    const sliceMins = daily.temperature_2m_min.slice(1, endIdx);
    const sliceMaxs = daily.temperature_2m_max.slice(1, endIdx);
    const globalMin = Math.min(...sliceMins);
    const globalMax = Math.max(...sliceMaxs);
    const span = Math.max(globalMax - globalMin, 1);

    for (let i = 1; i < endIdx; i++) {
        const maxT = daily.temperature_2m_max[i];
        const minT = daily.temperature_2m_min[i];
        const code = daily.weather_code[i];
        const info = WMO_CODES[code] || { type: 'default', desc: 'Unbekannt' };
        const precip = daily.precipitation_probability_max?.[i] ?? null;
        const leftPct = Math.max(0, Math.min(100, ((minT - globalMin) / span) * 100));
        const widthPct = Math.max(8, Math.min(100 - leftPct, ((maxT - minT) / span) * 100));

        const precipBar =
            precip !== null
                ? `
            <div class="precip-wrap" title="Regenwahrscheinlichkeit">
                <div class="precip-bar-bg">
                    <div class="precip-bar-fill" style="width:${precip}%"></div>
                </div>
                <span class="precip-label">${precip}%</span>
            </div>`
                : '';

        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="day">${escapeHtml(formatDay(daily.time[i], refDate))}</div>
            <div class="forecast-icon" aria-label="${escapeHtml(info.desc)}" role="img">${getWeatherIconSVG(info.type, 1)}</div>
            <div class="forecast-temp">
                <span class="temp-max">${convertTemp(maxT)}${unitSymbol()}</span>
                <span class="temp-min">${convertTemp(minT)}${unitSymbol()}</span>
            </div>
            <div class="temp-range-track" aria-hidden="true">
                <div class="temp-range-fill" style="left:${leftPct}%;width:${widthPct}%"></div>
            </div>
            <div class="forecast-desc">${escapeHtml(info.desc)}</div>
            ${precipBar}
            <div class="forecast-tag">Prognose</div>
        `;
        elements.forecastList.appendChild(card);
    }
}

function displayHourly(data) {
    if (!elements.hourlyList || !data.hourly || !Array.isArray(data.hourly.time)) return;
    elements.hourlyList.innerHTML = '';
    const hourly = data.hourly;

    const currentHourPrefix = data.current?.time ? data.current.time.slice(0, 13) : null;
    let startIdx = -1;
    if (currentHourPrefix) {
        startIdx = hourly.time.findIndex(t => t.slice(0, 13) === currentHourPrefix);
    }
    if (startIdx < 0) {
        const refDate = data.daily?.time?.[0] || new Date().toISOString().slice(0, 10);
        startIdx = hourly.time.findIndex(t => t.startsWith(refDate));
    }

    const indices = [];
    if (startIdx >= 0) {
        for (let offset = 0; offset < 24 && startIdx + offset < hourly.time.length; offset += 2) {
            indices.push(startIdx + offset);
        }
    }

    if (indices.length === 0) {
        elements.hourlyList.innerHTML = '<p class="hourly-empty">Keine Stundendaten verfügbar.</p>';
        return;
    }

    indices.forEach((i, idx) => {
        const isNow = idx === 0 && currentHourPrefix !== null;
        const hourLabel = isNow ? 'Jetzt' : hourly.time[i].slice(11, 16);
        const temp = convertTemp(hourly.temperature_2m[i]);
        const code = hourly.weather_code[i];
        const isDay = hourly.is_day ? hourly.is_day[i] : 1;
        const precip = hourly.precipitation_probability?.[i] ?? null;
        const info = WMO_CODES[code] || { type: 'default', desc: '' };

        const item = document.createElement('div');
        item.className = isNow ? 'hourly-item is-now' : 'hourly-item';
        item.innerHTML = `
            <span class="hourly-time">${escapeHtml(hourLabel)}</span>
            <div class="hourly-icon" aria-label="${escapeHtml(info.desc)}" role="img">${getWeatherIconSVG(info.type, isDay)}</div>
            <span class="hourly-temp">${temp}${unitSymbol()}</span>
            ${precip !== null ? `<span class="hourly-precip" title="Regenwahrscheinlichkeit">${precip}% Regen</span>` : ''}
        `;
        elements.hourlyList.appendChild(item);
    });
}

function getChartThemePalette() {
    const isStormy =
        typeof document !== 'undefined' && document.body.classList.contains('weather-stormy');
    return isStormy
        ? { text: '#0f172a', muted: '#334155', grid: 'rgba(15,23,42,0.08)' }
        : { text: '#0f172a', muted: '#475569', grid: 'rgba(15,23,42,0.06)' };
}

function renderTempChart(data) {
    if (!elements.tempChartCanvas || !data.daily) return;
    if (typeof Chart === 'undefined') return;
    const daily = data.daily;
    const refDate = daily.time[0];
    const labels = daily.time.map(d => formatDay(d, refDate));
    const maxData = daily.temperature_2m_max.map(t => convertTemp(t));
    const minData = daily.temperature_2m_min.map(t => convertTemp(t));
    const unit = unitSymbol();
    const palette = getChartThemePalette();

    if (tempChart) {
        tempChart.destroy();
        tempChart = null;
    }

    tempChart = new Chart(elements.tempChartCanvas, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: `Max (${unit})`,
                    data: maxData,
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249,115,22,0.14)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#f97316',
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    borderWidth: 2.5,
                },
                {
                    label: `Min (${unit})`,
                    data: minData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59,130,246,0.1)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#3b82f6',
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    borderWidth: 2.5,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    labels: { color: palette.text, font: { family: 'Inter', weight: '600' } },
                },
                tooltip: {
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    titleColor: '#0f172a',
                    bodyColor: '#334155',
                    borderColor: 'rgba(15,23,42,0.12)',
                    borderWidth: 1,
                    callbacks: {
                        label: ctx => `${ctx.dataset.label.split(' ')[0]}: ${ctx.parsed.y}${unit}`,
                    },
                },
            },
            scales: {
                x: {
                    ticks: { color: palette.muted, font: { family: 'Inter' } },
                    grid: { color: palette.grid },
                },
                y: {
                    grace: '12%',
                    ticks: {
                        color: palette.muted,
                        font: { family: 'Inter' },
                        callback: v => `${v}${unit}`,
                    },
                    grid: { color: palette.grid },
                },
            },
        },
    });
}

function generateRecommendations(data) {
    const c = data.current;
    const d = data.daily;
    const recs = [];
    const temp = c.temperature_2m;
    const wind = c.wind_speed_10m;
    const hum = c.relative_humidity_2m;
    const isDay = c.is_day !== 0;
    const uv = c.uv_index ?? (isDay ? d?.uv_index_max?.[0] : null);
    const todayRainProb = d?.precipitation_probability_max?.[0] ?? 0;
    const info = WMO_CODES[c.weather_code] || { type: 'default' };

    if (temp < 5) {
        recs.push({
            type: 'negative',
            icon: '🧥',
            text: 'Achte auf warme Kleidung – es ist sehr kalt!',
        });
    } else if (temp < 15) {
        recs.push({
            type: 'warning',
            icon: '🧣',
            text: 'Nimm eine zusätzliche Schicht mit – es ist kühl.',
        });
    } else if (temp >= 20 && temp < 30) {
        recs.push({
            type: 'positive',
            icon: '☀️',
            text: isDay
                ? 'Angenehme Temperaturen – ideal für Aktivitäten draußen!'
                : 'Milde Nacht – angenehm für einen Abendspaziergang.',
        });
    } else if (temp >= 30) {
        recs.push({
            type: 'warning',
            icon: '🥤',
            text: 'Sehr heiß! Trink genug Wasser und such den Schatten auf.',
        });
    }

    if (info.type === 'rainy') {
        recs.push({ type: 'negative', icon: '☔', text: 'Nimm einen Regenschirm mit!' });
        recs.push({ type: 'neutral', icon: '📚', text: 'Guter Tag für Indoor-Aktivitäten.' });
    } else if (info.type === 'snowy') {
        recs.push({ type: 'warning', icon: '⛷️', text: 'Schnee – gut für Winteraktivitäten.' });
    } else if (info.type === 'stormy') {
        recs.push({ type: 'negative', icon: '⛈️', text: 'Gewitter! Bleib drinnen.' });
    } else if (info.type === 'fog') {
        recs.push({
            type: 'warning',
            icon: '🌫️',
            text: 'Nebel – im Straßenverkehr besonders vorsichtig fahren.',
        });
    } else if (info.type === 'sunny') {
        recs.push({
            type: 'positive',
            icon: '🚴',
            text: isDay
                ? 'Perfektes Wetter zum Fahrradfahren!'
                : 'Klarer Himmel – ideale Bedingungen zum Sterneschauen.',
        });
        if (isDay && (uv != null ? uv >= 3 : temp > 15)) {
            recs.push({
                type: 'warning',
                icon: '🧴',
                text:
                    uv != null && uv >= 6
                        ? 'Hoher UV-Index – Sonnencreme und Sonnenbrille nicht vergessen!'
                        : 'Sonnencreme nicht vergessen.',
            });
        }
    } else if (info.type === 'cloudy' && temp >= 15) {
        recs.push({
            type: 'positive',
            icon: '🚶',
            text: 'Bewölkt, aber angenehm – gut für einen Spaziergang.',
        });
    }

    if (info.type !== 'rainy' && info.type !== 'stormy' && todayRainProb >= 60) {
        recs.push({
            type: 'warning',
            icon: '🌂',
            text: `Heute bis zu ${todayRainProb}% Regenwahrscheinlichkeit – besser einen Schirm einpacken.`,
        });
    }

    if (wind > 40) {
        recs.push({ type: 'warning', icon: '💨', text: 'Starker Wind!' });
    } else if (wind > 25) {
        recs.push({
            type: 'neutral',
            icon: '🌬️',
            text: 'Frischer Wind – beachte das beim Radfahren.',
        });
    }
    if (hum > 80 && temp > 20) {
        recs.push({
            type: 'warning',
            icon: '😓',
            text: 'Hohe Luftfeuchtigkeit – schwüles Gefühl möglich.',
        });
    }
    if (recs.length === 0) {
        recs.push({ type: 'neutral', icon: '🌤️', text: 'Normales Wetter – genieße den Tag!' });
    }

    displayRecommendations(recs.slice(0, 5));
    return recs;
}

function displayRecommendations(recs) {
    if (!elements.recommendationsList) return;
    elements.recommendationsList.innerHTML = '';
    recs.forEach(r => {
        const el = document.createElement('div');
        el.className = `recommendation-item ${escapeHtml(r.type)}`;
        const iconSpan = document.createElement('span');
        iconSpan.className = 'recommendation-icon';
        iconSpan.textContent = r.icon;
        const textSpan = document.createElement('span');
        textSpan.textContent = r.text;
        el.appendChild(iconSpan);
        el.appendChild(textSpan);
        elements.recommendationsList.appendChild(el);
    });
}

function updateBackgroundTheme(code) {
    if (typeof document === 'undefined' || !document.body) return;
    document.body.classList.remove(...WEATHER_THEMES);
    const t = (WMO_CODES[code] || {}).type;
    if (t) document.body.classList.add(`weather-${t}`);
}

function showLoading(show) {
    if (elements.loading) elements.loading.classList.toggle('hidden', !show);
    if (elements.skeleton) elements.skeleton.classList.toggle('hidden', !show);
    if (show) {
        showWeatherSection(false);
        hideEmptyState();
    }
}

function showError(msg, suggestion, suggestedCity = null) {
    if (elements.errorText) elements.errorText.textContent = msg;
    if (elements.errorSuggestion) {
        const showPlainSuggestion = Boolean(suggestion) && !suggestedCity;
        elements.errorSuggestion.textContent = showPlainSuggestion ? suggestion : '';
        elements.errorSuggestion.classList.toggle('hidden', !showPlainSuggestion);
    }
    if (elements.errorSuggestionBtn) {
        if (suggestedCity) {
            elements.errorSuggestionBtn.textContent = `Meintest du „${suggestedCity}“? Jetzt suchen`;
            elements.errorSuggestionBtn.classList.remove('hidden');
            elements.errorSuggestionBtn.onclick = () => {
                if (elements.cityInput) elements.cityInput.value = suggestedCity;
                handleSearch();
            };
        } else {
            elements.errorSuggestionBtn.textContent = '';
            elements.errorSuggestionBtn.classList.add('hidden');
            elements.errorSuggestionBtn.onclick = null;
        }
    }
    if (elements.errorMessage) elements.errorMessage.classList.remove('hidden');
    showWeatherSection(false);
}

function hideError() {
    if (elements.errorMessage) elements.errorMessage.classList.add('hidden');
    if (elements.errorSuggestionBtn) {
        elements.errorSuggestionBtn.classList.add('hidden');
        elements.errorSuggestionBtn.onclick = null;
    }
}

function showWeatherSection(show) {
    if (elements.weatherSection) elements.weatherSection.classList.toggle('hidden', !show);
}

// Re-export updatedAtTimestamp helper for tests or debugging if needed
void lastUpdatedTimestamp;

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        degreesToCompass,
        formatTime,
        formatDate,
        formatDay,
        formatDaylightDuration,
        formatLocationLabel,
        escapeHtml,
        getUvLabel,
        toFahrenheit,
        convertTemp,
        unitSymbol,
        levenshtein,
        WeatherAppError,
        WMO_CODES,
        buildWeatherURL,
        generateRecommendations,
        getWeatherIconSVG,
    };
}
