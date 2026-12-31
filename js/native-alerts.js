// ============================================================
//  native-alerts.js — Athan notifications in the iOS / Android app.
//
//  In the store app, prayer alerts are scheduled on the phone itself
//  (Capacitor Local Notifications) instead of coming from the push server:
//  they work offline and with the app closed. Each one plays a 29-second
//  clip of the chosen Athan voice (made by scripts/make-athan-clips.py);
//  tapping it opens the Prayer screen and plays the full Athan.
//
//  The next 12 days are scheduled (iOS keeps at most 64 pending
//  notifications, so take the first 60 including Ramadan reminders) with the
//  same calculation settings as the Prayer screen. The schedule is redone
//  when settings or bells change, and at most once a day otherwise, each
//  time the app is opened.
//
//  On/off is settings.nativeAlerts (web push keeps settings.pushAlerts).
//  In a browser this file does nothing.
//  Needs theme.js and i18n.js; loaded on every page so tapping an alert
//  works whichever page is open.
// ============================================================

const NativeAlerts = (() => {
    const plugin = IS_NATIVE_APP && window.Capacitor.Plugins ? window.Capacitor.Plugins.LocalNotifications : null;
    const isAndroid = IS_NATIVE_APP && window.Capacitor.getPlatform() === 'android';
    // Android: the app's own plugin (android/…/athan) plays the full Athan at prayer
    // time even with Nimazi closed, unless the phone is on silent or Do Not Disturb.
    // Ramadan reminders use Local Notifications on both platforms.
    const athanAlarm = isAndroid && window.Capacitor.Plugins ? window.Capacitor.Plugins.AthanAlarm || null : null;
    const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const DAYS = 12;
    const REMINDERS = {
        tarawih: { prayer: 'Isha', minutes: [5, 10, 15, 30], base: 300000000 },
        tahajjud: { prayer: 'Fajr', minutes: [30, 45, 60, 90], base: 400000000 },
        suhoor: { prayer: 'Fajr', minutes: [15, 30, 45, 60, 90, 120], base: 100000000 },
        iftar: { prayer: 'Maghrib', minutes: [5, 10, 15, 30, 45, 60], base: 200000000 },
    };
    const hasReminders = s => Object.keys(REMINDERS).some(k => REMINDERS[k].minutes.includes(s[k]));
    const MAX_PENDING = 60;
    const STATE_KEY = 'nimazi_native_alerts';
    const REFRESH_MS = 24 * 60 * 60 * 1000;

    const available = () => Boolean(plugin);

    /** Sound / channel name for the chosen voice: 'Al-Hussaini' -> 'athan_al_hussaini'. */
    function voiceKey(s) {
        return 'athan_' + String(s.athan || 'default').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    }

    /** Everything that changes what gets scheduled. */
    function signature(s) {
        return JSON.stringify({
            moon: s.moonOffset, tarawih: s.tarawih, tahajjud: s.tahajjud,
            athan: Boolean(s.nativeAlerts), suhoor: s.suhoor, iftar: s.iftar,
            loc: s.location, type: s.locationType, lat: s.lat, lng: s.lng,
            calc: prayerCalcQuery(s), bells: PRAYERS.map(p => athanEnabled(s, p)),
            voice: voiceKey(s), lang: APP_LANG, clock: CLOCK_24, length: s.athanLength,
        });
    }

    function loadState() {
        try { return JSON.parse(localStorage.getItem(STATE_KEY) || '{}') || {}; } catch (e) { return {}; }
    }
    function saveState(state) {
        try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
    }

    /** 'granted' | 'denied' | 'prompt' ... */
    async function permissionState() {
        if (!plugin) return 'unsupported';
        try { return (await plugin.checkPermissions()).display; } catch (e) { return 'prompt'; }
    }

    /** Android 12+: may we schedule exact alarms? (Otherwise alerts can be several minutes late.) */
    async function exactAllowed() {
        if (!isAndroid) return true;
        try { return (await plugin.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch (e) { return true; }
    }

    async function fetchMonth(s, year, month) {
        const base = (s.locationType === 'coords' && s.lat && s.lng)
            ? `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${s.lat}&longitude=${s.lng}`
            : `https://api.aladhan.com/v1/calendarByAddress/${year}/${month}?address=${encodeURIComponent(s.location)}`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
            const res = await fetch(`${base}&iso8601=true${prayerCalcQuery(s)}`, { signal: controller.signal });
            if (!res.ok) throw new Error('Aladhan HTTP ' + res.status);
            const data = await res.json();
            if (data.code !== 200 || !Array.isArray(data.data)) throw new Error('Aladhan: bad response');
            return data.data;
        } finally {
            clearTimeout(timeout);
        }
    }

    // Compute offsets from the adjusted ISO instant, including across midnight and DST.
    async function upcoming(s) {
        const now = new Date();
        // Include adjacent months only at boundaries. A selected city can
        // already be on a different date from the phone.
        const months = [[now.getFullYear(), now.getMonth() + 1]];
        for (const offset of [-2, DAYS + 2]) {
            const edge = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
            if (edge.getMonth() !== now.getMonth()) months.push([edge.getFullYear(), edge.getMonth() + 1]);
        }
        const days = (await Promise.all(months.map(([y, m]) => fetchMonth(s, y, m)))).flat();
        const from = now.getTime() + 3 * 1000;   // a prayer handed to the open app may be seconds away
        const until = now.getTime() + DAYS * 24 * 60 * 60 * 1000;
        const out = [];
        for (const [index, day] of days.entries()) {
            const tz = day.meta?.timezone;
            {
                for (const [kind, rule] of Object.entries(REMINDERS)) {
                    const reference = days[index - (s.moonOffset || 0) + (kind === 'tarawih' ? 1 : 0)]?.date?.hijri;
                    if (Number(reference?.month?.number) !== 9) continue;
                    if ((kind === 'tahajjud' || kind === 'tarawih') && Number(reference.day) < 21) continue;
                    if (!rule.minutes.includes(s[kind])) continue;
                    const event = Date.parse(day.timings?.[rule.prayer]);
                    const at = event + (kind === 'tarawih' ? 1 : -1) * s[kind] * 60000;
                    if (at > from && at <= until) out.push({ kind, event, at, tz });
                }
            }
            if (!s.nativeAlerts) continue;
            for (const prayer of PRAYERS) {
                if (!athanEnabled(s, prayer)) continue;
                const at = Date.parse(day.timings && day.timings[prayer]);
                if (Number.isFinite(at) && at > from && at <= until) out.push({ prayer, at, tz });
            }
        }
        out.sort((a, b) => a.at - b.at);
        // Android Athan alarms have a separate queue. On iOS keep the nearest
        // events of both types within the existing notification budget.
        return athanAlarm ? out : out.slice(0, MAX_PENDING);
    }

    function timeLabel(at, tz) {
        try { return formatClock(new Date(at), { timeZone: tz || undefined }); } catch (e) { return formatClock(new Date(at)); }
    }

    async function cancelLocal(matches = () => true) {
        const { notifications } = await plugin.getPending();
        const ids = (notifications || []).filter(n => matches(Number(n.id))).map(n => ({ id: n.id }));
        if (ids.length) await plugin.cancel({ notifications: ids });
    }

    /** Android 8+: the sound belongs to a channel, one per voice (a channel's sound can't change). */
    async function ensureChannel(voice, s) {
        if (!isAndroid) return;
        await plugin.createChannel({
            id: voice,
            name: `${t('athan.name')} · ${s.athan || 'default'}`,
            description: t('settings.alerts'),
            importance: 5,          // high: sound and heads-up banner
            visibility: 1,          // show on the lock screen
            sound: `${voice}.m4a`,  // res/raw/<voice>.m4a
            vibration: true,
        });
    }

    function reminderNotification(x, exact) {
        const rule = REMINDERS[x.kind];
        return {
            id: rule.base + Math.floor(x.event / 60000),
            title: t('ramadan.' + x.kind + 'Alert'),
            body: prayerLabel(rule.prayer) + ' · ' + timeLabel(x.event, x.tz),
            schedule: { at: new Date(x.at), allowWhileIdle: true },
            sound: 'ramadan_' + (x.kind === 'suhoor' ? 'suhoor' : 'iftar') + (isAndroid ? '.m4a' : '.caf'),
            channelId: 'ramadan_' + x.kind,
            isExactNotification: exact,
            autoCancel: true,
            extra: { reminder: x.kind, at: x.at },
        };
    }

    // A slow calendar fetch from app startup must not overwrite a newer Save.
    let revision = 0;
    async function schedule(s, { force = false } = {}) {
        if (!plugin) return null;
        const state = loadState();
        if ((!s.nativeAlerts && !hasReminders(s)) || !s.location) {
            ++revision;
            if (state.sig || force) {
                await cancelLocal();
                if (athanAlarm) await athanAlarm.cancelAll();
                saveState({});
            }
            return null;
        }
        const sig = signature(s);
        if (!force && state.sig === sig && Date.now() - (state.at || 0) < REFRESH_MS) return state.next || null;
        const current = ++revision;
        if ((await permissionState()) !== 'granted') return null;
        const list = await upcoming(s);
        if (current !== revision) return null;
        const prayers = list.filter(x => x.prayer);
        const reminders = list.filter(x => x.kind);
        const exact = await exactAllowed();
        const notifications = reminders.map(x => reminderNotification(x, exact));
        if (isAndroid) {
            for (const kind of new Set(reminders.map(x => x.kind))) {
                await plugin.createChannel({
                    id: 'ramadan_' + kind, name: t('ramadan.' + kind + 'Alert'),
                    sound: 'ramadan_' + (kind === 'suhoor' ? 'suhoor' : 'iftar') + '.m4a', importance: 5, vibration: true, visibility: 1,
                });
            }
        }
        if (current !== revision) return null;
        const voice = voiceKey(s);

        if (athanAlarm) {
            const alarms = prayers.map(x => {
                const name = prayerLabel(x.prayer);
                return {
                    id: Math.floor(x.at / 60000),
                    at: x.at,
                    prayer: x.prayer,
                    title: `${name} · ${timeLabel(x.at, x.tz)}`,
                    body: t('alerts.timeFor', { prayer: name }),
                    sound: voice.replace(/^athan_/, 'athan_full_'),   // res/raw/athan_full_<voice>.mp3
                    maxSeconds: s.athanLength === 'short' ? 15 : 0,
                    stopLabel: t('athan.stop'),
                };
            });
            await athanAlarm.schedule({ alarms });
        } else if (prayers.length) {
            await ensureChannel(voice, s);
            for (const x of prayers) {
                const name = prayerLabel(x.prayer);
                notifications.push({
                    id: Math.floor(x.at / 60000),
                    title: `${name} · ${timeLabel(x.at, x.tz)}`,
                    body: t('alerts.body', { prayer: name }),
                    schedule: { at: new Date(x.at), allowWhileIdle: true },
                    sound: isAndroid ? `${voice}.m4a` : `${voice}.caf`,
                    channelId: voice, isExactNotification: exact, autoCancel: true,
                    extra: { prayer: x.prayer, at: x.at },
                });
            }
        }
        if (current !== revision) return null;
        // Replace matching IDs in place. Only remove obsolete slots first.
        const keep = new Set(notifications.map(n => n.id));
        await cancelLocal(id => !keep.has(id));
        if (current !== revision) return null;
        if (notifications.length) await plugin.schedule({ notifications });

        const next = prayers[0] ? { prayer: prayers[0].prayer, label: timeLabel(prayers[0].at, prayers[0].tz) } : null;
        saveState({ sig, at: Date.now(), next, count: list.length });
        return next;
    }

    /** Turn alerts on: ask for permission (and on Android, exact alarms), then schedule. */
    async function requestAccess(s) {
        if (!plugin) throw new Error(t('toast.enableFailed'));
        if (!s.location) throw new Error(t('settings.enterCity'));
        let perm = await plugin.checkPermissions();
        if (perm.display !== 'granted') perm = await plugin.requestPermissions();
        if (perm.display !== 'granted') throw new Error(t('settings.alertsBlockedApp'));
        if (!(await exactAllowed())) {
            try { await plugin.changeExactNotificationSetting(); } catch (e) {}
        }
    }

    async function enable(s) {
        await requestAccess(s);
        const saved = { ...loadSettingsFromStorage(), nativeAlerts: true };
        saveSettingsToStorage(saved);
        return schedule({ ...s, suhoor: saved.suhoor, iftar: saved.iftar, nativeAlerts: true }, { force: true });
    }

    async function disable() {
        saveSettingsToStorage({ ...loadSettingsFromStorage(), nativeAlerts: false });
        ++revision;
        if (plugin) await cancelLocal(id => id < REMINDERS.suhoor.base);
        if (athanAlarm) await athanAlarm.cancelAll();
        saveState({});
    }

    // Removing a reminder works offline and leaves all other alarms intact.
    async function saveReminders(previous, next) {
        const removedOnly = Object.keys(REMINDERS).every(k => !next[k] || previous[k] === next[k]);
        if (removedOnly) {
            ++revision;
            await cancelLocal(id => Object.entries(REMINDERS).some(([kind, rule]) =>
                !next[kind] && id >= rule.base && id < rule.base + 100000000));
            saveState({});
            return;
        }
        await requestAccess(next);
        await schedule(next, { force: true });
    }

    /** Re-check the schedule from saved settings (page load, return to the app, settings change). */
    function refresh(opts) {
        if (!plugin) return Promise.resolve(null);
        return schedule(loadSettingsFromStorage(), opts).catch(err => { console.warn('Athan alerts:', err); return null; });
    }

    // ---------- Nimazi open at prayer time: play the full Athan in the app ----------
    // A notification can only play a 30-second clip (iOS limit), and while Nimazi is
    // open it would play on top of the app. So shortly before an alert is due, if
    // Nimazi is on screen, cancel that alert and let the app play the full Athan:
    // the Prayer screen does it itself (app.js); other pages open it at prayer time.
    let handedOver = false;
    async function handOver() {
        // Android plays the full Athan natively, app open or not: nothing to hand over
        if (!plugin || athanAlarm || document.visibilityState !== 'visible' || !loadSettingsFromStorage().nativeAlerts) return;
        let pending = [];
        try { pending = (await plugin.getPending()).notifications || []; } catch (e) { return; }
        const now = Date.now();
        for (const n of pending) {
            const at = (n.extra && Number(n.extra.at)) || Date.parse(n.schedule && n.schedule.at);
            const prayer = n.extra && n.extra.prayer;
            if (!Number.isFinite(at) || !PRAYERS.includes(prayer) || at - now > 20000 || at - now < -5000) continue;
            try { await plugin.cancel({ notifications: [{ id: n.id }] }); } catch (e) { continue; }
            handedOver = true;
            if (!document.getElementById('prayerGrid')) {
                setTimeout(() => { location.href = `index.html?athan=${prayer}`; }, Math.max(0, at - Date.now()));
            }
        }
    }

    if (plugin) {
        setInterval(handOver, 10000);
        // A tablet can stay on the Prayer screen for days without resuming.
        setInterval(() => {
            if (document.visibilityState === 'visible') refresh();
        }, 3600000);
        // Leaving the app after an alert was handed over: put it back if it's still ahead
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && handedOver) { handedOver = false; refresh({ force: true }); }
        });

        // Tapping an alert: Prayer screen, which plays the full Athan (see handleAthanDeepLink in app.js)
        plugin.addListener('localNotificationActionPerformed', (event) => {
            const prayer = event && event.notification && event.notification.extra && event.notification.extra.prayer;
            if (event?.notification?.extra?.reminder) location.href = 'index.html';
            else if (PRAYERS.includes(prayer)) location.href = `index.html?athan=${prayer}`;
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') refresh();
        });
        refresh();
    }

    /** True when the phone itself plays the full Athan at prayer time (Android). */
    const playsAthanNatively = () => Boolean(athanAlarm);

    return { available, enable, disable, refresh, REMINDERS, hasReminders, saveReminders, permissionState, exactAllowed, isAndroid, playsAthanNatively };
})();
