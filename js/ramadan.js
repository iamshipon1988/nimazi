// Each schedule belongs to a civil date in the selected city's time zone.
// Use the same Hijri date as the header. Never infer a 30th fast.
function fastSchedule(date, entry) {
    if (!entry || (!RAMADAN_TEST_MODE && Number(entry.hijriMonthNumber) !== 9)) return null;
    const fajr = entry.timings.Fajr?.split(' ')[0];
    const maghrib = entry.timings.Maghrib?.split(' ')[0];
    const valid = time => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
    if (!valid(fajr) || !valid(maghrib)) return null;
    const start = parseTimeString(fajr, date).getTime();
    const end = parseTimeString(maghrib, date).getTime();
    if (!(end > start)) return null;
    return { day: Number(entry.hijriDay), start, end, fajr, maghrib };
}

function fastPhase(now, today, tomorrow, live) {
    if (!live) return today && { schedule: today, phase: 'schedule' };
    if (today && now < today.start) return { schedule: today, phase: 'suhoor', target: today.start };
    if (today && now < today.end) return { schedule: today, phase: 'iftar', target: today.end };
    // Let someone checking right at sunset see that it is time to break the fast.
    if (today && now < today.end + 15 * 60000) return { schedule: today, phase: 'now' };
    if (tomorrow) return { schedule: tomorrow, phase: 'tomorrow', target: tomorrow.start };
    return today && { schedule: today, phase: 'sunset' };
}

let fastView = null;
if (typeof NativeAlerts !== 'undefined' && NativeAlerts.available()) {
    const link = document.getElementById('fastReminders');
    link.hidden = false;
    if (NativeAlerts.hasReminders(loadSettingsFromStorage())) link.firstElementChild.textContent = 'notifications_active';
}
function prepareFastView() {
    const date = currentViewedDate;
    const today = fastSchedule(date, getCachedPrayerTimes(date));
    const next = addDays(date, 1);
    const tomorrow = fastSchedule(next, getCachedPrayerTimes(next));
    // Include the evening before the first fast, starting at Maghrib.
    let opens = 0;
    if (!today && tomorrow && prayerTimesData.Maghrib) {
        opens = parseTimeString(prayerTimesData.Maghrib.split(' ')[0], date).getTime();
    }
    fastView = today || (tomorrow && opens) ? { today, tomorrow, opens, live: isSameDay(date, todayDate) } : null;
    updateFastView();
}

const fastDigits = new Intl.NumberFormat(APP_LOCALE, { minimumIntegerDigits: 2, useGrouping: false });
function fastCountdown(ms) {
    const seconds = Math.ceil(ms / 1000);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(n => fastDigits.format(n)).join(':');
}

function updateFastView(now = Date.now()) {
    const card = document.getElementById('fastCard');
    const state = fastView && now >= fastView.opens &&
        fastPhase(now, fastView.today, fastView.tomorrow, fastView.live);
    const live = document.getElementById('liveIftar');
    const available = typeof IS_NATIVE_APP !== 'undefined' && IS_NATIVE_APP && window.Capacitor.getPlatform() === 'ios';
    live.hidden = !(available && state?.phase === 'iftar' && state.target - now <= 3600000);
    if (!live.hidden) live.onclick = async () => {
        try { await window.Capacitor.Plugins.FastWidget.live({ end: state.target, label: t('ramadan.iftar') }); }
        catch { alert(t('season.liveError')); }
    };
    document.getElementById('nightShortcut').hidden = !(state?.schedule?.day >= 21);
    if (!state) {
        card.hidden = true;
        return;
    }
    const { phase, schedule, target } = state;
    const { day, start, end, fajr, maghrib } = schedule;
    if (fastView.phase !== phase) {
        fastView.phase = phase;
        card.hidden = false;
        card.dataset.phase = phase;
        const dayLabel = t('ramadan.day', { n: formatNumber(day) });
        document.getElementById('fastDay').textContent = phase === 'tomorrow'
            ? t('home.tomorrow') + ' · ' + dayLabel : dayLabel;
        document.getElementById('fastGuide').hidden = phase !== 'tomorrow';
        document.getElementById('fastTitle').textContent = t('ramadan.phase.' + (phase === 'tomorrow' ? 'suhoor' : phase));
        document.getElementById('fastStart').textContent = formatTime(fajr);
        document.getElementById('fastEnd').textContent = formatTime(maghrib);
        document.getElementById('fastProgress').hidden = phase !== 'iftar';
        const timer = document.getElementById('fastTimer');
        timer.dir = target ? 'ltr' : 'auto';
        if (!target) timer.textContent = phase === 'now' ? formatTime(maghrib) : formatDuration(end - start, { seconds: false });
    }
    if (target) {
        document.getElementById('fastTimer').textContent = fastCountdown(target - now);
    }
    if (phase === 'iftar') {
        document.getElementById('fastProgress').value = (now - start) / (end - start);
    }
}
