import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../js/native-alerts.js', import.meta.url), 'utf8');
const start = Date.parse('2027-02-15T00:00:00Z');
const minute = 60000;

function fixture(android = false) {
    const settings = { location: 'London' };
    const store = new Map();
    const pending = new Map();
    const events = {};
    const alarms = [];
    const plugin = {
        checkPermissions: async () => ({ display: 'granted' }),
        checkExactNotificationSetting: async () => ({ exact_alarm: 'granted' }),
        addListener: (key, fn) => { events[key] = fn; },
        getPending: async () => ({ notifications: [...pending.values()] }),
        cancel: async ({ notifications }) => notifications.forEach(n => pending.delete(n.id)),
        createChannel: async () => {},
        schedule: async ({ notifications }) => notifications.forEach(n => pending.set(n.id, n)),
    };
    const days = Array.from({ length: 12 }, (_, i) => {
        const iso = m => new Date(start + (1440 * i + m) * minute).toISOString();
        return {
            timings: { Fajr: iso(330 - i), Dhuhr: iso(720), Asr: iso(900), Maghrib: iso(1080 + i), Isha: iso(1160) },
            date: { hijri: { month: { number: 9 } } },
            meta: { timezone: 'Europe/London' },
        };
    });
    const context = vm.createContext({
        AbortController, setTimeout, clearTimeout,
        IS_NATIVE_APP: true, APP_LANG: 'en', CLOCK_24: true,
        window: { Capacitor: {
            getPlatform: () => android ? 'android' : 'ios',
            Plugins: { LocalNotifications: plugin, AthanAlarm: android ? {
                schedule: async data => alarms.splice(0, alarms.length, ...data.alarms),
                cancelAll: async () => { alarms.length = 0; },
            } : null },
        } },
        location: {}, document: { addEventListener() {} }, setInterval() {},
        localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) },
        loadSettingsFromStorage: () => ({ ...settings }), saveSettingsToStorage: s => Object.assign(settings, s),
        prayerCalcQuery: () => '', athanEnabled: (s, p) => s.athanPrayers?.[p] !== false,
        prayerLabel: k => k, t: k => k, formatClock: date => date.toISOString(),
        Date: class extends Date {
            constructor(...args) { super(...(args.length ? args : [start])); }
            static now() { return start; }
        },
        fetch: async url => ({ ok: true, json: async () => ({ code: 200, data: url.includes('/2027/2?') ? days : [] }) }),
    });
    const api = vm.runInContext(source + '\nNativeAlerts', context);
    return { api, settings, plugin, days, pending, events, context, alarms };
}

for (const android of [true, false]) {
    test((android ? 'Android' : 'iOS') + ' reminders use daily prayer times independently of bells and Athan', async () => {
        const { api, settings, pending, days, events, context, alarms } = fixture(android);
        days[2].date.hijri.month.number = 10;
        const next = { ...settings, suhoor: 45, iftar: 15, athanPrayers: { Fajr: false } };
        await api.saveReminders(settings, next);
        Object.assign(settings, next);
        assert.equal(pending.size, 22);
        const [wake, iftar, wake2] = pending.values();
        assert.equal(wake.schedule.at.getTime(), start + 285 * minute);
        assert.equal(wake2.schedule.at.getTime(), start + (1440 + 284) * minute);
        assert.equal(iftar.schedule.at.getTime(), start + 1065 * minute);
        assert.equal(wake.sound, android ? 'ramadan_suhoor.m4a' : 'ramadan_suhoor.caf');
        events.localNotificationActionPerformed({ notification: wake });
        assert.equal(context.location.href, 'index.html');
        await api.enable(next);
        assert.equal(alarms.length, android ? 48 : 0);
        assert.equal(pending.size, android ? 22 : 60);
        assert.ok([...pending.values()].every(n => n.extra.prayer !== 'Fajr'));
        context.fetch = async () => { throw Error('offline'); };
        await api.disable();
        assert.ok(pending.size > 0);
        assert.equal(alarms.length, 0);
        assert.ok([...pending.values()].every(n => n.extra.reminder));
        await api.saveReminders(settings, { ...settings, suhoor: 0 });
        assert.ok(pending.size > 0);
        assert.ok([...pending.values()].every(n => n.extra.reminder === 'iftar'));
    });
}

test('permission refusal and failed downloads leave existing notifications in place', async () => {
    const { api, settings, pending, plugin, context } = fixture();
    await api.saveReminders(settings, { ...settings, iftar: 15 });
    context.fetch = async () => { throw Error('offline'); };
    await assert.rejects(api.saveReminders(settings, { ...settings, suhoor: 30 }), /offline/);
    plugin.checkPermissions = plugin.requestPermissions = async () => ({ display: 'denied' });
    await assert.rejects(api.saveReminders(settings, { ...settings, suhoor: 30 }), /BlockedApp/);
    assert.equal(pending.size, 12);
});

test('a later local start moves night 21 to the preceding evening and the following dawn', async () => {
    const { api, settings, pending, days } = fixture();
    days.forEach((day, index) => { day.date.hijri.day = 19 + index; });
    const next = { ...settings, moonOffset: 1, tarawih: 10, tahajjud: 45 };
    await api.saveReminders(settings, next);
    const events = [...pending.values()];
    const first = kind => events.find(e => e.extra.reminder === kind).schedule.at.getTime();
    assert.equal(first('tarawih'), Date.parse(days[2].timings.Isha) + 10 * minute);
    assert.equal(first('tahajjud'), Date.parse(days[3].timings.Fajr) - 45 * minute);
});
