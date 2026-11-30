// ============================================================
//  quran.js — Read the Quran and keep your place.
//
//  quran.html          surah list, with "Continue reading" on top
//  quran.html#2        Al-Baqara
//  quran.html#2:255    Al-Baqara, scrolled to ayah 255
//
//  Each ayah can show the Arabic, an English transliteration and a
//  translation in the app language; any mix can be turned on.
//
//  Progress is one place in the Quran: the last ayah marked as read.
//  "Continue reading" shows the next two ayahs after it. Ticking an ayah
//  marks everything up to it as read; unticking moves the place back.
//  Stored only on the phone (localStorage), like the prayer log.
//
//  Text comes from api.alquran.cloud (Tanzil Uthmani text). Each surah is
//  saved in Cache Storage the first time it is opened, so it reads offline.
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

const TRANSLATION = TRANSLATIONS[APP_LANG] || TRANSLATIONS.en;

// Ayahs before each surah, for "how far through the Quran"
const SURAH_OFFSET = [];
const TOTAL_AYAHS = SURAHS.reduce((sum, s, i) => { SURAH_OFFSET[i] = sum; return sum + s[3]; }, 0);

const qs = (id) => document.getElementById(id);
const surahInfo = (n) => SURAHS[n - 1];
// Arabic and Urdu readers get the Arabic name; others the transliterated one
const SURAH_WORD = { ar: 'سورة', ur: 'سورۃ' }[APP_LANG];
const surahName = (n) => SURAH_WORD ? `${SURAH_WORD} ${surahInfo(n)[0]}` : surahInfo(n)[1];
const ayahCount = (n) => surahInfo(n)[3];
const arabicDigits = new Intl.NumberFormat('ar-u-nu-arab', { useGrouping: false });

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
    };
}

let qState = loadQuranState();

function saveQuranState() {
    try { localStorage.setItem(QURAN_KEY, JSON.stringify(qState)); } catch (e) {}
}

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
function setReadingPlace(pos, { undoable = true } = {}) {
    const before = { read: qState.read, khatms: qState.khatms };
    if (pos && globalIndex(pos) >= TOTAL_AYAHS) {
        qState.read = null;
        qState.khatms += 1;
    } else {
        qState.read = pos;
    }
    saveQuranState();
    refreshProgress();

    let message;
    if (qState.khatms > before.khatms) message = t('quran.khatmDone');
    else if (!qState.read) message = t('quran.placeCleared');
    else message = t('quran.placeSaved', { surah: surahName(qState.read[0]), ayah: formatNumber(qState.read[1]) });

    showQuranToast(message, undoable ? () => {
        qState.read = before.read;
        qState.khatms = before.khatms;
        saveQuranState();
        refreshProgress();
    } : null);
}

// ==================== TEXT ====================

const editionMemo = new Map();

async function fetchWithTimeout(url) {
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
            res = await fetchWithTimeout(url);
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
    if (index === 0 && surah !== 1 && surah !== 9) text = text.split(' ').slice(4).join(' ');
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

let toastTimer = null;
function showQuranToast(message, onUndo) {
    const el = qs('toast');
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
    el.classList.toggle('has-action', Boolean(onUndo));
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), onUndo ? 5000 : 3000);
}

// ==================== CONTINUE READING ====================

let continueToken = 0;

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

async function renderContinue() {
    const root = qs('quranContinue');
    const token = ++continueToken;
    const [surah, first] = nextPos();
    const last = Math.min(first + CONTINUE_COUNT - 1, ayahCount(surah));

    let title = t('quran.continue');
    if (!qState.read) title = qState.khatms > 0 ? t('quran.startAgain') : t('quran.start');
    const range = first === last
        ? t('quran.ayahOne', { a: formatNumber(first) })
        : t('quran.ayahRange', { a: formatNumber(first), b: formatNumber(last) });

    root.innerHTML = `
        ${qState.read === null && qState.khatms > 0 ? `<p class="quran-khatm-note"><span class="material-icons" aria-hidden="true">auto_awesome</span>${escapeHtml(t('quran.khatmDone'))}</p>` : ''}
        <div class="quran-continue-head">
            <h2 class="quran-continue-title" id="quranContinueTitle">${escapeHtml(title)}</h2>
            <a class="quran-continue-ref" href="#${surah}:${first}">${escapeHtml(surahName(surah))} · ${escapeHtml(range)}</a>
        </div>
        <div class="quran-continue-ayahs" data-loading="true"><p class="quran-muted">${escapeHtml(t('common.loading'))}</p></div>
        <div class="quran-continue-actions">
            <button type="button" class="quran-btn quran-btn-primary" id="quranMarkNext">
                <span class="material-icons" aria-hidden="true">check</span><span>${escapeHtml(t('quran.markRead'))}</span>
            </button>
            <a class="quran-btn" href="#${surah}:${first}">
                <span class="material-icons" aria-hidden="true">menu_book</span><span>${escapeHtml(t('quran.openSurah'))}</span>
            </a>
        </div>
        <div class="quran-progress-wrap">${progressHtml()}</div>`;

    qs('quranMarkNext').addEventListener('click', () => setReadingPlace([surah, last]));

    const box = root.querySelector('.quran-continue-ayahs');
    try {
        const text = await loadSurahText(surah);
        if (token !== continueToken) return;
        let html = '';
        for (let a = first; a <= last; a++) {
            html += `<div class="quran-continue-ayah">
                ${a === 1 && surah !== 1 && surah !== 9 ? '<p class="quran-basmala quran-script" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>' : ''}
                ${ayahBodyHtml(surah, a, text)}
            </div>`;
        }
        box.innerHTML = html;
    } catch (e) {
        if (token !== continueToken) return;
        box.innerHTML = `<p class="quran-muted">${escapeHtml(t('quran.offline'))}</p>`;
    }
    box.removeAttribute('data-loading');
}

// ==================== SURAH LIST ====================

function normalizeLatin(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
}
function normalizeArabic(s) {
    return String(s).replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/\s/g, '');
}

function renderSurahList() {
    const list = qs('quranSurahs');
    const readIdx = globalIndex(qState.read);
    const here = nextPos()[0];
    list.innerHTML = SURAHS.map(([ar, name, meaning, count, type], i) => {
        const n = i + 1;
        const done = readIdx >= SURAH_OFFSET[i] + count;
        const reading = !done && n === here && readIdx > SURAH_OFFSET[i];
        const sub = [
            APP_LANG === 'en' && meaning !== name ? meaning : null,
            t('quran.ayahs', { n: formatNumber(count) }),
            t(type === 'M' ? 'quran.meccan' : 'quran.medinan'),
        ].filter(Boolean).join(' · ');
        let status = '';
        if (done) status = `<span class="material-icons quran-surah-status is-done" role="img" aria-label="${escapeHtml(t('quran.read'))}">check_circle</span>`;
        else if (reading) status = `<span class="quran-surah-status is-reading">${escapeHtml(t('quran.reading'))}</span>`;
        return `<li data-search="${escapeHtml(n + ' ' + normalizeLatin(name) + ' ' + normalizeLatin(meaning) + ' ' + normalizeArabic(ar))}">
            <a class="quran-surah" href="#${n}">
                <span class="quran-surah-num">${formatNumber(n)}</span>
                <span class="quran-surah-text">
                    <span class="quran-surah-name">${escapeHtml(name)}</span>
                    <span class="quran-surah-sub">${escapeHtml(sub)}</span>
                </span>
                ${status}
                <span class="quran-surah-ar quran-script" lang="ar" dir="rtl">${escapeHtml(ar)}</span>
            </a>
        </li>`;
    }).join('');
    filterSurahs();
}

function filterSurahs() {
    const raw = qs('quranSearch').value.trim();
    const latin = normalizeLatin(raw);
    const arabic = normalizeArabic(raw);
    let shown = 0;
    qs('quranSurahs').querySelectorAll('li').forEach(li => {
        const hay = li.dataset.search;
        const num = hay.split(' ')[0];
        let match = true;
        if (/^\d+$/.test(raw)) match = num === String(Number(raw));
        else if (latin) match = hay.includes(latin);
        else if (arabic) match = hay.includes(arabic);
        li.hidden = !match;
        if (match) shown++;
    });
    qs('quranNoResults').hidden = shown > 0;
}

// ==================== READER ====================

let readerSurah = 0;
let readerToken = 0;

function surahHeadHtml(n) {
    const [ar, name, meaning, count, type] = surahInfo(n);
    const sub = [
        t('quran.surahN', { n: formatNumber(n) }),
        t('quran.ayahs', { n: formatNumber(count) }),
        t(type === 'M' ? 'quran.meccan' : 'quran.medinan'),
    ].join(' · ');
    return `
        <p class="quran-head-ar quran-script" lang="ar" dir="rtl">سُورَةُ ${escapeHtml(ar)}</p>
        <h1 class="quran-head-name">${escapeHtml(name)}</h1>
        ${APP_LANG === 'en' && meaning !== name ? `<p class="quran-head-meaning">${escapeHtml(meaning)}</p>` : ''}
        <p class="quran-head-sub">${escapeHtml(sub)}</p>`;
}

function applyReaderSettings() {
    const reader = qs('quranReader');
    for (let i = 0; i < TEXT_SIZES; i++) reader.classList.toggle('quran-size-' + i, qState.size === i);
    reader.querySelectorAll('.quran-chip').forEach(chip => {
        chip.setAttribute('aria-pressed', String(qState.show[chip.dataset.show]));
    });
    qs('quranSmaller').disabled = qState.size === 0;
    qs('quranBigger').disabled = qState.size === TEXT_SIZES - 1;
    const credit = [];
    if (qState.show.tl) credit.push(t('quran.translationBy', { name: TRANSLATION.name }));
    credit.push(t('quran.source'));
    qs('quranCredit').textContent = credit.join(' · ');
}

async function renderReader(surah, scrollTo) {
    const token = ++readerToken;
    readerSurah = surah;
    qs('quranSurahHead').innerHTML = surahHeadHtml(surah);
    applyReaderSettings();
    renderReaderFoot();

    const box = qs('quranAyahs');
    box.innerHTML = `<p class="quran-muted quran-loading">${escapeHtml(t('common.loading'))}</p>`;

    let text;
    try {
        text = await loadSurahText(surah);
    } catch (e) {
        if (token !== readerToken) return;
        box.innerHTML = `<div class="quran-card quran-error">
            <p>${escapeHtml(t('quran.loadFailed'))}</p>
            <button type="button" class="quran-btn quran-btn-primary" id="quranRetry"><span class="material-icons" aria-hidden="true">refresh</span><span>${escapeHtml(t('common.retry'))}</span></button>
        </div>`;
        qs('quranRetry').addEventListener('click', () => renderReader(surah, scrollTo));
        return;
    }
    if (token !== readerToken) return;

    let html = '';
    if (surah !== 1 && surah !== 9) html += '<p class="quran-basmala quran-script" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>';
    for (let a = 1; a <= ayahCount(surah); a++) {
        html += `<article class="quran-ayah" id="ayah-${a}" data-ayah="${a}">
            <div class="quran-ayah-head">
                <span class="quran-ayah-num">${formatNumber(surah)}:${formatNumber(a)}</span>
                <span class="quran-ayah-here">${escapeHtml(t('quran.continueHere'))}</span>
                <button type="button" class="quran-ayah-mark" data-ayah="${a}"><span class="material-icons" aria-hidden="true"></span></button>
            </div>
            ${ayahBodyHtml(surah, a, text)}
        </article>`;
    }
    box.innerHTML = html;
    refreshReaderMarks();

    if (scrollTo && scrollTo > 1) {
        const el = document.getElementById('ayah-' + scrollTo);
        if (el) el.scrollIntoView({ block: 'start' });
    }
}

/** Tick state of every ayah, from the reading place. */
function refreshReaderMarks() {
    if (!readerSurah) return;
    const readIdx = globalIndex(qState.read);
    const next = nextPos();
    qs('quranAyahs').querySelectorAll('.quran-ayah').forEach(el => {
        const a = Number(el.dataset.ayah);
        const isRead = SURAH_OFFSET[readerSurah - 1] + a <= readIdx;
        const isNext = qState.read !== null && next[0] === readerSurah && next[1] === a;
        el.classList.toggle('is-read', isRead);
        el.classList.toggle('is-next', isNext);
        const btn = el.querySelector('.quran-ayah-mark');
        btn.setAttribute('aria-pressed', String(isRead));
        btn.setAttribute('aria-label', t(isRead ? 'quran.unmark' : 'quran.markUpTo', { ayah: formatNumber(a) }));
        btn.querySelector('.material-icons').textContent = isRead ? 'check_circle' : 'radio_button_unchecked';
    });
}

function renderReaderFoot() {
    const surah = readerSurah;
    const foot = qs('quranFoot');
    const lastIdx = SURAH_OFFSET[surah - 1] + ayahCount(surah);
    const finished = globalIndex(qState.read) >= lastIdx;

    foot.innerHTML = `
        ${finished
            ? `<p class="quran-surah-done"><span class="material-icons" aria-hidden="true">check_circle</span>${escapeHtml(t('quran.surahDone', { surah: surahName(surah) }))}</p>`
            : `<button type="button" class="quran-btn quran-btn-primary quran-btn-wide" id="quranMarkSurah"><span class="material-icons" aria-hidden="true">done_all</span><span>${escapeHtml(t('quran.markSurah', { surah: surahName(surah) }))}</span></button>`}
        <nav class="quran-pager" aria-label="${escapeHtml(t('quran.surahs'))}">
            ${surah > 1 ? `<a class="quran-btn" href="#${surah - 1}" rel="prev"><span class="material-icons quran-flip" aria-hidden="true">chevron_left</span><span>${escapeHtml(surahName(surah - 1))}</span></a>` : '<span></span>'}
            ${surah < 114 ? `<a class="quran-btn" href="#${surah + 1}" rel="next"><span>${escapeHtml(surahName(surah + 1))}</span><span class="material-icons quran-flip" aria-hidden="true">chevron_right</span></a>` : '<span></span>'}
        </nav>`;
    const mark = qs('quranMarkSurah');
    if (mark) mark.addEventListener('click', () => setReadingPlace([surah, ayahCount(surah)]));
}

qs('quranAyahs').addEventListener('click', (e) => {
    const btn = e.target.closest('.quran-ayah-mark');
    if (!btn) return;
    const pos = [readerSurah, Number(btn.dataset.ayah)];
    if (btn.getAttribute('aria-pressed') === 'true') {
        setReadingPlace(posFromIndex(globalIndex(pos) - 1));   // untick: read up to the ayah before
    } else {
        setReadingPlace(pos);
    }
    if (navigator.vibrate) { try { navigator.vibrate(10); } catch (err) {} }
});

document.querySelectorAll('.quran-chip').forEach(chip => {
    chip.addEventListener('click', () => {
        const key = chip.dataset.show;
        const on = !qState.show[key];
        const others = Object.keys(qState.show).filter(k => k !== key && qState.show[k]);
        if (!on && others.length === 0) return;   // keep at least one on
        qState.show[key] = on;
        saveQuranState();
        const keep = firstVisibleAyah();
        renderReader(readerSurah, keep);
    });
});

qs('quranSmaller').addEventListener('click', () => changeSize(-1));
qs('quranBigger').addEventListener('click', () => changeSize(1));

function changeSize(delta) {
    const size = Math.min(TEXT_SIZES - 1, Math.max(0, qState.size + delta));
    if (size === qState.size) return;
    const keep = firstVisibleAyah();
    qState.size = size;
    saveQuranState();
    applyReaderSettings();
    const el = keep && document.getElementById('ayah-' + keep);
    if (el && keep > 1) el.scrollIntoView({ block: 'start' });
}

/** The ayah at the top of the screen, to keep the place when the layout changes. */
function firstVisibleAyah() {
    for (const el of qs('quranAyahs').querySelectorAll('.quran-ayah')) {
        if (el.getBoundingClientRect().bottom > 80) return Number(el.dataset.ayah);
    }
    return 0;
}

// ==================== ROUTING ====================

function refreshProgress() {
    if (!qs('quranHome').hidden) {
        renderContinue();
        renderSurahList();
    }
    if (!qs('quranReader').hidden) {
        refreshReaderMarks();
        renderReaderFoot();
    }
}

let listScroll = 0;
let openedFromList = false;

function parseRoute() {
    const m = /^#(\d{1,3})(?::(\d{1,3}))?$/.exec(location.hash);
    if (!m) return null;
    const surah = Number(m[1]);
    if (surah < 1 || surah > 114) return null;
    const ayah = m[2] ? Math.min(Math.max(Number(m[2]), 1), ayahCount(surah)) : 0;
    return { surah, ayah };
}

let shownHash = null;

function showRoute() {
    shownHash = location.hash;
    const route = parseRoute();
    qs('quranHome').hidden = Boolean(route);
    qs('quranReader').hidden = !route;

    if (route) {
        document.title = `${surahName(route.surah)} - Nimazi`;
        window.scrollTo(0, 0);
        renderReader(route.surah, route.ayah);
    } else {
        readerSurah = 0;
        readerToken++;
        document.title = t('title.quran');
        qState = loadQuranState();
        renderContinue();
        renderSurahList();
        qs('quranCredit').textContent = t('quran.source');
        window.scrollTo(0, listScroll);
        openedFromList = false;
    }
}

qs('quranHome').addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#"]')) {
        listScroll = window.scrollY;
        openedFromList = true;
    }
});

// In-page back button: the installed iOS app has no browser back button.
qs('quranBack').addEventListener('click', (e) => {
    e.preventDefault();
    if (openedFromList) {
        history.back();
    } else {
        history.pushState(null, '', location.pathname);
        showRoute();
    }
});

qs('quranSearch').addEventListener('input', filterSurahs);

// Previous / next surah replace the page in history, so Back returns to the list.
qs('quranFoot').addEventListener('click', (e) => {
    const link = e.target.closest('.quran-pager a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    location.replace(link.getAttribute('href'));
});

// Both fire for a hash change; render once.
const onNavigate = () => { if (location.hash !== shownHash) showRoute(); };
window.addEventListener('hashchange', onNavigate);
window.addEventListener('popstate', onNavigate);
showRoute();
