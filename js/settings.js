const MAX_ADJUSTMENT_MIN = 30;
let pendingAdjustments = {};   // edited copy of settings.adjustments, saved on Save

// Pre-fill form from saved settings
(function initSettingsPage() {
    const s = loadSettingsFromStorage();

    const input = document.getElementById('locationInput');
    input.value = s.location || '';

    // Restore GPS/autocomplete coordinates so Save re-uses them
    if (s.locationType === 'coords' && s.lat && s.lng) {
        input.dataset.lat          = s.lat;
        input.dataset.lng          = s.lng;
        input.dataset.locationType = 'coords';
    }

    document.getElementById('themeSelect').value = s.theme;
    document.getElementById('athanSelect').value = s.athan;
    document.getElementById('athanLengthSelect').value = s.athanLength;
    document.getElementById('keepScreenOnSelect').value = s.keepScreenOn ? '1' : '0';

    // Prayer time calculation
    document.getElementById('methodSelect').value = String(s.method);
    document.getElementById('schoolSelect').value = String(Number(s.school) === 1 ? 1 : 0);
    pendingAdjustments = { ...s.adjustments };
    ADJUSTABLE_PRAYERS.forEach(renderAdjustment);
    showDetectedMethod();
    document.getElementById('methodSelect').addEventListener('change', showDetectedMethod);

    registerNimaziServiceWorker();
    updateAlertsUI();
})();

// Wire up shared autocomplete (utils.js)
setupLocationAutocomplete(
    document.getElementById('locationInput'),
    document.getElementById('locationInput').parentElement,
    null // no submit-on-Enter; the form has its own Save button
);

// ==================== PRAYER TIME ADJUSTMENTS ====================

function renderAdjustment(prayer) {
    const v = Number(pendingAdjustments[prayer]) || 0;
    const out = document.getElementById('adjust-' + prayer);
    out.textContent = v === 0 ? '0 min' : `${v > 0 ? '+' : '−'}${Math.abs(v)} min`;
    out.classList.toggle('is-changed', v !== 0);
}

function stepAdjustment(prayer, delta) {
    const v = (Number(pendingAdjustments[prayer]) || 0) + delta;
    pendingAdjustments[prayer] = Math.max(-MAX_ADJUSTMENT_MIN, Math.min(MAX_ADJUSTMENT_MIN, v));
    renderAdjustment(prayer);
}

// Under "Automatic", say which authority the last download actually used.
function showDetectedMethod() {
    const help = document.getElementById('methodHelp');
    const isAuto = document.getElementById('methodSelect').value === 'auto';
    let detected = null;
    try {
        const cache = JSON.parse(localStorage.getItem('athanClockPrayerCache') || '{}');
        if (cache.calc !== undefined && !/method=/.test(cache.calc)) detected = cache.methodName;
    } catch (e) { /* no cache yet */ }

    help.textContent = isAuto
        ? (detected ? `Currently using: ${detected}.` : 'Picks the authority used in your region.') +
          ' Choose one if your local mosque uses a different method.'
        : 'Times will follow this method wherever you are.';
}

function cancelSettings() {
    history.back();
}

// Settings as currently entered in the form (not yet saved)
function readSettingsForm() {
    const input = document.getElementById('locationInput');
    const methodValue = document.getElementById('methodSelect').value;
    return {
        ...loadSettingsFromStorage(),
        location:     input.value.trim(),
        lat:          input.dataset.lat ? parseFloat(input.dataset.lat) : null,
        lng:          input.dataset.lng ? parseFloat(input.dataset.lng) : null,
        locationType: input.dataset.locationType || 'address',
        theme:        document.getElementById('themeSelect').value,
        athan:        document.getElementById('athanSelect').value,
        athanLength:  document.getElementById('athanLengthSelect').value,
        keepScreenOn: document.getElementById('keepScreenOnSelect').value === '1',
        method:       methodValue === 'auto' ? 'auto' : Number(methodValue),
        school:       Number(document.getElementById('schoolSelect').value),
        adjustments:  { ...pendingAdjustments },
    };
}

async function saveSettings() {
    const next = readSettingsForm();

    if (!next.location) {
        alert('Please enter a location to see prayer times');
        return;
    }

    saveSettingsToStorage(next);

    // Prayer alerts follow the new location / calculation settings
    if (next.pushAlerts && typeof syncPushAlerts === 'function') {
        const btn = document.querySelector('.settings-save-button');
        if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
        await Promise.race([
            syncPushAlerts(next, { force: true }).catch(err => console.warn('Alert sync failed:', err)),
            new Promise(resolve => setTimeout(resolve, 5000)),
        ]);
    }

    // Navigate to prayer times so the app refreshes with new settings
    window.location.href = 'index.html';
}

// Preview the selected athan (play/stop toggle)
function previewAthan() {
    const athanSelect = document.getElementById('athanSelect');
    const athanLengthSelect = document.getElementById('athanLengthSelect');
    const previewButton = document.getElementById('previewAthanButton');
    const audio = document.getElementById('athanAudio');
    const source = audio.querySelector('source');
    const isShortAthan = athanLengthSelect.value === 'short';

    if (!audio.paused) {
        window.clearTimeout(audio._previewStopTimer);
        audio.pause();
        audio.currentTime = 0;
        previewButton.textContent = '🔊 Play';
        return;
    }

    source.src = `athan/${athanSelect.value}.mp3`;
    audio.load();
    previewButton.textContent = '⏹ Stop';
    window.clearTimeout(audio._previewStopTimer);
    audio.currentTime = 0;
    audio.play().catch(() => {
        alert('Unable to play athan. Please check your audio settings.');
        previewButton.textContent = '🔊 Play';
    });

    if (isShortAthan) {
        window.clearTimeout(audio._previewStopTimer);
        audio._previewStopTimer = window.setTimeout(() => {
            audio.pause();
            audio.currentTime = 0;
            previewButton.textContent = '🔊 Play';
        }, 15000);
    }

    audio.onended = () => {
        window.clearTimeout(audio._previewStopTimer);
        previewButton.textContent = '🔊 Play';
    };
}

// ==================== PRAYER ALERTS ====================

function pushAlertsAvailable() {
    return typeof pushConfigured === 'function' && pushConfigured() && pushSupported();
}

function onAlertsButton() {
    return pushAlertsAvailable() ? togglePushAlerts() : requestPrayerNotifications();
}

async function updateAlertsUI(message) {
    if (!pushAlertsAvailable()) return updateNotificationPermissionUI();

    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');
    const s = loadSettingsFromStorage();
    button.disabled = false;

    if (pushNeedsHomeScreen()) {
        button.disabled = true;
        button.textContent = 'Add to Home Screen First';
        status.textContent = 'On iPhone and iPad, prayer alerts work once Nimazi is on your Home Screen: tap Share, then “Add to Home Screen”, and open Nimazi from there.';
        return;
    }
    if (Notification.permission === 'denied') {
        button.disabled = true;
        button.textContent = 'Notifications Blocked';
        status.textContent = 'Notifications are blocked for Nimazi. Allow them in your browser or iPhone settings, then come back here.';
        return;
    }

    const sub = await currentPushSubscription().catch(() => null);
    const on = s.pushAlerts && sub && Notification.permission === 'granted';
    button.textContent = on ? 'Turn Off Prayer Alerts' : 'Turn On Prayer Alerts';
    status.textContent = message || (on
        ? 'On. You’ll get a notification at each prayer, even when Nimazi is closed. Tap it to hear the Athan.'
        : 'Get a notification at each prayer time, even when Nimazi is closed. Tap it to hear the Athan.');
}

async function togglePushAlerts() {
    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');
    const saved = loadSettingsFromStorage();
    const sub = await currentPushSubscription().catch(() => null);
    button.disabled = true;

    try {
        if (saved.pushAlerts && sub) {
            button.textContent = 'Turning off…';
            await disablePushAlerts();
            saveSettingsToStorage({ ...saved, pushAlerts: false });
            await updateAlertsUI('Prayer alerts are off for this device.');
        } else {
            const form = readSettingsForm();
            if (!form.location) throw new Error('Enter your city first.');
            button.textContent = 'Turning on…';
            const result = await enablePushAlerts(form);
            saveSettingsToStorage({ ...saved, pushAlerts: true });
            const next = result && result.next ? ` Next: ${result.next.prayer} at ${result.next.label}.` : '';
            await updateAlertsUI(`On. You’ll get a notification at each prayer, even when Nimazi is closed.${next}`);
        }
    } catch (err) {
        console.warn('Prayer alerts:', err);
        await updateAlertsUI();
        status.textContent = err.message || 'Couldn’t change prayer alerts. Please try again.';
    } finally {
        button.disabled = false;
    }
}

function updateNotificationPermissionUI() {
    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');

    if (!button || !status) return;

    if (!('Notification' in window)) {
        button.disabled = true;
        button.textContent = 'Not Supported';
        status.textContent = 'This browser does not support web notifications.';
        return;
    }

    if (Notification.permission === 'granted') {
        button.disabled = true;
        button.textContent = 'Notifications Enabled';
        status.textContent = 'Prayer notifications are enabled for this device.';
        return;
    }

    button.disabled = false;
    button.textContent = 'Enable Notifications';

    if (Notification.permission === 'denied') {
        status.textContent = 'Notifications are blocked. Re-enable them in your browser or iPhone settings.';
        return;
    }

    if (!isStandaloneDisplayMode()) {
        status.textContent = 'On iPhone, web notifications require adding Nimazi to the home screen first.';
        return;
    }

    status.textContent = 'Enable notifications so Nimazi can show a prayer alert when the app is active.';
}

async function requestPrayerNotifications() {
    const permission = await requestPrayerNotificationPermission();
    updateNotificationPermissionUI();

    if (permission === 'granted') {
        alert('Prayer notifications are now enabled on this device.');
    } else if (permission === 'denied') {
        alert('Notifications were blocked. You can change this later in browser or iPhone settings.');
    }
}

// Thin wrapper so the HTML onclick attribute stays simple
function detectLocation() {
    detectUserLocation(
        document.getElementById('locationInput'),
        document.getElementById('detectLocationButton')
    );
}
