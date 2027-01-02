// Translate static text marked with data-i18n (see i18n.js). utils.js loads
// at the end of <body> on every page, so the markup is ready.
if (typeof applyI18n === 'function') applyI18n();

// ============================================================
//  utils.js — Shared utilities for Nimazi
//  Loaded after theme.js and before app.js / settings.js.
// ============================================================

// ==================== LOCATION DETECTION ====================
//
// Detects the user's location via the browser Geolocation API and
// reverse-geocodes it to a human-readable city name.
//
// @param {HTMLInputElement} inputEl  — the text field to populate
// @param {HTMLButtonElement} buttonEl — the trigger button (shows spinner/check/error)
//
async function detectUserLocation(inputEl, buttonEl) {
    if (!navigator.geolocation) {
        alert(t('location.unsupported'));
        return;
    }

    buttonEl.disabled = true;
    buttonEl.innerHTML = '<span class="material-icons rotating">refresh</span>';

    try {
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                timeout: 10000,
                maximumAge: 300000,
            });
        });

        const { latitude, longitude } = position.coords;
        const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
        );
        if (!response.ok) throw new Error('Failed to fetch location data');

        const data    = await response.json();
        const city    = data.city || data.locality || data.principalSubdivision;
        const country = data.countryName || data.countryCode;
        const label   = city ? `${city}, ${country}` : country;

        if (!label) throw new Error('Could not determine location name');

        inputEl.value = label;
        inputEl.dataset.lat          = latitude;
        inputEl.dataset.lng          = longitude;
        inputEl.dataset.locationType = 'coords';
        hideLocationSuggestions(inputEl.parentElement);

        buttonEl.innerHTML = '<span class="material-icons">check_circle</span>';
        setTimeout(() => {
            buttonEl.innerHTML = '<span class="material-icons">my_location</span>';
            buttonEl.disabled  = false;
        }, 2000);

    } catch (error) {
        buttonEl.innerHTML = '<span class="material-icons">error</span>';

        let msg = t('location.failed');
        if (error.code === 1)      msg += t('location.denied');
        else if (error.code === 2) msg += t('location.unavailable');
        else if (error.code === 3) msg += t('location.timeout');
        else                       msg += t('location.tryAgain');

        alert(msg);
        setTimeout(() => {
            buttonEl.innerHTML = '<span class="material-icons">my_location</span>';
            buttonEl.disabled  = false;
        }, 2000);
    }
}

// Shared by the Qibla compass and the mosque finder
async function geocodeAddress(text) {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(text)}&limit=1&lang=en`);
    if (!res.ok) throw new Error('Geocoding failed');
    const data = await res.json();
    const f = data.features && data.features[0];
    if (!f) throw new Error('Location not found');
    const [lng, lat] = f.geometry.coordinates;
    return { lat, lng };
}

function getGpsPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('Geolocation is not supported'));
        navigator.geolocation.getCurrentPosition(
            (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
            reject,
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
    });
}

// ==================== LOCATION AUTOCOMPLETE ====================
//
// A single implementation shared by the settings page and the onboarding modal.
//
// @param {HTMLInputElement} inputEl   — the text field
// @param {HTMLElement}      wrapperEl — parent element that receives the dropdown
// @param {Function|null}    onSubmit  — called when Enter is pressed with no active suggestion
//                                       (use for onboarding "Get Started"; pass null for settings)
//
let _autocompleteTimer = null;

async function fetchLocationSuggestions(query) {
    try {
        const res = await fetch(
            `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&lang=en`
        );
        if (!res.ok) return [];
        const data = await res.json();
        return data.features || [];
    } catch (e) {
        return []; // Silently fail — user can still type manually
    }
}

function renderLocationSuggestions(features, inputEl, wrapperEl) {
    hideLocationSuggestions(wrapperEl);
    if (!features.length) return;

    const list    = document.createElement('ul');
    list.className = 'location-suggestions';

    features.forEach(feature => {
        const p      = feature.properties || {};
        const coords = feature.geometry.coordinates; // GeoJSON: [lng, lat]
        const lng    = coords[0];
        const lat    = coords[1];

        const name    = p.name || p.county || '';
        const state   = p.state || '';
        const country = p.country || '';
        if (!name && !country) return;

        const inputLabel = name && country ? `${name}, ${country}` : (name || country);
        const sublabel   = [state, country].filter(Boolean).join(', ');

        const li = document.createElement('li');
        li.className = 'location-suggestion-item';
        li.innerHTML = `
            <span class="suggestion-primary">${name || country}</span>
            ${sublabel ? `<span class="suggestion-secondary">${sublabel}</span>` : ''}
        `;
        li.addEventListener('click', () => {
            inputEl.value = inputLabel;
            inputEl.dataset.lat          = lat;
            inputEl.dataset.lng          = lng;
            inputEl.dataset.locationType = 'coords';
            hideLocationSuggestions(wrapperEl);
        });
        list.appendChild(li);
    });

    if (list.children.length) wrapperEl.appendChild(list);
}

function hideLocationSuggestions(wrapperEl) {
    if (!wrapperEl) return;
    const el = wrapperEl.querySelector('.location-suggestions');
    if (el) el.remove();
}

function setupLocationAutocomplete(inputEl, wrapperEl, onSubmit) {
    if (inputEl._autocompleteSetup) return;
    inputEl._autocompleteSetup = true;

    // Clear stored coordinates when user types (so we don't save stale coords)
    inputEl.addEventListener('input', () => {
        delete inputEl.dataset.lat;
        delete inputEl.dataset.lng;
        delete inputEl.dataset.locationType;
        clearTimeout(_autocompleteTimer);
        const query = inputEl.value.trim();
        if (query.length < 3) { hideLocationSuggestions(wrapperEl); return; }
        _autocompleteTimer = setTimeout(async () => {
            const features = await fetchLocationSuggestions(query);
            renderLocationSuggestions(features, inputEl, wrapperEl);
        }, 350);
    });

    // Keyboard navigation within the dropdown
    inputEl.addEventListener('keydown', (e) => {
        const list = wrapperEl.querySelector('.location-suggestions');

        if (e.key === 'Escape') {
            hideLocationSuggestions(wrapperEl);
            return;
        }

        if (!list) {
            if (e.key === 'Enter' && onSubmit) { e.preventDefault(); onSubmit(); }
            return;
        }

        const items    = Array.from(list.querySelectorAll('.location-suggestion-item'));
        const activeIdx = items.findIndex(i => i.classList.contains('active'));

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const next = activeIdx < items.length - 1 ? activeIdx + 1 : 0;
            items.forEach(i => i.classList.remove('active'));
            items[next].classList.add('active');
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prev = activeIdx > 0 ? activeIdx - 1 : items.length - 1;
            items.forEach(i => i.classList.remove('active'));
            items[prev].classList.add('active');
        } else if (e.key === 'Enter') {
            const active = list.querySelector('.location-suggestion-item.active');
            if (active) {
                e.preventDefault();
                active.click();
            } else if (onSubmit) {
                e.preventDefault();
                onSubmit();
            }
        }
    });

    // Dismiss dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!wrapperEl.contains(e.target)) {
            hideLocationSuggestions(wrapperEl);
        }
    });
}

// ==================== NOTIFICATIONS ====================

let nimaziServiceWorkerRegistrationPromise = null;

function isStandaloneDisplayMode() {
    if (IS_NATIVE_APP) return true;   // the store app behaves like the installed web app
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

async function registerNimaziServiceWorker() {
    // The store app ships its files inside the app, so no offline cache is needed there
    if (IS_NATIVE_APP || !('serviceWorker' in navigator)) return null;
    if (!nimaziServiceWorkerRegistrationPromise) {
        nimaziServiceWorkerRegistrationPromise = navigator.serviceWorker.register('sw.js');
    }
    try {
        return await nimaziServiceWorkerRegistrationPromise;
    } catch (error) {
        console.warn('Service worker registration failed:', error);
        return null;
    }
}

async function requestPrayerNotificationPermission() {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission !== 'default') return Notification.permission;
    await registerNimaziServiceWorker();
    return Notification.requestPermission();
}

async function showPrayerNotification(title, options = {}) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;

    const registration = await registerNimaziServiceWorker();
    if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return true;
    }

    try {
        new Notification(title, options);
        return true;
    } catch (error) {
        console.warn('Unable to show notification:', error);
        return false;
    }
}

// ==================== PULL TO REFRESH ====================
// Pull down from the top of the page and let go to reload it. Only in the
// installed app: in a browser tab, Safari and Chrome already do this.

function initPullToRefresh() {
    if (!isStandaloneDisplayMode() || !('ontouchstart' in window)) return;

    const THRESHOLD = 70;   // px (after resistance) needed to refresh
    const MAX = 110;
    const el = document.createElement('div');
    el.className = 'pull-refresh';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="material-icons">refresh</span>';
    document.body.appendChild(el);

    let startY = null;
    let pull = 0;
    let busy = false;

    const atTop = (target) => {
        if ((document.scrollingElement?.scrollTop || 0) > 0 || document.body.scrollTop > 0 || window.scrollY > 0) return false;
        for (let n = target; n && n !== document.body; n = n.parentElement) {
            if (n.scrollTop > 0) return false;   // inside a scrolled list or pop-up
        }
        return true;
    };
    const blocked = (target) =>
        target.closest('[data-no-pull-refresh], input, select, textarea, [contenteditable="true"]') ||
        document.querySelector('[class*="modal"].show');

    const render = () => {
        const progress = Math.min(pull / THRESHOLD, 1);
        el.style.transform = `translate(-50%, ${pull - 56}px) rotate(${pull * 3}deg)`;
        el.style.opacity = String(progress);
        el.classList.toggle('is-ready', pull >= THRESHOLD);
    };
    const reset = () => {
        startY = null;
        pull = 0;
        el.classList.add('is-settling');
        el.style.transform = '';
        el.style.opacity = '';
        el.classList.remove('is-ready');
        setTimeout(() => el.classList.remove('is-settling'), 250);
    };

    document.addEventListener('touchstart', (e) => {
        if (busy || e.touches.length !== 1 || blocked(e.target) || !atTop(e.target)) return;
        startY = e.touches[0].clientY;
        pull = 0;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (startY === null) return;
        const dy = e.touches[0].clientY - startY;
        if (dy <= 0 && pull === 0) { startY = null; return; }   // scrolling up, not pulling
        pull = Math.min(Math.max(dy, 0) * 0.5, MAX);            // resistance
        render();
    }, { passive: true });

    const end = () => {
        if (startY === null) return;
        if (pull >= THRESHOLD) {
            busy = true;
            el.classList.add('is-refreshing');
            el.style.transform = `translate(-50%, ${THRESHOLD - 56}px)`;
            el.style.opacity = '1';
            if (navigator.vibrate) navigator.vibrate(10);
            setTimeout(() => location.reload(), 150);
        } else {
            reset();
        }
    };
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', reset, { passive: true });
}

initPullToRefresh();

// ==================== SWIPE BACK (store app) ====================
// On a screen with a back button (a Guide topic, a surah), pull from left to
// right anywhere to go back; right to left in Arabic and Urdu. It presses the
// page's own back button. Browsers already have their own swipe back.

function initSwipeBack() {
    if (!IS_NATIVE_APP || !document.querySelector('.guide-back')) return;

    const LOCK = 10;       // px moved before deciding between swipe and scroll
    const COMMIT = 90;     // px pulled to go back
    const FLICK = 40;      // px is enough when the swipe is quick
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let swipe = null;      // { back, view, x, y, time, dx, locked }

    const scrollsSideways = (target) => {
        for (let n = target; n && n !== document.body; n = n.parentElement) {
            if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
        }
        return false;
    };
    const direction = () => (document.documentElement.dir === 'rtl' ? -1 : 1);
    const move = (view, px, ms) => {
        view.style.transition = ms ? `transform ${ms}ms ease-out` : 'none';
        view.style.transform = px && !calm.matches ? `translateX(${px * direction()}px)` : '';
    };
    const clear = (view) => { view.style.transition = ''; view.style.transform = ''; };

    const cancel = () => {
        if (swipe && swipe.locked) {
            const { view } = swipe;
            move(view, 0, 180);
            setTimeout(() => { if (!swipe || swipe.view !== view) clear(view); }, 200);
        }
        swipe = null;
    };

    document.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) { cancel(); return; }
        const back = [...document.querySelectorAll('.guide-back')].find(b => b.offsetParent);
        const selection = window.getSelection();
        if (!back || e.target.closest('input, select, textarea, .quran-player, .mobile-bottom-nav') ||
            (selection && !selection.isCollapsed) || document.querySelector('[class*="modal"].show') ||
            scrollsSideways(e.target)) { swipe = null; return; }
        const { clientX: x, clientY: y } = e.touches[0];
        swipe = { back, view: back.parentElement, x, y, time: Date.now(), dx: 0, locked: false };
    }, { passive: true });

    // Capture phase: once it is a swipe, pull-to-refresh must not see the move
    document.addEventListener('touchmove', (e) => {
        if (!swipe) return;
        const dx = (e.touches[0].clientX - swipe.x) * direction();
        const dy = Math.abs(e.touches[0].clientY - swipe.y);
        if (!swipe.locked) {
            if (Math.max(Math.abs(dx), dy) < LOCK) return;
            if (dx < dy * 2 || !e.cancelable) { swipe = null; return; }   // scrolling, or the other way
            swipe.locked = true;
        }
        e.preventDefault();
        e.stopPropagation();
        swipe.dx = Math.max(dx, 0);
        move(swipe.view, swipe.dx, 0);
    }, { passive: false, capture: true });

    document.addEventListener('touchend', () => {
        if (!swipe || !swipe.locked) { swipe = null; return; }
        const quick = Date.now() - swipe.time < 250;
        if (swipe.dx < (quick ? FLICK : COMMIT)) { cancel(); return; }
        const { back, view } = swipe;
        swipe = null;
        nativeHaptic('light');
        move(view, window.innerWidth, 160);
        setTimeout(() => {
            back.click();
            setTimeout(() => clear(view), 150);   // hidden by now; ready for next time
        }, calm.matches ? 0 : 160);
    }, { passive: true });
    document.addEventListener('touchcancel', cancel, { passive: true });
}

initSwipeBack();

// ==================== ANDROID BACK BUTTON (store app) ====================
// Back goes to the previous page or view (Guide and Quran use #links, which
// are history entries too). On the first screen it sends the app to the
// background instead of closing it, so a recitation keeps playing.

// Remember which tab we're leaving, so the next page slides the right way (theme.js)
window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem('nimazi_nav_from', String(navIndexFor(location.pathname) ?? '')); } catch (e) {}
});

// ==================== HAPTICS (store app) ====================
// A light tap on tab presses, like a native tab bar. Returns false outside
// the app (callers can fall back to navigator.vibrate, which iPhones lack).
function nativeHaptic(kind = 'light') {
    const H = IS_NATIVE_APP && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
    if (!H) return false;
    try {
        const r = kind === 'success' ? H.notification({ type: 'SUCCESS' }) : H.impact({ style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
        if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch (e) {}
    return true;
}
document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.bottom-nav-item, .side-nav-item')) nativeHaptic('light');
}, true);

(function handleAndroidBackButton() {
    const App = IS_NATIVE_APP && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!App) return;
    App.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack) history.back();
        else App.minimizeApp();
    });
})();

// Register on every page so the app shell gets cached for offline use,
// whichever page the user opens first.
registerNimaziServiceWorker();
