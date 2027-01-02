// Settings (defaults + storage live in theme.js)
let settings = loadSettingsFromStorage();

// The five prayers that get a bell (Athan + alert on/off)
const BELL_PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];


// Set to true to test Ramadan mode year-round
const RAMADAN_TEST_MODE = false;

// Prayer information
const PRAYER_INFO = {
    Fajr: {
        icon: '🌅',
        rakats: [
            { type: 'Sunnah', count: 2, required: false },
            { type: 'Fard', count: 2, required: true }
        ],
        description: 'The pre-dawn prayer. Wake up before sunrise to pray and start your day with blessings.'
    },
    Dhuhr: {
        icon: '☀️',
        rakats: [
            { type: 'Sunnah', count: 4, required: false },
            { type: 'Fard', count: 4, required: true },
            { type: 'Sunnah', count: 2, required: false }
        ],
        description: 'The noon prayer. A midday break to reconnect with Allah and recharge spiritually.'
    },
    Asr: {
        icon: '🌤️',
        rakats: [
            { type: 'Sunnah', count: 4, required: false },
            { type: 'Fard', count: 4, required: true }
        ],
        description: 'The afternoon prayer. Performed in the late afternoon before the sun begins to set.'
    },
    Maghrib: {
        icon: '🌆',
        rakats: [
            { type: 'Fard', count: 3, required: true },
            { type: 'Sunnah', count: 2, required: false }
        ],
        description: 'The sunset prayer. Pray just after the sun sets and break your fast during Ramadan.'
    },
    Isha: {
        icon: '🌙',
        rakats: [
            { type: 'Sunnah', count: 4, required: false },
            { type: 'Fard', count: 4, required: true },
            { type: 'Sunnah', count: 2, required: false },
            { type: 'Witr', count: 3, required: false }
        ],
        description: 'The night prayer. Complete your day with worship and reflection before sleep.'
    }
};

let prayerTimesData = null;
let nextPrayerInfo = null;
let isRamadan = false;
let lastAnnouncedPrayer = null;
let showingTomorrow = false;
let currentHijriData = null;    // Hijri data for current viewed date
let locationTimezone = null;    // IANA timezone from Aladhan API (e.g. "America/New_York")
let athanStopTimer = null;
let lastPrayerCheckAt = Date.now();
let athanAudioUnlocked = false;
const MISSED_PRAYER_GRACE_MS = 2 * 60 * 1000;

// Date navigation and caching state
let currentViewedDate = null;  // Date being viewed (user navigates this)
let todayDate = null;           // Actual today (never changes except midnight)
let prayerCache = null;         // Cache object from localStorage
const CACHE_VERSION = "1.1";   // 1.1: stores the Hijri month number (localised month names)
const CACHE_KEY = "athanClockPrayerCache";
const CACHE_DAYS_RANGE = 3;     // ±3 days from today
const CACHE_EXPIRY_DAYS = 7;    // Entries older than 7 days are stale

registerNimaziServiceWorker();

// ==================== DATE HELPER FUNCTIONS ====================

// Format date as YYYY-MM-DD for cache keys
function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Add/subtract days from a date
function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

// Check if two dates are the same day
function isSameDay(date1, date2) {
    return formatDateKey(date1) === formatDateKey(date2);
}

// ==================== CACHE MANAGEMENT FUNCTIONS ====================

// Initialize cache from localStorage
function loadPrayerCache() {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (!cached) {
            prayerCache = createEmptyCache();
            return;
        }

        const parsed = JSON.parse(cached);

        // Validate cache version and settings
        if (parsed.cacheVersion !== CACHE_VERSION ||
            parsed.location !== settings.location ||
            parsed.locationType !== settings.locationType ||
            (parsed.moonOffset || 0) !== (settings.moonOffset || 0) || parsed.calc !== prayerCalcQuery(settings)) {
            console.log('Cache invalidated: version or settings mismatch');
            prayerCache = createEmptyCache();
            return;
        }

        prayerCache = parsed;
        if (parsed.timezone) locationTimezone = parsed.timezone;
        cleanExpiredEntries();
    } catch (error) {
        console.error('Error loading cache:', error);
        prayerCache = createEmptyCache();
    }
}

// Create empty cache structure
function createEmptyCache() {
    return {
        cacheVersion: CACHE_VERSION,
        location: settings.location,
        locationType: settings.locationType,
        moonOffset: settings.moonOffset || 0,
        calc: prayerCalcQuery(settings),   // method / Asr school / adjustments used
        methodName: null,                  // e.g. "Muslim World League" (shown in Settings)
        timezone: null,
        lastUpdated: Date.now(),
        dates: {}
    };
}

// Save cache to localStorage
function savePrayerCache() {
    try {
        prayerCache.lastUpdated = Date.now();
        localStorage.setItem(CACHE_KEY, JSON.stringify(prayerCache));
    } catch (error) {
        console.error('Error saving cache:', error);
        // Handle quota exceeded
        if (error.name === 'QuotaExceededError') {
            console.warn('localStorage quota exceeded, keeping only today ±1 day');
            // Keep only today ±1 day
            const today = formatDateKey(new Date());
            const yesterday = formatDateKey(addDays(new Date(), -1));
            const tomorrow = formatDateKey(addDays(new Date(), 1));

            const minimumCache = {};
            if (prayerCache.dates[yesterday]) minimumCache[yesterday] = prayerCache.dates[yesterday];
            if (prayerCache.dates[today]) minimumCache[today] = prayerCache.dates[today];
            if (prayerCache.dates[tomorrow]) minimumCache[tomorrow] = prayerCache.dates[tomorrow];

            prayerCache.dates = minimumCache;
            localStorage.setItem(CACHE_KEY, JSON.stringify(prayerCache));
        }
    }
}

// Remove entries older than CACHE_EXPIRY_DAYS
function cleanExpiredEntries() {
    const now = Date.now();
    const expiryMs = CACHE_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

    Object.keys(prayerCache.dates).forEach(dateKey => {
        const entry = prayerCache.dates[dateKey];
        if (now - entry.fetchedAt > expiryMs) {
            delete prayerCache.dates[dateKey];
        }
    });
}

// Clear entire cache
function clearPrayerCache() {
    prayerCache = createEmptyCache();
    localStorage.removeItem(CACHE_KEY);
}

// Get cached prayer times for a specific date
function getCachedPrayerTimes(date) {
    const dateKey = formatDateKey(date);
    return prayerCache.dates[dateKey] || null;
}

// Store prayer times in cache
function cachePrayerTimes(date, timings, hijriData) {
    const dateKey = formatDateKey(date);
    prayerCache.dates[dateKey] = {
        timings: timings,
        hijriDate: `${hijriData.day} ${hijriData.month.en} ${hijriData.year} AH`,
        hijriDay: hijriData.day,
        hijriMonth: hijriData.month.en,
        hijriMonthNumber: hijriData.month.number,
        hijriYear: hijriData.year,
        fetchedAt: Date.now()
    };
    savePrayerCache();
}

// Compact phone layout (sundial arc, current time in place of the prayer name).
// The Simple theme always uses the plain "label: value" layout instead, so
// every number on screen says what it is.
function isMobileViewport() {
    if (document.body.classList.contains('simple-mode')) return false;
    return window.innerWidth <= 480 && window.matchMedia('(orientation: portrait)').matches;
}

// Update sundial icon position for mobile
function updateSundialIcon() {
    if (!isMobileViewport() && !isSceneLayout()) {
        document.querySelector('.sundial-icon')?.remove();   // e.g. after rotating the device
        return;
    }

    const nextPrayerSection = document.querySelector('.next-prayer-section');
    if (!nextPrayerSection) return;

    // Create icon if it doesn't exist
    let sundialIcon = document.querySelector('.sundial-icon');
    if (!sundialIcon) {
        sundialIcon = document.createElement('div');
        sundialIcon.className = 'sundial-icon';
        nextPrayerSection.appendChild(sundialIcon);
    }

    const now = new Date();
    let hour;
    if (locationTimezone) {
        const tp = new Intl.DateTimeFormat('en-US', {
            timeZone: locationTimezone, hour: 'numeric', minute: 'numeric', hour12: false
        }).formatToParts(now);
        hour = (parseInt(tp.find(p => p.type === 'hour').value) % 24)
             + parseInt(tp.find(p => p.type === 'minute').value) / 60.0;
    } else {
        hour = now.getHours() + now.getMinutes() / 60.0;
    }

    // Determine if day or night (6am to 6pm is day)
    const isDay = hour >= 6 && hour < 18;
    sundialIcon.innerHTML = isDay
        ? '<span class="material-icons">wb_sunny</span>'
        : '<span class="material-icons">nights_stay</span>';

    // Calculate position along arc (6am = left, 6pm = right)
    // Map 6am-6pm (12 hours) to 0-1 progress
    let progress = ((hour - 6) / 12);
    progress = Math.max(0, Math.min(1, progress)); // Clamp to 0-1

    // Calculate angle (180° to 0°, which is π to 0 radians)
    const angle = Math.PI * (1 - progress);

    // The arc is drawn in CSS (.next-prayer-section::before): 140px radius at the
    // top of the section on phones, and above the card in the Scene layout.
    let radius = 140;
    let centerY = radius;
    if (isSceneLayout()) {
        const arc = getComputedStyle(nextPrayerSection, '::before');
        radius = parseFloat(arc.height);
        centerY = nextPrayerSection.clientHeight - parseFloat(arc.bottom);
    }
    const centerX = nextPrayerSection.clientWidth / 2;

    // Calculate icon position (icon is 40px, so offset by 20 to center)
    const iconX = centerX + radius * Math.cos(angle) - 20;
    const iconY = centerY - radius * Math.sin(angle) - 20;

    sundialIcon.style.left = iconX + 'px';
    sundialIcon.style.top = iconY + 'px';
}

// Update clock every second
function updateClock() {
    const now = new Date();
    document.getElementById('clock').textContent = formatClock(now, { timeZone: locationTimezone || undefined, pad: true });

    // On mobile, also update the sundial time
    if (isMobileViewport() && nextPrayerInfo) {
        document.getElementById('nextPrayerName').textContent = formatClock(now, { timeZone: locationTimezone || undefined });
    }

    // Update sundial icon position
    updateSundialIcon();
}

setInterval(updateClock, 1000);
updateClock();

// Header date: "Monday, November 30, 2026", or "Mon, Nov 30, 2026" on very narrow phones
function formatHeaderDate(date, tzOpts) {
    if (window.innerWidth >= 360) return formatLongDate(date, tzOpts);
    const opts = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    if (tzOpts.timeZone) opts.timeZone = tzOpts.timeZone;
    return new Intl.DateTimeFormat(APP_LOCALE, opts).format(date);
}

// Update Gregorian date
function updateGregorianDate() {
    const now = new Date();
    const tzOpts = locationTimezone ? { timeZone: locationTimezone } : {};
    document.getElementById('gregorianDate').textContent = formatHeaderDate(now, tzOpts);
}

updateGregorianDate();

// Update Gregorian date to show currently viewed date
function updateGregorianDateForViewed() {
    document.getElementById('gregorianDate').textContent = formatHeaderDate(currentViewedDate, {});
}

// Update Hijri date from API data or cache
function updateHijriDate(hijriData) {
    document.getElementById('hijriDate').textContent = formatHijri(hijriData);
}

// Fetch Hijri date
async function fetchHijriDate() {
    try {
        const now = addDays(new Date(), -(settings.moonOffset || 0));
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();

        const response = await fetch(
            `https://api.aladhan.com/v1/gToH/${day}-${month}-${year}`
        );
        const data = await response.json();

        if (data.code === 200 && !currentHijriData) {
            const hijri = data.data.hijri;
            document.getElementById('hijriDate').textContent = formatHijri(hijri);
        }
    } catch (error) {
        console.error('Error fetching Hijri date:', error);
        if (!currentHijriData) document.getElementById('hijriDate').textContent = t('home.hijriUnavailable');
    }
}

fetchHijriDate();

// ==================== CACHE-AWARE FETCH FUNCTIONS ====================

// Fetch with timeout helper (for Fire Tablet and slow connections)
function fetchWithTimeout(url, timeout = 15000) {
    return Promise.race([
        fetch(url),
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), timeout)
        )
    ]);
}

// Fetch prayer times for a specific date (with caching)
async function fetchPrayerTimesForDate(date) {
    // Check cache first
    const cached = getCachedPrayerTimes(date);
    if (cached) {
        return {
            timings: cached.timings,
            hijriData: {
                day: cached.hijriDay,
                month: { en: cached.hijriMonth, number: cached.hijriMonthNumber },
                year: cached.hijriYear
            }
        };
    }

    // Fetch from API with timeout
    try {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();

        const apiUrl = (settings.locationType === 'coords' && settings.lat && settings.lng)
            ? `https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${settings.lat}&longitude=${settings.lng}${prayerCalcQuery(settings)}`
            : `https://api.aladhan.com/v1/timingsByAddress/${day}-${month}-${year}?address=${encodeURIComponent(settings.location)}${prayerCalcQuery(settings)}`;

        const response = await fetchWithTimeout(apiUrl, 15000);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.code === 200 && data.data && data.data.timings) {
            const timings = data.data.timings;
            let hijriData = data.data.date.hijri;
            if (settings.moonOffset) {
                const reference = addDays(date, -settings.moonOffset);
                const key = formatDateKey(reference).split('-').reverse().join('-');
                const shifted = await fetchWithTimeout(apiUrl.replace(day + '-' + month + '-' + year, key), 15000);
                if (!shifted.ok) throw Error('Hijri date unavailable');
                hijriData = (await shifted.json()).data.date.hijri;
            }

            // Store and cache the location timezone
            if (data.data.meta && data.data.meta.timezone) {
                locationTimezone = data.data.meta.timezone;
                prayerCache.timezone = locationTimezone;
            }
            if (data.data.meta && data.data.meta.method && data.data.meta.method.name) {
                prayerCache.methodName = data.data.meta.method.name;
            }

            cachePrayerTimes(date, timings, hijriData);

            return { timings, hijriData };
        } else {
            throw new Error('Invalid API response');
        }
    } catch (error) {
        console.error('Error fetching prayer times:', error);

        // If fetch failed and we have cached data (even expired), use it
        if (cached) {
            return {
                timings: cached.timings,
                hijriData: {
                    day: cached.hijriDay,
                    month: { en: cached.hijriMonth, number: cached.hijriMonthNumber },
                    year: cached.hijriYear
                }
            };
        }

        throw error;
    }
}

// Renders an error message into the prayer grid (timeout or network failure).
function showErrorState(icon, title, msg) {
    document.getElementById('prayerGrid').innerHTML = `
        <div class="loading error-state">
            <div class="error-icon">${icon}</div>
            <div class="error-title">${title}</div>
            <div class="error-message">${msg}</div>
            <button class="action-btn-primary" onclick="location.reload()">${t('common.retry')}</button>
            <button class="action-btn-secondary" onclick="openSettings()">${t('nav.settings')}</button>
        </div>`;
}

// Initialize and prefetch prayer times (called on page load)
async function initializePrayerTimes() {
    loadPrayerCache();
    todayDate = cityDate();
    currentViewedDate = new Date(todayDate);
    prayerTimesData = nextPrayerInfo = fastView = null;
    updateFastView();

    // Validate location
    if (!settings.location || settings.location.trim() === '') {
        showOnboarding();
        return;
    }

    // Set loading timeout (20 seconds) for slow devices like Fire Tablet
    const loadingTimeout = setTimeout(() => {
        const grid = document.getElementById('prayerGrid');
        if (grid && grid.innerHTML.includes('Loading prayer times')) {
            showErrorState('⏱️', 'Loading is taking longer than expected',
                'This may be due to slow network. Try refreshing or check your connection.');
        }
    }, 20000);

    try {
        // Fetch today first (blocking)
        let todayData = await fetchPrayerTimesForDate(todayDate);
        const localDate = cityDate();
        if (!isSameDay(todayDate, localDate)) {
            todayDate = currentViewedDate = localDate;
            todayData = await fetchPrayerTimesForDate(todayDate);
        }
        prayerTimesData = todayData.timings;
        currentHijriData = todayData.hijriData;

        clearTimeout(loadingTimeout);

        // Update UI with today's data
        updateNextPrayer();
        updateHijriDate(todayData.hijriData);
        checkRamadanMode();
        updateDateNavigationUI();

        publishWidgetSchedule(settings, prayerCache).catch(error => console.warn("Widget timetable:", error));
        // Prefetch ±CACHE_DAYS_RANGE days in background
        const prefetchPromises = [];
        for (let i = -CACHE_DAYS_RANGE; i <= CACHE_DAYS_RANGE; i++) {
            if (i === 0) continue; // Already fetched today
            const date = addDays(todayDate, i);
            if (!getCachedPrayerTimes(date)) {
                prefetchPromises.push(
                    fetchPrayerTimesForDate(date).then(() => {
                        if (i === 1 && prayerTimesData && isSameDay(currentViewedDate, todayDate)) prepareFastView();
                    }).catch(err => {
                        console.warn(`Failed to prefetch ${formatDateKey(date)}:`, err);
                    })
                );
            }
        }

        if (prefetchPromises.length > 0) {
            Promise.all(prefetchPromises).catch(err => {
                console.warn('Some prefetch requests failed:', err);
            });
        }

    } catch (error) {
        console.error('Error initializing prayer times:', error);
        clearTimeout(loadingTimeout);

        const title = error.message === 'Request timeout' ? t('error.timeout') : t('error.failed');

        showErrorState('⚠️', title, t('error.checkConnection'));
    }
}

// Load and display prayer times for currently viewed date
async function loadPrayerTimesForCurrentView() {
    const requested = currentViewedDate;
    fastView = nextPrayerInfo = prayerTimesData = null;
    updateFastView();
    try {
        const data = await fetchPrayerTimesForDate(requested);
        if (requested !== currentViewedDate) return;
        prayerTimesData = data.timings;
        currentHijriData = data.hijriData; // Store for use in updateNextPrayer
        updateNextPrayer();
        updateHijriDate(data.hijriData);
        checkRamadanMode();
        updateDateNavigationUI();

        // Background prefetch adjacent dates
        const prevDate = addDays(currentViewedDate, -1);
        const nextDate = addDays(currentViewedDate, 1);

        if (!getCachedPrayerTimes(prevDate)) {
            fetchPrayerTimesForDate(prevDate).catch(() => {});
        }
        if (!getCachedPrayerTimes(nextDate)) {
            fetchPrayerTimesForDate(nextDate).then(() => {
                if (requested === currentViewedDate) prepareFastView();
            }).catch(() => {});
        }

    } catch (error) {
        if (requested !== currentViewedDate) return;
        console.error('Error loading prayer times:', error);
        document.getElementById('prayerGrid').innerHTML =
            `<div class="loading">${t('error.failedShort')}</div>`;
    }
}


// Time-of-day icons for the rows on computers (Scene layout, css/layout-scene.css)
function prayerIconMarkup(prayer) {
    const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>';
    const halfSun = '<path d="M6.5 15.500a5.500 5.500 0 0 1 11 0z" fill="currentColor"/><path d="M3 15.500h18M6 19h12"/>';
    const art = {
        Fajr: halfSun + '<path d="M12 4.500v2.500M5.300 7.800 6.900 9.400M18.700 7.800 17.100 9.400"/>',
        Dhuhr: sun,
        Asr: sun,
        Maghrib: halfSun,
        Isha: '<path d="M19.500 14.800A8 8 0 1 1 10.200 4.600a6.500 6.500 0 0 0 9.300 10.200z" fill="currentColor"/><path d="m17 4.200.8 1.900 1.900.8-1.900.8-.8 1.900-.8-1.900-1.900-.8 1.900-.8z" fill="currentColor" stroke="none"/>',
    }[prayer];
    return art ? `<span class="prayer-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${art}</svg></span>` : '';
}

// Display prayer times (updated for date navigation)
function displayPrayerTimes() {
    // All prayer times to display (excluding Imsak for mobile)
    let prayerList = [
        { key: 'Imsak', name: 'Imsak', label: 'Imsak' },
        { key: 'Fajr', name: 'Fajr', label: 'Dawn Prayer', isRamadanSpecial: true },
        { key: 'Dhuhr', name: 'Dhuhr', label: 'Noon Prayer' },
        { key: 'Asr', name: 'Asr', label: 'Afternoon Prayer' },
        { key: 'Maghrib', name: 'Maghrib', label: 'Sunset Prayer', isRamadanSpecial: true },
        { key: 'Isha', name: 'Isha', label: 'Night Prayer' }
    ];

    // The compact list shows only the five prayers. Imsak is separate from Fajr.
    const simpleOutsideRamadan = document.body.classList.contains('simple-mode') && !isRamadan;
    if (isMobileViewport() || simpleOutsideRamadan) {
        prayerList = prayerList.filter(p => p.key !== 'Imsak');
    }

    const grid = document.getElementById('prayerGrid');
    grid.innerHTML = '';

    const now = new Date();
    const isViewingToday = currentViewedDate && todayDate && isSameDay(currentViewedDate, todayDate);

    prayerList.forEach(prayer => {
        // Skip if prayer time not available
        if (!prayerTimesData[prayer.key]) return;

        const timeString = prayerTimesData[prayer.key].split(' ')[0];
        const prayerTime = parseTimeString(timeString, currentViewedDate);

        const card = document.createElement('div');
        card.className = 'prayer-card';
        card.dataset.prayer = prayer.key;

        // Prayer log tick: past days, or today once the prayer's time has started.
        // On computers it is only in the pop-up, and the row has an icon instead.
        const canTick = !IS_COMPUTER && prayerTickable(prayer.key, timeString);
        if (canTick) card.classList.add('has-check');

        // Check if this is the next prayer (only when viewing today)
        if (isViewingToday && nextPrayerInfo && nextPrayerInfo.name === prayer.key) {
            card.classList.add('active');
        }

        // Highlight Ramadan special times
        if (isRamadan && prayer.isRamadanSpecial) {
            card.classList.add('ramadan-special');
        }

        // Check if prayer has passed (only if viewing today)
        if (isViewingToday && prayerTime < now) {
            card.classList.add('passed');
        }

        // Get rakats info (show only required rakats)
        const prayerInfo = PRAYER_INFO[prayer.key];
        const requiredRakats = prayerInfo ? prayerInfo.rakats.filter(r => r.required).reduce((sum, r) => sum + r.count, 0) : 0;
        const rakatsText = requiredRakats > 0 ? t('rakat.requiredCount', { n: formatNumber(requiredRakats) }) : '';

        card.innerHTML = `
            ${canTick ? checkMarkup(prayer.key) : ''}
            ${IS_COMPUTER ? prayerIconMarkup(prayer.key) : ''}
            <div>
                <div class="prayer-name">${prayerLabel(prayer.key)}</div>
                ${rakatsText ? `<div class="prayer-rakats">${rakatsText}</div>` : ''}
            </div>
            <div class="prayer-time">${formatTime(timeString)}</div>
            ${BELL_PRAYERS.includes(prayer.key) ? bellMarkup(prayer.key) : ''}
        `;

        // Add click handler for main prayers only
        const mainPrayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
        if (mainPrayers.includes(prayer.key)) {
            card.onclick = () => showPrayerDetails(prayer.key, timeString);
        }

        grid.appendChild(card);
    });

    // Last row of the list: Qibla, or nearby mosques on a computer, which has no compass.
    // Late in Ramadan and around Eid al-Adha it is the Zakat calculator everywhere (today's date, not the viewed one).
    const today = getCachedPrayerTimes(todayDate);
    const zakatSeason = today && isZakatSeason({ month: Number(today.hijriMonthNumber), day: Number(today.hijriDay) });
    const link = zakatSeason
        ? { href: 'https://zakat.nimazi.com/', icon: 'volunteer_activism', title: t('tools.zakat'), sub: t('guide.zakatSub') }
        : IS_COMPUTER
        ? { href: 'mosques.html', icon: 'mosque', title: t('mosque.title'), sub: t('mosque.sub') }
        : { href: 'qibla.html', icon: 'explore', title: t('nav.qibla'), sub: t('guide.qiblaSub') };
    const row = document.createElement('a');
    row.href = link.href;
    row.className = 'home-link prayer-qibla';
    if (zakatSeason) {
        row.target = '_blank';
        row.rel = 'noopener noreferrer';
    }
    row.innerHTML = `
        <span class="material-icons home-link-icon" aria-hidden="true">${link.icon}</span>
        <span class="home-link-text">
            <span class="home-link-title">${link.title}</span>
            <span class="home-link-sub">${link.sub}</span>
        </span>
        <span class="material-icons home-link-chevron" aria-hidden="true">chevron_right</span>`;
    grid.appendChild(row);

}

// A date used as a calendar key, independent of the device's time zone.
function cityDate(now = new Date()) {
    if (!locationTimezone) return now;
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: locationTimezone, year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(now);
    const part = type => Number(parts.find(p => p.type === type).value);
    return new Date(part('year'), part('month') - 1, part('day'), 12);
}

// Parse time string to Date object anchored to the location's timezone.
// e.g. "05:43" in "Europe/London" returns the UTC moment when London's clock reads 05:43.
function parseTimeString(timeString, forDate = null) {
    const baseDate = forDate ? new Date(forDate) : cityDate();
    const [h, m] = timeString.split(':').map(Number);

    if (!locationTimezone) {
        // Fallback: use browser local time (single-timezone setup)
        const d = new Date(baseDate);
        d.setHours(h, m, 0, 0);
        return d;
    }

    // Correct against the full civil date, including offsets beyond UTC+12.
    // Recheck at the target instant in case a DST change intervened.
    const wall = Date.UTC(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), h, m);
    const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: locationTimezone, year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    });
    let instant = wall;
    for (let i = 0; i < 3; i++) {
        const parts = fmt.formatToParts(instant);
        const part = type => Number(parts.find(p => p.type === type).value);
        const local = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour') % 24, part('minute'));
        if (local === wall) break;
        instant += wall - local;
    }
    return new Date(instant);
}

// Format time to 12-hour format
// "HH:MM" from the API → "5:43 PM" / "17:43" in the app language (see i18n.js)
function formatTime(timeString) {
    return formatTimeOfDay(timeString);
}

// Update next prayer (only relevant when viewing today)
function updateNextPrayer() {
    const isViewingToday = currentViewedDate && todayDate && isSameDay(currentViewedDate, todayDate);

    if (!isViewingToday) {
        // Restore visibility of all sections when viewing other dates
        document.querySelector('.next-prayer-info').style.display = 'flex';
        document.querySelector('.next-prayer-time-info').style.display = 'flex';
        document.querySelector('.countdown-label').style.display = 'block';

        // Remove all-complete class from countdown-info
        const countdownInfo = document.querySelector('.countdown-info');
        countdownInfo.classList.remove('all-complete');

        // Not viewing today
        if (isMobileViewport()) {
            // Mobile: Show current time in sundial position
            document.getElementById('nextPrayerName').textContent = formatClock(new Date());

            // Hide next prayer time section
            document.querySelector('.next-prayer-time-info').style.display = 'none';

            // Show "Back to Today" button in countdown area
            document.querySelector('.countdown-label').style.display = 'none';
            document.getElementById('countdown').innerHTML = `
                <button class="back-to-today-mobile" onclick="navigateToToday()">
                    <span class="material-icons">today</span>
                    ${t('home.backToToday')}
                </button>
            `;
            document.getElementById('countdown').style.display = 'block';
        } else {
            // Desktop: Show sunrise/sunset and day info
            const sunriseTime = prayerTimesData['Sunrise'] ? prayerTimesData['Sunrise'].split(' ')[0] : '--:--';
            const sunsetTime = prayerTimesData['Sunset'] ? prayerTimesData['Sunset'].split(' ')[0] : '--:--';

            // Update labels and values for sunrise/sunset
            document.querySelector('.next-prayer-info-label').textContent = prayerLabel('Sunrise');
            document.getElementById('nextPrayerName').textContent = formatTime(sunriseTime);

            document.querySelector('.next-prayer-time-label').textContent = prayerLabel('Sunset');
            document.getElementById('nextPrayerTime').textContent = formatTime(sunsetTime);

            // Calculate and show daylight duration and Islamic date
            if (prayerTimesData['Sunrise'] && prayerTimesData['Sunset']) {
                const sunrise = parseTimeString(sunriseTime, currentViewedDate);
                const sunset = parseTimeString(sunsetTime, currentViewedDate);
                const daylightMs = sunset - sunrise;
                const hours = Math.floor(daylightMs / (1000 * 60 * 60));
                const minutes = Math.floor((daylightMs % (1000 * 60 * 60)) / (1000 * 60));

                // Show daylight duration
                document.querySelector('.countdown-label').textContent = t('home.moonPhase');
                document.querySelector('.countdown-label').style.display = 'block';

                // Create summary with daylight duration and Islamic date (moon phase indicator)
                let summaryText = `☀️ ${formatDuration(daylightMs, { seconds: false })}`;
                if (currentHijriData) {
                    const hijriDay = parseInt(currentHijriData.day);
                    let moonPhase = '';
                    if (hijriDay === 1) moonPhase = '🌑 ' + t('moon.new');
                    else if (hijriDay < 7) moonPhase = '🌒 ' + t('moon.waxingCrescent');
                    else if (hijriDay < 14) moonPhase = '🌓 ' + t('moon.firstQuarter');
                    else if (hijriDay === 14 || hijriDay === 15) moonPhase = '🌕 ' + t('moon.full');
                    else if (hijriDay < 22) moonPhase = '🌗 ' + t('moon.lastQuarter');
                    else moonPhase = '🌘 ' + t('moon.waningCrescent');

                    summaryText = `${moonPhase}`;
                }

                document.getElementById('countdown').textContent = summaryText;
                document.getElementById('countdown').style.display = 'block';
            } else {
                document.querySelector('.countdown-label').style.display = 'none';
                document.getElementById('countdown').style.display = 'none';
            }
        }

        nextPrayerInfo = null;
        showingTomorrow = false;
        return;
    }

    // Restore original labels when viewing today
    document.querySelector('.next-prayer-info-label').textContent = t('home.nextPrayer');
    document.querySelector('.next-prayer-time-label').textContent = t('home.prayerTime');
    document.querySelector('.countdown-label').textContent = t('home.timeRemaining');

    // Restore visibility of all sections
    document.querySelector('.next-prayer-info').style.display = 'flex';
    document.querySelector('.next-prayer-time-info').style.display = 'flex';

    // Show countdown and label when viewing today
    const countdownElements = document.querySelectorAll('.countdown-label, #countdown');
    countdownElements.forEach(el => el.style.display = 'block');

    // Only include the 5 main prayers for "next prayer" determination
    const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const now = new Date();

    let nextPrayer = null;

    for (const prayer of prayers) {
        if (!prayerTimesData[prayer]) continue;

        const timeString = prayerTimesData[prayer].split(' ')[0];
        const prayerTime = parseTimeString(timeString, todayDate);

        if (prayerTime > now) {
            nextPrayer = {
                name: prayer,
                time: prayerTime,
                timeString: timeString
            };
            break;
        }
    }

    // If no prayer found today, it means all prayers have passed
    if (!nextPrayer) {
        // Hide next prayer and prayer time sections
        document.querySelector('.next-prayer-info').style.display = 'none';
        document.querySelector('.next-prayer-time-info').style.display = 'none';

        // Hide the countdown label but show the countdown message
        document.querySelector('.countdown-label').style.display = 'none';
        document.getElementById('countdown').style.display = 'block';

        // Add all-complete class to countdown-info
        const countdownInfo = document.querySelector('.countdown-info');
        countdownInfo.classList.add('all-complete');

        // Set the completion message with two lines
        document.getElementById('countdown').innerHTML = `
            <div class="complete-main">🌙 ${t('home.allComplete')}</div>
            <div class="complete-sub">${t('home.accepted')}</div>
        `;

        nextPrayerInfo = null;
        showingTomorrow = true;
    } else {
        // Restore visibility of all sections
        document.querySelector('.next-prayer-info').style.display = 'flex';
        document.querySelector('.next-prayer-time-info').style.display = 'flex';
        document.querySelector('.countdown-label').style.display = 'block';

        // Remove all-complete class from countdown-info
        const countdownInfo = document.querySelector('.countdown-info');
        countdownInfo.classList.remove('all-complete');

        // Check if mobile - show current time in nextPrayerName, prayer name in nextPrayerTime
        if (isMobileViewport()) {
            document.getElementById('nextPrayerName').textContent = formatClock(new Date(), { timeZone: locationTimezone || undefined });
            document.getElementById('nextPrayerTime').textContent = prayerLabel(nextPrayer.name);
        } else {
            document.getElementById('nextPrayerName').textContent = prayerLabel(nextPrayer.name);
            document.getElementById('nextPrayerTime').textContent = formatTime(nextPrayer.timeString);
        }

        const countdownEls = document.querySelectorAll('.countdown-label, #countdown');
        countdownEls.forEach(el => el.style.display = 'block');
        nextPrayerInfo = nextPrayer;
        showingTomorrow = false;
        renderPrayerCountdown(nextPrayer.time - now);
    }
}

function renderPrayerCountdown(diff) {
    // The Scene layout already labels it "Time Remaining"
    document.getElementById('countdown').textContent = isSceneLayout()
        ? formatDuration(diff) : t('home.remaining', { time: formatDuration(diff) });
}

// Update countdown
function updateCountdown() {
    refreshCityDay();
    if (fastView) updateFastView();
    if (!nextPrayerInfo || !nextPrayerInfo.time) {
        return;
    }

    const now = new Date();
    const diff = nextPrayerInfo.time - now;

    if (diff <= 0) {
        // Prayer time has arrived, refresh data
        updateNextPrayer();
        displayPrayerTimes();
    } else {
        renderPrayerCountdown(diff);
    }
}

setInterval(updateCountdown, 1000);

// Check if we're in Ramadan and show special times
// Match the displayed Hijri date when browsing the timetable.
function checkRamadanMode() {
    isRamadan = RAMADAN_TEST_MODE || Number(currentHijriData.month.number) === 9;
    prepareFastView();

    // Apply theme based on user preference
    applyTheme();

    // Re-render prayer times to apply Ramadan styling
    displayPrayerTimes();
}

// Apply theme based on settings and Ramadan status
function applyTheme() {
    applyThemeClass(settings.theme, RAMADAN_TEST_MODE || isCurrentlyRamadan());
}

// ==================== DATE NAVIGATION FUNCTIONS ====================

// Debounce navigation to prevent rapid clicks
let navigationDebounceTimer = null;
function navigateDateDebounced(offset) {
    clearTimeout(navigationDebounceTimer);

    // Get the clicked button
    const prevButton = document.getElementById('dateNavPrev');
    const nextButton = document.getElementById('dateNavNext');
    const clickedButton = offset < 0 ? prevButton : nextButton;

    // Add visual feedback
    clickedButton.classList.add('pressing');

    // Disable buttons during navigation
    prevButton.disabled = true;
    nextButton.disabled = true;

    navigationDebounceTimer = setTimeout(() => {
        // Remove pressing class
        clickedButton.classList.remove('pressing');
        navigateDate(offset);
    }, 150);
}

// Navigate to different date
function navigateDate(offset) {
    const prayerGrid = document.getElementById('prayerGrid');
    const prayerSection = document.querySelector('.next-prayer-section');

    // Determine animation direction
    const slideOutClass = offset > 0 ? 'slide-out-left' : 'slide-out-right';
    const slideInClass = offset > 0 ? 'slide-in-right' : 'slide-in-left';

    // Add slide-out animation
    prayerGrid.classList.add(slideOutClass);
    prayerSection.classList.add(slideOutClass);

    // Wait for slide-out animation to complete
    setTimeout(() => {
        // Remove slide-out classes
        prayerGrid.classList.remove(slideOutClass);
        prayerSection.classList.remove(slideOutClass);

        // Update date and load new data
        currentViewedDate = addDays(currentViewedDate, offset);
        loadPrayerTimesForCurrentView();

        // Add slide-in animation
        prayerGrid.classList.add(slideInClass);
        prayerSection.classList.add(slideInClass);

        // Remove slide-in classes after animation completes
        setTimeout(() => {
            prayerGrid.classList.remove(slideInClass);
            prayerSection.classList.remove(slideInClass);
        }, 300);
    }, 300);
}

// Navigate back to today
function navigateToToday() {
    currentViewedDate = new Date(todayDate);
    loadPrayerTimesForCurrentView();
}

// Update the date navigation UI elements
function updateDateNavigationUI() {
    const isToday = isSameDay(currentViewedDate, todayDate);
    const badge = document.getElementById('dateNavigationBadge');
    const label = document.getElementById('viewedDateLabel');
    const prayerSection = document.querySelector('.next-prayer-section');

    if (isToday) {
        label.textContent = t('home.today');
        badge.style.display = 'none'; // Hide badge when viewing today
        prayerSection.classList.remove('viewing-different-date'); // Back to 3 columns
    } else {
        const dayDiff = Math.round((currentViewedDate - todayDate) / (1000 * 60 * 60 * 24));

        if (dayDiff === 1) {
            label.textContent = t('home.tomorrow');
        } else if (dayDiff === -1) {
            label.textContent = t('home.yesterday');
        } else {
            label.textContent = formatShortDate(currentViewedDate, currentViewedDate.getFullYear() !== todayDate.getFullYear());
        }

        badge.style.display = 'flex'; // Show badge as flex column
        prayerSection.classList.add('viewing-different-date'); // Switch to 4 columns
    }

    // Update Gregorian date display (always show viewed date)
    updateGregorianDateForViewed();

    // Enable/disable navigation buttons based on cache availability
    updateNavigationButtons();
    updateSundialIcon();   // on desktop the picture is smaller while the badge shows
}

// Enable/disable navigation buttons
function updateNavigationButtons() {
    const prevButton = document.getElementById('dateNavPrev');
    const nextButton = document.getElementById('dateNavNext');

    // Can navigate back 1 day, forward 30 days
    const daysSinceToday = Math.round((currentViewedDate - todayDate) / (1000 * 60 * 60 * 24));

    prevButton.disabled = daysSinceToday <= -1;
    nextButton.disabled = daysSinceToday >= 30;
}

// ==================== SWIPE GESTURE HANDLING ====================

let touchStartX = 0;
let touchEndX = 0;
let touchStartY = 0;
let touchEndY = 0;
let isSwiping = false;
const SWIPE_THRESHOLD = 50; // Minimum distance for a swipe

function handleSwipeGesture() {
    const swipeDistance = touchEndX - touchStartX;
    const verticalDistance = Math.abs(touchEndY - touchStartY);

    // Only process horizontal swipes (vertical distance should be small)
    if (verticalDistance > 50) {
        isSwiping = false;
        return;
    }

    // Right swipe (go to previous day)
    if (swipeDistance > SWIPE_THRESHOLD) {
        const prevButton = document.getElementById('dateNavPrev');
        if (!prevButton.disabled) {
            prevButton.classList.add('pressing');
            setTimeout(() => prevButton.classList.remove('pressing'), 300);
        }
        navigateDateDebounced(-1);
    }
    // Left swipe (go to next day)
    else if (swipeDistance < -SWIPE_THRESHOLD) {
        const nextButton = document.getElementById('dateNavNext');
        if (!nextButton.disabled) {
            nextButton.classList.add('pressing');
            setTimeout(() => nextButton.classList.remove('pressing'), 300);
        }
        navigateDateDebounced(1);
    }

    isSwiping = false;
}

// Add touch event listeners to the document body
document.addEventListener('touchstart', (e) => {
    // Don't interfere with modal interactions
    if (e.target.closest('.prayer-modal, .prayer-details-modal')) {
        return;
    }

    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
    isSwiping = true;
}, { passive: true });

document.addEventListener('touchmove', (e) => {
    if (!isSwiping) return;

    // Optional: Add subtle visual feedback during swipe
    const currentX = e.changedTouches[0].screenX;
    const diff = currentX - touchStartX;

    // Only show feedback for horizontal swipes
    if (Math.abs(diff) > 10) {
        const prayerGrid = document.getElementById('prayerGrid');
        const opacity = Math.max(0.7, 1 - Math.abs(diff) / 200);
        prayerGrid.style.opacity = opacity;
    }
}, { passive: true });

document.addEventListener('touchend', (e) => {
    // Don't interfere with modal interactions
    if (e.target.closest('.prayer-modal, .prayer-details-modal')) {
        return;
    }

    if (isSwiping) {
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;

        // Reset opacity
        const prayerGrid = document.getElementById('prayerGrid');
        prayerGrid.style.opacity = '1';

        handleSwipeGesture();
    }
}, { passive: true });

document.addEventListener('pointerdown', () => {
    unlockAthanAudio();
    requestWakeLock();   // some browsers only grant it after a tap
}, { passive: true });

document.addEventListener('keydown', () => {
    unlockAthanAudio();
}, { passive: true });

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        updateCountdown();
        checkPrayerTime();
        // The browser drops the wake lock when the page is hidden; take it back.
        requestWakeLock();
    }
});

window.addEventListener('pageshow', () => {
    checkPrayerTime();
});

// Initialize
initializePrayerTimes();

// Set initial athan audio source
updateAthanAudioSource();

// Catch midnight in the selected city even if the app slept through it.
let lastCityMinute;
function refreshCityDay() {
    if (!todayDate || !prayerTimesData) return;
    const minute = Math.floor(Date.now() / 60000);
    if (lastCityMinute === minute) return;
    lastCityMinute = minute;
    if (isSameDay(todayDate, cityDate())) {
        showGreetingIfDue();   // js/greeting.js
        return;
    }
    lastAnnouncedPrayer = null;
    initializePrayerTimes();
}

// index.html?greeting=jumuah (ramadan, qadr, eidFitr, eidAdha) previews a greeting on any day
(function previewGreeting() {
    const kind = new URLSearchParams(location.search).get('greeting');
    if (!kind) return;
    history.replaceState(null, '', location.pathname);
    showGreeting(kind);
})();

// Check for prayer time and play athan
function checkPrayerTime() {
    // Only check if we have prayer data and are viewing today
    if (!prayerTimesData || !todayDate || !currentViewedDate) return;

    // CRITICAL: Only play athan when viewing today, not when browsing other dates
    if (!isSameDay(currentViewedDate, todayDate)) {
        lastPrayerCheckAt = Date.now();
        return;
    }

    const now = new Date();
    const nowMs = now.getTime();
    const windowStartMs = Math.max(lastPrayerCheckAt, nowMs - MISSED_PRAYER_GRACE_MS);
    lastPrayerCheckAt = nowMs;

    // Store app: if Nimazi is open at prayer time, the full Athan plays here and
    // native-alerts.js cancels that prayer's notification so the two don't overlap.
    // On Android the phone plays it natively (open or not), so the page stays quiet.
    if (usesNativeAlerts() && settings.nativeAlerts && NativeAlerts.playsAthanNatively()) return;

    // Only check the 5 main prayers
    const mainPrayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

    for (const prayer of mainPrayers) {
        if (!prayerTimesData[prayer]) continue;
        if (!athanEnabled(settings, prayer)) continue;   // bell turned off for this prayer

        const prayerTimeString = prayerTimesData[prayer].split(' ')[0];

        // Validate prayer time format before comparing
        if (!prayerTimeString || prayerTimeString.length < 4) continue;
        // In the location's time zone, like the list and countdown (the phone may be set to another zone)
        const prayerDate = parseTimeString(prayerTimeString, todayDate);
        if (!prayerDate) continue;

        // Allow a short catch-up window in case iOS briefly suspends timers.
        if (prayerDate.getTime() > windowStartMs && prayerDate.getTime() <= nowMs && lastAnnouncedPrayer !== prayer) {
            playAthan(prayer, prayerTimeString);
            lastAnnouncedPrayer = prayer;
            break;
        }
    }
}

// Play athan and show modal
function playAthan(prayerName, prayerTime) {
    const modal = document.getElementById('prayerModal');
    const audio = document.getElementById('athanAudio');

    // Update modal content
    document.getElementById('modalPrayerName').textContent = t('athan.prayerTime', { prayer: prayerLabel(prayerName) });
    document.getElementById('modalPrayerTime').textContent = formatTime(prayerTime);

    // Add prayer info if available
    const infoDiv = document.getElementById('modalPrayerInfo');
    if (PRAYER_INFO[prayerName]) {
        const info = PRAYER_INFO[prayerName];
        const rakatsText = info.rakats.map(r => `${formatNumber(r.count)} ${t('rakat.' + r.type)}`).join(' + ');
        infoDiv.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 5px;">${info.icon} ${rakatsText}</div>
            <div style="font-size: 13px; opacity: 0.9;">${t('prayer.desc.' + prayerName)}</div>
        `;
        infoDiv.style.display = 'block';
    } else {
        infoDiv.style.display = 'none';
    }

    // Show modal
    modal.classList.add('show');

    showPrayerNotification(t('athan.prayerTime', { prayer: prayerLabel(prayerName) }), {
        body: t('athan.notifBody', { time: formatTime(prayerTime), prayer: prayerLabel(prayerName) }),
        tag: `nimazi-${formatDateKey(todayDate || new Date())}-${prayerName.toLowerCase()}`,
        icon: 'assets/favicon/web-app-manifest-192x192.png',
        badge: 'assets/favicon/favicon-96x96.png',
        data: { url: './index.html' }
    }).catch(error => {
        console.warn('Prayer notification failed:', error);
    });

    // Auto-close modal when athan finishes
    audio.onended = function() {
        stopAthan();
    };

    // Play audio
    audio.currentTime = 0;
    setPrayerModalButton('stop');
    scheduleAthanStop(stopAthan);
    audio.play().catch(error => {
        // Browsers block sound until the user has tapped the page (e.g. when
        // opened from a notification). Offer a one-tap "Play Athan" instead.
        console.warn('Athan playback blocked:', error);
        setPrayerModalButton('play');
    });
}

function setPrayerModalButton(mode) {
    const btn = document.getElementById('prayerModalButton');
    if (!btn) return;
    if (mode === 'play') {
        btn.textContent = t('athan.play');
        btn.onclick = () => {
            const audio = document.getElementById('athanAudio');
            audio.muted = false;
            audio.play().then(() => {
                athanAudioUnlocked = true;
                setPrayerModalButton('stop');
            }).catch(err => console.warn('Athan playback failed:', err));
        };
    } else {
        btn.textContent = t('athan.stop');
        btn.onclick = stopAthan;
    }
}

// Stop athan and close modal
function stopAthan() {
    const modal = document.getElementById('prayerModal');
    const audio = document.getElementById('athanAudio');

    window.clearTimeout(athanStopTimer);
    athanStopTimer = null;

    // Stop audio
    audio.pause();
    audio.currentTime = 0;

    // Hide modal
    modal.classList.remove('show');
}

// Update the athan audio source based on settings
function updateAthanAudioSource() {
    const audio = document.getElementById('athanAudio');
    const source = audio.querySelector('source');
    const athanFile = `athan/${settings.athan}.mp3`;

    // Only update if the source has changed
    if (source.src !== athanFile) {
        source.src = athanFile;
        audio.load(); // Reload the audio element with new source
    }
}

function scheduleAthanStop(onStop) {
    window.clearTimeout(athanStopTimer);
    athanStopTimer = null;

    if (settings.athanLength !== 'short') return;

    athanStopTimer = window.setTimeout(() => {
        athanStopTimer = null;
        onStop();
    }, 15000);
}

// Preview the selected athan (play/stop toggle)
function previewAthan() {
    const athanSelect = document.getElementById('athanSelect');
    const athanLengthSelect = document.getElementById('athanLengthSelect');
    const previewButton = document.getElementById('previewAthanButton');
    const selectedAthan = athanSelect.value;
    const audio = document.getElementById('athanAudio');
    const source = audio.querySelector('source');

    // Check if audio is currently playing
    if (!audio.paused) {
        // Stop the audio
        window.clearTimeout(audio._previewStopTimer);
        audio.pause();
        audio.currentTime = 0;
        previewButton.textContent = t('athan.previewPlay');
        return;
    }

    // Update audio source to selected athan
    const previewFile = `athan/${selectedAthan}.mp3`;
    source.src = previewFile;
    audio.load();

    // Change button to stop state
    previewButton.textContent = t('athan.previewStop');

    // Play the full athan
    window.clearTimeout(audio._previewStopTimer);
    audio.currentTime = 0;
    audio.play().catch(error => {
        console.error('Error playing athan:', error);
        alert(t('athan.previewError'));
        previewButton.textContent = t('athan.previewPlay');
    });

    if (athanLengthSelect && athanLengthSelect.value === 'short') {
        window.clearTimeout(audio._previewStopTimer);
        audio._previewStopTimer = window.setTimeout(() => {
            audio.pause();
            audio.currentTime = 0;
            previewButton.textContent = t('athan.previewPlay');
        }, 15000);
    }

    // Reset button when audio ends
    audio.onended = function() {
        window.clearTimeout(audio._previewStopTimer);
        previewButton.textContent = t('athan.previewPlay');
    };
}

// Play athan manually (called from button)
function playAthanManually() {
    const now = new Date();
    const currentTimeFormatted = formatClock(now, { pad: true });

    // Show modal with current time
    const modal = document.getElementById('prayerModal');
    const audio = document.getElementById('athanAudio');

    document.getElementById('modalPrayerName').textContent = t('athan.name');
    document.getElementById('modalPrayerTime').textContent = currentTimeFormatted;

    // Show modal
    modal.classList.add('show');

    // Auto-close modal when athan finishes
    audio.onended = function() {
        stopAthan();
    };

    // Play audio
    audio.currentTime = 0;
    scheduleAthanStop(stopAthan);
    audio.play().catch(error => {
        console.error('Error playing athan:', error);
    });
}

async function unlockAthanAudio() {
    if (athanAudioUnlocked) return;

    const audio = document.getElementById('athanAudio');
    if (!audio) return;

    // Don't touch the element while the Athan pop-up is open or audio is
    // playing: this muted play/pause would cut off a real "Play Athan" tap.
    const prayerModal = document.getElementById('prayerModal');
    if (!audio.paused || (prayerModal && prayerModal.classList.contains('show'))) return;

    updateAthanAudioSource();

    const previousMuted = audio.muted;
    audio.muted = true;
    audio.currentTime = 0;

    try {
        await audio.play();
        audio.pause();
        audio.currentTime = 0;
        athanAudioUnlocked = true;
    } catch (error) {
        console.warn('Audio unlock was blocked:', error);
    } finally {
        audio.muted = previousMuted;
    }
}

// Check for prayer time every second
setInterval(checkPrayerTime, 1000);

// Audio element setup - ensure it stays playing
const athanAudio = document.getElementById('athanAudio');

athanAudio.onerror    = (e) => console.error('Audio error:', e);
athanAudio.onstalled  = ()  => console.warn('Audio stalled');
athanAudio.onsuspend  = ()  => console.warn('Audio suspended by browser');


// Show prayer details modal
function showPrayerDetails(prayerName, prayerTime) {
    const modal = document.getElementById('prayerDetailsModal');
    const info = PRAYER_INFO[prayerName];

    if (!info) return;

    // Update modal content
    document.getElementById('detailsPrayerName').textContent = prayerLabel(prayerName);
    document.getElementById('detailsPrayerTime').textContent = formatTime(prayerTime);

    // One row per part of the prayer, in the order it is prayed
    const rakatsHtml = info.rakats.map(r => `
        <div class="rakat-item ${r.required ? 'rakat-required' : 'rakat-optional'}">
            <span class="rakat-type">${t('rakat.' + r.type)}</span>
            <span class="rakat-tag">${t(r.required ? 'rakat.required' : 'rakat.optional')}</span>
            <span class="rakat-count">${t('rakat.count', { n: formatNumber(r.count) })}</span>
        </div>`).join('');
    document.getElementById('rakatsInfo').innerHTML = rakatsHtml;

    // Set description
    document.getElementById('prayerDescription').textContent = t('prayer.desc.' + prayerName);

    // "Mark as prayed" (same as the tick on the list) once the prayer's time has started
    const checkBtn = document.getElementById('detailsCheck');
    const tickable = prayerTickable(prayerName, prayerTime);
    checkBtn.hidden = !tickable;
    if (tickable) {
        checkBtn.dataset.prayer = prayerName;
        renderDetailsCheck(prayerName, isPrayed(loadPrayerLog(), formatDateKey(currentViewedDate), prayerName));
    }

    // Show modal
    modal.classList.add('show');
}

// Close prayer details modal
function closePrayerDetails() {
    const modal = document.getElementById('prayerDetailsModal');
    modal.classList.remove('show');
}

// ==================== ONLINE/OFFLINE EVENT LISTENERS ====================

// Handle coming back online
window.addEventListener('online', () => {
    if (currentViewedDate && todayDate) {
        loadPrayerTimesForCurrentView();
    }
});

window.addEventListener('offline', () => {
    // Prayer times are cached — the app continues to work offline
});

// Handle window resize to reposition sundial icon
window.addEventListener('resize', () => {
    updateSundialIcon();
    if (nextPrayerInfo) updateNextPrayer();   // the labels differ between layouts
});

// ==================== MODAL BACKDROP CLICK HANDLERS ====================

// Close modals when clicking on backdrop (outside modal content)
document.getElementById('prayerModal').addEventListener('click', (e) => {
    if (e.target.id === 'prayerModal') {
        stopAthan();
    }
});

document.getElementById('prayerDetailsModal').addEventListener('click', (e) => {
    if (e.target.id === 'prayerDetailsModal') {
        closePrayerDetails();
    }
});

// ==================== ONBOARDING ====================

function showOnboarding() {
    const modal   = document.getElementById('onboardingModal');
    const inputEl = document.getElementById('onboardingLocationInput');
    modal.classList.add('show');
    setTimeout(() => inputEl && inputEl.focus(), 350);
    setupLocationAutocomplete(inputEl, inputEl.parentElement, saveOnboardingLocation);
}

function saveOnboardingLocation() {
    const input    = document.getElementById('onboardingLocationInput');
    const location = input.value.trim();

    if (!location) {
        input.classList.add('error');
        setTimeout(() => input.classList.remove('error'), 500);
        return;
    }

    const lat          = input.dataset.lat ? parseFloat(input.dataset.lat) : null;
    const lng          = input.dataset.lng ? parseFloat(input.dataset.lng) : null;
    const locationType = input.dataset.locationType || 'address';

    settings = { ...loadSettingsFromStorage(), location, lat, lng, locationType };
    saveSettingsToStorage(settings);

    document.getElementById('onboardingModal').classList.remove('show');
    initializePrayerTimes();
}

// Thin wrapper so the HTML onclick attribute stays simple
function onboardingDetectLocation() {
    detectUserLocation(
        document.getElementById('onboardingLocationInput'),
        document.getElementById('onboardingDetectBtn')
    );
}

// ─── Install nudge ────────────────────────────────────────────────────────────
// Shown once on a phone. iPhone: points to the App Store app (Safari already
// shows Apple's own App Store banner, so only other browsers and the
// home-screen web app get it). Android: how to add Nimazi to the home screen.
const APP_STORE_URL = 'https://apps.apple.com/app/nimazi-prayer-times-quran/id6841256765';

function installNudgeKey() {
    return isIOSDevice() ? 'nimazi_appstore_nudge' : 'nimazi_install_nudge';
}

function showInstallNudge() {
    if (IS_NATIVE_APP || window.innerWidth > 768) return;
    const ios = isIOSDevice();
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (ios) {
        const safari = !standalone && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(navigator.userAgent);
        if (safari) return;
    } else if (standalone) {
        return;
    }
    try { if (localStorage.getItem(installNudgeKey())) return; } catch (e) { return; }
    const nudge = document.getElementById('installNudge');
    if (!nudge) return;
    if (ios) {
        const text = document.getElementById('installNudgeText');
        const link = document.getElementById('installNudgeLink');
        const icon = nudge.querySelector('.install-nudge-icon');
        if (text) { text.dataset.i18n = 'nudge.appStore'; text.textContent = t('nudge.appStore'); }
        if (link) {
            link.dataset.i18n = 'nudge.get';
            link.textContent = t('nudge.get');
            link.href = APP_STORE_URL;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.addEventListener('click', dismissInstallNudge);
        }
        if (icon) icon.textContent = 'install_mobile';
    }
    setTimeout(() => nudge.classList.add('show'), 3000);
}

function dismissInstallNudge() {
    try { localStorage.setItem(installNudgeKey(), '1'); } catch (e) {}
    const nudge = document.getElementById('installNudge');
    if (nudge) nudge.classList.remove('show');
}

showInstallNudge();


// ==================== KEEP SCREEN ON ====================
//
// Optional (Settings → Keep Screen On): stops the phone from sleeping while
// Nimazi is open, so the Athan plays at every prayer on a phone or tablet
// left on a stand. Browsers drop the lock when the page is hidden.

let wakeLock = null;

async function requestWakeLock() {
    if (!settings.keepScreenOn || !('wakeLock' in navigator) || document.hidden || wakeLock) return;
    try {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch (e) {
        console.warn('Wake lock unavailable:', e);   // some browsers need a tap first; retried on tap
    }
}

requestWakeLock();

// ==================== PRAYER BELLS ====================
//
// A bell on each prayer turns that prayer's Athan on or off: it plays while
// Nimazi is open and, when prayer alerts are set up, a notification is sent
// when Nimazi is closed. Some people don't want to be woken for Fajr.


function bellMarkup(prayer) {
    const on = athanEnabled(settings, prayer);
    return `<button type="button" class="prayer-bell${on ? ' is-on' : ''}" data-prayer="${prayer}" aria-pressed="${on}"
                aria-label="${t('bell.label', { prayer: prayerLabel(prayer), state: t(on ? 'bell.on' : 'bell.off') })}">
                <span class="material-icons">${on ? 'notifications_active' : 'notifications_off'}</span>
            </button>`;
}

function renderPrayerBells() {
    document.querySelectorAll('.prayer-bell').forEach(btn => {
        const prayer = btn.dataset.prayer;
        const on = athanEnabled(settings, prayer);
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.setAttribute('aria-label', t('bell.label', { prayer: prayerLabel(prayer), state: t(on ? 'bell.on' : 'bell.off') }));
        btn.querySelector('.material-icons').textContent = on ? 'notifications_active' : 'notifications_off';
    });
}

// Store app: alerts are scheduled on the phone (js/native-alerts.js); browsers use web push
const usesNativeAlerts = () => typeof NativeAlerts !== 'undefined' && NativeAlerts.available();
const alertsAreOn = (s) => usesNativeAlerts() ? Boolean(s.nativeAlerts) : Boolean(s.pushAlerts);

function alertsUsable() {
    if (usesNativeAlerts()) return true;
    return typeof pushConfigured === 'function' && pushConfigured() && pushSupported();
}

async function togglePrayerBell(prayer) {
    const on = !athanEnabled(settings, prayer);
    settings.athanPrayers = { ...settings.athanPrayers, [prayer]: on };
    saveSettingsToStorage({ ...loadSettingsFromStorage(), athanPrayers: settings.athanPrayers });
    renderPrayerBells();

    if (usesNativeAlerts()) {
        // Store app: add or drop this prayer's scheduled alerts
        if (settings.nativeAlerts) NativeAlerts.refresh();
        showToast(t(settings.nativeAlerts ? (on ? 'toast.alertOn' : 'toast.alertOff') : (on ? 'toast.athanOnOpen' : 'toast.athanOff'), { prayer: prayerLabel(prayer) }));
        return;
    }

    const alertsOn = settings.pushAlerts && alertsUsable() && Notification.permission === 'granted';
    if (alertsOn) {
        showToast(t(on ? 'toast.alertOn' : 'toast.alertOff', { prayer: prayerLabel(prayer) }));
        syncPushAlerts(settings, { force: true }).catch(err => {
            console.warn('Prayer alert sync failed:', err);
            showToast(t('toast.syncFailed'));
        });
    } else {
        showToast(t(on ? 'toast.athanOnOpen' : 'toast.athanOff', { prayer: prayerLabel(prayer) }));
    }
}

// Bell taps (delegated; cards are re-rendered often). Don't open the details pop-up.
document.getElementById('prayerGrid').addEventListener('click', (e) => {
    const bell = e.target.closest('.prayer-bell');
    if (!bell) return;
    e.stopPropagation();
    togglePrayerBell(bell.dataset.prayer);
}, true);

// Remember the support banner separately from Athan alert preferences.
const supportHint = document.getElementById('supportHint');
if (supportHint && !IS_NATIVE_APP) {
    const key = 'nimazi_support_hint_dismissed';
    let dismissed = false;
    try { dismissed = localStorage.getItem(key) === '1'; } catch {}
    supportHint.hidden = dismissed;
    supportHint.querySelector('button').addEventListener('click', () => {
        supportHint.hidden = true;
        try { localStorage.setItem(key, '1'); } catch {}
    });
}

// ---------- "Get alerts when Nimazi is closed" hint ----------

const ALERTS_HINT_KEY = 'nimazi_alerts_hint_dismissed';

function renderAlertsHint() {
    const hint = document.getElementById('alertsHint');
    if (!hint) return;
    let dismissed = false;
    try { dismissed = localStorage.getItem(ALERTS_HINT_KEY) === '1'; } catch (e) {}
    const show = alertsUsable() && !alertsAreOn(settings) && !dismissed &&
        !pushNeedsHomeScreen() && (typeof Notification === 'undefined' || Notification.permission !== 'denied') &&
        BELL_PRAYERS.some(p => athanEnabled(settings, p));
    hint.hidden = !show;
}

function dismissAlertsHint() {
    try { localStorage.setItem(ALERTS_HINT_KEY, '1'); } catch (e) {}
    renderAlertsHint();
}

async function enableAlertsFromHome() {
    const btn = document.getElementById('alertsHintAction');
    btn.disabled = true;
    btn.textContent = t('common.turningOn');
    try {
        let result;
        if (usesNativeAlerts()) {
            result = { next: await NativeAlerts.enable(settings) };
            settings.nativeAlerts = true;
        } else {
            result = await enablePushAlerts(settings);
            settings.pushAlerts = true;
            saveSettingsToStorage({ ...loadSettingsFromStorage(), pushAlerts: true });
        }
        const next = result && result.next ? t('toast.next', { prayer: prayerLabel(result.next.prayer), time: result.next.label }) : '';
        showToast(t('toast.alertsOn', { next }), 6000);
    } catch (err) {
        showToast(err.message || t('toast.enableFailed'), 6000);
    } finally {
        btn.disabled = false;
        btn.textContent = t('hint.turnOn');
        renderAlertsHint();
    }
}

// ---------- Toast ----------

let toastTimer = null;
function showToast(message, ms = 3000) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

renderAlertsHint();

// ==================== OPENED FROM A PRAYER ALERT ====================
//
// Push alerts open index.html?athan=<Prayer>. Once times are loaded, show the
// prayer pop-up and play the Athan (or offer "Play Athan" if the browser
// blocks sound until a tap).

(function handleAthanDeepLink() {
    const params = new URLSearchParams(location.search);
    const prayer = params.get('athan');
    if (!prayer || !PRAYER_INFO[prayer]) return;
    history.replaceState(null, '', location.pathname);   // don't replay on refresh

    const started = Date.now();
    const timer = setInterval(() => {
        if (prayerTimesData && prayerTimesData[prayer]) {
            clearInterval(timer);
            const time = prayerTimesData[prayer].split(' ')[0];
            const at = parseTimeString(time, todayDate);
            // Only if the prayer started within the last 30 minutes
            if (at && Date.now() >= at.getTime() - 60 * 1000 && Date.now() - at.getTime() < 30 * 60 * 1000) {
                lastAnnouncedPrayer = prayer;
                playAthan(prayer, time);
            }
        } else if (Date.now() - started > 15000) {
            clearInterval(timer);
        }
    }, 250);
})();

// Keep the push server in step if the browser rotated this device's push
// subscription (no-op unless prayer alerts are on; see js/push.js).
if (typeof syncPushAlerts === 'function') {
    syncPushAlerts(settings).catch(err => console.warn('Prayer alert sync failed:', err));
}


// ==================== PRAYER LOG ====================
//
// Tick a prayer once you've prayed it (storage + log screen: js/prayerlog.js).

// Past days, or today once the prayer's time has started
function prayerTickable(prayer, timeString) {
    if (!BELL_PRAYERS.includes(prayer) || !currentViewedDate || !todayDate) return false;
    if (isSameDay(currentViewedDate, todayDate)) return parseTimeString(timeString, currentViewedDate) <= new Date();
    return currentViewedDate < todayDate;
}

function tickLabel(prayer, done) {
    return t(done ? 'log.marked' : 'log.mark', { prayer: prayerLabel(prayer) });
}

function checkMarkup(prayer) {
    const done = isPrayed(loadPrayerLog(), formatDateKey(currentViewedDate), prayer);
    return `<button type="button" class="prayer-check${done ? ' is-done' : ''}" data-prayer="${prayer}" aria-pressed="${done}" aria-label="${tickLabel(prayer, done)}">
                <span class="material-icons">check</span>
            </button>`;
}

function renderDetailsCheck(prayer, done) {
    const btn = document.getElementById('detailsCheck');
    if (!btn) return;
    btn.classList.toggle('is-done', done);
    btn.setAttribute('aria-pressed', String(done));
    document.getElementById('detailsCheckLabel').textContent = t(done ? 'log.prayedButton' : 'log.markButton');
}

function togglePrayed(prayer) {
    const day = formatDateKey(currentViewedDate);
    const done = setPrayed(day, prayer, !isPrayed(loadPrayerLog(), day, prayer));

    // Keep the list tick and the pop-up button in step
    document.querySelectorAll(`.prayer-check[data-prayer="${prayer}"]`).forEach(btn => {
        btn.classList.toggle('is-done', done);
        btn.setAttribute('aria-pressed', String(done));
        btn.setAttribute('aria-label', tickLabel(prayer, done));
    });
    const details = document.getElementById('detailsCheck');
    if (details && details.dataset.prayer === prayer) renderDetailsCheck(prayer, done);

    if (done && navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} }
    showToast(t(done ? 'log.toastOn' : 'log.toastOff', { prayer: prayerLabel(prayer) }));
}

// Tick taps (delegated, like the bells). Don't open the details pop-up.
document.getElementById('prayerGrid').addEventListener('click', (e) => {
    const tick = e.target.closest('.prayer-check');
    if (!tick) return;
    e.stopPropagation();
    togglePrayed(tick.dataset.prayer);
}, true);

document.getElementById('detailsCheck').addEventListener('click', (e) => {
    togglePrayed(e.currentTarget.dataset.prayer);
});
