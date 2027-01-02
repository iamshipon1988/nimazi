// ============================================================
//  quran-core.js — Shared by the Quran tab (quran.js) and the
//  "Continue reading" card on the Prayer screen (quran-home.js).
//
//  Progress is one place in the Quran: the last ayah marked as read.
//  "Continue reading" shows the next two ayahs after it. Stored only on
//  the phone (localStorage), like the prayer log.
//
//  Text comes from api.alquran.cloud (Tanzil Uthmani text). Each surah is
//  saved in Cache Storage the first time it is opened, so it reads offline.
//
//  Loaded as a classic script next to app.js, so every top-level name
//  here must stay unique across the app (hence quranFetch, quranToastTimer).
//  Needs: i18n.js (t, formatNumber, APP_LANG) and quran-data.js.
// ============================================================

const QURAN_KEY = 'nimazi_quran';
const QURAN_CACHE = 'quran-text-v1';   // not "nimazi-…": survives app updates (sw.js clears those)
const QURAN_API = 'https://api.alquran.cloud/v1/surah/';
const QURAN_TIMEOUT_MS = 15000;
const ARABIC_EDITION = 'quran-uthmani';
const TRANSLIT_EDITION = 'en.transliteration';
const TRANSLATIONS = {
    en: { id: 'en.sahih',      name: 'Saheeh International',     lang: 'en', dir: 'ltr' },
    bn: { id: 'bn.bengali',    name: 'মুহিউদ্দীন খান',             lang: 'bn', dir: 'ltr' },
    ur: { id: 'ur.jalandhry',  name: 'فتح محمد جالندھری',          lang: 'ur', dir: 'rtl' },
    ar: { id: 'ar.muyassar',   name: 'التفسير الميسر',             lang: 'ar', dir: 'rtl' },
    id: { id: 'id.indonesian', name: 'Kementerian Agama RI',     lang: 'id', dir: 'ltr' },
};
const TEXT_SIZES = 4;
const CONTINUE_COUNT = 2;   // ayahs shown in "Continue reading"
const BASMALA_HTML = '<p class="quran-basmala quran-script" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>';

const TRANSLATION = TRANSLATIONS[APP_LANG] || TRANSLATIONS.en;

// Ayahs before each surah, for "how far through the Quran"
const SURAH_OFFSET = [];
const TOTAL_AYAHS = SURAHS.reduce((sum, s, i) => { SURAH_OFFSET[i] = sum; return sum + s[3]; }, 0);

const surahInfo = (n) => SURAHS[n - 1];
// Arabic and Urdu readers get the Arabic name; others the transliterated one
const SURAH_WORD = { ar: 'سورة', ur: 'سورۃ' }[APP_LANG];
const surahName = (n) => SURAH_WORD ? `${SURAH_WORD} ${surahInfo(n)[0]}` : surahInfo(n)[1];
const ayahCount = (n) => surahInfo(n)[3];
const arabicDigits = new Intl.NumberFormat('ar-u-nu-arab', { useGrouping: false });
const hasBasmala = (surah) => surah !== 1 && surah !== 9;

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ==================== STATE ====================

function isPos(p) {
    return Array.isArray(p) && Number.isInteger(p[0]) && p[0] >= 1 && p[0] <= 114
        && Number.isInteger(p[1]) && p[1] >= 1 && p[1] <= ayahCount(p[0]);
}

function loadQuranState() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(QURAN_KEY) || '{}') || {}; } catch (e) {}
    const show = s.show && typeof s.show === 'object'
        ? { ar: s.show.ar === true, tr: s.show.tr === true, tl: s.show.tl === true }
        : { ar: true, tr: APP_LANG === 'en', tl: APP_LANG !== 'ar' };
    if (!show.ar && !show.tr && !show.tl) show.ar = true;
    return {
        read: isPos(s.read) ? s.read : null,      // last ayah marked as read, [surah, ayah]
        show,
        size: Number.isInteger(s.size) && s.size >= 0 && s.size < TEXT_SIZES ? s.size : 1,
        khatms: Number.isInteger(s.khatms) && s.khatms > 0 ? s.khatms : 0,   // times the whole Quran was finished
        home: s.home !== false,                   // "Continue reading" on the Prayer screen
    };
}

let qState = loadQuranState();

function saveQuranState() {
    try { localStorage.setItem(QURAN_KEY, JSON.stringify(qState)); } catch (e) {}
}

/** The page sets this to redraw whatever shows progress. */
let quranOnChange = () => {};

// Coming back with the browser's Back button restores the old page from
// memory; the place may have moved on another page since.
window.addEventListener('pageshow', (e) => {
    if (e.persisted) { qState = loadQuranState(); quranOnChange(); }
});

/** Position in the whole Quran, 1…6236 (0 = nothing read). */
function globalIndex(pos) {
    return pos ? SURAH_OFFSET[pos[0] - 1] + pos[1] : 0;
}

function posFromIndex(i) {
    if (i <= 0) return null;
    let s = 1;
    while (s < 114 && SURAH_OFFSET[s] < i) s++;
    return [s, i - SURAH_OFFSET[s - 1]];
}

/** The ayah after the reading place. */
function nextPos() {
    return posFromIndex(globalIndex(qState.read) + 1) || [1, 1];
}

function juzOf(pos) {
    const i = globalIndex(pos);
    let j = 0;
    while (j + 1 < JUZ_STARTS.length && globalIndex(JUZ_STARTS[j + 1]) <= i) j++;
    return j + 1;
}

/** Move the reading place. Finishing An-Nas completes a khatm and starts over. */
function setReadingPlace(pos) {
    prepareReadingPlan();
    const before = { read: qState.read, khatms: qState.khatms };
    if (pos && globalIndex(pos) >= TOTAL_AYAHS) {
        qState.read = null;
        qState.khatms += 1;
    } else {
        qState.read = pos;
    }
    saveQuranState();
    quranOnChange();

    let message;
    if (qState.khatms > before.khatms) message = t('quran.khatmDone');
    else if (!qState.read) message = t('quran.placeCleared');
    else message = t('quran.placeSaved', { surah: surahName(qState.read[0]), ayah: formatNumber(qState.read[1]) });

    showQuranToast(message, () => {
        qState.read = before.read;
        qState.khatms = before.khatms;
        saveQuranState();
        quranOnChange();
    });
}

/** Show or hide "Continue reading" on the Prayer screen. */
function setHomeCard(on, { undoable = true } = {}) {
    qState.home = on;
    saveQuranState();
    quranOnChange();
    showQuranToast(t(on ? 'quran.homeShown' : 'quran.homeHidden'), undoable ? () => setHomeCard(!on, { undoable: false }) : null);
}

// ==================== TEXT ====================

const editionMemo = new Map();

async function quranFetch(url) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), QURAN_TIMEOUT_MS);
    try {
        return await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    } finally {
        clearTimeout(timer);
    }
}

/** One surah in one edition, as an array of ayah texts. Cached on the device. */
function fetchEdition(surah, edition) {
    const key = `${surah}/${edition}`;
    if (editionMemo.has(key)) return editionMemo.get(key);

    const promise = (async () => {
        const url = QURAN_API + key;
        let cache = null;
        try { if (typeof caches !== 'undefined') cache = await caches.open(QURAN_CACHE); } catch (e) {}

        let res = cache ? await cache.match(url).catch(() => null) : null;
        if (!res) {
            res = await quranFetch(url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            if (cache) await cache.put(url, res.clone()).catch(() => {});
        }
        const json = await res.json();
        const ayahs = json && json.data && json.data.ayahs;
        if (!Array.isArray(ayahs) || ayahs.length !== ayahCount(surah)) throw new Error('Unexpected response');
        return ayahs.map(a => String(a.text || ''));
    })();

    editionMemo.set(key, promise);
    promise.catch(() => editionMemo.delete(key));
    return promise;
}

/**
 * The Tanzil text starts ayah 1 of every surah (except Al-Fatiha, where it
 * is ayah 1, and At-Tawba, which has none) with the Bismillah. It is shown
 * once above the surah instead. It is always the first four words; the
 * spelling varies slightly (بِّسْمِ in 95 and 97), so match by position.
 */
function cleanArabic(surah, index, text) {
    text = text.replace(/^﻿/, '');
    if (index === 0 && hasBasmala(surah)) text = text.split(' ').slice(4).join(' ');
    return text;
}

/** The editions currently switched on, for one surah: { ar, tr, tl } arrays (missing = off). */
async function loadSurahText(surah) {
    const want = [
        ['ar', ARABIC_EDITION, qState.show.ar],
        ['tr', TRANSLIT_EDITION, qState.show.tr],
        ['tl', TRANSLATION.id, qState.show.tl],
    ].filter(w => w[2]);
    const texts = await Promise.all(want.map(w => fetchEdition(surah, w[1])));
    const out = {};
    want.forEach((w, i) => {
        out[w[0]] = w[0] === 'ar' ? texts[i].map((x, j) => cleanArabic(surah, j, x)) : texts[i];
    });
    return out;
}

// ==================== AYAH MARKUP ====================

function ayahBodyHtml(surah, ayah, text) {
    const i = ayah - 1;
    let html = '';
    if (text.ar) {
        html += `<p class="quran-ar quran-script" lang="ar" dir="rtl">${escapeHtml(text.ar[i])}<span class="quran-ayah-end quran-script" aria-hidden="true"> ﴿${arabicDigits.format(ayah)}﴾</span></p>`;
    }
    if (text.tr) html += `<p class="quran-tr" lang="en" dir="ltr">${escapeHtml(text.tr[i])}</p>`;
    if (text.tl) html += `<p class="quran-tl" lang="${TRANSLATION.lang}" dir="${TRANSLATION.dir}">${escapeHtml(text.tl[i])}</p>`;
    return html;
}

// ==================== TOAST ====================

let quranToastTimer = null;
function showQuranToast(message, onUndo) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
    if (onUndo) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quran-toast-undo';
        btn.textContent = t('quran.undo');
        btn.addEventListener('click', () => {
            onUndo();
            el.classList.remove('show');
        });
        el.appendChild(btn);
    }
    el.classList.add('show');
    clearTimeout(quranToastTimer);
    quranToastTimer = setTimeout(() => el.classList.remove('show'), onUndo ? 5000 : 3000);
}

// ==================== CONTINUE READING ====================

function progressHtml() {
    const done = globalIndex(qState.read);
    const pct = done / TOTAL_AYAHS;
    const pctText = formatNumber(pct, { style: 'percent', maximumFractionDigits: pct > 0 && pct < 0.1 ? 1 : 0 });
    const juz = t('quran.juz', { n: formatNumber(juzOf(nextPos())) });
    let khatm = '';
    if (qState.khatms > 0) khatm = ` · ${t('quran.khatms', { n: formatNumber(qState.khatms) })}`;
    return `
        <div class="quran-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${TOTAL_AYAHS}" aria-valuenow="${done}" aria-valuetext="${escapeHtml(t('quran.progress', { pct: pctText }))}">
            <div class="quran-progress-fill" style="width:${(pct * 100).toFixed(2)}%"></div>
        </div>
        <p class="quran-progress-text">${escapeHtml(t('quran.progress', { pct: pctText }))} · ${escapeHtml(juz)}${escapeHtml(khatm)}</p>`;
}

/**
 * Draw the "Continue reading" card into root.
 *   linkBase  '' on quran.html, 'quran.html' elsewhere (links become quran.html#2:5)
 *   onHome    true on the Prayer screen: adds a button to hide the card
 */
async function renderContinueCard(root, { linkBase = '', onHome = false } = {}) {
    const token = (root._quranToken || 0) + 1;
    root._quranToken = token;
    const [surah, first] = nextPos();
    const last = Math.min(first + CONTINUE_COUNT - 1, ayahCount(surah));
    const href = `${linkBase}#${surah}:${first}`;
    const titleId = (root.id || 'quranCard') + 'Title';

    let title = t('quran.continue');
    if (!qState.read) title = qState.khatms > 0 ? t('quran.startAgain') : t('quran.start');
    const range = first === last
        ? t('quran.ayahOne', { a: formatNumber(first) })
        : t('quran.ayahRange', { a: formatNumber(first), b: formatNumber(last) });

    root.setAttribute('aria-labelledby', titleId);
    root.innerHTML = `
        ${qState.read === null && qState.khatms > 0 ? `<p class="quran-khatm-note"><span class="material-icons" aria-hidden="true">auto_awesome</span>${escapeHtml(t('quran.khatmDone'))}</p>` : ''}
        <div class="quran-continue-head">
            <div class="quran-continue-head-text">
                <h2 class="quran-continue-title" id="${titleId}">${escapeHtml(title)}</h2>
                <a class="quran-continue-ref" href="${href}">${escapeHtml(surahName(surah))} · ${escapeHtml(range)}</a>
            </div>
            ${onHome ? `<button type="button" class="quran-continue-hide" data-action="hide" aria-label="${escapeHtml(t('quran.hideHome'))}" title="${escapeHtml(t('quran.hideHome'))}"><span class="material-icons" aria-hidden="true">close</span></button>` : ''}
        </div>
        <div class="quran-continue-ayahs" data-loading="true"><p class="quran-muted">${escapeHtml(t('common.loading'))}</p></div>
        <div class="quran-continue-actions">
            <button type="button" class="quran-btn quran-btn-primary" data-action="mark">
                <span class="material-icons" aria-hidden="true">check</span><span>${escapeHtml(t('quran.markRead'))}</span>
            </button>
            <a class="quran-btn" href="${href}">
                <span class="material-icons" aria-hidden="true">menu_book</span><span>${escapeHtml(t('quran.openSurah'))}</span>
            </a>
        </div>
        <div class="quran-progress-wrap">${progressHtml()}</div>
        ${!onHome && !qState.home && !IS_COMPUTER ? `<button type="button" class="quran-link-btn" data-action="show-home"><span class="material-icons" aria-hidden="true">add_to_home_screen</span>${escapeHtml(t('quran.showHome'))}</button>` : ''}`;

    root.querySelector('[data-action="mark"]').addEventListener('click', () => {
        setReadingPlace([surah, last]);
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (err) {} }
    });
    const hide = root.querySelector('[data-action="hide"]');
    if (hide) hide.addEventListener('click', () => setHomeCard(false));
    const show = root.querySelector('[data-action="show-home"]');
    if (show) show.addEventListener('click', () => setHomeCard(true));

    const box = root.querySelector('.quran-continue-ayahs');
    try {
        const text = await loadSurahText(surah);
        if (root._quranToken !== token) return;
        let html = '';
        for (let a = first; a <= last; a++) {
            html += `<div class="quran-continue-ayah">
                ${a === 1 && hasBasmala(surah) ? BASMALA_HTML : ''}
                ${ayahBodyHtml(surah, a, text)}
            </div>`;
        }
        box.innerHTML = html;
    } catch (e) {
        if (root._quranToken !== token) return;
        box.innerHTML = `<p class="quran-muted">${escapeHtml(t('quran.offline'))}</p>`;
    }
    box.removeAttribute('data-loading');
}
