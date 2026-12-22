# Wetter & Tagesplan

Eine Wetter-App mit personalisierter Tagesplanung, basierend auf der kostenlosen [Open-Meteo](https://open-meteo.com/) API. Kein API-Key nötig.

**Live-Version:** https://wetter-app-alpha.vercel.app/

## Funktionen

- Stadtsuche mit Autocomplete (Land/Region werden angezeigt) — auch im Städtevergleich
- Automatische Standorterkennung mit echtem Reverse-Geocoding (BigDataCloud, Fallback auf Koordinaten)
- °C/°F-Umschaltung mit gespeicherter Einheit & automatischer Aktualisierung im Städtevergleich
- 5-Tage-Vorhersage inkl. visuellem Temperaturbereich & Niederschlagswahrscheinlichkeit
- 24-Stunden-Vorhersage ab der lokalen aktuellen Stunde („Jetzt“-Markierung & Tag/Nacht-Icons)
- UV-Index mit Risikostufe, Windböen, Luftdruck, Tageslänge & Sonnenauf-/untergang
- Temperaturdiagramm (Chart.js) + 5-Tage-Vergleichsdiagramm für zwei Städte
- Wetterabhängige Tagesempfehlungen (UV-, Regenwahrscheinlichkeits- & Nacht-bewusst)
- Favoriten, zuletzt gesuchte Städte (mit „Leeren“-Button) & URL-Parameter (`?city=Berlin`)
- Wetterdaten-Cache (10 Minuten TTL) mit manuellem „Aktualisieren“-Button
- Klickbare Korrekturvorschläge bei Tippfehlern („Meintest du …?“)
- Barrierefreie Lade-, Leer- und Fehlerzustände, verbesserter Kontrast für alle Wetter-Themes (inkl. Schnee & Nebel)
- Vollständig responsive und mit Tastatur bedienbar (inkl. Escape & ARIA-Attribute)

## Tech-Stack

Reines HTML/CSS/JavaScript (Vanilla, kein Framework, kein Build-Schritt nötig für den Betrieb).

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Diagramme:** [Chart.js](https://www.chartjs.org/) (via CDN)
- **Wetterdaten:** [Open-Meteo Geocoding-](https://open-meteo.com/en/docs/geocoding-api) und [Forecast-API](https://open-meteo.com/en/docs)
- **Reverse-Geocoding:** [BigDataCloud Client API](https://www.bigdatacloud.com/)
- **Hosting:** Vercel (Static Site) inkl. Speed Insights & Security Headers (`vercel.json`)
- **Tests:** Vitest + jsdom
- **Code-Qualität:** ESLint, Prettier
- **CI:** GitHub Actions (Lint, Tests, Build-Check bei jedem Pull Request)

## Projektstruktur

```
├── index.html
├── vercel.json
├── css/style.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── autocomplete.js
│   └── speed-insights.js
├── tests/
│   ├── app.test.js
│   ├── storage.test.js
│   └── setup.js
├── .github/workflows/ci.yml
├── eslint.config.js
├── .prettierrc.json
└── vitest.config.js
```

## Installation & lokale Entwicklung

Voraussetzung: Node.js ≥ 18 (nur für Tests/Linting, nicht für den Betrieb selbst).

```bash
git clone https://github.com/maxmttr/Wetter-App.git
cd Wetter-App
npm install
```

### Tests, Linting & Formatierung

```bash
npm test
npm run lint
npm run format:check
```

## Umgebungsvariablen / API-Keys

Keine nötig. Open-Meteo und BigDataCloud sind ohne API-Key nutzbar.
