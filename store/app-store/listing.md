# App Store listing — Nimazi 1.0

Copy each field into App Store Connect. Character counts are checked against Apple's limits.

## App information

| Field | Value |
|---|---|
| Name (30) | **Nimazi: Prayer Times & Quran** (28) |
| Subtitle (30) | **Athan, Qibla, Quran & Tasbih** (28) |
| Bundle ID | `com.nimazi.ios` (the Android app is `com.nimazi.app`) |
| Primary category | Lifestyle |
| Secondary category | Reference |
| Age rating | 4+ (answer "None" to every content question) |
| Copyright | © 2026 Binary Bros LLC |
| Support URL | https://nimazi.com/about.html |
| Marketing URL | https://nimazi.com |
| Privacy Policy URL | https://nimazi.com/privacy.html — **this page doesn't exist yet; Apple requires it** |

## Promotional text (170)

Can be changed at any time without a new version. (156)

```
Accurate prayer times with the Athan at every prayer, the Quran to read and listen to, and a Qibla compass, in English, Bangla, Urdu, Arabic and Indonesian.
```

## Keywords (100)

Comma-separated, no spaces. Words already in the name or subtitle (prayer, times, Quran, Athan, Qibla, Tasbih) are left out because Apple already indexes those. (97)

```
namaz,salah,salat,azan,adhan,muslim,islam,ramadan,hijri,dua,dhikr,surah,kaaba,masjid,mosque,koran
```

## Description (4000)

(2,479)

```
Nimazi is a prayer companion for every day: accurate prayer times, the Athan at each prayer, the Quran to read and listen to, a Qibla compass and a step-by-step guide to prayer, all in one calm, simple app.

PRAYER TIMES AND THE ATHAN
• Accurate times for Fajr, Dhuhr, Asr, Maghrib and Isha, wherever you are: search for your city or use your location
• A live countdown to the next prayer, with the Hijri date
• The Athan at every prayer, even when Nimazi is closed, in the voice you choose (Makkah, Madinah, Al-Aqsa and more). Tap the alert to hear the full Athan
• A bell on each prayer, so you choose which ones alert you, for example no Athan for Fajr
• Your calculation method (20+ authorities, or the one used where you live), Standard or Hanafi Asr, and minute-by-minute adjustments to match your local mosque
• Tick each prayer once you’ve prayed it and see your week and month in the prayer log

THE QURAN
• All 114 surahs, in clear Uthmani script
• Show the Arabic, an English transliteration and a translation in your language, in any combination, at the text size you like
• Continue reading: the next two ayahs after your place, on the home screen, so a little each day keeps you going. See how far through the Quran you are
• Listen to whole surahs from ten reciters, including Mishary Alafasy, Abdul Basit, Al-Minshawi and Al-Husary, or Alafasy with the English translation
• Download surahs to listen without internet, on the commute or when travelling. Recitations keep playing with the screen off, with controls on the lock screen and headphones

QIBLA, GUIDE AND TASBIH
• A Qibla compass that points you towards the Kaaba, corrected for magnetic north, with the distance to Makkah
• A guide to prayer, step by step: Wudu, Salah, essential recitations with transliteration and meaning, dhikr after prayer, Jumu’ah, Tarawih, Eid, travelling and missed prayers
• A tasbih counter with gentle vibration, including the dhikr after prayer: SubhanAllah, Alhamdulillah and Allahu Akbar 33 times each

MADE FOR THE WHOLE FAMILY
• Five languages: English, বাংলা (Bangla), اردو (Urdu), العربية (Arabic) and Bahasa Indonesia, with right-to-left layout for Urdu and Arabic
• Four themes: green, a golden Ramadan theme that switches on during Ramadan, a colourful Kids theme, and Simple, with larger text that is easier on the eyes
• 12- or 24-hour clock
• No account needed. Your settings, prayer log and reading progress stay on your phone

May Allah accept your prayers.
```

## App Review information

Sign-in required: **No**. Contact: your name, phone and email.

Notes (about 1,100 / 4000):

```
Thank you for reviewing Nimazi.

No account or login is needed. On first launch, type a city (for example "London") and tap Get Started, or tap the location button to use the device's location.

• Location (when in use) is only used to calculate prayer times and the Qibla direction, and to find nearby mosques (rounded to about 1 km, sent to OpenStreetMap's Overpass servers). The coordinates are sent to the Aladhan prayer-times API and, to show a place name, to a geocoding service. Nothing is stored on our servers.
• Notifications: Settings → Prayer Alerts schedules local notifications at each prayer time on the device (no remote push). Each plays a short Athan clip; tapping it opens the app and plays the full Athan.
• Background audio: Quran tab → choose a surah → Listen. Recitations continue with the screen locked and can be controlled from the lock screen. Download saves a surah for offline listening.
• Motion: the Qibla compass uses the device heading (Qibla page → Start compass).

The app contains no ads, no in-app purchases and no third-party analytics.
```

## App Privacy ("nutrition label") — suggested answers

The app has no analytics, no ads, no tracking and no account. It sends some data to outside
services only to provide features, and none of it is stored by Nimazi:

| Service | What it receives | Why |
|---|---|---|
| Aladhan (api.aladhan.com) | Coordinates or the typed place, calculation settings | Prayer times |
| BigDataCloud (api.bigdatacloud.net) | GPS coordinates | Show the place name |
| Photon / Komoot (photon.komoot.io) | Text typed in the location search | Place suggestions |
| Overpass / OpenStreetMap (overpass-api.de, overpass.private.coffee) | Location rounded to about 1 km | Nearby mosques |
| alquran.cloud, QuranicAudio.com | Which surah is opened or played | Quran text and recitations |
| Google Fonts | Standard web font requests | Fonts |

Apple counts data as "collected" when it leaves the device, even to a third-party service,
so the safe answer is:

- **Data collected: Yes** → **Location → Precise Location** and **Coarse Location**
  - Used for: **App Functionality** only
  - Linked to the user: **No**
  - Used for tracking: **No**
- Everything else (contact info, identifiers, usage data, diagnostics, …): **Not collected**

The push server's stored location (rounded to about 1 km) is used only by the website's web
push alerts, not by the iOS app, which schedules notifications on the device.

## What's New

Not shown for version 1.0. For later versions, list the changes in a few short lines.
