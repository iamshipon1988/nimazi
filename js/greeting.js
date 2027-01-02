// ============================================================
//  greeting.js — Full-screen animated greeting on special days:
//  Jumu'ah, the first day of Ramadan, the odd nights of the last
//  ten (Laylatul Qadr) and both Eids. Shown once per occasion.
//
//  Preview any of them: index.html?greeting=jumuah
//  (or ramadan, qadr, eidFitr, eidAdha)
// ============================================================

const GREETINGS = {
    jumuah:  { arabic: 'جُمُعَة مُبَارَكَة', href: 'mosques.html', action: 'mosque.find' },
    ramadan: { arabic: 'رَمَضَان مُبَارَك', href: 'calendar.html', action: 'calendar.title' },
    qadr:    { arabic: 'لَيْلَةُ الْقَدْر', href: 'calendar.html#nights', action: 'season.nights' },
    eidFitr: { arabic: 'عِيد مُبَارَك', href: 'mosques.html', action: 'mosque.find' },
    eidAdha: { arabic: 'عِيد مُبَارَك', href: 'mosques.html', action: 'mosque.find' },
};
const GREETED_KEY = 'nimazi_greeted';
const GREETING_MS = 10000;   // closes by itself, so a tablet used as a clock isn't left covered

/**
 * The occasion at this moment, or null. `month` and `day` are today's Hijri date
 * in the selected city; `weekday` is 0-6 from Sunday; times are in milliseconds.
 * An Islamic night comes before its day: night 27 starts at Maghrib on the 26th.
 */
function greetingFor({ month, day, weekday, now, fajr, maghrib }) {
    if (month === 10 && day === 1) return { kind: 'eidFitr' };
    if (month === 12 && day === 10) return { kind: 'eidAdha' };
    if (month === 9) {
        if (day === 1) return { kind: 'ramadan' };
        const night = now >= maghrib ? day + 1 : now < fajr ? day : 0;
        if (night >= 21 && night <= 29 && night % 2) return { kind: 'qadr', night };
    }
    if (weekday === 5 && now >= fajr && now < maghrib) return { kind: 'jumuah' };
    return null;
}

/**
 * When the Prayer screen's last row links to the Zakat calculator: the last ten days of
 * Ramadan, and from 1 Dhul Hijjah until a month after Eid al-Adha (back to normal on 10 Muharram).
 */
function isZakatSeason({ month, day }) {
    return (month === 9 && day >= 21) || month === 12 || (month === 1 && day < 10);
}

/** Called by app.js once a minute while the Prayer screen is open. */
function showGreetingIfDue() {
    if (document.hidden || document.querySelector('.greeting, [class*="modal"].show')) return;
    const entry = getCachedPrayerTimes(todayDate);
    if (!entry || !entry.timings) return;
    const at = (name) => parseTimeString(String(entry.timings[name]).split(' ')[0], todayDate)?.getTime();
    const fajr = at('Fajr'), maghrib = at('Maghrib');
    if (!Number.isFinite(fajr) || !Number.isFinite(maghrib)) return;

    const due = greetingFor({
        month: Number(entry.hijriMonthNumber), day: Number(entry.hijriDay),
        weekday: todayDate.getDay(), now: Date.now(), fajr, maghrib,
    });
    if (!due) return;
    // One Qadr night spans two dates, so it is identified by its number
    const id = due.kind + ':' + (due.night ? `${entry.hijriYear}-${due.night}` : formatDateKey(todayDate));
    try {
        if (localStorage.getItem(GREETED_KEY) === id) return;
        localStorage.setItem(GREETED_KEY, id);
    } catch (e) { return; }   // can't remember it was shown, so don't show it every minute
    showGreeting(due.kind);
}

// ==================== SCENE ====================

// Star polygon {points/step}, as one closed path around 0,0
function starPath(points, step, radius) {
    let d = '';
    for (let i = 0; i <= points; i++) {
        const a = (i * step * 2 * Math.PI) / points - Math.PI / 2;
        d += `${i ? 'L' : 'M'}${(Math.cos(a) * radius).toFixed(1)} ${(Math.sin(a) * radius).toFixed(1)}`;
    }
    return d + 'Z';
}

function greetingRosette() {
    const lines = [[16, 7, 190], [16, 5, 190], [8, 3, 128], [8, 3, 78]];
    return `<svg class="greeting-rosette" viewBox="-200 -200 400 400" aria-hidden="true">
        <circle r="194" pathLength="1"/>
        ${lines.map(([p, s, r], i) => {
            // {8/3}, {16/7} and {16/5} are single unbroken lines, so each draws in one stroke
            return `<path d="${starPath(p, s, r)}" pathLength="1" style="animation-delay:${0.15 + i * 0.25}s"/>`;
        }).join('')}
    </svg>`;
}

// The mosque sits in the middle; copies either side fill wide screens
const GREETING_SKYLINE = `<svg class="greeting-skyline" viewBox="-1660 0 4000 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    ${[-1600, -800, 0, 800, 1600].map(x => `<g transform="translate(${x})">
        <path class="far" d="M0 220V165h60v-22q22-30 44 0v22h66v-14q30-42 60 0v14h70v-26q18-24 36 0v26h140v-20q24-34 48 0v20h76v-12q28-38 56 0v12h54v-24q20-26 40 0v24h50v55z"/>
        <path d="M0 220v-28h178V74h-5v-8h6l8-34 8 34h6v8h-5v118h42v-42h28c-12-52 34-76 60-98l4-14 4 14c26 22 72 46 60 98h28v42h42V74h-5v-8h6l8-34 8 34h6v8h-5v118h52v-20q26-40 52 0v20h214v28z"/>
    </g>`).join('')}
</svg>`;

const GREETING_LANTERN = `<svg viewBox="0 0 60 200" aria-hidden="true">
    <path class="chain" d="M30 0V92"/><circle class="metal" cx="30" cy="94" r="4"/>
    <path class="metal" d="M16 112Q30 90 44 112zM18 164h24l-5 12H23z"/>
    <path class="glass" d="M16 112h28l6 24-8 28H18l-8-28z"/>
    <path class="bars" d="M30 112v52M16 112l-6 24 8 28M44 112l6 24-8 28M10 136h40"/>
</svg>`;

let closeGreeting = () => {};

function showGreeting(kind) {
    const info = GREETINGS[kind];
    if (!info) return;
    closeGreeting();

    const el = document.createElement('div');
    el.className = 'greeting';
    el.dataset.kind = kind;
    el.dataset.noPullRefresh = '';
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'greetingTitle');
    el.setAttribute('aria-describedby', 'greetingText');
    el.innerHTML = `
        <div class="greeting-glow"></div>
        <canvas aria-hidden="true"></canvas>
        ${greetingRosette()}
        <div class="greeting-moon"></div>
        ${kind === 'ramadan' ? `<div class="greeting-lanterns">${GREETING_LANTERN.repeat(4)}</div>` : ''}
        ${GREETING_SKYLINE}
        <button type="button" class="greeting-close"><span class="material-icons" aria-hidden="true">close</span></button>
        <div class="greeting-words">
            <p class="greeting-arabic" lang="ar" dir="rtl"></p>
            <h2 id="greetingTitle"></h2>
            <p id="greetingText"></p>
            <a class="greeting-action"></a>
        </div>`;
    el.querySelector('.greeting-arabic').textContent = info.arabic;
    el.querySelector('h2').textContent = t(`greeting.${kind}`);
    el.querySelector('#greetingText').textContent = t(`greeting.${kind}Text`);
    const action = el.querySelector('.greeting-action');
    action.href = info.href;
    action.textContent = t(info.action).split(' · ').pop();   // "Laylatul Qadr · Last ten nights" → the second part
    const close = el.querySelector('.greeting-close');
    close.setAttribute('aria-label', t('athan.close'));

    const before = document.activeElement;
    // Beside <body>, not in it: some themes recolour every element inside <body>
    document.documentElement.appendChild(el);
    const stopParticles = runGreetingParticles(el.querySelector('canvas'), kind);
    const bars = IS_NATIVE_APP && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars;
    if (bars) bars.setStyle({ style: 'DARK' }).catch(() => {});
    if (typeof nativeHaptic === 'function') nativeHaptic('success');

    let timer = setTimeout(() => closeGreeting(), GREETING_MS);
    const onKey = (e) => {
        clearTimeout(timer);                       // someone is using it: leave it open
        if (e.key === 'Escape') closeGreeting();
        if (e.key === 'Tab') {                     // only two stops, so Tab swaps between them
            e.preventDefault();
            (document.activeElement === close ? action : close).focus();
        }
    };
    closeGreeting = () => {
        closeGreeting = () => {};
        clearTimeout(timer);
        document.removeEventListener('keydown', onKey, true);
        el.classList.add('is-closing');
        if (bars) applyTheme();
        if (before && before.focus) before.focus({ preventScroll: true });
        setTimeout(() => { stopParticles(); el.remove(); }, 450);
    };
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('click', (e) => { if (!e.target.closest('a')) closeGreeting(); });
    el.focus({ preventScroll: true });
}

// ==================== PARTICLES ====================
//
// jumuah: gold dust rising · ramadan: twinkling and shooting stars
// qadr: light coming down · eid: fireworks of eight-point stars

function runGreetingParticles(canvas, kind) {
    const ctx = canvas.getContext('2d');
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

    const eid = kind.startsWith('eid');
    const COLORS = {
        jumuah: ['#ffe9a8', '#f4d571', '#bff0cf'], ramadan: ['#ffffff', '#ffe5a3', '#cfd3ff'],
        qadr: ['#ffffff', '#dbe9ff', '#fff0c4'], eidFitr: ['#ffd76a', '#ff9f7a', '#ffffff', '#ff7eb0'],
        eidAdha: ['#ffd76a', '#7ff0d8', '#ffffff', '#8ecbff'],
    }[kind];
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
    let w = 0, h = 0, frame = 0, last = 0, nextBurst = 0.5, clock = 0;
    let bits = [];

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const drifting = (anywhere) => {
        const down = kind === 'qadr';
        return {
            x: rand(0, w), y: anywhere ? rand(0, h) : down ? -20 : h + 20,
            vx: rand(-6, 6), vy: down ? rand(35, 110) : -rand(18, 60),
            size: rand(0.8, 2.6), color: pick(), phase: rand(0, 6), tail: down ? rand(14, 46) : 0,
        };
    };
    const star = () => ({ x: rand(0, w), y: rand(0, h * 0.8), vx: 0, vy: 0, size: rand(0.6, 2), color: pick(), phase: rand(0, 6), tail: 0 });
    if (!eid) {
        const count = Math.min(130, Math.round((w * h) / 5000));
        bits = Array.from({ length: count }, () => (kind === 'ramadan' ? star() : drifting(true)));
    }

    function burst() {
        const x = rand(w * 0.12, w * 0.88), y = rand(h * 0.1, h * 0.45), color = pick();
        const rays = 8 * Math.round(rand(3, 5));
        for (let i = 0; i < rays; i++) {
            const a = (i / rays) * Math.PI * 2;
            const speed = (i % 2 ? 105 : 190) * rand(0.9, 1.05);
            bits.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, size: rand(4, 8), color: i % 3 ? color : pick(), life: rand(1.3, 2), age: 0, spin: rand(0, 3) });
        }
    }

    // Eight-point star: two overlapping squares
    function drawStar(b) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.spin + b.age * 2);
        ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
        ctx.restore();
    }

    function draw(now) {
        const dt = Math.min((now - (last || now)) / 1000, 0.05);
        last = now;
        clock += dt;
        ctx.clearRect(0, 0, w, h);

        if (eid && clock > nextBurst) { burst(); nextBurst = clock + rand(0.35, 0.9); }
        if (kind === 'ramadan' && clock > nextBurst) {
            bits.push({ x: rand(w * 0.3, w), y: rand(0, h * 0.3), vx: -420, vy: 190, size: 1.8, color: '#ffffff', life: 0.9, age: 0, tail: 90 });
            nextBurst = clock + rand(1.6, 3);
        }

        for (const b of bits) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            let alpha = 0.45 + 0.5 * Math.sin(clock * 2.2 + b.phase);
            if (b.life) {
                b.age += dt;
                alpha = Math.max(0, 1 - b.age / b.life);
                if (eid) { b.vx *= 1 - 1.5 * dt; b.vy = b.vy * (1 - 1.5 * dt) + 60 * dt; }
            }
            ctx.globalAlpha = Math.max(0.08, alpha);
            if (b.life && b.age >= b.life) continue;
            ctx.fillStyle = ctx.strokeStyle = b.color;
            if (eid) { drawStar(b); continue; }
            if (b.tail) {
                const speed = Math.hypot(b.vx, b.vy) || 1;
                ctx.lineWidth = b.size * 0.7;
                ctx.lineCap = 'round';
                ctx.globalAlpha *= 0.55;
                ctx.beginPath();
                ctx.moveTo(b.x, b.y);
                ctx.lineTo(b.x - (b.vx / speed) * b.tail, b.y - (b.vy / speed) * b.tail);
                ctx.stroke();
                ctx.globalAlpha = Math.max(0.08, alpha);
            }
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
            ctx.fill();
        }
        bits = bits.filter(b => !b.life || b.age < b.life)
            .map(b => (!b.life && (b.y < -60 || b.y > h + 60) ? drifting(false) : b));
        frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
}
