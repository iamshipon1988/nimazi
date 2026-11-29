// ============================================================
//  theme.js — Settings storage + theme bootstrap for every page.
//  Load synchronously as the FIRST thing inside <body> so the
//  correct theme class is applied before the page paints.
// ============================================================

const SETTINGS_KEY = 'athanClockSettings';

const DEFAULT_SETTINGS = Object.freeze({
    location: '',             // City, postal code, or address string
    lat: null,                // Latitude (GPS detect or autocomplete pick)
    lng: null,                // Longitude
    locationType: 'address',  // 'address' or 'coords'
    theme: 'auto',            // auto, default, ramadan, kids, simple
    athan: 'default',         // Athan voice file name (athan/<name>.mp3)
    athanLength: 'full',      // full or short (15 seconds)
});

// ==================== RAMADAN DATES ====================
//
// Update this table each year before the current year ends.
// Dates are approximate Gregorian equivalents of the Islamic calendar.
//
const RAMADAN_DATES = {
    2025: { start: new Date(2025, 2,  1), end: new Date(2025, 2, 30) }, // Mar  1 – Mar 30
    2026: { start: new Date(2026, 1, 17), end: new Date(2026, 2, 18) }, // Feb 17 – Mar 18
    2027: { start: new Date(2027, 1,  6), end: new Date(2027, 2,  7) }, // Feb  6 – Mar  7
};

function isCurrentlyRamadan() {
    const now   = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dates = RAMADAN_DATES[now.getFullYear()];
    return Boolean(dates) && today >= dates.start && today <= dates.end;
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
    return { ...DEFAULT_SETTINGS, ...saved };
}

function saveSettingsToStorage(newSettings) {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (e) {
        console.warn('Unable to save settings:', e);
    }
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
}

applyThemeClass(loadSettingsFromStorage().theme);
