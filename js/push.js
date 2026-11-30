// ============================================================
//  push.js — Prayer alerts when Nimazi is closed (Web Push).
//
//  Works with the server in /push-server (Cloudflare Worker).
//  Set PUSH_SERVER_URL after deploying it (see push-server/README.md).
//  While it's empty, Settings falls back to in-app notifications only.
// ============================================================

const PUSH_SERVER_URL = 'https://nimazi-push.sazzad-account.workers.dev';

const PUSH_ENDPOINT_KEY = 'nimazi_push_endpoint';   // last endpoint sent to the server

function pushConfigured() {
    return Boolean(PUSH_SERVER_URL);
}

// Absolute server URL (tolerates a missing "https://" or trailing slash)
function pushServer(path) {
    const base = /^https?:\/\//.test(PUSH_SERVER_URL) ? PUSH_SERVER_URL : 'https://' + PUSH_SERVER_URL;
    return base.replace(/\/+$/, '') + path;
}

function pushSupported() {
    if (IS_NATIVE_APP) return false;   // web push: browsers only (the app needs native notifications)
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function isIOSDevice() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

// iPhone/iPad only allow push for apps added to the Home Screen
function pushNeedsHomeScreen() {
    return isIOSDevice() && !isStandaloneDisplayMode();
}

function urlBase64ToUint8Array(base64) {
    const padded = (base64 + '='.repeat((4 - base64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(padded);
    return Uint8Array.from(raw, c => c.charCodeAt(0));
}

async function pushRegistration() {
    await registerNimaziServiceWorker();
    return navigator.serviceWorker.ready;
}

async function currentPushSubscription() {
    if (!pushSupported()) return null;
    const reg = await pushRegistration();
    return reg.pushManager.getSubscription();
}

async function postToPushServer(path, body) {
    const res = await fetch(pushServer(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
    return data;
}

function pushSettingsBody(subscription, s) {
    const coords = s.locationType === 'coords' && Number.isFinite(s.lat) && Number.isFinite(s.lng);
    return {
        subscription: subscription.toJSON(),
        location: s.location,
        lat: coords ? s.lat : null,
        lng: coords ? s.lng : null,
        method: s.method,
        school: s.school,
        adjustments: s.adjustments,
        prayers: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].filter(p => athanEnabled(s, p)),   // bells that are on
        lang: typeof APP_LANG === 'string' ? APP_LANG : 'en',                                       // alert text language
        hour24: typeof CLOCK_24 === 'boolean' ? CLOCK_24 : false,                                   // alert time format
    };
}

/** Ask permission, subscribe this device and register it with the server. */
async function enablePushAlerts(s) {
    if (!pushConfigured() || !pushSupported()) throw new Error(t('push.unavailable'));
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error(t(permission === 'denied' ? 'push.blocked' : 'push.notAllowed'));

    const reg = await pushRegistration();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
        const keyRes = await fetch(pushServer('/vapid-public-key'));
        const { publicKey } = await keyRes.json();
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
    }
    const result = await postToPushServer('/subscribe', pushSettingsBody(sub, s));
    try { localStorage.setItem(PUSH_ENDPOINT_KEY, sub.endpoint); } catch (e) {}
    return result;
}

/** Remove this device from the server and the browser. */
async function disablePushAlerts() {
    const sub = await currentPushSubscription();
    if (sub) {
        await postToPushServer('/unsubscribe', { endpoint: sub.endpoint }).catch(err => console.warn('Unsubscribe failed:', err));
        await sub.unsubscribe().catch(() => {});
    }
    try { localStorage.removeItem(PUSH_ENDPOINT_KEY); } catch (e) {}
}

/**
 * Keep the server in step with this device: send new location/calculation
 * settings, and re-register if the browser rotated the push subscription.
 * Safe to call on every page load; does nothing unless alerts are on.
 */
async function syncPushAlerts(s, { force = false } = {}) {
    if (!s.pushAlerts || !pushConfigured() || !pushSupported() || Notification.permission !== 'granted') return null;
    const sub = await currentPushSubscription();
    if (!sub) return null;
    let last = null;
    try { last = localStorage.getItem(PUSH_ENDPOINT_KEY); } catch (e) {}
    if (!force && last === sub.endpoint) return null;
    const result = await postToPushServer('/subscribe', pushSettingsBody(sub, s));
    try { localStorage.setItem(PUSH_ENDPOINT_KEY, sub.endpoint); } catch (e) {}
    return result;
}
