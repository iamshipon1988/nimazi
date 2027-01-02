# Nimazi
### Your Muslim Prayer Companion

A lightweight Islamic prayer time web app. Enter any city, postal code, or address and Nimazi will deliver accurate prayer times, play the Athan at each prayer, and guide you through how to pray — with no account and no tracking.

🌐 **Live at [nimazi.com](https://nimazi.com)**
📱 **iPhone and iPad: [Nimazi on the App Store](https://apps.apple.com/app/nimazi-prayer-times-quran/id6841256765)**

![License](https://img.shields.io/badge/license-Proprietary-lightgrey)

---

## Features

- **Accurate Prayer Times** — powered by the [Aladhan API](https://aladhan.com/prayer-times-api) for any city or location worldwide
- **Location Autocomplete** — type a city, postal code, or address with live suggestions; or tap "detect" for GPS
- **Athan** — plays the call to prayer at each prayer time with a choice of voices (Makkah, Madinah, Al-Aqsa, and more). A bell next to each prayer turns it on or off, e.g. no Athan for Fajr. *Keep Screen On* (Settings) keeps the phone awake so it plays reliably while Nimazi is open
- **Prayer Alerts** — optional push notifications for the prayers whose bell is on, even when Nimazi is closed; tap one to hear the Athan (needs the [push server](push-server/README.md))
- **Live Countdown** — real-time countdown to the next prayer with a timezone-aware clock
- **Date Navigation** — browse prayer times up to 30 days forward or back with chevron buttons or left/right swipe
- **Prayer Detail Cards** — tap any prayer to see its Rakats, description, and significance
- **Quran** — all 114 surahs with Arabic (Uthmani script), English transliteration and a translation in the app language (Saheeh International, Muhiuddin Khan, Jalandhry, Tafsir al-Muyassar or Kemenag); turn each on or off and change the text size. *Continue reading* shows the next two ayahs after your place, on the Prayer screen (hide it with ×) and at the top of the Quran tab; tick an ayah to mark everything up to it as read, and see how far through the Quran you are. *Listen* plays whole surahs from a choice of ten reciters (including Alafasy with the English translation) and carries on into the next surah, with lock-screen and headphone controls; leave the Quran tab and the player comes back paused where you stopped. *Download* saves a surah's recitation on the phone to listen without internet (offline, the player moves on to the next downloaded surah); the Quran tab shows what is downloaded and how much space it uses. Each surah's text is saved on the phone the first time it's opened, so it reads offline. Progress stays on the phone. Text from [Tanzil](https://tanzil.net) via [alquran.cloud](https://alquran.cloud); recitations from [QuranicAudio.com](https://quranicaudio.com)
- **Guide** — the prayer guide, Tasbih, Qibla, Zakat, Mirath and your prayer log in one tab. The guide is a menu of topics, each on its own screen: step-by-step Wudu and Salah, essential recitations (Arabic, transliteration, meaning), dhikr after prayer, Jumu'ah, travel and missed prayers, Sujood as-Sahw, Tarawih, and Eid — plus quick links to the Zakat and Mirath calculators
- **Qibla Compass** — points to the Kaaba using your phone's compass, corrected from magnetic to true north with the World Magnetic Model (WMM2025); shows the bearing and distance to Makkah, and works as a north-up dial on devices without a compass. On computers its links are replaced by nearby mosques. In the last ten days of Ramadan, and from 1 Dhul Hijjah until a month after Eid al-Adha, the Prayer screen's link becomes the Zakat calculator on every device
- **Nearby Mosques** — mosques near your saved city or current location, nearest first, with directions in Apple Maps or Google Maps. Data from [OpenStreetMap](https://www.openstreetmap.org/copyright)
- **Special-day greetings** — a full-screen animation for Jumu'ah, the first day of Ramadan, the odd nights of the last ten (Laylatul Qadr) and both Eids, shown once each. Preview with `index.html?greeting=jumuah` (or `ramadan`, `qadr`, `eidFitr`, `eidAdha`)
- **Five Languages** — English, বাংলা, اردو, العربية and Bahasa Indonesia, with right-to-left layout for Urdu and Arabic, native digits, and localised dates and Hijri months (the Guide's topic pages are English for now)
- **12- or 24-hour clock** — follows the phone, or choose in Settings
- **Tasbih Counter** — large tap target with gentle vibration; *After Prayer* mode runs SubhanAllah ×33, Alhamdulillah ×33, Allahu Akbar ×33 and completes 100
- **Prayer Log** — tick each prayer once prayed (on the list or in the prayer's pop-up); see the last 7 days and 4 weeks under Guide → Prayer log. Stored only on the phone
- **Your Calculation Method** — automatic local authority (or choose from 20+ methods), Standard or Hanafi Asr, and ±minute adjustments to match your mosque
- **Works Offline** — the app opens without a connection, with ±3 days of prayer times cached on the device
- **Four Themes** — Green, Light, Kids, and Simple (large text, easy on the eyes); each one gets a Ramadan look automatically during Ramadan
- **PWA / Add to Home Screen** — installable on iOS and Android with proper safe-area support for the iPhone home indicator
- **Onboarding** — friendly first-run modal so new users never have to hunt for the Settings page

---

## Getting Started

No setup required. Clone and open:

```bash
git clone https://github.com/iamshipon1988/nimazi.git
cd nimazi
npx serve .
```

Then open the `localhost` URL it prints. Don't open the HTML files directly (`file://`): some browsers, Safari in particular, keep separate storage for each file, so settings saved on one page won't show up on the others.

On first load, an onboarding modal will ask for your location. Type a city name or tap the GPS icon. Settings can be changed any time via the Settings page.

---

## Themes

| Theme | Look | During Ramadan |
|-------|------|----------------|
| **Green** (default) | Dark green and white | Emerald, gold and cream, with lanterns |
| **Light** | Cream and gold, with a soft skyline | Lanterns |
| **Kids** | A sunny day at the mosque | Lanterns |
| **Simple** | Plain light background, larger text, no photos or effects — easier on the eyes for older readers | Stays plain |

On tablets and desktops, Green, Light and Kids use the **Scene** layout by default: a picture with the sun/moon arc and the next prayer beside a timeline of the day, with the menu along the bottom. On computers it fills the window, and the Quran card is left out. **Grid** (prayer cards and a side bar) can be chosen under Settings → Prayer Screen Layout.

Every theme shows the Ramadan card (Suhoor, Iftar and the countdown) during Ramadan. Ramadan is added by date as `body.is-ramadan`, on top of the chosen theme, and removed after Eid. See `css/themes.css`.

---

## Project Structure

```
nimazi/
├── index.html          # Prayer times (main page)
├── settings.html       # Location, theme, and athan settings
├── guide.html          # Guide tab: prayer log, guide topics (guide.html#wudu, …), tools
├── qibla.html          # Qibla compass
├── mosques.html        # Nearby mosques with directions
├── tasbih.html         # Tasbih counter
├── about.html          # About, credits, and support
├── support.html        # Voluntary one-time and monthly support (website only)
│
├── js/
│   ├── theme.js        # Settings, calculation params, Ramadan detection, theme bootstrap
│   ├── i18n.js         # Translations, right-to-left, locale time/date formatting
│   ├── tasbih.js       # Tasbih counter
│   ├── prayerlog.js    # Prayer log storage + log screen
│   ├── utils.js        # Shared utilities: location detect, autocomplete, notifications
│   ├── app.js          # Core logic: fetch, cache, display, athan, countdown
│   ├── settings.js     # Settings page: save/load preferences
│   ├── qibla.js        # Qibla page: bearing math + device compass
│   ├── geomag.js       # Magnetic declination (World Magnetic Model)
│   ├── push.js         # Prayer alerts (Web Push) — set PUSH_SERVER_URL here
│   └── guide.js        # Guide page: menu ↔ topic routing
│
├── css/
│   └── styles.css      # All styles — design tokens at top, themes at bottom
│
├── athan/              # Athan MP3 audio files
├── assets/             # Images, favicon, branding SVGs
├── push-server/        # Optional Cloudflare Worker that sends prayer alerts
└── CONTRIBUTING.md     # Contributor guide
```

---

## Technical Details

- **Vanilla JS** — no frameworks, no build step, no dependencies to install
- **APIs**: [Aladhan](https://aladhan.com) for prayer times · [Komoot Photon](https://photon.komoot.io) for location autocomplete · [BigDataCloud](https://www.bigdatacloud.com) for reverse geocoding
- **Fonts**: Amiri (Arabic) · Inter (UI) · Material Icons
- **Caching**: service worker for the app shell (offline); prayer times in localStorage, ±3 days, cleared when location or calculation settings change
- **Browser support**: Chrome/Edge 90+ · Firefox 88+ · Safari 14+ · iOS Safari · Chrome Android

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` | Previous day |
| `→` | Next day |
| `Esc` | Close modal |

---

## Troubleshooting

**Prayer times not loading** — check your internet connection, try a different location, or open Settings to re-enter your city.

**Athan not playing** — browsers require a user gesture before playing audio. Tap anywhere on the page first, then wait for the next prayer time. You can also preview the athan in Settings.

**Cache issues** — open DevTools → Application → Local Storage and clear the `athanClockPrayerCache` and `athanClockSettings` keys, then refresh.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for project conventions, how to run locally, how to add a theme, how prayer times are calculated, and how offline support works.

---

## License

Proprietary. Copyright © Binary Bros LLC, all rights reserved. The code may not be copied, modified or distributed without prior written permission. See [LICENSE](LICENSE) for full terms.

---

## Author

**Sazzad Hossain** · [sazzad.me](https://sazzad.me) · [@iamshipon1988](https://github.com/iamshipon1988)

---

Made with care for the Muslim community.
