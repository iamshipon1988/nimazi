// ============================================================
//  theme.js — Settings storage + theme bootstrap for every page.
//  Load synchronously as the FIRST thing inside <body> so the
//  correct theme class is applied before the page paints.
// ============================================================

// Running inside the iOS / Android app (Capacitor) rather than a browser.
// Capacitor defines window.Capacitor before the page's scripts run.
const IS_NATIVE_APP = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
if (IS_NATIVE_APP) document.documentElement.classList.add('is-native-app');   // CSS: .web-only is hidden

// Store app: no page zoom (double-tap or focusing a small input zoomed in with no way
// back). Bigger text is in the app: the Quran A−/A+ buttons and the Simple theme.
if (IS_NATIVE_APP) {
    const vp = document.querySelector('meta[name="viewport"]');
    if (vp) vp.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
}

// Page transitions: slide forward or back depending on where the new tab sits
// relative to the one we came from (Prayer, Guide, Quran, Tasbih, Settings;
// pages opened from the Guide count as one step past it). See css "PAGE TRANSITIONS".
const NAV_ORDER = { 'index': 0, '': 0, 'guide': 1, 'qibla': 1.5, 'mosques': 1.5, 'about': 1.5, 'tools': 1.5, 'privacy': 1.5, 'quran': 2, 'tasbih': 3, 'settings': 4 };
function navIndexFor(path) {
    const page = String(path).split('/').pop().replace(/\.html$/, '');
    return page in NAV_ORDER ? NAV_ORDER[page] : null;
}
(function setNavDirection() {
    let from = null;
    try { from = sessionStorage.getItem('nimazi_nav_from'); sessionStorage.removeItem('nimazi_nav_from'); } catch (e) {}
    const here = navIndexFor(location.pathname);
    if (from === null || here === null || Number(from) === here) return;
    document.documentElement.dataset.navDir = here > Number(from) ? 'forward' : 'back';
})();

const SETTINGS_KEY = 'athanClockSettings';

const DEFAULT_SETTINGS = Object.freeze({
    location: '',             // City, postal code, or address string
    lat: null,                // Latitude (GPS detect or autocomplete pick)
    lng: null,                // Longitude
    locationType: 'address',  // 'address' or 'coords'
    theme: 'auto',            // auto, default, ramadan, kids, simple
    athan: 'default',         // Athan voice file name (athan/<name>.mp3)
    athanLength: 'full',      // full or short (15 seconds)
    language: 'auto',         // 'auto' = phone language if supported, or en | bn | ur | ar | id (see i18n.js)
    clock: 'auto',            // 'auto' = phone setting, '12' or '24'
    athanPrayers: Object.freeze({ Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true }), // bell per prayer: Athan + alert
    keepScreenOn: false,      // keep the screen awake while Nimazi is open (Wake Lock)
    pushAlerts: false,        // prayer alerts when Nimazi is closed (push server)

    // Prayer time calculation (sent to the Aladhan API)
    method: 'auto',           // 'auto' = local authority picked by Aladhan, or a method id (see settings.html)
    school: 0,                // Asr: 0 = Standard (Shafi'i, Maliki, Hanbali), 1 = Hanafi
    adjustments: Object.freeze({ Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 }), // minutes, to match a local mosque
});

const ADJUSTABLE_PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

// ==================== RAMADAN ====================
//
// Ramadan is month 9 of the Islamic calendar. Browsers ship the Umm al-Qura
// calendar, so there is no date table to update each year. Local moon
// sighting can differ by a day; that only shifts when the Ramadan theme and
// Sehri/Iftar times appear.
//
function hijriMonth(date = new Date()) {
    date = new Date(date);
    const settings = loadSettingsFromStorage();
    try {
        const cache = JSON.parse(localStorage.getItem('athanClockPrayerCache'));
        if (cache?.timezone && cache.location === settings.location) {
            const key = new Intl.DateTimeFormat('sv-SE', { timeZone: cache.timezone }).format(date);
            const entry = cache.dates?.[key];
            if (entry?.hijriMonthNumber && (cache.moonOffset || 0) === (settings.moonOffset || 0)) return Number(entry.hijriMonthNumber);
            date = new Date(key + 'T12:00:00');
        }
    } catch { /* Fall back to the device calendar before the first location lookup. */ }
    date.setDate(date.getDate() - (settings.moonOffset || 0));
    for (const calendar of ['islamic-umalqura', 'islamic']) {
        try {
            const fmt = new Intl.DateTimeFormat('en-u-ca-' + calendar, { month: 'numeric' });
            if (fmt.resolvedOptions().calendar !== calendar) continue; // not supported here
            const month = fmt.formatToParts(date).find(p => p.type === 'month');
            if (month) return parseInt(month.value, 10);
        } catch (e) { /* try the next calendar */ }
    }
    return null;
}

function isCurrentlyRamadan(date = new Date()) {
    return hijriMonth(date) === 9;
}

// ==================== SETTINGS ====================

function loadSettingsFromStorage() {
    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {};
    } catch (e) { /* corrupt or blocked storage — fall back to defaults */ }

    // Migrate legacy zipCode field
    if (!saved.location && saved.zipCode) {
        saved.location     = saved.zipCode;
        saved.locationType = 'address';
    }

    // People who set Nimazi up before calculation settings existed were
    // getting ISNA. Keep their times unchanged until they pick a method.
    if (saved.location && saved.method === undefined) saved.method = 2;

    // The old home screen "Athan mode" switch kept the screen awake
    if (saved.athanMode === true && saved.keepScreenOn === undefined) saved.keepScreenOn = true;
    delete saved.athanMode;

    return {
        ...DEFAULT_SETTINGS,
        ...saved,
        adjustments: { ...DEFAULT_SETTINGS.adjustments, ...(saved.adjustments || {}) },
        athanPrayers: { ...DEFAULT_SETTINGS.athanPrayers, ...(saved.athanPrayers || {}) },
    };
}

function saveSettingsToStorage(newSettings) {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (e) {
        console.warn('Unable to save settings:', e);
    }
}

// Prayers whose bell is on (Athan while open + alert when closed)
function athanEnabled(s, prayer) {
    return !s.athanPrayers || s.athanPrayers[prayer] !== false;
}

// ==================== PRAYER CALCULATION ====================

// Query string for the Aladhan timings API, e.g. "&method=3&school=1&tune=…"
function prayerCalcQuery(s) {
    let q = '';
    if (s.method !== 'auto' && s.method !== '' && s.method != null) q += `&method=${encodeURIComponent(s.method)}`;
    if (Number(s.school) === 1) q += '&school=1';

    const adj = s.adjustments || {};
    if (ADJUSTABLE_PRAYERS.some(p => Number(adj[p]))) {
        // Aladhan order: Imsak, Fajr, Sunrise, Dhuhr, Asr, Maghrib, Sunset, Isha, Midnight
        const n = (p) => Number(adj[p]) || 0;
        q += `&tune=0,${n('Fajr')},0,${n('Dhuhr')},${n('Asr')},${n('Maghrib')},0,${n('Isha')},0`;
    }
    return q;
}

// ==================== THEME ====================

function resolveThemeClass(theme, ramadan = isCurrentlyRamadan()) {
    if (theme === 'ramadan' || (theme === 'auto' && ramadan)) return 'ramadan-mode';
    if (theme === 'kids') return 'kids-mode';
    if (theme === 'simple') return 'simple-mode';
    return null; // default green theme needs no class
}

// Solid colour at the top of each theme. iOS colours the status bar from the
// page, so this keeps it matching instead of grey; Android uses theme-color.
const THEME_TOP_COLORS = {
    default:       '#545d3c',
    'ramadan-mode': '#f8f6ef',
    'kids-mode':    '#2da4ba',
    'simple-mode':  '#f3f6f4',
};

function applyThemeClass(theme, ramadan) {
    const cls = resolveThemeClass(theme, ramadan);
    document.body.classList.remove('ramadan-mode', 'kids-mode', 'simple-mode');
    if (cls) document.body.classList.add(cls);

    const top = THEME_TOP_COLORS[cls || 'default'];
    document.documentElement.style.backgroundColor = top;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', top);

    // Store app: status bar icons light on the dark tops (green, kids), dark on the light ones
    const bars = IS_NATIVE_APP && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars;
    if (bars) {
        const darkTop = !cls || cls === 'kids-mode';
        bars.setStyle({ style: darkTop ? 'DARK' : 'LIGHT' }).catch(() => {});
    }
}

applyThemeClass(loadSettingsFromStorage().theme);

// The launcher follows the calendar even if the user prefers Kids or Simple.
// A manual theme preview never changes the device's home screen.
async function syncSeasonalIcon(enabled, date = new Date()) {
    const month = hijriMonth(date);
    if (enabled && month == null) return;
    const ramadan = enabled && month === 9;
    if (IS_NATIVE_APP) {
        await window.Capacitor.Plugins.SeasonalIcon.apply({ ramadan });
    } else {
        const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
        if (icon) icon.href = 'assets/favicon/' + (ramadan ? 'ramadan.svg' : 'favicon.svg');
    }
}

let iconTimer;
function refreshSeasonalIcon() {
    clearTimeout(iconTimer);
    if (document.hidden) return;
    if (!IS_NATIVE_APP || loadSettingsFromStorage().seasonalIcon === true) {
        syncSeasonalIcon(true).catch(error => console.warn('Seasonal icon:', error));
    }
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    iconTimer = setTimeout(refreshSeasonalIcon, midnight - Date.now());
}
window.addEventListener('pageshow', refreshSeasonalIcon);
document.addEventListener('visibilitychange', refreshSeasonalIcon);
