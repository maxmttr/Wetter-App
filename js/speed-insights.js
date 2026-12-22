/**
 * Vercel Speed Insights Integration (Static Site)
 * Lädt das Speed-Insights-Script nur in gehosteten Vercel-Umgebungen,
 * damit lokal keine 404-Fehler in der Browser-Konsole entstehen.
 */
(function initVercelSpeedInsights() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:') {
        return;
    }
    window.si =
        window.si ||
        function () {
            (window.siq = window.siq || []).push(arguments);
        };
    const script = document.createElement('script');
    script.defer = true;
    script.src = '/_vercel/speed-insights/script.js';
    document.head.appendChild(script);
})();
