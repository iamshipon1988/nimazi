// ============================================================
//  Nimazi service worker — makes the app open without a connection.
//
//  • Pages: network first (so updates show up straight away), falling
//    back to the cached copy when offline.
//  • CSS / JS / images / fonts: served from cache, refreshed in the
//    background. Versioned URLs (?v=N) fetch new files on each release.
//  • Prayer times themselves are cached by app.js in localStorage.
//
//  Bump CACHE_VERSION when the list below changes.
// ============================================================

const CACHE_VERSION = 'nimazi-v59';
const NETWORK_TIMEOUT_MS = 4000;

const APP_SHELL = [
    './',
    'index.html',
    'guide.html',
    'css/reading-layout.css?v=2',
    'css/ask.css',
    'js/ask.js',
    'js/ask-library.js',
    'calendar.html',
    'css/calendar.css',
    'js/calendar.js',
    'js/practice.js',
    'qibla.html',
    'mosques.html',
    'css/mosques.css',
    'js/mosques.js',
    'css/greeting.css',
    'js/greeting.js',
    'settings.html',
    'about.html',
    'support.html',
    'css/support.css?v=3',
    'js/support.js?v=1',
    'privacy.html',
    'tools.html',
    'tasbih.html',
    'quran.html',
    'css/styles.css?v=52',
    'css/themes.css',
    'css/layout-scene.css?v=4',
    'css/page-width.css?v=1',
    'js/theme.js',
    'js/i18n.js?v=42',
    'js/utils.js',
    'js/app.js',
    'js/ramadan.js',
    'js/guide.js',
    'js/settings.js',
    'js/qibla.js',
    'js/geomag.js',
    'js/push.js',
    'js/tasbih.js',
    'js/prayerlog.js',
    'js/native-alerts.js',
    'js/quran-data.js',
    'js/quran-core.js',
    'js/quran-plan.js',
    'js/quran.js',
    'js/quran-home.js',
    'js/quran-audio.js',
    'assets/images/prayer/takbir.webp',
    'assets/images/prayer/qiyam.webp',
    'assets/images/prayer/ruku.webp',
    'assets/images/prayer/standing.webp',
    'assets/images/prayer/sujood.webp',
    'assets/images/prayer/jalsa.webp',
    'assets/images/prayer/tasleem-right.webp',
    'assets/images/prayer/tasleem-left.webp',
    'assets/images/bg-green-mobile.jpg',
    'assets/images/bg-ramadan.jpg',
    'assets/images/bg-kids.jpg',
    'assets/images/theme/kids-scene.svg',
    'assets/images/theme/scene-green.svg',
    'assets/images/theme/scene-light.svg',
    'assets/images/theme/corner-gold.svg',
    'assets/images/theme/corner-light.svg',
    'assets/images/theme/branch-kids.svg',
    'assets/images/theme/kids-hills.svg',
    'assets/images/theme/skyline-light.svg',
    'assets/images/theme/skyline-ramadan.svg',
    'assets/images/theme/lantern-gold.svg',
    'assets/images/theme/lantern-bronze.svg',
    'assets/images/theme/lantern-kids.svg',
    'assets/images/theme/suhoor.svg',
    'assets/images/theme/iftar.svg',
    'assets/svg/nimazi-symbol-white.svg',
    'assets/svg/nimazi-logo.svg',
    'assets/favicon/favicon.svg',
    'assets/favicon/ramadan.svg',
    'assets/favicon/favicon-96x96.png',
    'assets/favicon/apple-touch-icon.png',
    'assets/favicon/web-app-manifest-192x192.png',
    'assets/favicon/site.webmanifest',
];

// Cross-origin files worth keeping for offline use (fonts and icons)
const RUNTIME_CACHE_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_VERSION);
        // One file failing (e.g. a flaky connection) must not block installation.
        await Promise.all(APP_SHELL.map(url => cache.add(url).catch(err => console.warn('Precache failed:', url, err))));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k.startsWith('nimazi-') && k !== CACHE_VERSION).map(k => caches.delete(k)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    if (req.headers.has('range')) return;            // audio streaming: let the browser handle it

    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;

    if (req.mode === 'navigate') {
        event.respondWith(networkFirst(req));
    } else if (sameOrigin && !url.pathname.endsWith('.mp3')) {
        event.respondWith(staleWhileRevalidate(event, req));
    } else if (RUNTIME_CACHE_HOSTS.includes(url.hostname)) {
        event.respondWith(staleWhileRevalidate(event, req));
    }
    // Everything else (prayer time API, geocoding, audio) goes straight to the network.
});

async function networkFirst(req) {
    const cache = await caches.open(CACHE_VERSION);
    try {
        const res = await withTimeout(fetch(req), NETWORK_TIMEOUT_MS);
        if (res.ok) cache.put(req, res.clone());
        return res;
    } catch (e) {
        // Addresses have no ".html" on nimazi.com (see cleanPageUrls in theme.js), the saved files do
        const { origin, pathname } = new URL(req.url);
        return (await cache.match(req, { ignoreSearch: true }))
            || (await cache.match(origin + pathname + '.html'))
            || (await cache.match('index.html'))
            || Response.error();
    }
}

async function staleWhileRevalidate(event, req) {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(req);
    const refresh = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
    });

    if (cached) {
        event.waitUntil(refresh.catch(() => {}));
        return cached;
    }
    try {
        return await refresh;
    } catch (e) {
        // Offline and this exact version isn't cached: serve any cached version of the file.
        return (await cache.match(req, { ignoreSearch: true })) || Response.error();
    }
}

function withTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('timeout')), ms);
        promise.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
    });
}

// ==================== NOTIFICATIONS ====================

// Prayer alert from the push server (push-server/). Payload:
// { title, body, tag, url: "index.html?athan=<Prayer>", prayer }
self.addEventListener('push', (event) => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (e) { /* plain text or empty */ }

    const options = {
        body: data.body || 'Tap to open Nimazi.',
        icon: 'assets/favicon/web-app-manifest-192x192.png',
        badge: 'assets/favicon/favicon-96x96.png',
        data: { url: data.url || 'index.html' },
        vibrate: [200, 100, 200],
    };
    // Same tag as the app's own alert, so the two never show twice
    if (data.tag) { options.tag = data.tag; options.renotify = true; }

    event.waitUntil(self.registration.showNotification(data.title || 'Prayer time', options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const target = new URL((event.notification.data && event.notification.data.url) || 'index.html', self.registration.scope).href;

    event.waitUntil((async () => {
        const allClients = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
        });

        for (const client of allClients) {
            if ('focus' in client) {
                await client.focus();
                if ('navigate' in client) await client.navigate(target);
                return;
            }
        }

        if (self.clients.openWindow) {
            await self.clients.openWindow(target);
        }
    })());
});
