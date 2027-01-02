// ============================================================
//  mosques.js — Nearby mosques, nearest first, with directions.
//
//  The list comes from OpenStreetMap through the public Overpass
//  servers. They receive a location rounded to about 1 km; exact
//  distances are worked out here. Results are kept on the device for a
//  week, which also keeps us well within those servers' fair-use limits.
// ============================================================

const OVERPASS_SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const MOSQUE_RADII_M = [3000, 12000, 40000];   // widen the search until there are enough
const MOSQUES_ENOUGH = 8;
const MOSQUES_PER_PAGE = 20;
const MOSQUE_CACHE_KEY = 'nimazi_mosques';
const MOSQUE_CACHE_MS = 7 * 86400000;
const MOSQUE_CACHE_AREAS = 4;

// ==================== DATA ====================

function metresBetween(a, b) {
    const rad = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
        Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** OpenStreetMap elements → [{ lat, lng, name, address }]. `lang` picks a translated name if there is one. */
function parseMosques(elements, lang) {
    const found = [];
    for (const item of elements || []) {
        const tags = item.tags || {};
        const lat = item.lat ?? item.center?.lat, lng = item.lon ?? item.center?.lon;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        if (/shrine|tomb|mazar|dargah/i.test(tags.place_of_worship || '')) continue;
        const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
        found.push({
            lat, lng,
            name: tags['name:' + lang] || tags.name || tags['name:en'] || '',
            address: [street, tags['addr:postcode'], tags['addr:city']].filter(Boolean).join(', '),
        });
    }
    // Mappers often add both the building and a point inside it. Keep one,
    // preferring the entry that has a name and address.
    found.sort((a, b) => (b.name ? 2 : 0) + (b.address ? 1 : 0) - (a.name ? 2 : 0) - (a.address ? 1 : 0));
    const kept = [];
    for (const m of found) {
        const twin = kept.some(k => {
            const gap = metresBetween(k, m);
            return m.name && m.name === k.name ? gap < 200 : !m.name && gap < 60;
        });
        if (!twin) kept.push(m);
    }
    return kept;
}

function nearestFirst(mosques, from) {
    return mosques.map(m => ({ ...m, metres: metresBetween(from, m) })).sort((a, b) => a.metres - b.metres);
}

async function queryOverpass(query) {
    let failure;
    for (const server of OVERPASS_SERVERS) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const res = await fetch(server, { method: 'POST', body: new URLSearchParams({ data: query }), signal: ctrl.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            // A search that runs out of time still answers 200, with part of the list
            if (data.remark) throw new Error(data.remark);
            return data.elements;
        } catch (e) {
            failure = e;
        } finally {
            clearTimeout(timer);
        }
    }
    throw failure;
}

function readMosqueCache() {
    try { return JSON.parse(localStorage.getItem(MOSQUE_CACHE_KEY)) || {}; } catch (e) { return {}; }
}

async function mosquesNear({ lat, lng }) {
    const area = `${lat.toFixed(2)},${lng.toFixed(2)}`;   // about 1 km
    const key = `${area},${APP_LANG}`;
    const cache = readMosqueCache();
    const saved = cache[key];
    if (saved && Date.now() - saved.at < MOSQUE_CACHE_MS) return saved.list;

    let list = [];
    try {
        for (const radius of MOSQUE_RADII_M) {
            list = parseMosques(await queryOverpass(
                `[out:json][timeout:14];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${area});out center tags;`), APP_LANG);
            if (list.length >= MOSQUES_ENOUGH) break;
        }
    } catch (e) {
        if (saved) return saved.list;      // an old list beats none
        if (!list.length) throw e;         // keep what a smaller search already found
        return list;
    }

    cache[key] = { at: Date.now(), list: nearestFirst(list, { lat, lng }).slice(0, 200).map(({ metres, ...m }) => m) };
    const recent = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, MOSQUE_CACHE_AREAS);
    try { localStorage.setItem(MOSQUE_CACHE_KEY, JSON.stringify(Object.fromEntries(recent))); } catch (e) { /* storage full */ }
    return list;
}

// ==================== DISPLAY ====================

// iPhone and iPad (which calls itself a Mac) open Apple Maps; everything else Google Maps
function directionsUrl({ lat, lng }) {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return apple ? `https://maps.apple.com/?daddr=${lat},${lng}`
        : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

function formatDistance(metres) {
    const oneDecimal = { maximumFractionDigits: 1 };
    if (/-(US|GB|LR)\b/i.test(navigator.language || '')) {
        return `${formatNumber(Math.max(0.1, metres / 1609.344), oneDecimal)} ${t('qibla.mi')}`;
    }
    if (metres < 950) return `${formatNumber(Math.max(50, Math.round(metres / 50) * 50))} ${t('mosque.m')}`;
    return `${formatNumber(metres / 1000, oneDecimal)} ${t('qibla.km')}`;
}

const mosqueEl = (id) => document.getElementById(id);
let mosqueResults = [];
let mosquesShown = 0;
let mosqueSearch = 0;      // only the latest search may update the page
let lastPlace = null;

function setMosqueStatus(text, { busy = false, retry = false } = {}) {
    mosqueEl('mosqueStatus').textContent = text;
    mosqueEl('mosqueStatus').classList.toggle('is-busy', busy);
    mosqueEl('mosqueRetry').hidden = !retry;
}

// Names come from a public map, so they are only ever added as text
function mosqueRow(m) {
    const li = document.createElement('li');
    li.className = 'mosque-row';
    const text = document.createElement('div');
    text.className = 'mosque-text';
    const add = (tag, cls, value) => {
        const node = document.createElement(tag);
        node.className = cls;
        node.dir = 'auto';
        node.textContent = value;
        text.appendChild(node);
    };
    const name = m.name || t('mosque.unnamed');
    add('h2', 'mosque-name', name);
    if (m.address) add('p', 'mosque-address', m.address);
    add('p', 'mosque-distance', formatDistance(m.metres));

    const link = document.createElement('a');
    link.className = 'mosque-directions';
    link.href = directionsUrl(m);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `${t('mosque.directions')}: ${name}`);
    link.innerHTML = '<span class="material-icons" aria-hidden="true">directions</span><span></span>';
    link.lastElementChild.textContent = t('mosque.directions');
    li.append(text, link);
    return li;
}

function showMoreMosques() {
    const next = mosqueResults.slice(mosquesShown, mosquesShown + MOSQUES_PER_PAGE).map(mosqueRow);
    mosqueEl('mosqueList').append(...next);
    if (mosquesShown && next.length) next[0].querySelector('a').focus();
    mosquesShown += next.length;
    mosqueEl('mosqueMore').hidden = mosquesShown >= mosqueResults.length;
}

async function searchMosques(place, label, search = ++mosqueSearch) {
    lastPlace = { place, label };
    mosqueResults = [];
    mosquesShown = 0;
    mosqueEl('mosqueList').replaceChildren();
    mosqueEl('mosqueMore').hidden = true;
    mosqueEl('mosquePlace').textContent = label;
    setMosqueStatus(t('mosque.searching'), { busy: true });
    try {
        const list = await mosquesNear(place);
        if (search !== mosqueSearch) return;
        mosqueResults = nearestFirst(list, place);
        setMosqueStatus(mosqueResults.length ? t('mosque.nearest') : t('mosque.none'));
        showMoreMosques();
    } catch (e) {
        if (search === mosqueSearch) setMosqueStatus(t('mosque.failed'), { retry: true });
    }
}

async function useSavedPlace() {
    const s = loadSettingsFromStorage();
    const search = ++mosqueSearch;
    if (!s.location && !Number.isFinite(s.lat)) {
        mosqueEl('mosquePlace').textContent = t('qibla.noLocation');
        setMosqueStatus(t('mosque.needLocation'));
        return;
    }
    const label = s.location || t('qibla.savedLocation');
    mosqueEl('mosquePlace').textContent = label;
    try {
        const place = Number.isFinite(s.lat) && Number.isFinite(s.lng) ? { lat: s.lat, lng: s.lng } : await geocodeAddress(s.location);
        if (search === mosqueSearch) searchMosques(place, label, search);
    } catch (e) {
        if (search === mosqueSearch) setMosqueStatus(t('mosque.failed'), { retry: true });
    }
}

async function useMyLocation() {
    const button = mosqueEl('mosqueGps');
    button.disabled = true;
    const before = mosqueEl('mosqueStatus').textContent;
    const hadResults = mosqueResults.length > 0;
    const search = ++mosqueSearch;
    setMosqueStatus(t('qibla.gettingLocation'), { busy: true });
    try {
        const place = await getGpsPosition();
        searchMosques(place, t('qibla.currentLocation'), search);
    } catch (e) {
        const reason = t(e.code === 1 ? 'qibla.locationDenied' : 'qibla.locationFailed');
        setMosqueStatus(hadResults ? `${reason} ${before}` : reason, { retry: !hadResults });
    } finally {
        button.disabled = false;
    }
}

if (document.getElementById('mosqueList')) {
    mosqueEl('mosqueGps').addEventListener('click', useMyLocation);
    mosqueEl('mosqueMore').addEventListener('click', showMoreMosques);
    mosqueEl('mosqueRetry').addEventListener('click', () => (lastPlace ? searchMosques(lastPlace.place, lastPlace.label) : useSavedPlace()));
    useSavedPlace();
}

// On computers the side bar has its own Mosques item, so Guide is not highlighted there
if (typeof IS_COMPUTER !== 'undefined' && IS_COMPUTER) {
    document.querySelector('.side-nav-item.active[href*="guide"]')?.classList.remove('active');
}
