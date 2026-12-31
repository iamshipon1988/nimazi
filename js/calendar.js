// Prefer the same Hijri date as the prayer screen, including on Eid.
function ramadanYear(now, cache, offset = 0) {
    const zone = cache?.timezone || undefined;
    const key = new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(now);
    const today = cache?.dates?.[key];
    if (today?.hijriYear && today.hijriMonthNumber) {
        return Number(today.hijriYear) + (Number(today.hijriMonthNumber) > 9 ? 1 : 0);
    }
    for (const calendar of ['islamic-umalqura', 'islamic']) {
        const fmt = new Intl.DateTimeFormat('en', { calendar, timeZone: zone, month: 'numeric', year: 'numeric' });
        if (fmt.resolvedOptions().calendar !== calendar) continue;
        const parts = fmt.formatToParts(new Date(+now - offset * 86400000));
        const number = type => Number(parts.find(p => p.type === type).value);
        return number('year') + (number('month') > 9 ? 1 : 0);
    }
    throw Error('Hijri calendar unavailable');
}

function calendarRows(days, year) {
    if (!Array.isArray(days) || ![29, 30].includes(days.length)) throw Error('Incomplete Ramadan');
    const zone = days[0].meta.timezone;
    if (!zone) throw Error('Missing time zone');
    const absolute = /T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:?\d{2})$/;
    let previous;
    const rows = days.map(({ timings, date, meta }, index) => {
        const h = date.hijri;
        const g = date.gregorian;
        const stamp = Date.UTC(Number(g.year), Number(g.month.number) - 1, Number(g.day));
        // Avoid parsing a wall-clock time as the phone's local time.
        if (!absolute.test(timings.Fajr) || !absolute.test(timings.Maghrib)) throw Error('Missing time offset');
        const start = Date.parse(timings.Fajr);
        const end = Date.parse(timings.Maghrib);
        if (Number(h.year) !== year || Number(h.month.number) !== 9 || Number(h.day) !== index + 1 ||
            (h.month.days && Number(h.month.days) !== days.length) || meta.timezone !== zone ||
            !Number.isFinite(stamp) || (index && stamp - previous !== 86400000) ||
            !(end > start) || end - start >= 86400000) throw Error('Invalid Ramadan timetable');
        previous = stamp;
        return { stamp, start, end };
    });
    return { rows, zone, method: days[0].meta.method?.name || '' };
}

async function calendarPage() {
    const s = loadSettingsFromStorage();
    const byId = id => document.getElementById(id);
    const status = byId('status');
    const place = byId('place');
    if (!s.location) {
        place.textContent = t('settings.title');
        status.textContent = t('settings.enterCity');
        return;
    }
    place.textContent = s.location;
    const read = key => {
        try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
    };
    const cache = read('athanClockPrayerCache');
    const upcomingYear = ramadanYear(new Date(), cache?.location === s.location && (cache.moonOffset || 0) === (s.moonOffset || 0) ? cache : null, s.moonOffset);
    const requestedYear = Number(new URLSearchParams(location.search).get('year'));
    const year = requestedYear >= upcomingYear - 10 && requestedYear <= upcomingYear ? requestedYear : upcomingYear;
    const yearsSelect = byId('journalYear');
    for (let y = upcomingYear; y >= upcomingYear - 10; y--) yearsSelect.add(new Option(formatNumber(y, { useGrouping: false }), y));
    yearsSelect.value = year;
    yearsSelect.onchange = () => { location.href = 'calendar.html?year=' + yearsSelect.value + '#journal'; };
    const coords = s.locationType === 'coords' && s.lat != null && s.lng != null;
    const url = seasonURL(s, year) + '#offset=' + (s.moonOffset || 0);
    const key = 'nimazi_ramadan_calendar_v1';
    const saved = read(key);
    const match = saved?.url === url && saved.data?.rows?.length;
    const retry = byId('retry');
    retry.onclick = () => location.reload();
    let data;
    if (match && Date.now() - saved.at < 86400000) {
        data = saved.data;
    } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        try {
            data = await fetchSeason(s, year, controller.signal);
            try { localStorage.setItem(key, JSON.stringify({ url, at: Date.now(), data })); } catch { /* storage optional */ }
        } catch {
            if (!match) {
                status.textContent = t('error.failedShort');
                retry.hidden = false;
                return;
            }
            data = saved.data;
            status.textContent = t('calendar.cached') + ' · ' + formatShortDate(new Date(saved.at), true);
            retry.hidden = false;
        } finally {
            clearTimeout(timer);
        }
    }
    if (retry.hidden) status.hidden = true;

    const { rows, zone, method } = data;
    const adjustments = ['Fajr', 'Maghrib'].filter(k => Number(s.adjustments[k])).map(k => {
        const n = Number(s.adjustments[k]);
        const minutes = t('settings.minutes', { n: formatNumber(n, { signDisplay: 'always' }) });
        return prayerLabel(k) + ' ' + minutes;
    });
    const calculation = [method, ...adjustments].filter(Boolean).join(' · ');
    byId('calculation').textContent = calculation;
    const num = n => formatNumber(n, { useGrouping: false });
    const gregorian = new Intl.DateTimeFormat(APP_LOCALE, { timeZone: 'UTC', month: 'short', day: 'numeric' });
    const dateKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC' });
    const clock = at => formatClock(new Date(at), { timeZone: zone });
    const years = [...new Set(rows.map(row => num(new Date(row.stamp).getUTCFullYear())))];
    const season = num(year) + ' ' + t('hijri.era') + ' · ' + years.join('–');
    byId('season').textContent = season;
    const headings = ['calendar.day', 'calendar.date', 'prayer.Fajr', 'ramadan.iftar', 'calendar.duration'].map(k => t(k));
    const values = rows.map(({ stamp, start, end }, i) => [
        num(i + 1), gregorian.format(stamp), clock(start), clock(end), formatDuration(end - start, { seconds: false })
    ]);
    const table = document.querySelector('table');
    const head = table.tHead.rows[0];
    for (const label of headings) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        head.append(th);
    }
    const body = table.tBodies[0];
    for (const row of values) {
        const tr = body.insertRow();
        const th = document.createElement('th');
        th.scope = 'row';
        th.textContent = row[0];
        tr.append(th);
        for (const value of row.slice(1)) tr.insertCell().textContent = value;
    }
    table.hidden = false;
    const print = byId('printCalendar');
    print.hidden = IS_NATIVE_APP || typeof window.print !== 'function';
    print.onclick = () => window.print();
    const today = byId('today');
    const local = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
    function markToday() {
        const key = local.format(new Date());
        const index = rows.findIndex(row => dateKey.format(row.stamp) === key);
        body.querySelector('[aria-current]')?.removeAttribute('aria-current');
        today.hidden = index < 0;
        if (index < 0) return;
        const tr = body.rows[index];
        tr.setAttribute('aria-current', 'date');
        today.onclick = () => tr.scrollIntoView({ block: 'center' });
    }
    showRamadanPractice(rows, zone, year);
    markToday();
    setInterval(markToday, 60000);
    document.addEventListener('visibilitychange', markToday);

    // Preview the exact PNG before sharing. Free-form addresses stay private.
    const preview = byId('preview');
    const city = byId('city');
    city.value = coords && !/\d/.test(s.location) ? s.location.slice(0, 55) : '';
    const canvas = document.querySelector('canvas');
    const download = byId('download');
    const send = byId('send');
    const dialog = byId('export');
    const error = byId('exportError');
    let file, generation = 0;
    function render() {
        const current = ++generation;
        send.disabled = download.disabled = true;
        error.hidden = true;
        drawCalendar(canvas, headings, values, season, city.value.trim(), zone, calculation);
        canvas.toBlob(blob => {
            if (current !== generation) return;
            if (!blob) { error.hidden = false; return; }
            file = new File([blob], 'Nimazi-Ramadan-' + year + '.png', { type: 'image/png' });
            download.hidden = IS_NATIVE_APP;
            send.hidden = !IS_NATIVE_APP && !navigator.canShare?.({ files: [file] });
            send.disabled = download.disabled = false;
        }, 'image/png');
    }
    preview.hidden = false;
    preview.onclick = () => {
        dialog.showModal();
        dialog.querySelector('form button').focus();
        render();
        document.fonts.ready.then(() => { if (dialog.open) render(); });
    };
    city.oninput = render;
    download.onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    send.onclick = async () => {
        send.disabled = true;
        try {
            if (IS_NATIVE_APP) {
                const png = canvas.toDataURL('image/png').split(',')[1];
                await window.Capacitor.Plugins.CalendarShare.share({ png });
            } else {
                await navigator.share({ files: [file] });
            }
        } catch (e) {
            if (e.name !== 'AbortError') error.hidden = false;
        } finally {
            send.disabled = false;
        }
    };
}

if (typeof document !== 'undefined' && document.getElementById('journalYear')) calendarPage().catch(error => {
    console.warn('Ramadan calendar:', error);
    document.getElementById('status').hidden = false;
    document.getElementById('status').textContent = t('error.failedShort');
    document.getElementById('retry').hidden = false;
    document.getElementById('retry').onclick = () => location.reload();
});

// Fixed-resolution output so the whole month is legible on a shared image.
function drawCalendar(canvas, headings, values, season, city, zone, calculation) {
    const width = 1200, rowHeight = 60, top = 300;
    const bottom = top + values.length * rowHeight;
    canvas.width = width;
    canvas.height = bottom + 210;
    const ctx = canvas.getContext('2d');
    const rtl = document.documentElement.dir === 'rtl';
    const font = LANGUAGES[APP_LANG].family || 'Inter';
    const night = '#1b2043', gold = '#ffdf93';
    function band(y, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(0, y, width, h);
    }
    function text(str, x, y, size, color, max = 1100, weight = 500) {
        ctx.font = weight + ' ' + size + 'px "' + font + '", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = rtl ? 'rtl' : 'ltr';
        ctx.fillStyle = color;
        ctx.fillText(str, rtl ? width - x : x, y, max);
    }
    band(0, top, night);
    text(t('calendar.title'), 600, 61, 56, gold, 1080, 700);
    text(season, 600, 125, 34, '#ffffff');
    text(city || zone, 600, 182, 40, '#ffffff', 1090, 700);
    band(top - 66, 66, gold);
    const centers = [78, 262, 526, 790, 1050];
    const widths = [126, 208, 232, 232, 256];
    function line(row, y, title) {
        row.forEach((label, i) => text(label, centers[i], y, title ? 30 : 32, night, widths[i], title || i === 2 || i === 3 ? 700 : 500));
    }
    line(headings, top - 33, true);
    values.forEach((row, i) => {
        const y = top + i * rowHeight;
        band(y, rowHeight, i % 2 ? '#f2f1f9' : '#fffdf8');
        line(row, y + rowHeight / 2, false);
    });
    band(bottom, 210, night);
    text([city && zone, calculation].filter(Boolean).join(' · '), 600, bottom + 41, 27, gold);
    text(t('calendar.note'), 600, bottom + 97, 28, '#ffffff');
    text('NIMAZI.COM', 600, bottom + 159, 31, gold, 600, 800);
}

function seasonURL(s, year) {
    const coords = s.locationType === 'coords' && s.lat != null && s.lng != null;
    const endpoint = coords
        ? 'hijriCalendar/' + year + '/9?latitude=' + encodeURIComponent(s.lat) + '&longitude=' + encodeURIComponent(s.lng)
        : 'hijriCalendarByAddress/' + year + '/9?address=' + encodeURIComponent(s.location);
    return 'https://api.aladhan.com/v1/' + endpoint + '&iso8601=true' + prayerCalcQuery(s);
}

async function fetchSeason(s, year, signal) {
    const url = seasonURL(s, year);
    async function get(endpoint) {
        const response = await fetch(endpoint, { signal });
        if (!response.ok) throw Error('Timetable unavailable');
        return (await response.json()).data;
    }
    const days = await get(url);
    const base = calendarRows(days, year);
    const offset = Number(s.moonOffset) || 0;
    if (!offset) return base;
    // Keep the observed month's length. Move dates, then take each civil
    // day's own prayer times (solar times do not move with the Hijri date).
    const edge = offset > 0 ? base.rows.at(-1) : base.rows[0];
    const key = new Date(edge.stamp + offset * 86400000).toISOString().slice(0, 10).split('-').reverse().join('-');
    const extra = await get(url.replace('hijriCalendar', 'timings').replace('/' + year + '/9?', '/' + key + '?'));
    const shifted = offset > 0 ? [...days.slice(1), extra] : [extra, ...days.slice(0, -1)];
    return calendarRows(shifted.map((row, i) => ({ ...row, date: { ...row.date, hijri: days[i].date.hijri } })), year);
}

async function publishWidgetSchedule(s, cache) {
    const widget = window.Capacitor?.Plugins?.FastWidget;
    if (!IS_NATIVE_APP || !widget || !s.location) return;
    const year = ramadanYear(new Date(), cache, s.moonOffset);
    const signature = JSON.stringify([seasonURL(s, year), s.moonOffset, APP_LANG, CLOCK_24]);
    let saved;
    try { saved = JSON.parse(localStorage.getItem('nimazi_widget')); } catch {}
    if (saved?.signature === signature && Date.now() - saved.time < 86400000) return;
    const empty = t('season.open');
    if (saved?.signature !== signature) await widget.update({ events: [], empty });
    const data = await fetchSeason(s, year, AbortSignal.timeout(15000));
    const events = data.rows.flatMap(row => [row.start, row.end].map((at, i) => ({
        at, name: t(i ? 'ramadan.iftar' : 'season.suhoor'),
        label: new Intl.DateTimeFormat(APP_LOCALE, { month: 'short', day: 'numeric', timeZone: data.zone }).format(at) + ' · ' + formatClock(new Date(at), { timeZone: data.zone })
    })));
    await widget.update({ events, empty });
    localStorage.setItem('nimazi_widget', JSON.stringify({ signature, time: Date.now() }));
}
