# Contributing to Nimazi

Thank you for your interest in contributing! Nimazi is a lightweight, vanilla JavaScript prayer-times app — no build step, no bundler, no dependencies to install.

---

## Project Structure

```
nimazi/
├── index.html        # Main prayer times page
├── settings.html     # Settings page
├── guide.html        # Guide menu + one screen per topic (guide.html#wudu, …)
├── qibla.html        # Qibla compass
├── about.html        # About page
│
├── js/
│   ├── app.js        # Core prayer-times logic (fetch, cache, display, athan)
│   ├── settings.js   # Settings page logic (save/load preferences)
│   ├── guide.js      # Guide page: menu ↔ topic routing (by URL hash)
│   ├── qibla.js      # Qibla compass (bearing math + device orientation)
│   ├── geomag.js     # Magnetic declination from the World Magnetic Model
│   ├── theme.js      # Settings storage, Ramadan dates, theme bootstrap (loaded first on every page)
│   └── utils.js      # Shared utilities (location detection, autocomplete, notifications)
│
├── css/
│   └── styles.css    # All styles — themes at the bottom, design tokens at the top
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

## Updating Ramadan Dates

Ramadan dates are stored in one place: **`theme.js`** at the top of the file in the `RAMADAN_DATES` object.

```js
const RAMADAN_DATES = {
    2025: { start: new Date(2025, 2,  1), end: new Date(2025, 2, 30) },
    2026: { start: new Date(2026, 1, 17), end: new Date(2026, 2, 18) },
    2027: { start: new Date(2027, 1,  6), end: new Date(2027, 2,  7) },
    // Add next year before the current year ends
};
```

Months are **0-indexed** (January = 0, February = 1, …).
A new entry should be added before the current year ends so the app is ready when Ramadan begins.

---

## Updating the World Magnetic Model

The Qibla compass corrects phone compass readings (magnetic north) to true north using the World Magnetic Model in `js/geomag.js`. The current model, **WMM2025**, is valid until the end of **2029**. When NOAA releases the next model (around December 2029):

1. Download the new `WMM.COF` from <https://www.ncei.noaa.gov/products/world-magnetic-model>.
2. Replace `WMM_EPOCH` and the `WMM_COEFFICIENTS` rows in `js/geomag.js`. Each row is `[n, m, g, h, g_dot, h_dot]`, copied from the file. The maths doesn't change.
3. Check the result against the test values file NOAA ships with the model.

---

## Adding a New Theme

1. Add a new option to the `<select id="themeSelect">` in `settings.html`.
2. Add a CSS class (e.g. `body.my-theme`) in `styles.css`, following the Ramadan and Kids patterns.
3. Map the setting value to the CSS class in `resolveThemeClass()` in `theme.js`. Every page picks it up from there.

**About the Simple theme:** its colour rules (`body.simple-mode …`) sit right after each matching `body.ramadan-mode …` rule. They started as copies of the Ramadan rules with the gold palette swapped for green. The **SIMPLE THEME** block at the end of `styles.css` then removes decoration (photos, blur, glows) and enlarges text. When you change a Ramadan rule, check whether the `simple-mode` rule after it needs the same change. The default theme's phone rules exclude other themes with `body:not(.ramadan-mode):not(.kids-mode, .simple-mode)`. Add a new theme's class inside the second `:not(…)` list so the rules keep the same specificity.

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
