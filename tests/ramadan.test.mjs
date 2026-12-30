import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const nodes = new Map();
const document = {
    getElementById(id) {
        if (!nodes.has(id)) nodes.set(id, { dataset: {} });
        return nodes.get(id);
    }
};
const context = vm.createContext({
    APP_LOCALE: 'en-US', RAMADAN_TEST_MODE: false, document,
    formatNumber: String, formatTime: String, formatDuration: String, t: key => key,
    parseTimeString: (time, date) => new Date(date + 'T' + time + ':00Z'),
});
vm.runInContext(readFileSync(new URL('../js/ramadan.js', import.meta.url), 'utf8'), context);
const { fastSchedule, fastPhase, fastCountdown } = context;
const timings = { Imsak: '05:20', Fajr: '05:30 (EST)', Maghrib: '18:00' };
const entry = { timings, hijriDay: '28', hijriMonthNumber: 9 };
const today = fastSchedule('2027-03-07', entry);
const next = fastSchedule('2027-03-08', { ...entry, hijriDay: '29', timings: { ...timings, Fajr: '05:29' } });

test('Suhoor countdown uses Fajr, including the final fraction of a second', () => {
    assert.equal(today.start, Date.parse('2027-03-07T05:30Z'));
    assert.equal(fastPhase(today.start - 1, today, next, true).target, today.start);
    assert.equal(fastCountdown(1), '00:00:01');
    assert.equal(fastCountdown(45000000), '12:30:00');
    assert.equal(fastPhase(today.start, today, next, true).target, today.end);
});

test('sunset message precedes the next actual Fajr, even if it differs from today', () => {
    assert.equal(fastPhase(today.end, today, next, true).phase, 'now');
    const evening = fastPhase(today.end + 900000, today, next, true);
    assert.equal(evening.schedule.day, 29);
    assert.equal(evening.target, Date.parse('2027-03-08T05:29Z'));
});

test('no invented fast on Eid, missing days or invalid prayer times', () => {
    assert.equal(fastSchedule('2027-03-09', { ...entry, hijriMonthNumber: 10 }), null);
    assert.equal(fastSchedule('2027-03-09', null), null);
    assert.equal(fastSchedule('2027-03-09', { ...entry, timings: { ...timings, Fajr: '--:--' } }), null);
    assert.equal(fastPhase(next.end + 900000, next, null, true).phase, 'sunset');
    assert.equal(fastPhase(next.end, null, null, true), null);
});

test('browsing a different date shows the schedule without a live countdown', () => {
    assert.equal(fastPhase(today.start, next, null, false).phase, 'schedule');
    assert.equal(fastPhase(today.end, null, next, false), null);
});

test('first evening opens at local sunset, progress updates between Fajr and Maghrib', () => {
    const card = document.getElementById('fastCard');
    const opens = today.start - 12 * 3600000;
    context.view = { today: null, tomorrow: today, opens, live: true };
    vm.runInContext('fastView = view', context);
    context.updateFastView(opens - 1);
    assert.equal(card.hidden, true);
    context.updateFastView(opens);
    assert.equal(card.dataset.phase, 'tomorrow');
    assert.equal(document.getElementById('fastGuide').hidden, false);
    context.view = { today, tomorrow: next, opens: 0, live: true };
    vm.runInContext('fastView = view', context);
    context.updateFastView((today.start + today.end) / 2);
    assert.equal(document.getElementById('fastProgress').value, 0.5);
    assert.equal(document.getElementById('fastGuide').hidden, true);
});
