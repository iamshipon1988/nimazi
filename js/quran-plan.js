// Calendar dates are civil dates in the prayer location, including when the
// phone is travelling. Prefer the prayer screen's Hijri date when available.
function readingSeason(now = new Date()) {
    let cache;
    try { cache = JSON.parse(localStorage.getItem('athanClockPrayerCache')); } catch {}
    const settings = loadSettingsFromStorage();
    if (cache?.location !== settings.location || (cache?.moonOffset || 0) !== (settings.moonOffset || 0)) cache = null;
    const zone = cache?.timezone || undefined;
    const dayKey = new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(now);
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        month: 'numeric', day: 'numeric', year: 'numeric', timeZone: 'UTC'
    });
    const noon = Date.parse(dayKey + 'T12:00:00Z');
    function calendarDay(offset) {
        const date = new Date(noon + offset * 86400000);
        const cached = cache?.dates?.[date.toISOString().slice(0, 10)];
        if (cached?.hijriMonthNumber && cached.hijriDay && cached.hijriYear)
            return { year: Number(cached.hijriYear), month: Number(cached.hijriMonthNumber), day: Number(cached.hijriDay) };
        const parts = formatter.formatToParts(new Date(+date - (loadSettingsFromStorage().moonOffset || 0) * 86400000));
        const part = type => Number(parts.find(p => p.type === type)?.value);
        return { year: part('year'), month: part('month'), day: part('day') };
    }
    const { year, month, day } = calendarDay(0);
    const active = month === 9;
    return { year: year + (month > 9 ? 1 : 0), active, dayKey,
        remaining: active ? 30 - day + (calendarDay(30 - day).month === 9 ? 1 : 0) : 0 };
}

const PLAN_KEY = 'nimazi_ramadan_quran_plan';
function loadReadingPlan() {
    try { return JSON.parse(localStorage.getItem(PLAN_KEY)); } catch { return null; }
}
function saveReadingPlan(plan) {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch {}
}

// Freeze today's target before the first bookmark change, including changes
// from the Prayer tab. Undo and khatm rollover use the reader's own position.
function prepareReadingPlan() {
    const plan = loadReadingPlan();
    if (!plan) return;
    const season = readingSeason();
    if (plan.year !== season.year || !season.active || plan.date === season.dayKey) return;
    const position = qState.khatms * TOTAL_AYAHS + globalIndex(qState.read);
    if (plan.end == null) plan.end = (qState.khatms + plan.goal) * TOTAL_AYAHS;
    plan.date = season.dayKey;
    plan.target = position + Math.ceil(Math.max(0, plan.end - position) / Math.max(1, season.remaining));
    saveReadingPlan(plan);
}

function renderReadingPlan() {
    const card = document.getElementById('readingPlan');
    if (!card) return;
    prepareReadingPlan();
    const season = readingSeason();
    const plan = loadReadingPlan();
    const goal = plan?.year === season.year ? plan.goal : 0;
    const select = document.getElementById('readingGoal');
    select.value = String(goal);
    select.onchange = () => {
        const choice = Number(select.value);
        if (!choice) localStorage.removeItem(PLAN_KEY);
        else {
            const changed = goal && plan.end != null;
            saveReadingPlan({ year: season.year, goal: choice,
                end: changed ? plan.end + (choice - goal) * TOTAL_AYAHS : null });
        }
        renderReadingPlan();
    };
    const status = document.getElementById('readingPlanStatus');
    const link = document.getElementById('readingPlanLink');
    link.hidden = true;
    status.hidden = !goal;
    if (!goal) return;
    if (!season.active) { status.textContent = t('plan.ready', { year: formatNumber(season.year, { useGrouping: false }) }); return; }
    const current = qState.khatms * TOTAL_AYAHS + globalIndex(qState.read);
    const left = Math.max(0, plan.target - current);
    status.textContent = t(current >= plan.end ? 'plan.done' : left ? 'plan.left' : 'plan.todayDone', { n: formatNumber(left) });
    if (left) {
        const end = posFromIndex((plan.target - 1) % TOTAL_AYAHS + 1);
        const start = nextPos();
        link.href = '#' + start.join(':');
        link.textContent = surahName(start[0]) + ' ' + formatNumber(start[1]) + ' – ' + surahName(end[0]) + ' ' + formatNumber(end[1]);
        link.hidden = false;
    }
}

if (document.getElementById('readingPlan')) {
    renderReadingPlan();
    window.addEventListener('pageshow', renderReadingPlan);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) renderReadingPlan(); });
    setInterval(() => { if (!document.hidden) renderReadingPlan(); }, 60000);
}
