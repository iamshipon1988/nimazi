import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../js/greeting.js', import.meta.url), 'utf8'), context);
// Times as hours of the day
const at = (month, day, now, weekday = 1) => {
    const g = context.greetingFor({ month, day, weekday, now, fajr: 5, maghrib: 18 });
    return g && (g.night ? `${g.kind} ${g.night}` : g.kind);
};

test("Jumu'ah runs from Fajr to Maghrib on Friday only", () => {
    assert.equal(at(7, 10, 4, 5), null);
    assert.equal(at(7, 10, 5, 5), 'jumuah');
    assert.equal(at(7, 10, 18, 5), null);
    assert.equal(at(7, 10, 12, 4), null);
});

test('Ramadan and both Eids last all day and take priority over Friday', () => {
    assert.equal(at(9, 1, 3, 5), 'ramadan');
    assert.equal(at(10, 1, 12, 5), 'eidFitr');
    assert.equal(at(12, 10, 12, 5), 'eidAdha');
    assert.equal(at(9, 2, 12), null);
    assert.equal(at(12, 9, 12), null);
});

test('Qadr shows on the five odd nights, from Maghrib to Fajr', () => {
    const nights = new Set();
    for (let day = 1; day <= 30; day++) for (const hour of [2, 12, 20]) {
        const g = at(9, day, hour);
        if (g?.startsWith('qadr')) { assert.notEqual(hour, 12); nights.add(g); }
    }
    assert.deepEqual([...nights], ['qadr 21', 'qadr 23', 'qadr 25', 'qadr 27', 'qadr 29']);
    assert.equal(at(9, 26, 20), 'qadr 27');   // the evening before the 27th
    assert.equal(at(9, 27, 2), 'qadr 27');    // the same night, after midnight
    assert.equal(at(9, 27, 20), null);
});

test('the Zakat link shows late in Ramadan, and until a month after Eid al-Adha', () => {
    const on = (month, day) => context.isZakatSeason({ month, day });
    for (const [month, day] of [[9, 21], [9, 30], [12, 1], [12, 10], [12, 30], [1, 1], [1, 9]]) {
        assert.equal(on(month, day), true, `${month}/${day}`);
    }
    for (const [month, day] of [[9, 1], [9, 20], [10, 1], [11, 30], [1, 10], [1, 30], [2, 1], [NaN, NaN]]) {
        assert.equal(on(month, day), false, `${month}/${day}`);
    }
});
