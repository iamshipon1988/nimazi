import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../js/calendar.js', import.meta.url), 'utf8'), context);
const { calendarRows, ramadanYear } = context;

function month(length) {
    return Array.from({ length }, (_, index) => {
        const day = new Date(Date.UTC(2027, 1, 8 + index));
        const iso = day.toISOString().slice(0, 10);
        return {
            timings: { Fajr: iso + 'T05:30:00-05:00', Maghrib: iso + 'T17:45:00-05:00' },
            date: {
                hijri: { year: '1448', month: { number: 9, days: length }, day: String(index + 1) },
                gregorian: { year: '2027', month: { number: day.getUTCMonth() + 1 }, day: day.getUTCDate() }
            },
            meta: { timezone: 'America/New_York' }
        };
    });
}

test('calendar uses the current or upcoming Ramadan in the selected city', () => {
    const now = new Date('2027-03-09T02:00:00Z');
    const cache = { timezone: 'America/New_York', dates: {
        '2027-03-08': { hijriYear: '1448', hijriMonthNumber: 9 },
        '2027-03-09': { hijriYear: '1448', hijriMonthNumber: 10 }
    } };
    assert.equal(ramadanYear(now, cache), 1448);
    assert.equal(ramadanYear(new Date('2027-03-09T06:00:00Z'), cache), 1449);
    assert.equal(ramadanYear(new Date('2026-12-30T12:00Z')), 1448);
});

test('both month lengths include the correct Gregorian rollover and elapsed fast', () => {
    for (const length of [29, 30]) {
        const { rows } = calendarRows(month(length), 1448);
        assert.equal(rows.length, length);
        assert.equal(rows[21].stamp, Date.UTC(2027, 2, 1));
        assert.equal(rows[0].end - rows[0].start, 735 * 60000);
    }
});

test('reject incomplete calendars, mixed dates and unzoned times before sharing', () => {
    const days = month(30);
    assert.throws(() => calendarRows(days.slice(0, 29), 1448));
    assert.throws(() => calendarRows(days, 1449));
    days[12].date.hijri.day = 11;
    assert.throws(() => calendarRows(days, 1448));
    days[12].date.hijri.day = 13;
    days[12].timings.Fajr = '2027-02-20T05:30:00';
    assert.throws(() => calendarRows(days, 1448));
});
