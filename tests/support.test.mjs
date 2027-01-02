import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('only the voluntary support page links to checkout and no page loads the widget', () => {
    for (const page of readdirSync(new URL('../', import.meta.url)).filter(name => name.endsWith('.html'))) {
        const html = read(page);
        assert.doesNotMatch(html, /<script[^>]*buymeacoffee/i);
        if (page === 'support.html') {
            assert.match(html, /href="https:\/\/buymeacoffee\.com\/shipon" target="_blank" rel="noopener noreferrer"/);
            assert.match(html, /class="support-offer web-only"/);
        } else if (page === 'index.html') {
            assert.match(html, /class="alerts-hint support-offer web-only" id="supportHint" hidden/);
            assert.match(html, /href="support.html" class="alerts-hint-action"/);
            assert.match(html, /href="css\/support.css/);
        } else if (['settings.html', 'about.html', 'tools.html'].includes(page)) {
            assert.match(html, /href="support.html" class="support-link web-only"/);
            assert.match(html, /href="css\/support.css/);
        } else {
            assert.doesNotMatch(html, /href="support.html"/);
        }
    }
    assert.match(read('css/support.css'), /body\.kids-mode :is\(\.support-link, \.support-offer\)[^{]*\{ display: none !important/);
});

test('support messages exist in each of the five dictionaries', () => {
    const keys = [...read('support.html').matchAll(/data-i18n="(support\.\w+)"/g)].map(match => match[1]);
    const translations = read('js/i18n.js');
    for (const key of [...keys, 'support.copied', 'support.action']) assert.equal(translations.split("'" + key + "':").length - 1, 5, key);
});

test('sharing sends friends to the app and never to the payment page', async () => {
    const {runInNewContext} = await import('node:vm');
    let click, shared;
    const button = {addEventListener: (_, handler) => {click = handler;}};
    runInNewContext(read('js/support.js'), {
        document:{getElementById: () => button},
        navigator:{share: async ({url}) => {shared = url;}}
    });
    await click();
    assert.equal(shared, 'https://nimazi.com/');
});
