function showRamadanPractice(rows, zone, year) {
    const dayLabel = n => formatNumber(n);
    const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(new Date());
    const list = document.getElementById('nightTimes');
    const evening = new Intl.DateTimeFormat(APP_LOCALE, { timeZone: zone, month: 'short', day: 'numeric' });
    for (let night = 21; night <= rows.length; night++) {
        const sunset = rows[night - 2].end;
        const dawn = rows[night - 1].start;
        const lastThird = Math.round(dawn - (dawn - sunset) / 3);
        const time = at => formatClock(new Date(at), { timeZone: zone });
        const li = document.createElement('li');
        li.textContent = t('season.night', { n: dayLabel(night) }) + ' · ' + evening.format(sunset) + ' · ' + time(sunset)
            + ' · ' + t('season.third') + ' ' + time(lastThird);
        if (night % 2) li.className = 'odd-night';
        if (Date.now() >= sunset && Date.now() < dawn) li.setAttribute('aria-current', 'time');
        const checklist = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = li.textContent;
        checklist.append(summary);
        for (const item of ['nav.quran', 'tasbih.title', 'season.dua']) {
            const key = 'nimazi_night_' + rows[night - 1].stamp + '_' + item;
            const label = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.checked = localStorage.getItem(key) === '1';
            check.onchange = () => check.checked ? localStorage.setItem(key, '1') : localStorage.removeItem(key);
            label.append(check, ' ' + t(item));
            checklist.append(label);
        }
        li.replaceChildren(checklist);
        list.append(li);
    }
    const statuses = ['fasted', 'excused', 'owed', 'madeUp'];
    const prefix = 'nimazi_fast_' + year + '_';
    const totals = () => {
        const counts = Object.fromEntries(statuses.map(k => [k, 0]));
        for (const row of rows) {
            const value = localStorage.getItem(prefix + row.stamp);
            if (statuses.includes(value)) counts[value]++;
        }
        document.getElementById('journalTotals').textContent = statuses.map(k => t('season.' + k) + ' ' + dayLabel(counts[k])).join(' · ');
    };
    for (const [index, row] of rows.entries()) {
        const date = new Date(row.stamp);
        const key = prefix + row.stamp;
        const label = document.createElement('label');
        label.textContent = t('ramadan.day', { n: dayLabel(index + 1) }) + ' · ' +
            new Intl.DateTimeFormat(APP_LOCALE, { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(date);
        const select = document.createElement('select');
        select.add(new Option('—', ''));
        for (const value of statuses) select.add(new Option(t('season.' + value), value));
        select.value = localStorage.getItem(key) || '';
        select.disabled = date.toISOString().slice(0, 10) > localDay;
        select.onchange = () => {
            if (select.value) localStorage.setItem(key, select.value);
            else localStorage.removeItem(key);
            totals();
        };
        label.append(select);
        document.getElementById('journalDays').append(label);
    }
    totals();
    const section = ['#nights', '#journal'].includes(location.hash) && document.querySelector(location.hash);
    if (section) { section.open = true; section.scrollIntoView(); }
}
