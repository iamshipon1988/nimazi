// ============================================================
//  tasbih.js — Dhikr counter.
//
//  "After Prayer" runs the Sunnah sequence taught in the Guide
//  (Sahih Muslim): SubhanAllah ×33, Alhamdulillah ×33, Allahu Akbar ×33,
//  then "La ilaha illallahu wahdahu…" once to complete 100.
//  Single phrases count to 33 / 99 / 100 or without a limit.
//  Progress is saved on the device so the count survives leaving the page.
// ============================================================

const DHIKR = {
    subhanallah:   'سُبْحَانَ اللَّهِ',
    alhamdulillah: 'الْحَمْدُ لِلَّهِ',
    allahuakbar:   'اللَّهُ أَكْبَرُ',
    tahlil:        'لَا إِلَٰهَ إِلَّا اللَّهُ',
    istighfar:     'أَسْتَغْفِرُ اللَّهَ',
    salawat:       'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ',
    tahlilFull:    'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
};

const AFTER_PRAYER = [
    { key: 'subhanallah', target: 33 },
    { key: 'alhamdulillah', target: 33 },
    { key: 'allahuakbar', target: 33 },
    { key: 'tahlilFull', target: 1 },
];

const MODES = ['after', 'subhanallah', 'alhamdulillah', 'allahuakbar', 'tahlil', 'istighfar', 'salawat'];
const TARGETS = [33, 99, 100, 0];   // 0 = no limit
const STORE_KEY = 'nimazi_tasbih';
const RING_LENGTH = 2 * Math.PI * 54;

const $ = (id) => document.getElementById(id);

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadState() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) {}
    const state = {
        mode: MODES.includes(s.mode) ? s.mode : 'after',
        target: TARGETS.includes(s.target) ? s.target : 33,
        step: Number.isInteger(s.step) ? s.step : 0,
        count: Number.isInteger(s.count) ? s.count : 0,
        done: s.done === true,
        history: Array.isArray(s.history) ? s.history.slice(-200) : [],   // for Undo
        today: s.today && s.today.date === todayKey() ? s.today : { date: todayKey(), n: 0 },
    };
    if (state.mode === 'after' && state.step >= AFTER_PRAYER.length) state.step = 0;
    return state;
}

let state = loadState();

function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
}

function current() {
    if (state.mode === 'after') return AFTER_PRAYER[state.step];
    return { key: state.mode, target: state.target };
}

function vibrate(pattern) {
    // Store app: real haptics (iPhones have no navigator.vibrate)
    if (typeof nativeHaptic === 'function' && nativeHaptic(Array.isArray(pattern) ? 'success' : 'light')) return;
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
}

// ==================== ACTIONS ====================

function count() {
    if (state.done) { restart(); return; }
    const cur = current();
    state.history.push({ step: state.step, count: state.count });
    state.history = state.history.slice(-200);
    state.count += 1;
    if (state.today.date !== todayKey()) state.today = { date: todayKey(), n: 0 };
    state.today.n += 1;

    if (cur.target && state.count >= cur.target) {
        if (state.mode === 'after' && state.step < AFTER_PRAYER.length - 1) {
            vibrate([60, 40, 60]);
            flash(t('tasbih.setDone', { name: t('tasbih.name.' + cur.key) }));
            state.step += 1;
            state.count = 0;
        } else {
            vibrate([80, 50, 80, 50, 120]);
            state.done = true;
        }
    } else {
        vibrate(12);
    }
    saveState();
    render(true);
}

function undo() {
    const prev = state.history.pop();
    if (!prev) return;
    state.step = prev.step;
    state.count = prev.count;
    state.done = false;
    if (state.today.n > 0) state.today.n -= 1;
    saveState();
    render();
}

function restart() {
    state.step = 0;
    state.count = 0;
    state.done = false;
    state.history = [];
    saveState();
    render();
}

function setMode(mode) {
    if (mode === state.mode) return;
    state.mode = mode;
    restart();
    renderChips();
}

function setTarget(target) {
    if (target === state.target) return;
    state.target = target;
    restart();
    renderChips();
}

// ==================== RENDER ====================

let flashTimer = null;
function flash(text) {
    const el = $('tasbihStep');
    el.textContent = text;
    el.classList.add('is-flash');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { el.classList.remove('is-flash'); render(); }, 1400);
}

function chip(label, selected, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tasbih-chip' + (selected ? ' is-selected' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(selected));
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
}

function renderChips() {
    const modes = $('tasbihModes');
    modes.replaceChildren(...MODES.map(m => chip(m === 'after' ? t('tasbih.after') : t('tasbih.name.' + m), m === state.mode, () => setMode(m))));
    const targets = $('tasbihTargets');
    targets.hidden = state.mode === 'after';
    targets.replaceChildren(...TARGETS.map(n => chip(n ? formatNumber(n) : t('tasbih.noLimit'), n === state.target, () => setTarget(n))));
}

function render(bump = false) {
    const cur = current();
    const counter = $('tasbihCounter');

    $('tasbihArabic').textContent = DHIKR[cur.key];
    $('tasbihTranslit').textContent = APP_LANG === 'ar' ? '' : t('tasbih.name.' + cur.key);
    const meaning = t('tasbih.m.' + cur.key);
    $('tasbihMeaning').textContent = meaning;
    $('tasbihMeaning').hidden = !meaning;

    if (!$('tasbihStep').classList.contains('is-flash')) {
        $('tasbihStep').textContent = state.done ? t('tasbih.complete')
            : state.mode === 'after' ? t('tasbih.step', { i: formatNumber(state.step + 1), n: formatNumber(AFTER_PRAYER.length) }) : '';
    }

    $('tasbihCount').textContent = formatNumber(state.count);
    $('tasbihOf').textContent = state.done ? t('tasbih.again') : cur.target ? t('tasbih.of', { n: formatNumber(cur.target) }) : '';
    counter.setAttribute('aria-label', t('tasbih.countLabel', { n: formatNumber(state.count) }));
    counter.classList.toggle('is-done', state.done);

    const progress = state.done ? 1 : cur.target ? Math.min(state.count / cur.target, 1) : (state.count % 33) / 33;
    $('tasbihRing').style.strokeDashoffset = String(RING_LENGTH * (1 - progress));

    $('tasbihUndo').disabled = state.history.length === 0;
    $('tasbihToday').textContent = t('tasbih.today', { n: formatNumber(state.today.n) });

    if (bump) {
        counter.classList.remove('is-bump');
        void counter.offsetWidth;   // restart the animation
        counter.classList.add('is-bump');
    }
}

// ==================== INIT ====================

$('tasbihRing').style.strokeDasharray = String(RING_LENGTH);
$('tasbihCounter').addEventListener('click', count);
$('tasbihUndo').addEventListener('click', undo);
$('tasbihReset').addEventListener('click', restart);

// Keyboard: Space / Enter anywhere counts (desktop)
document.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button, a, input, select, textarea')) {
        e.preventDefault();
        count();
    }
});

renderChips();
render();
