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

// A computer: the main pointer is a mouse or trackpad. Phones and tablets are not, even
// with a mouse connected. Computers have no compass, so the Qibla links are hidden there.
const IS_COMPUTER = !IS_NATIVE_APP && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (IS_COMPUTER) document.documentElement.classList.add('is-computer');

// Website addresses without ".html": nimazi.com/guide instead of /guide.html.
// Only on nimazi.com, where GitHub Pages serves both. The store apps and a local
// copy need the real file names, so links in the code keep their ".html".
(function cleanPageUrls() {
    if (IS_NATIVE_APP || !['nimazi.com', 'www.nimazi.com'].includes(location.hostname)) return;
    const clean = path => path.replace(/\/index\.html$/, '/').replace(/\.html$/, '');

    // Opened from an old link, a bookmark or a notification
    if (location.pathname.endsWith('.html')) {
        history.replaceState(history.state, '', clean(location.pathname) + location.search + location.hash);
    }

    const cleanLink = a => {
        if (a && a.origin === location.origin && a.pathname.endsWith('.html')) {
            a.href = clean(a.pathname) + a.search + a.hash;
        }
    };
    document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('a[href]').forEach(cleanLink));
    // Links that scripts add later, just before they are used
    ['pointerover', 'focusin', 'click', 'auxclick'].forEach(type => {
        document.addEventListener(type, e => cleanLink(e.target.closest?.('a[href]')), true);
    });
})();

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
    theme: 'green',           // green, light, kids, simple (Ramadan is added to any of them by date)
    layout: 'scene',          // tablets and desktops: scene (picture + list) or grid (css/layout-scene.css)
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

    // Themes were renamed when Ramadan became part of every theme
    saved.theme = { auto: 'green', default: 'green', ramadan: 'light' }[saved.theme] || saved.theme || 'green';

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

// The theme is only the look. Ramadan is separate: body.is-ramadan is added to
// whichever theme is chosen, and css/themes.css dresses each one up for it.
const THEME_CLASSES = { green: 'green-mode', light: 'light-mode', kids: 'kids-mode', simple: 'simple-mode' };

// True while the Scene layout is on screen (keep the sizes in step with css/layout-scene.css)
function isSceneLayout() {
    return document.body.classList.contains('layout-scene')
        && window.matchMedia('(min-width: 769px) and (min-height: 561px)').matches;
}

// Solid colour at the top of each theme. iOS colours the status bar from the
// page, so this keeps it matching instead of grey; Android uses theme-color.
function themeTopColor(theme, ramadan) {
    // Kids has the new sky on phones and in the Scene layout; the Grid layout keeps the older photo
    const newSky = window.matchMedia('(max-width: 480px) and (orientation: portrait)').matches || isSceneLayout();
    if (theme === 'light') return '#f8f6ef';
    if (theme === 'simple') return '#f3f6f4';
    if (theme === 'kids') return newSky ? '#b8e6fb' : '#2da4ba';
    return ramadan || isSceneLayout() ? '#0b4636' : '#545d3c';
}

function applyThemeClass(theme, ramadan = isCurrentlyRamadan()) {
    if (!THEME_CLASSES[theme]) theme = 'green';
    document.body.classList.remove(...Object.values(THEME_CLASSES));
    document.body.classList.add(THEME_CLASSES[theme]);
    document.body.classList.toggle('is-ramadan', Boolean(ramadan));
    // Simple keeps its own plain layout
    document.body.classList.toggle('layout-scene', theme !== 'simple' && loadSettingsFromStorage().layout !== 'grid');

    const top = themeTopColor(theme, ramadan);
    document.documentElement.style.backgroundColor = top;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', top);

    // Store app: status bar icons light on the dark tops, dark on the light ones
    const bars = IS_NATIVE_APP && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars;
    if (bars) {
        const darkTop = ['#0b4636', '#545d3c', '#2da4ba'].includes(top);
        bars.setStyle({ style: darkTop ? 'DARK' : 'LIGHT' }).catch(() => {});
    }
}

applyThemeClass(loadSettingsFromStorage().theme);

// Pages that were already open when the theme changed: the Back button can bring
// one back exactly as it was left, and other tabs hear about it from storage.
window.addEventListener('pageshow', event => {
    if (event.persisted) applyThemeClass(loadSettingsFromStorage().theme);
});
window.addEventListener('storage', event => {
    if (event.key === SETTINGS_KEY) applyThemeClass(loadSettingsFromStorage().theme);
});

// The launcher follows the calendar even if the user prefers Kids or Simple.
// A manual theme preview never changes the device's home screen.
async function syncSeasonalIcon(enabled, date = new Date()) {
    const month = hijriMonth(date);
    if (enabled && month == null) return;
    const ramadan = enabled && month === 9;
    if (IS_NATIVE_APP) {
        let choice;
        try { choice = JSON.parse(localStorage.getItem('nimazi_member_style')); } catch {}
        const icon = choice?.until > Date.now() ? choice.icon : '';
        await window.Capacitor.Plugins.SeasonalIcon.apply({ ramadan, icon });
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
