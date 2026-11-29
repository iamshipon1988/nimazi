// Prayer times for a subscriber, from the Aladhan API (same source and
// settings as the app, so alerts match what the user sees).

export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const METHOD_IDS = new Set([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]);

/** Validate + normalise the calculation settings sent by the app. */
export function normaliseCalc({ method, school, adjustments } = {}) {
    const m = method === 'auto' || method === undefined || method === null || method === '' ? 'auto' : Number(method);
    const adj = {};
    for (const p of PRAYERS) {
        const v = Math.round(Number(adjustments && adjustments[p]) || 0);
        adj[p] = Math.max(-60, Math.min(60, v));
    }
    return {
        method: m === 'auto' || METHOD_IDS.has(m) ? m : 'auto',
        school: Number(school) === 1 ? 1 : 0,
        adjustments: adj,
    };
}

/** Aladhan query string; mirrors prayerCalcQuery() in the app's js/theme.js. */
export function calcQuery(calc) {
    let q = '';
    if (calc.method !== 'auto') q += `&method=${calc.method}`;
    if (calc.school === 1) q += '&school=1';
    const a = calc.adjustments;
    if (PRAYERS.some(p => a[p])) q += `&tune=0,${a.Fajr},0,${a.Dhuhr},${a.Asr},${a.Maghrib},0,${a.Isha},0`;
    return q;
}

/** "DD-MM-YYYY" for the calendar day containing `ms` in time zone `tz`. */
export function aladhanDate(ms, tz) {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
    const get = t => parts.find(p => p.type === t).value;
    return `${get('day')}-${get('month')}-${get('year')}`;
}

/**
 * Fetch one day of prayer times.
 * @returns {Promise<{ timezone: string, times: { prayer, dueAt, iso }[] }>}
 */
export async function fetchDay(sub, dateStr) {
    const calc = JSON.parse(sub.calc || '{}');
    const base = sub.lat !== null && sub.lat !== undefined && sub.lng !== null && sub.lng !== undefined
        ? `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${sub.lat}&longitude=${sub.lng}`
        : `https://api.aladhan.com/v1/timingsByAddress/${dateStr}?address=${encodeURIComponent(sub.location)}`;
    const res = await fetch(`${base}${calcQuery(normaliseCalc(calc))}&iso8601=true`, {
        headers: { 'User-Agent': 'nimazi-push (+https://nimazi.com)' },
    });
    if (!res.ok) throw new Error(`Aladhan HTTP ${res.status}`);
    const data = await res.json();
    if (data.code !== 200 || !data.data || !data.data.timings) throw new Error('Aladhan: bad response');

    const times = PRAYERS.map(prayer => {
        const iso = data.data.timings[prayer];          // e.g. "2026-11-29T11:47:00+06:00"
        return { prayer, iso, dueAt: Math.floor(Date.parse(iso) / 1000) };
    }).filter(t => Number.isFinite(t.dueAt));
    return { timezone: data.data.meta && data.data.meta.timezone, times };
}

/** "11:47 AM" from an ISO local time, without needing the time zone database. */
export function formatLocalTime(iso) {
    const [h, m] = iso.slice(11, 16).split(':').map(Number);
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// ---------- Alert text in the device's language (mirrors js/i18n.js) ----------

export const ALERT_LANGS = {
    en: { locale: 'en-US', names: { Fajr: 'Fajr', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Isha' }, body: 'It’s time for {prayer}. Tap to hear the Athan.' },
    bn: { locale: 'bn-BD', names: { Fajr: 'ফজর', Dhuhr: 'যোহর', Asr: 'আসর', Maghrib: 'মাগরিব', Isha: 'এশা' }, body: '{prayer}-এর সময় হয়েছে। আজান শুনতে চাপুন।' },
    ur: { locale: 'ur-PK', names: { Fajr: 'فجر', Dhuhr: 'ظہر', Asr: 'عصر', Maghrib: 'مغرب', Isha: 'عشاء' }, body: '{prayer} کا وقت ہو گیا ہے۔ اذان سننے کے لیے ٹیپ کریں۔' },
    ar: { locale: 'ar', names: { Fajr: 'الفجر', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' }, body: 'حان وقت صلاة {prayer}. اضغط لسماع الأذان.' },
    id: { locale: 'id-ID', names: { Fajr: 'Subuh', Dhuhr: 'Zuhur', Asr: 'Asar', Maghrib: 'Magrib', Isha: 'Isya' }, body: 'Waktunya salat {prayer}. Ketuk untuk mendengarkan azan.' },
};

export function normaliseLang(lang) {
    return ALERT_LANGS[lang] ? lang : 'en';
}

/** Prayer time label in the device's language, time zone and 12/24-hour preference. */
export function formatAlertTime(iso, { lang = 'en', hour24 = false, timeZone } = {}) {
    try {
        return new Intl.DateTimeFormat(ALERT_LANGS[normaliseLang(lang)].locale, {
            hour: 'numeric', minute: '2-digit', hourCycle: hour24 ? 'h23' : 'h12', timeZone: timeZone || 'UTC',
        }).format(new Date(Date.parse(iso)));
    } catch (e) {
        return formatLocalTime(iso);   // e.g. unknown time zone
    }
}

export function alertText(prayer, label, lang) {
    const L = ALERT_LANGS[normaliseLang(lang)];
    const name = L.names[prayer] || prayer;
    return { title: `${name} · ${label}`, body: L.body.replace('{prayer}', name) };
}
