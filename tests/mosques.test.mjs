import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function load({ replies = [], userAgent = '', maxTouchPoints = 0, language = 'de-DE' } = {}) {
    const store = {}, requests = [];
    const context = vm.createContext({
        document: { getElementById: () => null }, navigator: { userAgent, maxTouchPoints, language },
        localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
        APP_LANG: 'en', URLSearchParams, AbortController, setTimeout, clearTimeout,
        formatNumber: (n, o) => new Intl.NumberFormat('en', o).format(n), t: k => k.split('.')[1],
        fetch: async (url, { body }) => {
            requests.push({ url, query: body.get('data') });
            const reply = replies.shift();
            if (reply instanceof Error) throw reply;
            return { ok: true, json: async () => reply };
        },
    });
    vm.runInContext(readFileSync(new URL('../js/mosques.js', import.meta.url), 'utf8'), context);
    return { context, requests };
}
const node = (lat, lon, tags = {}) => ({ type: 'node', lat, lon, tags });
const many = Array.from({ length: 9 }, (_, i) => node(51.5 + i / 100, 0, { name: 'M' + i }));
const here = { lat: 51.50349, lng: 0.00012 };
const plain = value => JSON.parse(JSON.stringify(value));

test('a building and the point inside it are one mosque; shrines and broken entries are left out', () => {
    const { context } = load();
    const list = plain(context.parseMosques([
        node(51.5, 0), { type: 'way', center: { lat: 51.5001, lon: 0 }, tags: { name: 'Central', 'addr:street': 'High St', 'addr:housenumber': '5' } },
        node(51.5002, 0, { name: 'Central' }), node(51.5003, 0, { name: 'Next door' }),
        node(51.6, 0, { place_of_worship: 'shrine' }), { type: 'relation', tags: {} },
    ], 'en'));
    assert.deepEqual(list.map(m => [m.name, m.address]), [['Central', '5 High St'], ['Next door', '']]);
});

test('sends only a rounded location, widens a thin search, then uses the saved list', async () => {
    const { context, requests } = load({ replies: [{ elements: many.slice(0, 2) }, { elements: many }] });
    assert.equal((await context.mosquesNear(here)).length, 9);
    assert.deepEqual(requests.map(r => r.query.match(/around:([^)]*)/)[1]), ['3000,51.50,0.00', '12000,51.50,0.00']);
    assert.equal((await context.mosquesNear(here)).length, 9);
    assert.equal(requests.length, 2);
});

test('a failed or partial answer moves on to the second server; total failure is reported', async () => {
    const ok = load({ replies: [{ elements: [], remark: 'timed out' }, { elements: many }] });
    assert.equal((await ok.context.mosquesNear(here)).length, 9);
    assert.notEqual(ok.requests[0].url, ok.requests[1].url);
    const down = load({ replies: [new Error('offline'), new Error('offline')] });
    await assert.rejects(down.context.mosquesNear(here), /offline/);
});

test('nearest first, with sensible units', () => {
    const { context } = load();
    const [first, second] = context.nearestFirst([{ lat: 51.52, lng: 0 }, { lat: 51.505, lng: 0 }], { lat: 51.5, lng: 0 });
    assert.equal(context.formatDistance(first.metres), '550 m');
    assert.equal(context.formatDistance(second.metres), '2.2 km');
    assert.equal(load({ language: 'en-GB' }).context.formatDistance(second.metres), '1.4 mi');
});

test('directions open Apple Maps on iPhone and iPad, Google Maps elsewhere', () => {
    const url = options => load(options).context.directionsUrl({ lat: 1.5, lng: -2.5 });
    assert.equal(url({ userAgent: 'iPhone' }), 'https://maps.apple.com/?daddr=1.5,-2.5');
    assert.match(url({ userAgent: 'Macintosh', maxTouchPoints: 5 }), /apple/);
    assert.equal(url({ userAgent: 'Android' }), 'https://www.google.com/maps/dir/?api=1&destination=1.5,-2.5');
});
