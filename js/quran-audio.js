// ============================================================
//  quran-audio.js — Listen mode on the Quran tab.
//
//  Plays whole surahs (one file each, so it keeps going with the screen
//  locked) and carries on into the next surah. A player bar sits above the
//  bottom bar; the phone's lock screen / headphones / car get play, pause,
//  next and previous surah, and ±10 s through the Media Session API.
//
//  The surah, position and reciter are saved, so after leaving the Quran
//  tab (which stops the audio: each tab is its own page) the player comes
//  back paused at the same spot.
//
//  Audio: cdn.islamic.network (the alquran.cloud CDN), streamed, 128 kbps.
//  Needs quran-core.js.
// ============================================================

const AUDIO_KEY = 'nimazi_quran_audio';
const AUDIO_BASE = 'https://cdn.islamic.network/quran/audio-surah/128/';
const SKIP_SECONDS = 10;
const RECITERS = [
    { id: 'ar.alafasy',                         en: 'Mishary Alafasy',            ar: 'مشاري راشد العفاسي' },
    { id: 'ar.abdulbasitmurattal',              en: 'Abdul Basit (Murattal)',     ar: 'عبد الباسط عبد الصمد (مرتل)' },
    { id: 'ar.abdulbasitmujawwad',              en: 'Abdul Basit (Mujawwad)',     ar: 'عبد الباسط عبد الصمد (مجوّد)' },
    { id: 'ar.muhammadsiddiqalminshawimujawwad', en: 'Al-Minshawi (Mujawwad)',    ar: 'محمد صديق المنشاوي (مجوّد)' },
    { id: 'ar.saudalshuraim',                   en: 'Saud Al-Shuraim',            ar: 'سعود الشريم' },
    { id: 'ar.yasseraldossari',                 en: 'Yasser Al-Dosari',           ar: 'ياسر الدوسري' },
    { id: 'ar.muhammadayyub',                   en: 'Muhammad Ayyub',             ar: 'محمد أيوب' },
    { id: 'ar.aliabdurrahmanalhuthaify',        en: 'Ali Al-Hudhaifi',            ar: 'علي الحذيفي' },
    { id: 'ar.nasseralqatami',                  en: 'Nasser Al-Qatami',           ar: 'ناصر القطامي' },
    { id: 'en.misharyrashidalafasyenglishtranslationsaheehibrahimwalk', en: 'Alafasy + English translation', ar: 'العفاسي مع الترجمة الإنجليزية' },
];

const reciterById = (id) => RECITERS.find(r => r.id === id) || RECITERS[0];
const reciterName = (r) => (APP_LANG === 'ar' || APP_LANG === 'ur') ? r.ar : r.en;

function loadAudioState() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(AUDIO_KEY) || '{}') || {}; } catch (e) {}
    return {
        reciter: reciterById(s.reciter).id,
        surah: Number.isInteger(s.surah) && s.surah >= 1 && s.surah <= 114 ? s.surah : 0,   // 0 = player closed
        time: Number.isFinite(s.time) && s.time > 0 ? s.time : 0,
    };
}

let aState = loadAudioState();
function saveAudioState() {
    try { localStorage.setItem(AUDIO_KEY, JSON.stringify(aState)); } catch (e) {}
}

const audio = new Audio();
audio.preload = 'none';
let loadedSrc = '';
let pendingSeek = 0;
let seeking = false;   // finger on the slider: don't move it under them
let lastSaved = 0;

const qaEl = (id) => document.getElementById(id);
const player = qaEl('quranPlayer');

function srcFor(surah, reciter) {
    return `${AUDIO_BASE}${reciter}/${surah}.mp3`;
}

function formatClockTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const two = (n) => formatNumber(n, { minimumIntegerDigits: 2, useGrouping: false });
    return h ? `${formatNumber(h)}:${two(m)}:${two(s)}` : `${formatNumber(m)}:${two(s)}`;
}

// ==================== PLAYBACK ====================

/** Load a surah (keeping the saved position if it is the same one) without playing. */
function cueSurah(surah, { time = 0 } = {}) {
    const src = srcFor(surah, aState.reciter);
    aState.surah = surah;
    aState.time = time;
    saveAudioState();
    if (loadedSrc !== src) {
        loadedSrc = src;
        pendingSeek = time;
        audio.src = src;
        audio.preload = 'metadata';
    } else if (time !== audio.currentTime) {
        try { audio.currentTime = time; } catch (e) { pendingSeek = time; }
    }
    updateMediaSession();
    renderPlayer();
}

async function playSurah(surah, opts) {
    if (surah !== aState.surah || loadedSrc !== srcFor(surah, aState.reciter)) cueSurah(surah, opts);
    try {
        await audio.play();
    } catch (e) {
        if (e && e.name === 'AbortError') return;   // replaced by another play()
        showQuranToast(t('quran.audioFailed'));
    }
}

function togglePlay() {
    if (!aState.surah) return;
    if (audio.paused) playSurah(aState.surah, { time: aState.time });
    else audio.pause();
}

function skipSurah(delta) {
    const next = aState.surah + delta;
    if (next < 1 || next > 114) return;
    const wasPlaying = !audio.paused;
    cueSurah(next);
    if (wasPlaying) playSurah(next);
}

function seekBy(seconds) {
    if (!aState.surah) return;
    const d = Number.isFinite(audio.duration) ? audio.duration : Infinity;
    const to = Math.min(Math.max(0, (audio.currentTime || aState.time) + seconds), d);
    try { audio.currentTime = to; } catch (e) { pendingSeek = to; }
    aState.time = to;
    saveAudioState();
    renderProgress();
}

function closePlayer() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    loadedSrc = '';
    aState.surah = 0;
    aState.time = 0;
    saveAudioState();
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    renderPlayer();
}

function setReciter(id) {
    const r = reciterById(id);
    if (r.id === aState.reciter) return;
    aState.reciter = r.id;
    saveAudioState();
    if (aState.surah) {
        // Same surah, new voice: start it again from the beginning
        const wasPlaying = !audio.paused;
        loadedSrc = '';
        cueSurah(aState.surah);
        if (wasPlaying) playSurah(aState.surah);
    }
    renderListenControls();
}

audio.addEventListener('loadedmetadata', () => {
    if (pendingSeek > 0 && pendingSeek < audio.duration) {
        try { audio.currentTime = pendingSeek; } catch (e) {}
    }
    pendingSeek = 0;
    renderProgress();
});

audio.addEventListener('timeupdate', () => {
    if (!aState.surah) return;
    aState.time = audio.currentTime;
    const now = Date.now();
    if (now - lastSaved > 3000) { lastSaved = now; saveAudioState(); }
    renderProgress();
});

audio.addEventListener('play', () => { renderPlayer(); });
audio.addEventListener('pause', () => { saveAudioState(); renderPlayer(); });
audio.addEventListener('waiting', () => player.classList.add('is-loading'));
audio.addEventListener('playing', () => player.classList.remove('is-loading'));

// End of a surah: carry on with the next one
audio.addEventListener('ended', () => {
    if (aState.surah < 114) {
        cueSurah(aState.surah + 1);
        playSurah(aState.surah);
    } else {
        aState.time = 0;
        saveAudioState();
        renderPlayer();
    }
});

audio.addEventListener('error', () => {
    if (!audio.getAttribute('src')) return;   // closed on purpose
    player.classList.remove('is-loading');
    showQuranToast(t('quran.audioFailed'));
    renderPlayer();
});

window.addEventListener('pagehide', saveAudioState);

// ==================== LOCK SCREEN / HEADPHONES ====================

function updateMediaSession() {
    if (!('mediaSession' in navigator) || !aState.surah) return;
    try {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: surahName(aState.surah),
            artist: reciterName(reciterById(aState.reciter)),
            album: t('quran.title'),
            artwork: [
                { src: new URL('assets/favicon/web-app-manifest-192x192.png', location.href).href, sizes: '192x192', type: 'image/png' },
                { src: new URL('assets/favicon/web-app-manifest-512x512.png', location.href).href, sizes: '512x512', type: 'image/png' },
            ],
        });
    } catch (e) {}
}

if ('mediaSession' in navigator) {
    const handlers = {
        play: () => togglePlay(),
        pause: () => audio.pause(),
        previoustrack: () => skipSurah(-1),
        nexttrack: () => skipSurah(1),
        seekbackward: (d) => seekBy(-((d && d.seekOffset) || SKIP_SECONDS)),
        seekforward: (d) => seekBy((d && d.seekOffset) || SKIP_SECONDS),
        seekto: (d) => { if (d && Number.isFinite(d.seekTime)) seekBy(d.seekTime - (audio.currentTime || 0)); },
        stop: () => closePlayer(),
    };
    for (const [action, fn] of Object.entries(handlers)) {
        try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) { /* not supported here */ }
    }
}

function updatePositionState() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    try {
        navigator.mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate || 1,
            position: Math.min(audio.currentTime, audio.duration),
        });
    } catch (e) {}
}

// ==================== PLAYER BAR ====================

function renderPlayer() {
    const open = Boolean(aState.surah);
    player.hidden = !open;
    document.body.classList.toggle('has-quran-player', open);
    if (!open) { renderListenControls(); return; }

    const playing = !audio.paused;
    qaEl('qpPlay').querySelector('.material-icons').textContent = playing ? 'pause' : 'play_arrow';
    qaEl('qpPlay').setAttribute('aria-label', t(playing ? 'quran.pause' : 'quran.play'));
    qaEl('qpTitle').textContent = surahName(aState.surah);
    qaEl('qpInfo').setAttribute('href', `#${aState.surah}`);
    qaEl('qpNext').disabled = aState.surah >= 114;
    player.classList.toggle('is-playing', playing);
    if (audio.paused) player.classList.remove('is-loading');
    renderProgress();
    renderListenControls();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}

function renderProgress() {
    if (!aState.surah) return;
    const d = Number.isFinite(audio.duration) ? audio.duration : 0;
    const cur = audio.getAttribute('src') && (audio.currentTime || pendingSeek) ? (audio.currentTime || pendingSeek) : aState.time;
    const seek = qaEl('qpSeek');
    seek.max = String(d ? Math.floor(d) : 0);
    seek.disabled = !d;
    if (!seeking) seek.value = String(Math.floor(cur));
    const pct = d ? Math.min(100, (cur / d) * 100) : 0;
    seek.style.setProperty('--pct', pct.toFixed(2) + '%');
    qaEl('qpSub').textContent = reciterName(reciterById(aState.reciter));
    if (!seeking) qaEl('qpCur').textContent = formatClockTime(cur);
    qaEl('qpDur').textContent = d ? formatClockTime(d) : '-:--';
    seek.setAttribute('aria-valuetext', `${formatClockTime(cur)} / ${d ? formatClockTime(d) : '-:--'}`);
    updatePositionState();
}

qaEl('qpPlay').addEventListener('click', togglePlay);
qaEl('qpBack').addEventListener('click', () => seekBy(-SKIP_SECONDS));
qaEl('qpNext').addEventListener('click', () => skipSurah(1));
qaEl('qpClose').addEventListener('click', closePlayer);

const seekInput = qaEl('qpSeek');
seekInput.addEventListener('input', () => {
    seeking = true;
    const v = Number(seekInput.value);
    const d = Number(seekInput.max) || 1;
    seekInput.style.setProperty('--pct', ((v / d) * 100).toFixed(2) + '%');
    qaEl('qpCur').textContent = formatClockTime(v);
});
seekInput.addEventListener('change', () => {
    seeking = false;
    seekBy(Number(seekInput.value) - (audio.currentTime || 0));
});

// ==================== LISTEN BUTTON (surah header) ====================

/** Draws "Listen" + reciter picker for the open surah into #quranListen. */
function renderListenControls() {
    const box = qaEl('quranListen');
    if (!box || !readerSurah) return;
    const thisOne = aState.surah === readerSurah;
    const playing = thisOne && !audio.paused;
    const label = playing ? t('quran.pause') : (thisOne && aState.time > 1 ? t('quran.resume') : t('quran.listen'));

    const btn = box.querySelector('[data-action="listen"]');
    if (btn) {
        // Already drawn: just update (keeps the select open state stable)
        btn.querySelector('.material-icons').textContent = playing ? 'pause' : 'play_arrow';
        btn.querySelector('.quran-listen-label').textContent = label;
        btn.setAttribute('aria-pressed', String(playing));
        box.querySelector('select').value = aState.reciter;
        return;
    }

    box.innerHTML = `
        <button type="button" class="quran-btn quran-btn-primary" data-action="listen" aria-pressed="${playing}">
            <span class="material-icons" aria-hidden="true">${playing ? 'pause' : 'play_arrow'}</span><span class="quran-listen-label">${escapeHtml(label)}</span>
        </button>
        <label class="quran-reciter">
            <span class="material-icons" aria-hidden="true">record_voice_over</span>
            <span class="quran-sr">${escapeHtml(t('quran.reciter'))}</span>
            <select>${RECITERS.map(r => `<option value="${r.id}"${r.id === aState.reciter ? ' selected' : ''}>${escapeHtml(reciterName(r))}</option>`).join('')}</select>
        </label>`;
    box.querySelector('[data-action="listen"]').addEventListener('click', () => {
        if (aState.surah === readerSurah) togglePlay();
        else playSurah(readerSurah);
    });
    box.querySelector('select').addEventListener('change', (e) => setReciter(e.target.value));
}

// Come back to where we were, paused (no autoplay: browsers need a tap)
if (aState.surah) cueSurah(aState.surah, { time: aState.time });
renderPlayer();
