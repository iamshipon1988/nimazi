# App Store images

Upload these in App Store Connect → your app → the version → **Previews and Screenshots**.
Upload in the numbered order (the first three are what people see in search results).

| Folder | Device size in App Store Connect | Pixels |
|---|---|---|
| `iphone-medium/` | iPhone with Dynamic Island (medium display), the required iPhone size; other iPhones use scaled copies | 1206 × 2622 |
| `ipad-13/` | iPad 13" display (needed because the app runs on iPad) | 2064 × 2752 |

`app-icon-1024.png` is the 1024 × 1024 App Store icon. It is already in the Xcode project
(`ios/App/App/Assets.xcassets/AppIcon.appiconset`), so Xcode uploads it with the build.

All files are RGB with no transparency, as Apple requires.

## Captions

1. Prayer times, wherever you are — Accurate times for your city, with a live countdown to the next prayer
2. The Athan at every prayer — Alerts with your chosen Athan voice, even when Nimazi is closed
3. Read the Quran your way — Arabic, transliteration and translation in five languages
4. Listen anywhere, even offline — Ten reciters. Download surahs for the commute
5. Pick up where you left off — Two ayahs at a time, and see how far you’ve come
6. Find the Qibla — A compass that points you towards the Kaaba
7. Learn how to pray — Wudu, Salah, Jumu’ah and more, step by step
8. Count your dhikr — A tasbih for after every prayer, and any time

The screens are the real app (as it runs in the iOS app), captured at a fixed time:
Friday 4 December 2026, 1:05 PM in London.
