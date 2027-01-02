import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadTheme(native, settings = {}) {
    const events = {};
    const calls = [];
    const favicon = {};
    const listen = (name, callback) => { events[name] = callback; };
    const classes = new Set();
    const classList = {
        add: (...names) => names.forEach(n => classes.add(n)),
        contains: name => classes.has(name),
        remove: (...names) => names.forEach(n => classes.delete(n)),
        toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
    };
    const context = vm.createContext({
        location: { pathname: "/" },
        window: {
            addEventListener: listen,
            matchMedia: () => ({ matches: true }),
            Capacitor: {
                isNativePlatform: () => native,
                Plugins: { SeasonalIcon: { apply: ({ ramadan }) => calls.push(ramadan) } },
            },
        },
        document: {
            addEventListener: listen,
            documentElement: { classList: { add() {} }, style: {} },
            body: { classList },
            querySelector: selector => selector.startsWith('link') ? favicon : null,
        },
        localStorage: { getItem: () => JSON.stringify(settings) },
        setTimeout() {}, clearTimeout() {},
    });
    vm.runInContext(readFileSync(new URL('../js/theme.js', import.meta.url), 'utf8'), context);
    return { events, calls, favicon, classes, context, sync: context.syncSeasonalIcon };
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

test('themes saved before the rename keep their look; unknown ones fall back to Green', () => {
    for (const [saved, expected] of [['auto', 'green-mode'], ['default', 'green-mode'], ['ramadan', 'light-mode'],
        ['light', 'light-mode'], ['kids', 'kids-mode'], ['simple', 'simple-mode'], [undefined, 'green-mode'], ['gone', 'green-mode']]) {
        const { classes } = loadTheme(false, { theme: saved });
        classes.delete('is-native-app'); classes.delete('is-ramadan');
        classes.delete('layout-scene');
        assert.deepEqual([...classes], [expected], String(saved));
    }
});

test('Ramadan is added to every theme and removed afterwards', () => {
    const { classes, context } = loadTheme(false);
    const { classes: grid } = loadTheme(false, { layout: 'grid' });
    assert.equal(grid.has('layout-scene'), false);
    for (const theme of ['green', 'light', 'kids', 'simple']) {
        context.applyThemeClass(theme, true);
        // Scene is the default layout, except in Simple
        assert.equal(classes.delete('layout-scene'), theme !== 'simple');
        assert.deepEqual([...classes].sort(), ['is-ramadan', theme + '-mode'].sort());
        context.applyThemeClass(theme, false);
        classes.delete('layout-scene');
        assert.deepEqual([...classes], [theme + '-mode']);
    }
});
