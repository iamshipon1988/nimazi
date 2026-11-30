# Nimazi asset kit

Clean vector version of the Nimazi logo (crescent, dome and star), plus every icon size needed for web, iOS and Android.
`nimazi-brand-preview.png` shows the main pieces at a glance.

## Colours
| Name | Hex | Use |
|---|---|---|
| Nimazi Blue | #2D5A87 | Crescent and wordmark on light backgrounds |
| Nimazi Gold | #B79445 | Dome and star on light backgrounds |
| Light Gold | #F4D571 | Dome, star and wordmark on dark backgrounds |
| Nimazi Green | #163A26 | Icon background and dark backgrounds |

Wordmark: Amiri Bold, converted to outlines (no font needed).

## Folders

### `svg/`: master vector files
- `nimazi-symbol*.svg`: symbol in full colour, for dark backgrounds, white, and black
- `nimazi-logo*.svg`: symbol and "Nimazi" wordmark (light, dark and white versions)
- `nimazi-app-icon*.svg`: app icon as a rounded square, square, circle and maskable version

### `favicon/`: website
Upload everything in this folder to `/assets/favicon/` on nimazi.com, replacing the old files. Then add this inside `<head>`:

```html
<link rel="icon" type="image/svg+xml" href="/assets/favicon/favicon.svg">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon/favicon-96x96.png">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png">
<link rel="shortcut icon" href="/assets/favicon/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png">
<link rel="manifest" href="/assets/favicon/site.webmanifest">
<meta name="theme-color" content="#163A26">
<meta property="og:image" content="https://nimazi.com/assets/social/og-image-1200x630.png">
```

### `ios/`
- `AppIcon.appiconset/`: drag this into `Assets.xcassets` in Xcode, replacing the existing AppIcon. It includes Light, Dark and Tinted versions (iOS 18 and later) in the single-size format Xcode 14 and later uses.
- `all-sizes/`: every classic iPhone and iPad icon size (20 to 1024 px), for older projects or tools such as Flutter and Expo. These have no transparency and square corners; iOS rounds the corners itself.

### `android/`
- `res/`: copy into `app/src/main/res/`, merging with the existing folders.
  - `mipmap-*/ic_launcher.png` and `ic_launcher_round.png`: standard launcher icons for every screen density
  - `mipmap-*/ic_launcher_foreground.png`: adaptive icon layer (Android 8 and later)
  - `mipmap-*/ic_launcher_monochrome.png`: themed icon layer (Android 13 and later)
  - `mipmap-anydpi-v26/*.xml` and `values/ic_launcher_background.xml`: adaptive icon setup (green background)
- `play-store-icon-512.png`: the 512 x 512 icon for the Google Play listing

### `logo/`: PNG logos
Horizontal logos at 120 px and 480 px tall, plus symbols at 1024 px.

### `social/`
- `og-image-1200x630.png`: the preview image shown when a nimazi.com link is shared
- `profile-picture-1080.png`: for Instagram, X, WhatsApp and other profile pictures
