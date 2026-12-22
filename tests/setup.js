// Globales Test-Setup fuer Vitest + jsdom.
// app.js prueft beim Modul-Load per typeof document !== 'undefined',
// ob echte DOM-Elemente vorhanden sind; im Test-DOM existieren die id="..."
// Elemente nicht, getElementById gibt daher null zurueck (von app.js abgefangen).
//
// Node 25+/26+ definiert globalThis.localStorage als undefined ohne --localstorage-file,
// sodass Vitest 2.x jsdoms localStorage nicht automatisch bereitstellt.
if (
    typeof globalThis.localStorage === 'undefined' ||
    typeof globalThis.localStorage?.clear !== 'function'
) {
    const store = new Map();
    const fallbackStorage = {
        getItem: key => (store.has(String(key)) ? store.get(String(key)) : null),
        setItem: (key, value) => store.set(String(key), String(value)),
        removeItem: key => store.delete(String(key)),
        clear: () => store.clear(),
        key: index => Array.from(store.keys())[index] ?? null,
        get length() {
            return store.size;
        },
    };
    Object.defineProperty(globalThis, 'localStorage', {
        value: fallbackStorage,
        configurable: true,
        writable: true,
    });
}
