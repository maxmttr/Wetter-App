/**
 * autocomplete.js — Stadtsuche mit Live-Vorschlägen
 * Nutzt die Open-Meteo Geocoding-API, zeigt Land/Region an,
 * debounced Eingaben und bricht veraltete Requests kontrolliert ab.
 */

const DEFAULT_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const AUTOCOMPLETE_DEBOUNCE_MS = 260;
const AUTOCOMPLETE_MIN_CHARS = 2;

class CityAutocomplete {
    constructor(inputEl, listEl, onSelect, options = {}) {
        this.input = inputEl;
        this.list = listEl;
        this.onSelect = onSelect;
        this.geocodingUrl = options.geocodingUrl || DEFAULT_GEOCODING_URL;
        this.idPrefix = options.idPrefix || listEl?.id || 'autocomplete';
        this.debounceTimer = null;
        this.abortController = null;
        this.activeIndex = -1;
        this.results = [];

        if (!this.input || !this.list) return;

        this.input.addEventListener('input', () => this.handleInput());
        this.input.addEventListener('keydown', e => this.handleKeydown(e));
        this.input.addEventListener('blur', () => {
            setTimeout(() => this.close(), 150);
        });
        document.addEventListener('click', e => {
            if (!this.list.contains(e.target) && e.target !== this.input) this.close();
        });
    }

    handleInput() {
        const query = this.input.value.trim();
        clearTimeout(this.debounceTimer);

        if (query.length < AUTOCOMPLETE_MIN_CHARS) {
            this.close();
            return;
        }

        this.debounceTimer = setTimeout(() => this.search(query), AUTOCOMPLETE_DEBOUNCE_MS);
    }

    async search(query) {
        if (this.abortController) this.abortController.abort();
        this.abortController = new AbortController();

        try {
            const url = `${this.geocodingUrl}?name=${encodeURIComponent(query)}&count=6&language=de&format=json`;
            const res = await fetch(url, { signal: this.abortController.signal });
            if (!res.ok) {
                this.close();
                return;
            }
            const data = await res.json();
            this.results = Array.isArray(data.results) ? data.results : [];
            this.render();
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            this.close();
        }
    }

    render() {
        this.list.innerHTML = '';
        this.activeIndex = -1;

        if (this.results.length === 0) {
            this.close();
            return;
        }

        this.results.forEach((city, i) => {
            const item = document.createElement('li');
            item.className = 'autocomplete-item';
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', 'false');
            item.id = `${this.idPrefix}-item-${i}`;

            const nameSpan = document.createElement('span');
            nameSpan.className = 'autocomplete-name';
            nameSpan.textContent = city.name || '';

            const metaSpan = document.createElement('span');
            metaSpan.className = 'autocomplete-meta';
            metaSpan.textContent = [city.admin1, city.country].filter(Boolean).join(', ');

            item.appendChild(nameSpan);
            item.appendChild(metaSpan);
            item.addEventListener('mousedown', e => {
                e.preventDefault();
                this.select(city);
            });
            this.list.appendChild(item);
        });

        this.list.classList.remove('hidden');
        this.input.setAttribute('aria-expanded', 'true');
    }

    handleKeydown(e) {
        if (this.list.classList.contains('hidden') || this.results.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            this.moveActive(1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            this.moveActive(-1);
        } else if (e.key === 'Enter' && this.activeIndex >= 0) {
            e.preventDefault();
            e.stopPropagation();
            this.select(this.results[this.activeIndex]);
        } else if (e.key === 'Escape') {
            this.close();
        }
    }

    moveActive(delta) {
        const items = this.list.querySelectorAll('.autocomplete-item');
        items.forEach(i => {
            i.classList.remove('active');
            i.setAttribute('aria-selected', 'false');
        });
        this.activeIndex = (this.activeIndex + delta + items.length) % items.length;
        const active = items[this.activeIndex];
        active.classList.add('active');
        active.setAttribute('aria-selected', 'true');
        if (typeof active.scrollIntoView === 'function') {
            active.scrollIntoView({ block: 'nearest' });
        }
        this.input.setAttribute('aria-activedescendant', active.id);
    }

    select(city) {
        this.close();
        this.input.value = city.name || '';
        this.onSelect(city);
    }

    close() {
        this.list.innerHTML = '';
        this.list.classList.add('hidden');
        this.activeIndex = -1;
        this.input.setAttribute('aria-expanded', 'false');
        this.input.removeAttribute('aria-activedescendant');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CityAutocomplete };
}
