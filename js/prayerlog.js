// ============================================================
//  prayerlog.js — Prayer log (stored only on this device).
//
//  localStorage "nimazi_prayer_log" = { "2026-11-29": { Fajr: 1, Dhuhr: 1 } }
//  Ticks are made on the Prayer screen (app.js) or in a prayer's pop-up;
//  the log screen lives in the Guide (guide.html#log).
// ============================================================

const PRAYER_LOG_KEY = 'nimazi_prayer_log';
const PRAYER_LOG_DAYS = 400;   // keep a little over a year
const LOG_PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

function logDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function logAddDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function loadPrayerLog() {
    try { return JSON.parse(localStorage.getItem(PRAYER_LOG_KEY) || '{}') || {}; } catch (e) { return {}; }
}

function savePrayerLog(log) {
    const cutoff = logDateKey(logAddDays(new Date(), -PRAYER_LOG_DAYS));
    for (const day of Object.keys(log)) if (day < cutoff || !Object.keys(log[day]).length) delete log[day];
    try { localStorage.setItem(PRAYER_LOG_KEY, JSON.stringify(log)); } catch (e) {}
}

function isPrayed(log, dateKey, prayer) {
    return Boolean(log[dateKey] && log[dateKey][prayer]);
}

/** Flip one prayer for one day; returns the new state. */
function setPrayed(dateKey, prayer, done) {
    const log = loadPrayerLog();
    log[dateKey] = log[dateKey] || {};
    if (done) log[dateKey][prayer] = 1; else delete log[dateKey][prayer];
    savePrayerLog(log);
    return done;
}

function prayedCount(log, date) {
    return LOG_PRAYERS.filter(p => isPrayed(log, logDateKey(date), p)).length;
}

// ==================== LOG SCREEN (Guide → Prayer log) ====================

function renderPrayerLogScreen(root) {
    if (!root) return;
    const log = loadPrayerLog();
    const today = new Date();
    const weekday = new Intl.DateTimeFormat(APP_LOCALE, { weekday: 'short' });
    const dayNum = new Intl.DateTimeFormat(APP_LOCALE, { day: 'numeric' });
    const longDate = new Intl.DateTimeFormat(APP_LOCALE, { weekday: 'long', month: 'long', day: 'numeric' });

    root.querySelector('[data-log="today"]').textContent =
        t('log.today', { n: formatNumber(prayedCount(log, today)), total: formatNumber(5) });

    // Last 7 days: a column of five dots per day
    let week = 0;
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const date = logAddDays(today, -i);
        const n = prayedCount(log, date);
        week += n;
        const dots = LOG_PRAYERS.map(p => `<span class="prayer-log-dot${isPrayed(log, logDateKey(date), p) ? ' is-done' : ''}"></span>`).join('');
        days.push(`<div class="prayer-log-day${i === 0 ? ' is-today' : ''}" role="img" aria-label="${t('log.dayLabel', { day: longDate.format(date), n: formatNumber(n) })}">
                       <span class="prayer-log-weekday">${weekday.format(date)}</span>
                       <span class="prayer-log-dots">${dots}</span>
                   </div>`);
    }
    root.querySelector('[data-log="week"]').innerHTML = days.join('');
    root.querySelector('[data-log="weekText"]').textContent = t('log.week', { n: formatNumber(week), total: formatNumber(35) });

    // Last 4 weeks: one square per day, shaded by how many prayers were ticked
    let month = 0;
    const cells = [];
    for (let i = 27; i >= 0; i--) {
        const date = logAddDays(today, -i);
        const n = prayedCount(log, date);
        month += n;
        cells.push(`<span class="prayer-log-cell level-${n}${i === 0 ? ' is-today' : ''}" role="img"
                         aria-label="${t('log.dayLabel', { day: longDate.format(date), n: formatNumber(n) })}">${dayNum.format(date)}</span>`);
    }
    root.querySelector('[data-log="month"]').innerHTML = cells.join('');
    root.querySelector('[data-log="monthText"]').textContent = t('log.month30', { n: formatNumber(month), total: formatNumber(140) });
}
