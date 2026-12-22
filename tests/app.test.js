import { describe, it, expect } from 'vitest';
import {
    degreesToCompass,
    formatDay,
    formatDaylightDuration,
    formatLocationLabel,
    escapeHtml,
    getUvLabel,
    toFahrenheit,
    levenshtein,
    WeatherAppError,
    buildWeatherURL,
    generateRecommendations,
    getWeatherIconSVG,
} from '../js/app.js';

describe('Temperatur-Umrechnung (C/F)', () => {
    it('rechnet 0C korrekt in Fahrenheit um', () => expect(toFahrenheit(0)).toBe(32));
    it('rechnet 100C korrekt in Fahrenheit um', () => expect(toFahrenheit(100)).toBe(212));
    it('rundet konvertierte Temperaturen', () => expect(toFahrenheit(20)).toBe(68));
});

describe('Windrichtung aus Grad', () => {
    it('erkennt Nord (0 Grad)', () => expect(degreesToCompass(0)).toBe('N'));
    it('erkennt Ost (90 Grad)', () => expect(degreesToCompass(90)).toBe('O'));
    it('erkennt Sued (180 Grad)', () => expect(degreesToCompass(180)).toBe('S'));
    it('gibt Fallback fuer fehlende Werte zurueck', () => expect(degreesToCompass(null)).toBe('–'));
});

describe('Hilfsfunktionen (XSS, Ortsname, UV, Tageslaenge)', () => {
    it('escaped HTML-Sonderzeichen sicher', () => {
        expect(escapeHtml('<script>alert("x")</script>')).toBe(
            '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
        );
    });
    it('verhindert nachgestelltes Komma ohne Land', () => {
        expect(formatLocationLabel('Berlin', '')).toBe('Berlin');
        expect(formatLocationLabel('Berlin', 'Deutschland')).toBe('Berlin, Deutschland');
    });
    it('bewertet UV-Index korrekt', () => {
        expect(getUvLabel(1).label).toBe('Niedrig');
        expect(getUvLabel(4).label).toBe('Mäßig');
        expect(getUvLabel(7).label).toBe('Hoch');
        expect(getUvLabel(9).label).toBe('Sehr hoch');
    });
    it('berechnet die Tageslaenge korrekt', () => {
        expect(formatDaylightDuration('2026-06-21T05:00', '2026-06-21T21:30')).toBe(
            '16 Std. 30 Min.'
        );
    });
    it('liefert Nacht-Icons fuer klare/bewoelkte Nacht', () => {
        const daySvg = getWeatherIconSVG('sunny', 1);
        const nightSvg = getWeatherIconSVG('sunny', 0);
        expect(nightSvg).not.toBe(daySvg);
    });
});

describe('Levenshtein-Distanz (Korrekturvorschlaege)', () => {
    it('gibt 0 fuer identische Strings zurueck', () =>
        expect(levenshtein('Berlin', 'Berlin')).toBe(0));
    it('erkennt einen einzelnen Tippfehler', () => expect(levenshtein('Berlim', 'Berlin')).toBe(1));
});

describe('WeatherAppError', () => {
    it('traegt Nachricht und Korrekturvorschlag', () => {
        const err = new WeatherAppError('Stadt nicht gefunden', 'Meintest du Berlin?', 'Berlin');
        expect(err.message).toBe('Stadt nicht gefunden');
        expect(err.suggestion).toBe('Meintest du Berlin?');
        expect(err.suggestedCity).toBe('Berlin');
        expect(err).toBeInstanceOf(Error);
    });
});

describe('Zeitzonen / API-URL', () => {
    it('nutzt automatische Zeitzone der jeweiligen Stadt', () => {
        expect(buildWeatherURL(48.77, 11.43)).toContain('timezone=auto');
    });
    it('fragt Niederschlagswahrscheinlichkeit, UV-Index und Tag/Nacht ab', () => {
        const url = buildWeatherURL(48.77, 11.43);
        expect(url).toContain('precipitation_probability_max');
        expect(url).toContain('uv_index');
        expect(url).toContain('is_day');
        expect(url).toContain('wind_gusts_10m');
    });
});

describe('formatDay', () => {
    it('erkennt das heutige Datum relativ zur Referenz', () => {
        expect(formatDay('2026-12-22', '2026-12-22')).toBe('Heute');
        expect(formatDay('2026-12-23', '2026-12-22')).toBe('Morgen');
    });
});

describe('Empfehlungslogik fuer verschiedene Wetterlagen', () => {
    it('empfiehlt einen Regenschirm bei Regen', () => {
        const data = {
            current: {
                temperature_2m: 12,
                weather_code: 61,
                wind_speed_10m: 10,
                relative_humidity_2m: 60,
            },
        };
        expect(generateRecommendations(data).some(r => r.icon === '☔')).toBe(true);
    });
    it('empfiehlt Fahrradfahren bei Sonnenschein', () => {
        const data = {
            current: {
                temperature_2m: 25,
                weather_code: 0,
                wind_speed_10m: 10,
                relative_humidity_2m: 40,
            },
        };
        expect(generateRecommendations(data).some(r => r.icon === '🚴')).toBe(true);
    });
    it('empfiehlt warme Kleidung bei Kaelte', () => {
        const data = {
            current: {
                temperature_2m: -2,
                weather_code: 71,
                wind_speed_10m: 5,
                relative_humidity_2m: 70,
            },
        };
        expect(generateRecommendations(data).some(r => r.icon === '🧥')).toBe(true);
    });
    it('warnt vor starkem Wind', () => {
        const data = {
            current: {
                temperature_2m: 18,
                weather_code: 2,
                wind_speed_10m: 45,
                relative_humidity_2m: 50,
            },
        };
        expect(generateRecommendations(data).some(r => r.icon === '💨')).toBe(true);
    });
    it('warnt vor hoher Regenwahrscheinlichkeit spaeter am Tag', () => {
        const data = {
            current: {
                temperature_2m: 18,
                weather_code: 2,
                wind_speed_10m: 10,
                relative_humidity_2m: 55,
            },
            daily: { precipitation_probability_max: [75] },
        };
        expect(generateRecommendations(data).some(r => r.icon === '🌂')).toBe(true);
    });
    it('empfiehlt nachts keine Sonnencreme', () => {
        const data = {
            current: {
                temperature_2m: 22,
                weather_code: 0,
                wind_speed_10m: 5,
                relative_humidity_2m: 45,
                is_day: 0,
                uv_index: 0,
            },
        };
        expect(generateRecommendations(data).some(r => r.icon === '🧴')).toBe(false);
    });
});
