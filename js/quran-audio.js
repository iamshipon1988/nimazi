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
//  Offline: a surah can be downloaded. The file goes into Cache Storage
//  ("quran-audio-v1", kept across app updates) and plays from a blob: URL,
//  which seeks without needing the service worker to handle byte ranges.
//  With no connection, the end of a surah moves on to the next downloaded one.
//
//  Audio: download.quranicaudio.com (sends CORS headers, which downloading
//  needs; the alquran.cloud CDN does not). Needs quran-core.js and quran.js.
// ============================================================

const AUDIO_KEY = 'nimazi_quran_audio';
const AUDIO_BASE = 'https://download.quranicaudio.com/quran/';
const AUDIO_CACHE = 'quran-audio-v1';   // not "nimazi-…": survives app updates (sw.js clears those)
const SKIP_SECONDS = 10;
// id = folder on download.quranicaudio.com; old = id from the first version (cdn.islamic.network)
const RECITERS = [
    { id: 'mishaari_raashid_al_3afaasee',     old: 'ar.alafasy',                          en: 'Mishary Alafasy',               ar: 'مشاري راشد العفاسي' },
    { id: 'abdul_basit_murattal',             old: 'ar.abdulbasitmurattal',               en: 'Abdul Basit (Murattal)',        ar: 'عبد الباسط عبد الصمد (مرتل)' },
    { id: 'abdulbaset_mujawwad',              old: 'ar.abdulbasitmujawwad',               en: 'Abdul Basit (Mujawwad)',        ar: 'عبد الباسط عبد الصمد (مجوّد)' },
    { id: 'minshawi_mujawwad',                old: 'ar.muhammadsiddiqalminshawimujawwad', en: 'Al-Minshawi (Mujawwad)',        ar: 'محمد صديق المنشاوي (مجوّد)' },
    { id: 'mahmood_khaleel_al-husaree_iza3a', old: '',                                    en: 'Mahmoud Khalil Al-Husary',      ar: 'محمود خليل الحصري' },
    { id: 'sa3ood_al-shuraym',                old: 'ar.saudalshuraim',                    en: 'Saud Al-Shuraim',               ar: 'سعود الشريم' },
    { id: 'yasser_ad-dussary',                old: 'ar.yasseraldossari',                  en: 'Yasser Al-Dosari',              ar: 'ياسر الدوسري' },
    { id: 'huthayfi',                         old: 'ar.aliabdurrahmanalhuthaify',         en: 'Ali Al-Hudhaifi',               ar: 'علي الحذيفي' },
    { id: 'nasser_bin_ali_alqatami',          old: 'ar.nasseralqatami',                   en: 'Nasser Al-Qatami',              ar: 'ناصر القطامي' },
    { id: 'mishaari_w_ibrahim_walk_si',       old: 'en.misharyrashidalafasyenglishtranslationsaheehibrahimwalk', en: 'Alafasy + English translation', ar: 'العفاسي مع الترجمة الإنجليزية' },
];

const reciterById = (id) => RECITERS.find(r => r.id === id || (r.old && r.old === id)) || RECITERS[0];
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
let loadedKey = '';     // file URL of what is loaded (the src may be a blob: copy of it)
let blobUrl = '';
let cueToken = 0;
let pendingSeek = 0;
let seeking = false;    // finger on the slider: don't move it under them
let lastSaved = 0;

const qaEl = (id) => document.getElementById(id);
const player = qaEl('quranPlayer');

function srcFor(surah, reciter) {
    return `${AUDIO_BASE}${reciter}/${String(surah).padStart(3, '0')}.mp3`;
}

function formatClockTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const two = (n) => formatNumber(n, { minimumIntegerDigits: 2, useGrouping: false });
    return h ? `${formatNumber(h)}:${two(m)}:${two(s)}` : `${formatNumber(m)}:${two(s)}`;
}

function formatBytes(bytes) {
    const mb = bytes / 1048576;
    try {
        if (mb >= 1024) return formatNumber(mb / 1024, { style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1 });
        return formatNumber(mb, { style: 'unit', unit: 'megabyte', maximumFractionDigits: mb < 10 ? 1 : 0 });
    } catch (e) {
        return `${formatNumber(Math.round(mb))} MB`;
    }
}

// ==================== PLAYBACK ====================

/** The downloaded copy as a blob: URL, or '' if it isn't downloaded. */
async function localCopy(url) {
    if (!dlSizes.has(url)) return '';
    try {
        const cache = await caches.open(AUDIO_CACHE);
        const res = await cache.match(url);
        if (!res) { dlSizes.delete(url); return ''; }
        return URL.createObjectURL(await res.blob());
    } catch (e) {
        return '';
    }
}

/** Load a surah (keeping the saved position) without playing. Uses the download if there is one. */
async function cueSurah(surah, { time = 0 } = {}) {
    const key = srcFor(surah, aState.reciter);
    aState.surah = surah;
    aState.time = time;
    saveAudioState();
    updateMediaSession();
    renderPlayer();

    if (loadedKey === key) {
        if (time !== audio.currentTime) {
            try { audio.currentTime = time; } catch (e) { pendingSeek = time; }
        }
        return;
    }
    const token = ++cueToken;
    loadedKey = key;
    pendingSeek = time;
    const local = await localCopy(key);
    if (token !== cueToken) { if (local) URL.revokeObjectURL(local); return; }
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = local;
    audio.src = local || key;
    audio.preload = 'metadata';
}

async function playSurah(surah, opts) {
    if (surah !== aState.surah || loadedKey !== srcFor(surah, aState.reciter)) await cueSurah(surah, opts);
    try {
        await audio.play();
    } catch (e) {
        if (e && e.name === 'AbortError') return;   // replaced by another play()
        audioError();
    }
}

function audioError() {
    player.classList.remove('is-loading');
    const offline = typeof navigator.onLine === 'boolean' && !navigator.onLine && !blobUrl;
    showQuranToast(t(offline ? 'quran.notDownloaded' : 'quran.audioFailed'));
    renderPlayer();
}

function togglePlay() {
    if (!aState.surah) return;
    if (audio.paused) playSurah(aState.surah, { time: aState.time });
    else audio.pause();
}

async function skipSurah(delta) {
    const next = aState.surah + delta;
    if (next < 1 || next > 114) return;
    const wasPlaying = !audio.paused;
    await cueSurah(next);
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
    updatePositionState({ force: true });
}

function closePlayer() {
    cueToken++;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; }
    loadedKey = '';
    aState.surah = 0;
    aState.time = 0;
    saveAudioState();
    media.clear();
    mediaStarted = false;
    renderPlayer();
}

async function setReciter(id) {
    const r = reciterById(id);
    if (r.id === aState.reciter) return;
    aState.reciter = r.id;
    saveAudioState();
    renderListenControls();
    refreshDownloadViews();
    if (aState.surah) {
        // Same surah, new voice: start it again from the beginning
        const wasPlaying = !audio.paused;
        await cueSurah(aState.surah);
        if (wasPlaying) playSurah(aState.surah);
    }
}

/** After `from`, the next surah to play: any when online, only downloaded ones when offline. */
function nextPlayable(from) {
    const offline = typeof navigator.onLine === 'boolean' && !navigator.onLine;
    for (let n = from + 1; n <= 114; n++) {
        if (!offline || dlSizes.has(srcFor(n, aState.reciter))) return n;
    }
    return 0;
}

audio.addEventListener('loadedmetadata', () => {
    if (pendingSeek > 0 && pendingSeek < audio.duration) {
        try { audio.currentTime = pendingSeek; } catch (e) {}
    }
    pendingSeek = 0;
    renderProgress();
    updatePositionState({ force: true });
});

audio.addEventListener('timeupdate', () => {
    if (!aState.surah) return;
    aState.time = audio.currentTime;
    const now = Date.now();
    if (now - lastSaved > 3000) { lastSaved = now; saveAudioState(); }
    renderProgress();
});

let mediaStarted = false;   // only show system media controls once something has played on this visit
audio.addEventListener('play', () => { mediaStarted = true; renderPlayer(); updatePositionState({ force: true }); });
audio.addEventListener('pause', () => { saveAudioState(); renderPlayer(); });
audio.addEventListener('waiting', () => player.classList.add('is-loading'));
audio.addEventListener('playing', () => player.classList.remove('is-loading'));

// End of a surah: carry on with the next one
audio.addEventListener('ended', async () => {
    const next = nextPlayable(aState.surah);
    if (next) {
        await cueSurah(next);
        playSurah(next);
    } else {
        aState.time = 0;
        saveAudioState();
        renderPlayer();
    }
});

audio.addEventListener('error', () => {
    if (!audio.getAttribute('src')) return;   // closed on purpose
    audioError();
});

window.addEventListener('pagehide', saveAudioState);

// ==================== LOCK SCREEN / HEADPHONES ====================
//
// Browsers and the iOS app: the web Media Session API. The Android app:
// Android's WebView doesn't connect that to the system, so the
// @capgo/capacitor-media-session plugin does the same job natively and
// runs a media foreground service, which also keeps the audio going with
// the app in the background or the screen off.

const nativeMedia = IS_NATIVE_APP && window.Capacitor.getPlatform() === 'android' && window.Capacitor.Plugins
    ? window.Capacitor.Plugins.MediaSession : null;
const webMedia = !nativeMedia && 'mediaSession' in navigator ? navigator.mediaSession : null;
let nativeArtwork = null;      // the app icon as a data: URL (the plugin can't load https://localhost)
// Plugin calls: most return a Promise, but callback methods (setActionHandler) return an id; never throw
const quiet = (call) => { try { const r = call(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (e) {} };
let lastNativePosition = 0;

const media = {
    setMetadata(meta) {
        if (nativeMedia) {
            quiet(() => nativeMedia.setMetadata({ ...meta, artwork: nativeArtwork ? [{ src: nativeArtwork, sizes: '512x512', type: 'image/png' }] : [] }));
        } else if (webMedia) {
            try { webMedia.metadata = new MediaMetadata(meta); } catch (e) {}
        }
    },
    setState(state) {   // 'playing' | 'paused' | 'none'
        if (nativeMedia) quiet(() => nativeMedia.setPlaybackState({ playbackState: state }));
        else if (webMedia) { try { webMedia.playbackState = state; } catch (e) {} }
    },
    setPosition(pos, { force = false } = {}) {
        if (nativeMedia) {
            const now = Date.now();
            if (!force && now - lastNativePosition < 2000) return;   // the bridge is slower than timeupdate
            lastNativePosition = now;
            quiet(() => nativeMedia.setPositionState(pos));
        } else if (webMedia && webMedia.setPositionState) {
            try { webMedia.setPositionState(pos); } catch (e) {}
        }
    },
    clear() {
        if (nativeMedia) quiet(() => nativeMedia.setPlaybackState({ playbackState: 'none' }));   // stops the service
        else if (webMedia) { try { webMedia.metadata = null; webMedia.playbackState = 'none'; } catch (e) {} }
    },
    setHandler(action, fn) {
        if (nativeMedia) quiet(() => nativeMedia.setActionHandler({ action }, fn));
        else if (webMedia) { try { webMedia.setActionHandler(action, fn); } catch (e) { /* not supported here */ } }
    },
};

function updateMediaSession() {
    if (!aState.surah) return;
    media.setMetadata({
        title: surahName(aState.surah),
        artist: reciterName(reciterById(aState.reciter)),
        album: t('quran.title'),
        artwork: [
            { src: new URL('assets/favicon/web-app-manifest-192x192.png', location.href).href, sizes: '192x192', type: 'image/png' },
            { src: new URL('assets/favicon/web-app-manifest-512x512.png', location.href).href, sizes: '512x512', type: 'image/png' },
        ],
    });
}

{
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
    for (const [action, fn] of Object.entries(handlers)) media.setHandler(action, fn);
}

if (nativeMedia) {
    // Load the icon once for the notification / lock screen
    fetch('assets/favicon/web-app-manifest-512x512.png')
        .then(r => r.blob())
        .then(b => new Promise((resolve) => { const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.readAsDataURL(b); }))
        .then(url => { nativeArtwork = url; updateMediaSession(); })
        .catch(() => {});
}

function updatePositionState(opts) {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    media.setPosition({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(audio.currentTime, audio.duration),
    }, opts);
}

// ==================== DOWNLOADS ====================

const dlSizes = new Map();   // file URL → bytes, for every downloaded surah (all reciters)
const dlJobs = new Map();    // file URL → { surah, reciter, got, total, ctrl, active }
const sizeMemo = new Map();  // file URL → bytes (HEAD), shown before downloading
let wakeLock = null;

const canDownload = typeof caches !== 'undefined' && typeof fetch === 'function';

/** Read what is already downloaded. */
async function loadDownloads() {
    if (!canDownload) return;
    try {
        const cache = await caches.open(AUDIO_CACHE);
        for (const req of await cache.keys()) {
            const res = await cache.match(req);
            dlSizes.set(req.url, Number(res && res.headers.get('content-length')) || 0);
        }
    } catch (e) {}
}

function isSurahDownloaded(n) {
    return dlSizes.has(srcFor(n, aState.reciter));
}

async function fileSize(url) {
    if (sizeMemo.has(url)) return sizeMemo.get(url);
    try {
        const res = await fetch(url, { method: 'HEAD' });
        const n = Number(res.headers.get('content-length')) || 0;
        if (n) sizeMemo.set(url, n);
        return n;
    } catch (e) {
        return 0;
    }
}

function startDownload(surah) {
    const url = srcFor(surah, aState.reciter);
    if (dlSizes.has(url) || dlJobs.has(url)) return;
    dlJobs.set(url, { surah, reciter: aState.reciter, got: 0, total: sizeMemo.get(url) || 0, ctrl: null, active: false });
    // Ask the browser to keep these files when space runs low
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const size = sizeMemo.get(url);
    showQuranToast(t('quran.downloadStarted', { surah: surahName(surah), size: size ? formatBytes(size) : '…' }));
    refreshDownloadViews();
    runQueue();
}

function cancelDownload(url) {
    const job = dlJobs.get(url);
    if (!job) return;
    if (job.ctrl) job.ctrl.abort();
    dlJobs.delete(url);
    refreshDownloadViews();
    runQueue();
}

let queueRunning = false;
async function runQueue() {
    if (queueRunning) return;
    queueRunning = true;
    await keepScreenOn(true);
    try {
        let next;
        while ((next = [...dlJobs.entries()].find(([, j]) => !j.active))) {
            const [url, job] = next;
            job.active = true;
            job.ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            refreshDownloadViews();
            try {
                await downloadFile(url, job);
                if (!dlJobs.has(url)) continue;   // cancelled at the last moment
                dlJobs.delete(url);
                showQuranToast(t('quran.downloadDone', { surah: surahName(job.surah) }));
            } catch (e) {
                const cancelled = !dlJobs.has(url) || (e && e.name === 'AbortError');
                dlJobs.delete(url);
                try { (await caches.open(AUDIO_CACHE)).delete(url); } catch (err) {}
                dlSizes.delete(url);
                if (!cancelled) showQuranToast(t(e && e.name === 'QuotaExceededError' ? 'quran.noSpace' : 'quran.downloadFailed'));
            }
            refreshDownloadViews();
        }
    } finally {
        queueRunning = false;
        keepScreenOn(false);
    }
}

/** Stream the file into the cache while counting bytes for the progress display. */
async function downloadFile(url, job) {
    const res = await fetch(url, job.ctrl ? { signal: job.ctrl.signal } : undefined);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    job.total = Number(res.headers.get('content-length')) || job.total;
    const cache = await caches.open(AUDIO_CACHE);
    const headers = { 'Content-Type': 'audio/mpeg' };

    if (res.body && typeof res.body.tee === 'function') {
        const [toCache, toCount] = res.body.tee();
        if (job.total) headers['Content-Length'] = String(job.total);
        const put = cache.put(url, new Response(toCache, { headers }));
        const reader = toCount.getReader();
        let lastDraw = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            job.got += value.byteLength;
            const now = Date.now();
            if (now - lastDraw > 250) { lastDraw = now; renderListenControls(); }
        }
        await put;
        if (job.total && job.got !== job.total) throw new Error('Incomplete download');
        dlSizes.set(url, job.got);
    } else {
        // No streams: no progress, but it still downloads
        const blob = await res.blob();
        headers['Content-Length'] = String(blob.size);
        await cache.put(url, new Response(blob, { headers }));
        dlSizes.set(url, blob.size);
    }
}

async function removeDownload(url) {
    try { (await caches.open(AUDIO_CACHE)).delete(url); } catch (e) {}
    dlSizes.delete(url);
    showQuranToast(t('quran.removed'));
    refreshDownloadViews();
}

async function removeAllDownloads() {
    const total = [...dlSizes.values()].reduce((a, b) => a + b, 0);
    if (!window.confirm(t('quran.removeAllConfirm', { size: formatBytes(total) }))) return;
    try { await caches.delete(AUDIO_CACHE); } catch (e) {}
    dlSizes.clear();
    showQuranToast(t('quran.removed'));
    refreshDownloadViews();
}

/** Keep the screen on while downloading: a locked phone pauses the page. */
async function keepScreenOn(on) {
    try {
        if (on && !wakeLock && navigator.wakeLock) {
            wakeLock = await navigator.wakeLock.request('screen');
            wakeLock.addEventListener('release', () => { wakeLock = null; });
        } else if (!on && wakeLock) {
            await wakeLock.release();
            wakeLock = null;
        }
    } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && queueRunning) keepScreenOn(true);
});

/** Everything that shows download state: header button, surah list ticks, summary line. */
function refreshDownloadViews() {
    renderListenControls();
    renderDownloadsSummary();
    if (typeof renderSurahList === 'function' && !qaEl('quranHome').hidden) renderSurahList();
}

function renderDownloadsSummary() {
    const box = qaEl('quranDownloads');
    if (!box) return;
    const n = dlSizes.size;
    box.hidden = n === 0;
    if (!n) { box.innerHTML = ''; return; }
    const total = [...dlSizes.values()].reduce((a, b) => a + b, 0);
    box.innerHTML = `
        <span class="material-icons" aria-hidden="true">download_done</span>
        <span class="quran-downloads-text">${escapeHtml(t('quran.downloadsSummary', { n: formatNumber(n), size: formatBytes(total) }))}</span>
        <button type="button" class="quran-link-btn" data-action="remove-all">${escapeHtml(t('quran.removeAll'))}</button>`;
    box.querySelector('[data-action="remove-all"]').addEventListener('click', removeAllDownloads);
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
    if (mediaStarted) media.setState(playing ? 'playing' : 'paused');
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

// ==================== LISTEN + DOWNLOAD (surah header) ====================

function downloadButtonState(surah) {
    const url = srcFor(surah, aState.reciter);
    const job = dlJobs.get(url);
    if (dlSizes.has(url)) {
        return { icon: 'download_done', label: t('quran.downloaded'), aria: t('quran.removeDownload'), cls: 'is-done', pct: 0 };
    }
    if (job && job.active) {
        const p = job.total ? job.got / job.total : 0;
        return { icon: '', label: t('quran.downloading', { pct: formatNumber(p, { style: 'percent' }) }), aria: t('quran.cancelDownload'), cls: 'is-active', pct: p };
    }
    if (job) return { icon: 'schedule', label: t('quran.waiting'), aria: t('quran.cancelDownload'), cls: 'is-queued', pct: 0 };
    const size = sizeMemo.get(url);
    return { icon: 'download', label: size ? t('quran.downloadSize', { size: formatBytes(size) }) : t('quran.download'), aria: '', cls: '', pct: 0 };
}

function drawDownloadButton(btn, surah) {
    const s = downloadButtonState(surah);
    btn.className = `quran-btn quran-download ${s.cls}`;
    btn.style.setProperty('--dl', (s.pct * 100).toFixed(1) + '%');
    btn.querySelector('.material-icons').textContent = s.icon;
    btn.querySelector('.quran-download-label').textContent = s.label;
    if (s.aria) btn.setAttribute('aria-label', `${s.label}. ${s.aria}`); else btn.removeAttribute('aria-label');
}

/** Draws Listen, Download and the reciter picker for the open surah into #quranListen. */
function renderListenControls() {
    const box = qaEl('quranListen');
    if (!box || typeof readerSurah === 'undefined' || !readerSurah) return;
    const thisOne = aState.surah === readerSurah;
    const playing = thisOne && !audio.paused;
    const label = playing ? t('quran.pause') : (thisOne && aState.time > 1 ? t('quran.resume') : t('quran.listen'));

    if (!box.querySelector('[data-action="listen"]')) {
        box.innerHTML = `
            <button type="button" class="quran-btn quran-btn-primary" data-action="listen">
                <span class="material-icons" aria-hidden="true"></span><span class="quran-listen-label"></span>
            </button>
            ${canDownload ? `<button type="button" class="quran-btn quran-download" data-action="download">
                <span class="quran-download-ring" aria-hidden="true"></span>
                <span class="material-icons" aria-hidden="true"></span><span class="quran-download-label"></span>
            </button>` : ''}
            <label class="quran-reciter">
                <span class="material-icons" aria-hidden="true">record_voice_over</span>
                <span class="quran-sr">${escapeHtml(t('quran.reciter'))}</span>
                <select>${RECITERS.map(r => `<option value="${r.id}">${escapeHtml(reciterName(r))}</option>`).join('')}</select>
            </label>`;
        box.querySelector('[data-action="listen"]').addEventListener('click', () => {
            if (aState.surah === readerSurah) togglePlay();
            else playSurah(readerSurah);
        });
        const dl = box.querySelector('[data-action="download"]');
        if (dl) dl.addEventListener('click', () => {
            const url = srcFor(readerSurah, aState.reciter);
            if (dlSizes.has(url)) {
                if (window.confirm(t('quran.removeConfirm', { surah: surahName(readerSurah), size: formatBytes(dlSizes.get(url)) }))) removeDownload(url);
            } else if (dlJobs.has(url)) {
                cancelDownload(url);
            } else {
                startDownload(readerSurah);
            }
        });
        box.querySelector('select').addEventListener('change', (e) => setReciter(e.target.value));
    }

    // Update in place (keeps focus and an open picker steady)
    const btn = box.querySelector('[data-action="listen"]');
    btn.querySelector('.material-icons').textContent = playing ? 'pause' : 'play_arrow';
    btn.querySelector('.quran-listen-label').textContent = label;
    btn.setAttribute('aria-pressed', String(playing));
    box.querySelector('select').value = aState.reciter;

    const dl = box.querySelector('[data-action="download"]');
    if (dl) {
        drawDownloadButton(dl, readerSurah);
        const url = srcFor(readerSurah, aState.reciter);
        if (!sizeMemo.has(url) && !dlSizes.has(url)) {
            const surah = readerSurah;
            fileSize(url).then(n => { if (n && surah === readerSurah) drawDownloadButton(dl, surah); });
        }
    }
}

// Come back to where we were, paused (no autoplay: browsers need a tap)
(async () => {
    await loadDownloads();
    refreshDownloadViews();
    if (aState.surah) await cueSurah(aState.surah, { time: aState.time });
    renderPlayer();
})();
renderPlayer();
