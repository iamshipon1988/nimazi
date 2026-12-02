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
//  notifications: 12 × 5 = 60) from Aladhan's monthly calendar, with the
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
    // Local Notifications are then only used for the permission prompts.
    const athanAlarm = isAndroid && window.Capacitor.Plugins ? window.Capacitor.Plugins.AthanAlarm || null : null;
    const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const DAYS = 12;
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
        const res = await fetch(`${base}&iso8601=true${prayerCalcQuery(s)}`);
        if (!res.ok) throw new Error('Aladhan HTTP ' + res.status);
        const data = await res.json();
        if (data.code !== 200 || !Array.isArray(data.data)) throw new Error('Aladhan: bad response');
        return data.data;
    }

    /** Upcoming prayers with the bell on, soonest first: [{ prayer, at (ms), tz }] */
    async function upcoming(s) {
        const now = new Date();
        const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        const months = [[now.getFullYear(), now.getMonth() + 1], [next.getFullYear(), next.getMonth() + 1]];
        const days = (await Promise.all(months.map(([y, m]) => fetchMonth(s, y, m)))).flat();
        const from = now.getTime() + 3 * 1000;   // a prayer handed to the open app may be seconds away
        const until = now.getTime() + DAYS * 24 * 60 * 60 * 1000;
        const out = [];
        for (const day of days) {
            for (const prayer of PRAYERS) {
                if (!athanEnabled(s, prayer)) continue;
                const at = Date.parse(day.timings && day.timings[prayer]);
                if (Number.isFinite(at) && at > from && at <= until) out.push({ prayer, at, tz: day.meta && day.meta.timezone });
            }
        }
        return out.sort((a, b) => a.at - b.at).slice(0, MAX_PENDING);
    }

    function timeLabel(at, tz) {
        try { return formatClock(new Date(at), { timeZone: tz || undefined }); } catch (e) { return formatClock(new Date(at)); }
    }

    async function cancelAll() {
        const { notifications } = await plugin.getPending();
        if (notifications && notifications.length) {
            await plugin.cancel({ notifications: notifications.map(n => ({ id: n.id })) });
        }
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

    /**
     * Bring the phone's schedule in line with the settings. Cheap when nothing
     * changed (no network). Returns the next alert { prayer, label } or null.
     */
    async function schedule(s, { force = false } = {}) {
        if (!plugin) return null;
        if (!s.nativeAlerts || !s.location) {
            if (loadState().sig) { await cancelAll(); if (athanAlarm) await athanAlarm.cancelAll(); saveState({}); }
            return null;
        }
        if ((await permissionState()) !== 'granted') return null;

        const sig = signature(s);
        const state = loadState();
        if (!force && state.sig === sig && Date.now() - (state.at || 0) < REFRESH_MS) return state.next || null;

        const list = await upcoming(s);
        const voice = voiceKey(s);

        if (athanAlarm) {
            await cancelAll();   // notifications scheduled by 1.0.x
            const alarms = list.map(x => {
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
            const next = list[0] ? { prayer: list[0].prayer, label: timeLabel(list[0].at, list[0].tz) } : null;
            saveState({ sig, at: Date.now(), next, count: alarms.length });
            return next;
        }

        await ensureChannel(voice, s);
        const exact = await exactAllowed();

        await cancelAll();
        const notifications = list.map(x => {
            const name = prayerLabel(x.prayer);
            return {
                id: Math.floor(x.at / 60000),   // minutes since 1970: unique per prayer, fits in 32 bits
                title: `${name} · ${timeLabel(x.at, x.tz)}`,
                body: t('alerts.body', { prayer: name }),
                schedule: { at: new Date(x.at), allowWhileIdle: true },
                sound: isAndroid ? `${voice}.m4a` : `${voice}.caf`,
                channelId: voice,
                isExactNotification: exact,     // never pop the Alarms screen on a routine refresh
                autoCancel: true,
                extra: { prayer: x.prayer, at: x.at },
            };
        });
        if (notifications.length) await plugin.schedule({ notifications });

        const next = list[0] ? { prayer: list[0].prayer, label: timeLabel(list[0].at, list[0].tz) } : null;
        saveState({ sig, at: Date.now(), next, count: notifications.length });
        return next;
    }

    /** Turn alerts on: ask for permission (and on Android, exact alarms), then schedule. */
    async function enable(s) {
        if (!plugin) throw new Error(t('toast.enableFailed'));
        if (!s.location) throw new Error(t('settings.enterCity'));
        let perm = await plugin.checkPermissions();
        if (perm.display !== 'granted') perm = await plugin.requestPermissions();
        if (perm.display !== 'granted') throw new Error(t('settings.alertsBlockedApp'));
        if (!(await exactAllowed())) {
            try { await plugin.changeExactNotificationSetting(); } catch (e) {}
        }
        const saved = { ...loadSettingsFromStorage(), nativeAlerts: true };
        saveSettingsToStorage(saved);
        return schedule({ ...s, nativeAlerts: true }, { force: true });
    }

    async function disable() {
        saveSettingsToStorage({ ...loadSettingsFromStorage(), nativeAlerts: false });
        if (plugin) await cancelAll();
        if (athanAlarm) await athanAlarm.cancelAll();
        saveState({});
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
        // Leaving the app after an alert was handed over: put it back if it's still ahead
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && handedOver) { handedOver = false; refresh({ force: true }); }
        });

        // Tapping an alert: Prayer screen, which plays the full Athan (see handleAthanDeepLink in app.js)
        plugin.addListener('localNotificationActionPerformed', (event) => {
            const prayer = event && event.notification && event.notification.extra && event.notification.extra.prayer;
            if (PRAYERS.includes(prayer)) location.href = `index.html?athan=${prayer}`;
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') refresh();
        });
        refresh();
    }

    /** True when the phone itself plays the full Athan at prayer time (Android). */
    const playsAthanNatively = () => Boolean(athanAlarm);

    return { available, enable, disable, refresh, permissionState, exactAllowed, isAndroid, playsAthanNatively };
})();
