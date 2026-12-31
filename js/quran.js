// ============================================================
//  quran.js — The Quran tab (quran.html). Shared code: quran-core.js.
//
//  quran.html          surah list, with "Continue reading" on top
//  quran.html#2        Al-Baqara
//  quran.html#2:255    Al-Baqara, scrolled to ayah 255
//
//  Each ayah can show the Arabic, an English transliteration and a
//  translation in the app language; any mix can be turned on.
//  Ticking an ayah marks everything up to it as read; unticking moves
//  the place back.
// ============================================================

const qs = (id) => document.getElementById(id);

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
        ].filter(Boolean).map(escapeHtml);
        if (reading) sub.unshift(`<span class="quran-surah-reading">${escapeHtml(t('quran.reading'))}</span>`);
        // Recitation downloaded for the chosen reciter (quran-audio.js)
        const offline = typeof isSurahDownloaded === 'function' && isSurahDownloaded(n)
            ? `<span class="material-icons quran-surah-offline" role="img" aria-label="${escapeHtml(t('quran.downloaded'))}">download_done</span>` : '';

        // Status sits in the number badge: a tick once read, a ring showing how far in while reading
        let badge = `<span class="quran-surah-num">${formatNumber(n)}</span>`;
        if (done) {
            badge = `<span class="quran-surah-num is-done" role="img" aria-label="${escapeHtml(formatNumber(n) + ' · ' + t('quran.read'))}"><span class="material-icons" aria-hidden="true">check</span></span>`;
        } else if (reading) {
            const pct = Math.round(((readIdx - SURAH_OFFSET[i]) / count) * 100);
            badge = `<span class="quran-surah-num is-reading" style="--p:${Math.max(pct, 3)}">${formatNumber(n)}</span>`;
        }
        return `<li data-search="${escapeHtml(n + ' ' + normalizeLatin(name) + ' ' + normalizeLatin(meaning) + ' ' + normalizeArabic(ar))}">
            <a class="quran-surah" href="#${n}">
                ${badge}
                <span class="quran-surah-text">
                    <span class="quran-surah-name">${escapeHtml(name)}</span>
                    <span class="quran-surah-sub">${offline}${sub.join(' · ')}</span>
                </span>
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
    if (typeof renderListenControls === 'function') renderListenControls();   // quran-audio.js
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
    if (hasBasmala(surah)) html += BASMALA_HTML;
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
    renderReadingPlan();
    if (!qs('quranHome').hidden) {
        renderContinueCard(qs('quranContinue'));
        renderSurahList();
    }
    if (!qs('quranReader').hidden) {
        refreshReaderMarks();
        renderReaderFoot();
    }
}

quranOnChange = refreshProgress;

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
        renderContinueCard(qs('quranContinue'));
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
