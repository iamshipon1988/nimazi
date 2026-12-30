import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadTheme(native, settings = {}) {
    const events = {};
    const calls = [];
    const favicon = {};
    const listen = (name, callback) => { events[name] = callback; };
    const classList = { add() {}, remove() {} };
    const context = vm.createContext({
        location: { pathname: "/" },
        window: {
            addEventListener: listen,
            Capacitor: {
                isNativePlatform: () => native,
                Plugins: { SeasonalIcon: { apply: ({ ramadan }) => calls.push(ramadan) } },
            },
        },
        document: {
            addEventListener: listen,
            documentElement: { classList, style: {} },
            body: { classList },
            querySelector: selector => selector.startsWith('link') ? favicon : null,
        },
        localStorage: { getItem: () => JSON.stringify(settings) },
        setTimeout() {}, clearTimeout() {},
    });
    vm.runInContext(readFileSync(new URL('../js/theme.js', import.meta.url), 'utf8'), context);
    return { events, calls, favicon, sync: context.syncSeasonalIcon };
}

test('a Ramadan theme alone never opts in to changing the launcher', () => {
    const { events, calls } = loadTheme(true, { theme: 'ramadan' });
    events.pageshow();
    events.visibilitychange();
    assert.deepEqual(calls, []);
});

test('automatic icon follows the month independently of theme and resets on opt-out', async () => {
    const { sync, calls } = loadTheme(true, { theme: 'simple', seasonalIcon: true });
    for (const month of [0, 1, 2]) await sync(true, new Date(2027, month, 15));
    await sync(false, new Date(2027, 1, 15));
    assert.deepEqual(calls, [false, true, false, false]);
});

test('browser switches the favicon and restores it after Ramadan', async () => {
    const { sync, favicon } = loadTheme(false);
    await sync(true, new Date(2027, 1, 15));
    assert.equal(favicon.href, 'assets/favicon/ramadan.svg');
    await sync(true, new Date(2027, 2, 15));
    assert.equal(favicon.href, 'assets/favicon/favicon.svg');
});
