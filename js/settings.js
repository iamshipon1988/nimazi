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

    document.getElementById('moonOffset').value = String(s.moonOffset || 0);
    document.getElementById('themeSelect').value = s.theme;
    if (IS_NATIVE_APP && window.Capacitor.Plugins.SeasonalIcon) {
        document.getElementById('seasonalIconGroup').style.removeProperty('display');
        document.getElementById('seasonalIconSelect').value = s.seasonalIcon ? '1' : '0';
    }
    document.getElementById('layoutSelect').value = s.layout === 'grid' ? 'grid' : 'scene';
    document.getElementById('athanSelect').value = s.athan;
    document.getElementById('athanLengthSelect').value = s.athanLength;
    document.getElementById('keepScreenOnSelect').value = s.keepScreenOn ? '1' : '0';
    document.getElementById('languageSelect').value = LANGUAGES[s.language] ? s.language : 'auto';
    document.getElementById('clockSelect').value = ['12', '24'].includes(s.clock) ? s.clock : 'auto';

    if (usesNativeAlertsHere()) {
        document.getElementById('ramadanReminders').hidden = false;
        for (const [kind, rule] of Object.entries(NativeAlerts.REMINDERS)) {
            const select = document.getElementById(kind + 'Select');
            select.add(new Option(t('settings.off'), '0'));
            for (const n of rule.minutes) {
                select.add(new Option(t('settings.minutes', { n: formatNumber(n) }), String(n)));
            }
            select.value = String(s[kind] || 0);
        }
        if (location.hash === '#ramadanReminders') {
            requestAnimationFrame(() => document.getElementById('ramadanReminders').scrollIntoView());
        }
    }

    // Prayer names + button labels on the adjustment rows
    document.querySelectorAll('.adjust-row').forEach(row => {
        const prayer = row.querySelector('.adjust-value').id.replace('adjust-', '');
        row.querySelector('.adjust-name').textContent = prayerLabel(prayer);
        const [minus, plus] = row.querySelectorAll('.adjust-btn');
        minus.setAttribute('aria-label', t('settings.earlier', { prayer: prayerLabel(prayer) }));
        plus.setAttribute('aria-label', t('settings.later', { prayer: prayerLabel(prayer) }));
    });

    // Prayer time calculation
    document.getElementById('methodSelect').value = String(s.method);
    document.getElementById('schoolSelect').value = String(Number(s.school) === 1 ? 1 : 0);
    pendingAdjustments = { ...s.adjustments };
    ADJUSTABLE_PRAYERS.forEach(renderAdjustment);
    showDetectedMethod();
    document.getElementById('methodSelect').addEventListener('change', showDetectedMethod);

    registerNimaziServiceWorker();
    updateAlertsUI();
    // Back from the phone's Settings (notifications / alarms may have changed)
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && usesNativeAlertsHere()) updateAlertsUI();
    });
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
    const n = formatNumber(Math.abs(v));
    out.textContent = t('settings.minutes', { n: v === 0 ? n : `${v > 0 ? '+' : '−'}${n}` });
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
        ? (detected ? t('settings.methodHelpUsing', { method: detected }) : t('settings.methodHelpAuto')) + ' ' + t('settings.methodHelpChoose')
        : t('settings.methodHelpFixed');
}

// ==================== THEME AND LAYOUT ====================

// The look changes, and is saved, as soon as it is picked. Nothing else in the
// form is saved here: those changes still wait for Save.
['themeSelect', 'layoutSelect'].forEach(id => document.getElementById(id).addEventListener('change', () => {
    const theme = document.getElementById('themeSelect').value;
    saveSettingsToStorage({ ...loadSettingsFromStorage(), theme, layout: document.getElementById('layoutSelect').value });
    applyThemeClass(theme);
}));

// ==================== UNSAVED CHANGES ====================

// Once something differs from what was saved, the Cancel / Save row floats
// above the bottom menu (body.settings-dirty), so it can't be missed.
(function watchUnsavedChanges() {
    const snapshot = () => {
        // These are saved by their own controls, not by Save
        const { nativeAlerts, pushAlerts, athanPrayers, theme, layout, ...form } = readSettingsForm();
        for (const p of ADJUSTABLE_PRAYERS) form.adjustments[p] = Number(form.adjustments[p]) || 0;
        return JSON.stringify(form);
    };
    const initial = snapshot();
    const update = () => {
        const dirty = snapshot() !== initial;
        if (dirty === document.body.classList.contains('settings-dirty')) return;
        document.body.classList.toggle('settings-dirty', dirty);
        document.getElementById('settingsUnsaved').textContent = dirty ? t('settings.unsaved') : '';
    };

    const card = document.querySelector('.settings-page-card');
    ['input', 'change', 'click'].forEach(type => card.addEventListener(type, update));
    // "Use my location" and the city suggestions fill the field without an input event
    new MutationObserver(update).observe(document.getElementById('locationInput'),
        { attributes: true, attributeFilter: ['data-lat', 'data-lng'] });
})();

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
        moonOffset: Number(document.getElementById('moonOffset').value),
        tarawih: Number(document.getElementById('tarawihSelect').value),
        tahajjud: Number(document.getElementById('tahajjudSelect').value),
        suhoor: Number(document.getElementById('suhoorSelect').value),
        iftar: Number(document.getElementById('iftarSelect').value),
        seasonalIcon: document.getElementById('seasonalIconSelect').value === '1',
        theme:        document.getElementById('themeSelect').value,
        layout:       document.getElementById('layoutSelect').value,
        athan:        document.getElementById('athanSelect').value,
        athanLength:  document.getElementById('athanLengthSelect').value,
        keepScreenOn: document.getElementById('keepScreenOnSelect').value === '1',
        language:     document.getElementById('languageSelect').value,
        clock:        document.getElementById('clockSelect').value,
        method:       methodValue === 'auto' ? 'auto' : Number(methodValue),
        school:       Number(document.getElementById('schoolSelect').value),
        adjustments:  { ...pendingAdjustments },
    };
}

async function saveSettings() {
    const next = readSettingsForm();

    if (!next.location) {
        alert(t('settings.needLocation'));
        return;
    }

    const previous = loadSettingsFromStorage();
    const changed = usesNativeAlertsHere() && Object.keys(NativeAlerts.REMINDERS)
        .some(k => (previous[k] || 0) !== next[k]);
    if (changed) {
        const btn = document.querySelector('.settings-save-button');
        btn.disabled = true;
        btn.textContent = t('common.saving');
        try {
            await NativeAlerts.saveReminders(previous, next);
        } catch (error) {
            console.warn('Ramadan reminders:', error);
            btn.disabled = false;
            btn.textContent = t('common.save');
            alert(t(await NativeAlerts.permissionState() === 'granted' ? 'ramadan.reminderError' : 'settings.alertsBlockedApp'));
            return;
        }
    }
    if (IS_NATIVE_APP && next.seasonalIcon !== Boolean(previous.seasonalIcon)) {
        try {
            await syncSeasonalIcon(next.seasonalIcon);
        } catch (error) {
            console.warn('Seasonal icon:', error);
            next.seasonalIcon = Boolean(previous.seasonalIcon);
            alert(t('settings.iconError'));
        }
    }
    saveSettingsToStorage(next);

    // Store app: reschedule the phone's alerts for the new location / settings / voice
    if (!changed && usesNativeAlertsHere() && (next.nativeAlerts || NativeAlerts.hasReminders(next))) {
        const btn = document.querySelector('.settings-save-button');
        if (btn) { btn.disabled = true; btn.textContent = t('common.saving'); }
        await Promise.race([NativeAlerts.refresh({ force: true }), new Promise(resolve => setTimeout(resolve, 8000))]);
    }

    // Prayer alerts follow the new location / calculation settings
    if (next.pushAlerts && typeof syncPushAlerts === 'function') {
        const btn = document.querySelector('.settings-save-button');
        if (btn) { btn.disabled = true; btn.textContent = t('common.saving'); }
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
        previewButton.textContent = t('athan.previewPlay');
        return;
    }

    source.src = `athan/${athanSelect.value}.mp3`;
    audio.load();
    previewButton.textContent = t('athan.previewStop');
    window.clearTimeout(audio._previewStopTimer);
    audio.currentTime = 0;
    audio.play().catch(() => {
        alert(t('athan.previewError'));
        previewButton.textContent = t('athan.previewPlay');
    });

    if (isShortAthan) {
        window.clearTimeout(audio._previewStopTimer);
        audio._previewStopTimer = window.setTimeout(() => {
            audio.pause();
            audio.currentTime = 0;
            previewButton.textContent = t('athan.previewPlay');
        }, 15000);
    }

    audio.onended = () => {
        window.clearTimeout(audio._previewStopTimer);
        previewButton.textContent = t('athan.previewPlay');
    };
}

// ==================== PRAYER ALERTS ====================

function pushAlertsAvailable() {
    return typeof pushConfigured === 'function' && pushConfigured() && pushSupported();
}

function onAlertsButton() {
    if (usesNativeAlertsHere()) return toggleNativeAlerts();
    return pushAlertsAvailable() ? togglePushAlerts() : requestPrayerNotifications();
}

// ---------- Store app: alerts scheduled on the phone (js/native-alerts.js) ----------

function usesNativeAlertsHere() {
    return typeof NativeAlerts !== 'undefined' && NativeAlerts.available();
}

async function updateNativeAlertsUI(message) {
    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');
    const s = loadSettingsFromStorage();
    const perm = await NativeAlerts.permissionState();
    const warning = document.getElementById('reminderWarning');
    warning.hidden = true;
    if (NativeAlerts.hasReminders(s) && (perm !== 'granted' || !(await NativeAlerts.exactAllowed()))) {
        warning.textContent = t(perm !== 'granted' ? 'settings.alertsBlockedApp' : 'settings.alertsExactHelp');
        warning.hidden = false;
    }
    button.disabled = false;

    if (perm === 'denied') {
        button.disabled = true;
        button.textContent = t('settings.alertsBlocked');
        status.textContent = t('settings.alertsBlockedApp');
        return;
    }
    const on = Boolean(s.nativeAlerts) && perm === 'granted';
    button.textContent = t(on ? 'settings.alertsTurnOff' : 'settings.alertsTurnOn');
    let text = message || t(on ? 'settings.alertsOnStatus' : 'settings.alertsIntro');
    if (on && !(await NativeAlerts.exactAllowed())) text += ' ' + t('settings.alertsExactHelp');
    status.textContent = text;
}

async function toggleNativeAlerts() {
    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');
    const saved = loadSettingsFromStorage();
    button.disabled = true;
    try {
        if (saved.nativeAlerts) {
            button.textContent = t('common.turningOff');
            await NativeAlerts.disable();
            await updateNativeAlertsUI(t('settings.alertsOff'));
        } else {
            const form = readSettingsForm();
            if (!form.location) throw new Error(t('settings.enterCity'));
            button.textContent = t('common.turningOn');
            const next = await NativeAlerts.enable(form);
            const nextText = next ? t('toast.next', { prayer: prayerLabel(next.prayer), time: next.label }) : '';
            await updateNativeAlertsUI(t('settings.alertsOnNext', { next: nextText }));
        }
    } catch (err) {
        console.warn('Prayer alerts:', err);
        await updateNativeAlertsUI();
        status.textContent = err.message || t('settings.alertsError');
    } finally {
        button.disabled = false;
    }
}

async function updateAlertsUI(message) {
    if (usesNativeAlertsHere()) return updateNativeAlertsUI(message);
    if (!pushAlertsAvailable()) return updateNotificationPermissionUI();

    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');
    const s = loadSettingsFromStorage();
    button.disabled = false;

    if (pushNeedsHomeScreen()) {
        button.disabled = true;
        button.textContent = t('settings.alertsHomeScreen');
        status.textContent = t('settings.alertsHomeScreenHelp');
        return;
    }
    if (Notification.permission === 'denied') {
        button.disabled = true;
        button.textContent = t('settings.alertsBlocked');
        status.textContent = t('settings.alertsBlockedHelp');
        return;
    }

    const sub = await currentPushSubscription().catch(() => null);
    const on = s.pushAlerts && sub && Notification.permission === 'granted';
    button.textContent = t(on ? 'settings.alertsTurnOff' : 'settings.alertsTurnOn');
    status.textContent = message || t(on ? 'settings.alertsOnStatus' : 'settings.alertsIntro');
}

async function togglePushAlerts() {
    const button = document.getElementById('notificationPermissionButton');
    const status = document.getElementById('notificationStatus');
    const saved = loadSettingsFromStorage();
    const sub = await currentPushSubscription().catch(() => null);
    button.disabled = true;

    try {
        if (saved.pushAlerts && sub) {
            button.textContent = t('common.turningOff');
            await disablePushAlerts();
            saveSettingsToStorage({ ...saved, pushAlerts: false });
            await updateAlertsUI(t('settings.alertsOff'));
        } else {
            const form = readSettingsForm();
            if (!form.location) throw new Error(t('settings.enterCity'));
            button.textContent = t('common.turningOn');
            const result = await enablePushAlerts(form);
            saveSettingsToStorage({ ...saved, pushAlerts: true });
            const next = result && result.next ? t('toast.next', { prayer: prayerLabel(result.next.prayer), time: result.next.label }) : '';
            await updateAlertsUI(t('settings.alertsOnNext', { next }));
        }
    } catch (err) {
        console.warn('Prayer alerts:', err);
        await updateAlertsUI();
        status.textContent = err.message || t('settings.alertsError');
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
        button.textContent = t('settings.notifUnsupported');
        status.textContent = t('settings.notifUnsupportedHelp');
        return;
    }

    if (Notification.permission === 'granted') {
        button.disabled = true;
        button.textContent = t('settings.notifEnabled');
        status.textContent = t('settings.notifEnabledHelp');
        return;
    }

    button.disabled = false;
    button.textContent = t('settings.notifEnable');

    if (Notification.permission === 'denied') {
        status.textContent = t('settings.notifBlockedHelp');
        return;
    }

    if (!isStandaloneDisplayMode()) {
        status.textContent = t('settings.notifHomeScreen');
        return;
    }

    status.textContent = t('settings.notifIntro');
}

async function requestPrayerNotifications() {
    const permission = await requestPrayerNotificationPermission();
    updateNotificationPermissionUI();

    if (permission === 'granted') {
        alert(t('settings.notifNowOn'));
    } else if (permission === 'denied') {
        alert(t('settings.notifWasBlocked'));
    }
}

// Thin wrapper so the HTML onclick attribute stays simple
function detectLocation() {
    detectUserLocation(
        document.getElementById('locationInput'),
        document.getElementById('detectLocationButton')
    );
}
