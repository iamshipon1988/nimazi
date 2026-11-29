// ============================================================
//  Nimazi push server (Cloudflare Worker + D1).
//
//  The app subscribes a device with its location and calculation
//  settings. Once a minute, a cron job:
//    1. sends a push alert for every prayer that has just started;
//    2. tops up each device's queue with the next day of prayer times.
//
//  Stored per device: the push endpoint + keys (from the browser),
//  location (rounded to ~1 km) or city name, calculation settings and
//  time zone. Nothing else — no accounts, IPs or analytics.
//  Unsubscribing deletes the row and its queued alerts.
// ============================================================

import { sendPush } from './webpush.js';
import { PRAYERS, aladhanDate, alertText, fetchDay, formatAlertTime, normaliseCalc, normaliseLang } from './prayer.js';

const PUSH_HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'web.push.apple.com', 'notify.windows.com'];
const STALE_AFTER_SEC = 15 * 60;    // don't announce a prayer more than 15 min late
const REFILL_AHEAD_SEC = 6 * 3600;  // keep at least 6 hours of alerts queued

export default {
    async fetch(request, env) {
        const cors = corsHeaders(request, env);
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

        const url = new URL(request.url);
        try {
            if (request.method === 'GET' && url.pathname === '/health') return json({ ok: true }, 200, cors);
            if (request.method === 'GET' && url.pathname === '/vapid-public-key') return json({ publicKey: env.VAPID_PUBLIC_KEY }, 200, cors);
            if (request.method === 'POST' && url.pathname === '/subscribe') return json(await subscribe(await readJson(request), env), 200, cors);
            if (request.method === 'POST' && url.pathname === '/unsubscribe') return json(await unsubscribe(await readJson(request), env), 200, cors);
            return json({ error: 'Not found' }, 404, cors);
        } catch (err) {
            const status = err.status || 500;
            if (status >= 500) console.error(err);
            return json({ error: status >= 500 ? 'Server error' : err.message }, status, cors);
        }
    },

    async scheduled(event, env, ctx) {
        ctx.waitUntil(runCron(env));
    },
};

// ==================== HTTP ====================

function corsHeaders(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const headers = { 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    if (allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
    return headers;
}

function json(body, status, headers) {
    return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}

function httpError(status, message) {
    return Object.assign(new Error(message), { status });
}

async function readJson(request) {
    const text = await request.text();
    if (text.length > 8192) throw httpError(413, 'Request too large');
    try { return JSON.parse(text); } catch { throw httpError(400, 'Invalid JSON'); }
}

// ==================== SUBSCRIBE ====================

function validEndpoint(endpoint, env) {
    let u;
    try { u = new URL(endpoint); } catch { return false; }
    if (env.DEV_ALLOW_LOCAL_PUSH === '1' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) return true;
    return u.protocol === 'https:' && PUSH_HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
}

async function subscriptionId(endpoint) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function subscribe(body, env) {
    const sub = body && body.subscription;
    if (!sub || !validEndpoint(sub.endpoint, env)) throw httpError(400, 'Unsupported push endpoint');
    const keys = sub.keys || {};
    if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string' || keys.p256dh.length > 200 || keys.auth.length > 50) throw httpError(400, 'Missing push keys');

    const lat = Number(body.lat), lng = Number(body.lng);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && body.lat !== null && body.lng !== null;
    const location = typeof body.location === 'string' ? body.location.trim().slice(0, 120) : '';
    if (!hasCoords && !location) throw httpError(400, 'Location required');

    const calc = normaliseCalc(body);
    // Prayers with the bell on (default: all five, e.g. older app versions)
    const prayers = Array.isArray(body.prayers) ? PRAYERS.filter(p => body.prayers.includes(p)) : PRAYERS;
    const id = await subscriptionId(sub.endpoint);
    const now = Math.floor(Date.now() / 1000);
    const row = {
        id, endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth,
        location: hasCoords ? null : location,
        lat: hasCoords ? Math.round(lat * 100) / 100 : null,   // ~1 km is plenty for prayer times
        lng: hasCoords ? Math.round(lng * 100) / 100 : null,
        calc: JSON.stringify(calc),
        prayers: prayers.join(','),
        lang: normaliseLang(body.lang),        // alert text language
        hour24: body.hour24 === true ? 1 : 0,  // alert time format
    };

    // Upsert, and rebuild the queue so changed settings take effect now
    await env.DB.batch([
        env.DB.prepare(`INSERT INTO subscriptions (id, endpoint, p256dh, auth, location, lat, lng, calc, prayers, lang, hour24, timezone, scheduled_until, created_at, updated_at)
                        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?10, ?11, ?12, NULL, 0, ?9, ?9)
                        ON CONFLICT(id) DO UPDATE SET endpoint = ?2, p256dh = ?3, auth = ?4, location = ?5, lat = ?6, lng = ?7, calc = ?8,
                                                      prayers = ?10, lang = ?11, hour24 = ?12, scheduled_until = 0, updated_at = ?9`)
            .bind(row.id, row.endpoint, row.p256dh, row.auth, row.location, row.lat, row.lng, row.calc, now, row.prayers, row.lang, row.hour24),
        env.DB.prepare('DELETE FROM alerts WHERE sub_id = ?').bind(id),
    ]);

    const stored = await env.DB.prepare('SELECT * FROM subscriptions WHERE id = ?').bind(id).first();
    const next = await scheduleSubscription(env, stored, now);
    return { ok: true, timezone: next.timezone, next: next.next };
}

async function unsubscribe(body, env) {
    if (!body || typeof body.endpoint !== 'string') throw httpError(400, 'Missing endpoint');
    await deleteSubscription(env, await subscriptionId(body.endpoint));
    return { ok: true };
}

async function deleteSubscription(env, id) {
    await env.DB.batch([
        env.DB.prepare('DELETE FROM alerts WHERE sub_id = ?').bind(id),
        env.DB.prepare('DELETE FROM subscriptions WHERE id = ?').bind(id),
    ]);
}

// ==================== SCHEDULING ====================

/**
 * Queue alerts for the subscriber's local today and tomorrow.
 * (On first run the time zone is unknown, so yesterday is fetched too:
 *  for zones behind UTC, "today in UTC" can already be their tomorrow.)
 */
async function scheduleSubscription(env, sub, now) {
    const tz = sub.timezone || 'UTC';
    const days = sub.timezone ? [0, 1] : [-1, 0, 1];
    // '' = every bell off; NULL/undefined = never set (older rows) → all five
    const wanted = new Set((sub.prayers == null ? PRAYERS.join(',') : sub.prayers).split(',').filter(Boolean));
    let timezone = sub.timezone, inserts = [], until = now;
    try {
        const results = await Promise.all(days.map(d => fetchDay(sub, aladhanDate((now + d * 86400) * 1000, tz))));
        for (const day of results) {
            timezone = day.timezone || timezone;
            for (const t of day.times) {
                if (t.dueAt <= now || !wanted.has(t.prayer)) continue;
                until = Math.max(until, t.dueAt);
                const label = formatAlertTime(t.iso, { lang: sub.lang, hour24: sub.hour24 === 1, timeZone: day.timezone || timezone });
                const dateKey = t.iso.slice(0, 10);
                inserts.push(env.DB.prepare('INSERT OR IGNORE INTO alerts (sub_id, prayer, due_at, label, date_key) VALUES (?, ?, ?, ?, ?)')
                    .bind(sub.id, t.prayer, t.dueAt, label, dateKey));
            }
        }
    } catch (err) {
        console.warn('Scheduling failed for', sub.id.slice(0, 8), err.message);
        await env.DB.prepare('UPDATE subscriptions SET scheduled_until = ? WHERE id = ?').bind(now + 15 * 60 - REFILL_AHEAD_SEC, sub.id).run();
        return { timezone, next: null };
    }
    // Every bell off: nothing to queue, so check again in 12 hours rather than every minute
    if (!wanted.size) until = now + 12 * 3600;
    inserts.push(env.DB.prepare('UPDATE subscriptions SET timezone = ?, scheduled_until = ? WHERE id = ?').bind(timezone, until, sub.id));
    await env.DB.batch(inserts);

    const next = await env.DB.prepare('SELECT prayer, due_at, label FROM alerts WHERE sub_id = ? ORDER BY due_at LIMIT 1').bind(sub.id).first();
    return { timezone, next: next ? { prayer: next.prayer, at: next.due_at, label: next.label } : null };
}

// ==================== CRON ====================

async function runCron(env) {
    const now = Math.floor(Date.now() / 1000);
    const vapid = { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
    // Workers Free allows 50 outgoing requests per run: most for pushes, a few for refills.
    const maxSends = Number(env.MAX_SENDS_PER_RUN || 40);
    const maxRefills = Number(env.MAX_REFILLS_PER_RUN || 3);

    // 1. Send alerts that are due
    const { results: due } = await env.DB.prepare(
        `SELECT a.sub_id, a.prayer, a.due_at, a.label, a.date_key, s.endpoint, s.p256dh, s.auth, s.lang
         FROM alerts a JOIN subscriptions s ON s.id = a.sub_id
         WHERE a.due_at <= ? ORDER BY a.due_at LIMIT ?`).bind(now, maxSends).all();

    const done = [];
    const gone = new Set();
    await Promise.all(due.map(async (a) => {
        done.push(env.DB.prepare('DELETE FROM alerts WHERE sub_id = ? AND due_at = ?').bind(a.sub_id, a.due_at));
        if (a.due_at < now - STALE_AFTER_SEC) return;   // too late to be useful
        const payload = {
            ...alertText(a.prayer, a.label, a.lang),   // localised title + body
            prayer: a.prayer,
            tag: `nimazi-${a.date_key}-${a.prayer.toLowerCase()}`,   // same tag as the app's own alert → no duplicates
            url: `index.html?athan=${a.prayer}`,
        };
        try {
            const status = await sendPush(a, payload, vapid, { ttl: STALE_AFTER_SEC });
            if (status === 404 || status === 410) gone.add(a.sub_id);
            else if (status >= 400) console.warn('Push rejected', status, a.sub_id.slice(0, 8));
        } catch (err) {
            console.warn('Push failed', a.sub_id.slice(0, 8), err.message);
        }
    }));
    if (done.length) await env.DB.batch(done);
    for (const id of gone) await deleteSubscription(env, id);

    // 2. Top up queues that are running low
    const { results: low } = await env.DB.prepare(
        'SELECT * FROM subscriptions WHERE scheduled_until < ? ORDER BY scheduled_until LIMIT ?').bind(now + REFILL_AHEAD_SEC, maxRefills).all();
    for (const sub of low) await scheduleSubscription(env, sub, now);
}
