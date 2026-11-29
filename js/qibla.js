// ============================================================
//  qibla.js — Qibla compass page.
//
//  1. Work out where the user is (saved coordinates → geocode the
//     saved address → or GPS on request).
//  2. Calculate the great-circle bearing from there to the Kaaba.
//  3. Read the phone's compass and rotate the dial so the Kaaba
//     marker points the right way in the real world.
//
//  Phone compasses report MAGNETIC north; the Qibla bearing is from
//  TRUE north. The difference (magnetic declination) comes from the
//  World Magnetic Model in geomag.js and is added to every reading.
// ============================================================

const KAABA = { lat: 21.422487, lng: 39.826206 };
const ALIGNED_TOLERANCE_DEG = 5;   // "You're facing the Qibla" window
const NO_SENSOR_TIMEOUT_MS  = 2000; // no compass reading by then → static mode

const qibla = {
    bearing: null,        // degrees clockwise from true north
    declination: 0,       // magnetic declination here, degrees (east +, west −)
    heading: null,        // latest compass heading, degrees clockwise from TRUE north
    dialRotation: 0,      // accumulated rotation so the dial never spins the long way
    aligned: false,
    listening: false,
    sensorTimer: null,
};

const el = (id) => document.getElementById(id);

// ==================== GEOMETRY ====================

const toRad = (d) => d * Math.PI / 180;
const toDeg = (r) => r * 180 / Math.PI;

function qiblaBearing(lat, lng) {
    const φ1 = toRad(lat), φ2 = toRad(KAABA.lat), Δλ = toRad(KAABA.lng - lng);
    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function distanceToKaabaKm(lat, lng) {
    const R = 6371;
    const dφ = toRad(KAABA.lat - lat), dλ = toRad(KAABA.lng - lng);
    const a = Math.sin(dφ / 2) ** 2 +
              Math.cos(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.sin(dλ / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
}

function compassPoint(deg) {
    const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return points[Math.round(deg / 45) % 8];
}

// What to face on a hand-held (magnetic) compass, which also points to magnetic north
function magneticBearing() {
    return (qibla.bearing - qibla.declination + 360) % 360;
}

function declinationNote() {
    const d = qibla.declination;
    if (Math.abs(d) < 0.5) return 'Magnetic and true north line up here, so no correction is needed.';
    return `Corrected for magnetic north, which is ${Math.abs(d).toFixed(1)}° ${d > 0 ? 'east' : 'west'} of true north here.`;
}

// Smallest signed difference a → b, in the range (-180, 180]
function angleDiff(a, b) {
    return ((b - a + 540) % 360) - 180;
}

// ==================== LOCATION ====================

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

function setLocation({ lat, lng }, label) {
    qibla.bearing = qiblaBearing(lat, lng);
    qibla.declination = magneticDeclination(lat, lng);
    const km = distanceToKaabaKm(lat, lng);

    el('qiblaBearing').textContent = `${Math.round(qibla.bearing)}°`;
    el('qiblaBearingPoint').textContent = compassPoint(qibla.bearing);
    el('qiblaDistance').textContent =
        `${Math.round(km).toLocaleString()} km · ${Math.round(km * 0.621371).toLocaleString()} mi`;
    el('qiblaLocationLabel').textContent = label;
    el('qiblaDeclination').textContent = declinationNote();
    el('qiblaMarker').setAttribute('transform', `rotate(${qibla.bearing} 100 100)`);
    el('qiblaCompass').classList.remove('is-empty');

    render();
}

async function useSavedLocation() {
    const s = loadSettingsFromStorage();
    if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) {
        setLocation({ lat: s.lat, lng: s.lng }, s.location || 'Saved location');
        return;
    }
    if (s.location) {
        try {
            setStatus('Finding your saved location…');
            setLocation(await geocodeAddress(s.location), s.location);
            return;
        } catch (e) { /* fall through to GPS prompt */ }
    }
    el('qiblaLocationLabel').textContent = 'No location yet';
    setStatus('Tap “Use my current location” to find the Qibla.');
}

async function useCurrentLocation() {
    const btn = el('qiblaGpsButton');
    btn.disabled = true;
    setStatus('Getting your current location…');
    try {
        setLocation(await getGpsPosition(), 'Your current location');
    } catch (e) {
        setStatus(e.code === 1
            ? 'Location permission was denied. You can allow it in your browser settings.'
            : 'Couldn’t get your location. Try again outside or near a window.');
    } finally {
        btn.disabled = false;
    }
}

// ==================== COMPASS ====================

function screenAngle() {
    if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
    return typeof window.orientation === 'number' ? window.orientation : 0;
}

function onOrientation(e) {
    let heading = null;

    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) {
        heading = e.webkitCompassHeading;                         // iOS
        const acc = e.webkitCompassAccuracy;
        el('qiblaCalibrate').hidden = !(acc < 0 || acc > 25);
    } else if ((e.absolute || e.type === 'deviceorientationabsolute') && e.alpha !== null) {
        heading = 360 - e.alpha;                                  // Android / Chrome
    }
    if (heading === null) return;

    // Device heading is relative to magnetic north → convert to true north
    heading = (heading + qibla.declination + screenAngle() + 360) % 360;

    if (qibla.heading === null) {
        clearTimeout(qibla.sensorTimer);
        document.body.classList.add('qibla-live');
        el('qiblaStartButton').hidden = true;
    }
    qibla.heading = heading;
    render();
}

function listen() {
    if (qibla.listening) return;
    qibla.listening = true;
    const evt = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(evt, onOrientation);

    qibla.sensorTimer = setTimeout(() => {
        if (qibla.heading === null) showStaticMode();
    }, NO_SENSOR_TIMEOUT_MS);
}

async function startCompass() {
    // iOS 13+ only hands out compass data after an explicit tap + permission prompt.
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
            const result = await DeviceOrientationEvent.requestPermission();
            if (result !== 'granted') {
                setStatus('Compass permission was denied. Close and reopen the app to try again.');
                return;
            }
        } catch (e) {
            setStatus('Couldn’t start the compass.');
            return;
        }
    }
    el('qiblaStartButton').hidden = true;
    setStatus('Starting compass…');
    listen();
}

function showStaticMode() {
    document.body.classList.add('qibla-static');
    el('qiblaStartButton').hidden = true;
    render();
}

// ==================== RENDER ====================

function setStatus(text) {
    el('qiblaStatus').textContent = text;
}

function render() {
    if (qibla.bearing === null) return;

    const compass = el('qiblaCompass');

    if (qibla.heading === null) {
        // No live compass: show the dial north-up so it can be lined up by hand.
        el('qiblaDial').style.transform = 'rotate(0deg)';
        compass.classList.remove('is-aligned');
        if (document.body.classList.contains('qibla-static')) {
            setStatus(`No compass on this device. Face ${Math.round(qibla.bearing)}° (${compassPoint(qibla.bearing)}) from true north, or ${Math.round(magneticBearing())}° on a hand-held compass.`);
        } else if (el('qiblaStartButton').hidden === false) {
            setStatus('Tap “Start compass”, then hold your phone flat.');
        }
        return;
    }

    // Rotate the dial opposite to the heading; accumulate so 359° → 1° turns 2°, not 358°.
    const target = -qibla.heading;
    qibla.dialRotation += angleDiff(qibla.dialRotation, target);
    el('qiblaDial').style.transform = `rotate(${qibla.dialRotation}deg)`;

    const off = angleDiff(qibla.heading, qibla.bearing);
    const aligned = Math.abs(off) <= ALIGNED_TOLERANCE_DEG;
    compass.classList.toggle('is-aligned', aligned);

    if (aligned) {
        setStatus('You’re facing the Qibla');
        if (!qibla.aligned && navigator.vibrate) navigator.vibrate(40);
    } else {
        setStatus(`Turn ${off > 0 ? 'right' : 'left'} ${Math.round(Math.abs(off))}°`);
    }
    qibla.aligned = aligned;
}

// ==================== INIT ====================

(function initQibla() {
    const needsTap = typeof DeviceOrientationEvent !== 'undefined' &&
                     typeof DeviceOrientationEvent.requestPermission === 'function';

    if (!('DeviceOrientationEvent' in window)) {
        showStaticMode();
    } else if (needsTap) {
        el('qiblaStartButton').hidden = false;     // iOS: wait for a tap
    } else {
        listen();                                  // Android / desktop: just try
    }

    useSavedLocation();
})();
