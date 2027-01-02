# Contributing to Nimazi

Thank you for your interest in contributing! Nimazi is a lightweight, vanilla JavaScript prayer-times app — no build step, no bundler, no dependencies to install.

---

## Project Structure

```
nimazi/
├── index.html        # Main prayer times page
├── settings.html     # Settings page
├── guide.html        # Guide tab: prayer log, guide topics (guide.html#wudu, …), tools
├── qibla.html        # Qibla compass
├── about.html        # About page
│
├── js/
│   ├── app.js        # Core prayer-times logic (fetch, cache, display, athan)
│   ├── settings.js   # Settings page logic (save/load preferences)
│   ├── guide.js      # Guide page: menu ↔ topic routing (by URL hash)
│   ├── qibla.js      # Qibla compass (bearing math + device orientation)
│   ├── geomag.js     # Magnetic declination from the World Magnetic Model
│   ├── push.js       # Prayer alerts (Web Push client)
│   ├── i18n.js       # Translations + locale formatting (loaded second on every page)
│   ├── tasbih.js     # Tasbih counter
│   ├── prayerlog.js  # Prayer log storage + log screen
│   ├── theme.js      # Settings, prayer calculation params, Ramadan detection, theme bootstrap (loaded first on every page)
│   └── utils.js      # Shared utilities (location detection, autocomplete, notifications)
│
├── css/
│   ├── styles.css    # Main styles — design tokens at the top
│   ├── themes.css    # Ramadan card, theme artwork, and each theme's Ramadan look (loaded after styles.css)
│   └── layout-scene.css  # Scene layout for tablets and desktops (body.layout-scene; colours are --sc-* variables per theme)
│
├── athan/            # Athan audio files (MP3)
└── assets/           # Images, favicon, branding
```

---

## Running Locally

No setup needed. Just open `index.html` in your browser:

```bash
# Option 1 — open directly
open index.html

# Option 2 — serve locally (avoids any file:// quirks)
npx serve .
# or
python -m http.server 8080
```

---

## Code Style

- **Vanilla JS** — no frameworks, no TypeScript, no build step.
- **No modules** — scripts are loaded via `<script>` tags in order: `theme.js` first (right after `<body>`, so the theme applies before paint), then `utils.js` at the end of the page, then the page-specific script.
- **Shared logic lives in `utils.js`** (settings and theme helpers live in `theme.js`) — if you find yourself writing the same function in more than one file, it belongs there.
- **Bump the `?v=` number** on the `<script>` and stylesheet links in every HTML page whenever you change JS or CSS. GitHub Pages lets browsers cache files for about 10 minutes, and the version number makes them fetch the new files instead of mixing old and new.
- Indentation: **4 spaces**.
- Prefer `const` / `let` over `var`.
- Keep functions focused and named clearly — no abbreviations in function names.

---

## Ramadan Detection

There's nothing to update each year. `isCurrentlyRamadan()` in `theme.js` reads the Islamic month (Ramadan is month 9) from the browser's built-in Umm al-Qura calendar (`Intl.DateTimeFormat` with `islamic-umalqura`). Local moon sighting can differ by a day; that only shifts when the Ramadan look (`body.is-ramadan`) and Sehri/Iftar times appear. Set `RAMADAN_TEST_MODE = true` in `app.js` to preview Ramadan mode on any date.

---

## Prayer Time Calculation

Times come from the [Aladhan API](https://aladhan.com/prayer-times-api). `prayerCalcQuery()` in `theme.js` turns the user's settings into API parameters:

- **`method`**: left out when set to *Automatic*, so Aladhan picks the local authority (e.g. Karachi for Bangladesh, Muslim World League for the UK). Users who set the app up before this setting existed are kept on ISNA (`2`) until they choose.
- **`school=1`**: Hanafi Asr.
- **`tune`**: per-prayer minute adjustments.

The prayer cache in `app.js` stores the parameters it was built with (`calc`) and is cleared when they change.

---

## Offline Support

`sw.js` caches the app shell (pages, CSS, JS, theme images, icons) on install, and fonts as they load. Pages are network-first; static files are served from cache and refreshed in the background. Prayer times are cached separately in localStorage (±3 days). **Bump `CACHE_VERSION` in `sw.js` when you add or rename a file in `APP_SHELL`.** Athan audio isn't cached.

---

## Languages

`js/i18n.js` holds every translation (English, Bangla, Urdu, Arabic, Indonesian) and loads right after `theme.js`, so `<html lang dir>` is set before the page paints.

- **Static text:** add `data-i18n="key"` (or `data-i18n-aria`, `-placeholder`, `-title`) and the English text as the fallback. `applyI18n()` runs at the top of `utils.js`.
- **In code:** `t('key', { vars })`, `prayerLabel('Fajr')`, plus formatters for times and dates. Use `formatTimeOfDay`, `formatClock`, `formatLongDate`, `formatHijri`, `formatDuration` and `formatNumber`, not `toLocaleString('en-US')`; they handle native digits and the 12/24-hour setting.
- **Adding a string:** add the key to **every** language block. A missing key falls back to English and logs `[i18n] missing key` in the console.
- **Adding a language:** add it to `LANGUAGES` (set `dir: 'rtl'` for right-to-left scripts) and `HIJRI_MONTHS`, add an `<option>` in `settings.html`, and add its alert text to `ALERT_LANGS` in `push-server/src/prayer.js`.
- **Right-to-left:** CSS uses `[dir="rtl"]` overrides near the end of `styles.css`. English-only content, like the Guide's topic pages and About, is marked `lang="en" dir="ltr"`.
- **Review:** the translations should be reviewed by native speakers. The Guide's topic pages stay in English until they've had a religious review.

## Tasbih and Prayer Log

- **Page addresses:** write links with `.html` (`guide.html#wudu`). On nimazi.com, `cleanPageUrls` in `js/theme.js` shows them without it; the store apps and local copies need the real file names.
- **Tasbih** (`tasbih.html`, `js/tasbih.js`): *After Prayer* follows the sequence taught in the Guide (Sahih Muslim): 33/33/33, then the tahlil to complete 100. The count is saved in `localStorage` under `nimazi_tasbih`.
- **Prayer log:** storage and the log screen are in `js/prayerlog.js`, which loads on the Prayer screen and in the Guide. Ticks happen in `app.js`, on the list or with "Mark as prayed" in the prayer pop-up, and both use `prayerTickable()`. A prayer can be ticked once its time has started, or on any earlier day. The log screen is `guide.html#log`. Data stays on the device, in `localStorage` `nimazi_prayer_log` as `{ "YYYY-MM-DD": { Fajr: 1, … } }`, pruned after about 400 days.

---

## Athan and Prayer Alerts

- **Per-prayer bells:** each of the five prayers has a bell (`settings.athanPrayers`, checked with `athanEnabled()` in `theme.js`). Off means no Athan while open and no alert when closed for that prayer.
- **While Nimazi is open:** `checkPrayerTime()` in `app.js` plays the Athan for prayers whose bell is on. Browsers only allow sound after a tap, and pause pages that aren't on screen. *Keep Screen On* in Settings keeps the phone awake (Wake Lock API).
- **While Nimazi is closed:** the optional server in [`push-server/`](push-server/README.md) sends Web Push alerts. `js/push.js` subscribes the device (set `PUSH_SERVER_URL` there after deploying), and `sw.js` shows the notification. Tapping it opens `index.html?athan=<Prayer>`, which plays the Athan, or shows **Play Athan** if the browser needs a tap first.
- **Custom sound:** a web app can't play a custom notification sound, so alerts use the phone's standard sound.

---

## Updating the World Magnetic Model

The Qibla compass corrects phone compass readings (magnetic north) to true north using the World Magnetic Model in `js/geomag.js`. The current model, **WMM2025**, is valid until the end of **2029**. When NOAA releases the next model (around December 2029):

1. Download the new `WMM.COF` from <https://www.ncei.noaa.gov/products/world-magnetic-model>.
2. Replace `WMM_EPOCH` and the `WMM_COEFFICIENTS` rows in `js/geomag.js`. Each row is `[n, m, g, h, g_dot, h_dot]`, copied from the file. The maths doesn't change.
3. Check the result against the test values file NOAA ships with the model.

---

## Adding a New Theme

1. Add a new option to the `<select id="themeSelect">` in `settings.html`.
2. Add a CSS class (e.g. `body.my-theme`) in `styles.css`, following the Light and Kids patterns. Add its Ramadan look (`body.my-theme.is-ramadan`) in `themes.css`.
3. Map the setting value to the CSS class in `THEME_CLASSES` in `theme.js`, and its status bar colour in `themeTopColor()`. Every page picks it up from there.

**About the Simple theme:** its colour rules (`body.simple-mode …`) sit right after each matching `body.light-mode …` rule. They started as copies of the Light rules with the gold palette swapped for green. The **SIMPLE THEME** block at the end of `styles.css` then removes decoration (photos, blur, glows) and enlarges text. When you change a Light rule, check whether the `simple-mode` rule after it needs the same change. The default theme's phone rules exclude other themes with `body:not(.light-mode):not(.kids-mode, .simple-mode)`. Add a new theme's class inside the second `:not(…)` list so the rules keep the same specificity.

---

## Submitting a Pull Request

1. Fork the repo and create a branch: `git checkout -b my-feature`
2. Make your changes.
3. Test by opening `index.html` in a browser — check all four pages and both mobile and desktop layouts.
4. Verify the browser console has no errors.
5. Open a PR with a clear description of what changed and why.

---

## Reporting Issues

Please open a [GitHub Issue](https://github.com/iamshipon1988/nimazi/issues) and include:
- What you expected to happen
- What actually happened
- Your browser and OS
- Steps to reproduce
