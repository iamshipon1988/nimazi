// ============================================================
//  i18n.js — Languages (English, Bangla, Urdu, Arabic, Indonesian),
//  right-to-left layout, and locale-aware time/date/number formatting.
//
//  Load right after theme.js at the top of <body>, so the page's
//  language and direction are set before it paints.
//  Static text:  <span data-i18n="nav.prayer">Prayer</span>
//  Attributes:   data-i18n-aria / data-i18n-placeholder / data-i18n-title
//  In code:      t('home.nextPrayer'), t('toast.alertOn', { prayer })
//  Missing keys fall back to English.
// ============================================================

const LANGUAGES = {
    en: { name: 'English',          locale: 'en-US', dir: 'ltr' },
    bn: { name: 'বাংলা',             locale: 'bn-BD', dir: 'ltr', font: 'Noto+Sans+Bengali:wght@400;600;700', family: 'Noto Sans Bengali' },
    ur: { name: 'اردو',              locale: 'ur-PK', dir: 'rtl', font: 'Noto+Naskh+Arabic:wght@400;600;700', family: 'Noto Naskh Arabic' },
    ar: { name: 'العربية',           locale: 'ar',    dir: 'rtl', font: 'Noto+Sans+Arabic:wght@400;600;700',  family: 'Noto Sans Arabic' },
    id: { name: 'Bahasa Indonesia', locale: 'id-ID', dir: 'ltr' },
};

const I18N = {
// ------------------------------------------------------------ English
en: {
    'nav.prayer': 'Prayer', 'nav.guide': "Guide", 'nav.qibla': 'Qibla', 'nav.settings': 'Settings', 'nav.tools': 'Tools', 'nav.about': 'About',
    'nav.prayerTimes': 'Prayer Times', 'nav.qiblaCompass': 'Qibla Compass', 'nav.moreTools': 'More Tools',
    'title.home': 'Nimazi - Prayer Companion', 'title.settings': 'Settings - Nimazi', 'title.guide': "Guide - Nimazi", 'title.qibla': 'Qibla - Nimazi', 'title.tools': 'Islamic Tools - Nimazi', 'title.about': 'About - Nimazi',

    'prayer.Fajr': 'Fajr', 'prayer.Dhuhr': 'Dhuhr', 'prayer.Asr': 'Asr', 'prayer.Maghrib': 'Maghrib', 'prayer.Isha': 'Isha',
    'ramadan.reminders': 'Ramadan reminders',
    'ramadan.suhoorBefore': 'Suhoor wake-up before Fajr',
    'ramadan.iftarBefore': 'Iftar reminder before Maghrib',
    'ramadan.suhoorAlert': 'Time for Suhoor',
    'ramadan.iftarAlert': 'Get ready for Iftar',
    'ramadan.reminderHelp': 'These notifications follow your daily prayer times during Ramadan. Silent mode or Focus may mute them. Open Nimazi online at least once a week to keep them scheduled.',
    'ramadan.reminderError': 'Couldn’t schedule reminders. Check your connection and try again.',
    'ramadan.day': 'Ramadan · Day {n}',
    'ramadan.phase.suhoor': 'Suhoor ends in',
    'ramadan.phase.iftar': 'Iftar in',
    'ramadan.phase.now': 'Time for Iftar',
    'ramadan.phase.schedule': 'Fast duration',
    'ramadan.phase.sunset': 'Fast ended',
    'ramadan.tarawih': 'Tarawih guide',
    'prayer.Imsak': 'Imsak', 'prayer.Sunrise': 'Sunrise', 'prayer.Sunset': 'Sunset',
    'prayer.desc.Fajr': 'The pre-dawn prayer. Wake up before sunrise to pray and start your day with blessings.',
    'prayer.desc.Dhuhr': 'The noon prayer. A midday break to reconnect with Allah and recharge spiritually.',
    'prayer.desc.Asr': 'The afternoon prayer. Performed in the late afternoon before the sun begins to set.',
    'prayer.desc.Maghrib': 'The sunset prayer. Pray just after the sun sets and break your fast during Ramadan.',
    'prayer.desc.Isha': 'The night prayer. Complete your day with worship and reflection before sleep.',
    'rakat.requiredCount': '{n} Rakats (Required)', 'rakat.Sunnah': 'Sunnah', 'rakat.Fard': 'Fard', 'rakat.Witr': 'Witr',
    'rakat.optional': 'Optional', 'rakat.required': 'Required', 'rakat.count': '{n} Rakats',

    'common.loading': 'Loading...', 'common.calculating': 'Calculating...', 'common.dismiss': 'Dismiss', 'common.cancel': 'Cancel', 'common.save': 'Save', 'common.saving': 'Saving…',
    'common.retry': 'Retry', 'common.turningOn': 'Turning on…', 'common.turningOff': 'Turning off…', 'common.by': 'by',

    'home.prevDay': 'Previous day', 'home.nextDay': 'Next day',
    'home.nextPrayer': 'Next Prayer', 'home.prayerTime': 'Prayer Time', 'home.timeRemaining': 'Time Remaining',
    'home.remaining': '{time} remaining', 'home.today': 'Today', 'home.tomorrow': 'Tomorrow', 'home.yesterday': 'Yesterday',
    'home.backToToday': 'Back to Today', 'home.loadingTimes': 'Loading prayer times',
    'home.allComplete': 'All prayers complete today', 'home.accepted': 'May your prayers be accepted',
    'home.moonPhase': 'Moon Phase', 'home.hijriUnavailable': 'Hijri date unavailable',
    'moon.new': 'New Moon', 'moon.waxingCrescent': 'Waxing Crescent', 'moon.firstQuarter': 'First Quarter', 'moon.full': 'Full Moon', 'moon.lastQuarter': 'Last Quarter', 'moon.waningCrescent': 'Waning Crescent',
    'error.timeout': 'Connection timeout — network may be slow', 'error.failed': 'Failed to load prayer times',
    'error.checkConnection': 'Please check your internet connection and try again.', 'error.failedShort': 'Failed to load prayer times. Please check your connection.',
    'ramadan.iftar': 'Iftar',

    'athan.name': 'Athan', 'athan.prayerTime': '{prayer} Prayer Time', 'athan.stop': 'Stop Athan', 'athan.play': 'Play Athan',
    'athan.notifBody': '{time} • Time for {prayer}', 'athan.prayerDetails': 'Prayer Details', 'athan.close': 'Close',
    'athan.previewPlay': '🔊 Play', 'athan.previewStop': '⏹ Stop', 'athan.previewError': 'Unable to play the Athan. Please check your audio settings.',

    'bell.label': '{prayer} Athan and alert: {state}', 'bell.on': 'on', 'bell.off': 'off',
    'toast.alertOn': '{prayer}: Athan and alert on', 'toast.alertOff': '{prayer}: no Athan or alert',
    'toast.athanOnOpen': '{prayer}: Athan on while Nimazi is open', 'toast.athanOff': '{prayer}: Athan off',
    'toast.syncFailed': 'Couldn’t update alerts. Check your connection and try again.',
    'toast.alertsOn': 'Prayer alerts on.{next} Tap a bell to turn a prayer off.', 'toast.next': ' Next: {prayer} at {time}.',
    'toast.enableFailed': 'Couldn’t turn on prayer alerts.',
    'hint.text': 'Get the Athan alerts even when Nimazi is closed.', 'hint.turnOn': 'Turn on',

    'onboarding.title': 'Welcome to Nimazi', 'onboarding.subtitle': 'Your personal prayer companion. Enter your location to get accurate prayer times.',
    'onboarding.placeholder': 'City, postal code, or address', 'onboarding.detect': 'Detect my location', 'onboarding.start': 'Get Started',
    'nudge.text': 'Add Nimazi to your home screen for the best experience.', 'nudge.how': 'How?',
    'nudge.appStore': 'Nimazi is now on the App Store.', 'nudge.get': 'Get it',

    'settings.title': 'Settings', 'settings.location': 'Location', 'settings.yourCity': 'Your City',
    'settings.prayerTimes': 'Prayer Times', 'settings.method': 'Calculation Method', 'settings.methodAuto': 'Automatic (by location)',
    'settings.methodHelpAuto': 'Picks the authority used in your region.', 'settings.methodHelpUsing': 'Currently using: {method}.',
    'settings.methodHelpChoose': 'Choose one if your local mosque uses a different method.', 'settings.methodHelpFixed': 'Times will follow this method wherever you are.',
    'settings.asr': 'Asr Time', 'settings.asrStandard': 'Standard', 'settings.asrHanafi': 'Hanafi (later Asr)',
    'settings.asrHelp': 'Standard follows the Shafi\'i, Maliki and Hanbali schools. Hanafi is common in South Asia, Turkey and Central Asia.',
    'settings.adjust': 'Adjust Times', 'settings.adjustHelp': 'Move a prayer a few minutes earlier or later to match your local mosque.',
    'settings.minutes': '{n} min', 'settings.earlier': '{prayer} one minute earlier', 'settings.later': '{prayer} one minute later',
    'settings.app': 'App', 'settings.language': 'Language', 'settings.languageAuto': 'Automatic (phone language)',
    'settings.clock': 'Time Format', 'settings.clockAuto': 'Automatic (phone setting)', 'settings.clock12': '12-hour (5:30 PM)', 'settings.clock24': '24-hour (17:30)',
    'settings.appIcon': 'Home screen icon',
    'settings.standardIcon': 'Always use the original icon',
    'settings.seasonalIcon': 'Use the Ramadan icon only during Ramadan',
    'settings.iconError': 'Could not change the icon. Please try again.',
    'settings.theme': 'Theme', 'settings.themeAuto': 'Auto (Ramadan theme during Ramadan)', 'settings.themeDefault': 'Default (Green)', 'settings.themeRamadan': 'Ramadan (Golden)',
    'settings.themeSimple': 'Simple (Large text, easy on the eyes)', 'settings.themeKids': 'Kids (Colorful & Fun)',
    'settings.athanVoice': 'Athan Voice', 'settings.voiceDefault': 'Default', 'settings.athanLength': 'Athan Length', 'settings.athanFull': 'Full Athan', 'settings.athanShort': 'Short Athan (15 seconds)',
    'settings.keepScreen': 'Keep Screen On', 'settings.off': 'Off', 'settings.keepScreenOn': 'On while Nimazi is open',
    'settings.keepScreenHelp': 'Stops the screen from sleeping, so the Athan plays at every prayer. Useful for a phone or tablet left on a stand.',
    'settings.alerts': 'Prayer Alerts', 'settings.alertsTurnOn': 'Turn On Prayer Alerts', 'settings.alertsTurnOff': 'Turn Off Prayer Alerts',
    'settings.alertsIntro': 'Get a notification at each prayer time, even when Nimazi is closed. Tap it to hear the Athan.',
    'settings.alertsOnStatus': 'On. You’ll get a notification at each prayer, even when Nimazi is closed. Tap it to hear the Athan.',
    'settings.alertsOnNext': 'On. You’ll get a notification at each prayer, even when Nimazi is closed.{next}',
    'settings.alertsOff': 'Prayer alerts are off for this device.',
    'settings.alertsBellsHelp': 'Choose which prayers with the bell next to each prayer on the Prayer screen.',
    'settings.alertsHomeScreen': 'Add to Home Screen First',
    'settings.alertsHomeScreenHelp': 'On iPhone and iPad, prayer alerts work once Nimazi is on your Home Screen: tap Share, then “Add to Home Screen”, and open Nimazi from there.',
    'settings.alertsBlocked': 'Notifications Blocked', 'settings.alertsBlockedHelp': 'Notifications are blocked for Nimazi. Allow them in your browser or iPhone settings, then come back here.',
    'settings.alertsError': 'Couldn’t change prayer alerts. Please try again.', 'settings.enterCity': 'Enter your city first.',
    'settings.needLocation': 'Please enter a location to see prayer times',
    'settings.notifUnsupported': 'Not Supported', 'settings.notifUnsupportedHelp': 'This browser does not support web notifications.',
    'settings.notifEnabled': 'Notifications Enabled', 'settings.notifEnabledHelp': 'Prayer notifications are enabled for this device.',
    'settings.notifEnable': 'Enable Notifications', 'settings.notifBlockedHelp': 'Notifications are blocked. Re-enable them in your browser or iPhone settings.',
    'settings.notifHomeScreen': 'On iPhone, web notifications require adding Nimazi to the home screen first.',
    'settings.notifIntro': 'Enable notifications so Nimazi can show a prayer alert when the app is active.',
    'settings.notifNowOn': 'Prayer notifications are now enabled on this device.', 'settings.notifWasBlocked': 'Notifications were blocked. You can change this later in browser or iPhone settings.',

    'qibla.title': 'Qibla', 'qibla.finding': 'Finding your location…', 'qibla.findingSaved': 'Finding your saved location…', 'qibla.start': 'Start compass',
    'qibla.calibrate': 'Compass accuracy is low. Move your phone in a figure-8 to calibrate.',
    'qibla.direction': 'Qibla direction', 'qibla.distance': 'Distance to Makkah', 'qibla.useLocation': 'Use my current location',
    'qibla.noLocation': 'No location yet', 'qibla.tapUseLocation': 'Tap “Use my current location” to find the Qibla.',
    'qibla.gettingLocation': 'Getting your current location…', 'qibla.currentLocation': 'Your current location', 'qibla.savedLocation': 'Saved location',
    'qibla.locationDenied': 'Location permission was denied. You can allow it in your browser settings.',
    'qibla.locationFailed': 'Couldn’t get your location. Try again outside or near a window.',
    'qibla.compassDenied': 'Compass permission was denied. Close and reopen the app to try again.', 'qibla.compassFailed': 'Couldn’t start the compass.',
    'qibla.starting': 'Starting compass…', 'qibla.tapStart': 'Tap “Start compass”, then hold your phone flat.',
    'qibla.noCompass': 'No compass on this device. Face {deg} ({point}) from true north, or {mag} on a hand-held compass.',
    'qibla.facing': 'You’re facing the Qibla', 'qibla.turnRight': 'Turn right {deg}', 'qibla.turnLeft': 'Turn left {deg}',
    'qibla.declNone': 'Magnetic and true north line up here, so no correction is needed.',
    'qibla.declEast': 'Corrected for magnetic north, which is {deg} east of true north here.', 'qibla.declWest': 'Corrected for magnetic north, which is {deg} west of true north here.',
    'qibla.km': 'km', 'qibla.mi': 'mi',
    'qibla.tipsTitle': 'For the best reading',
    'qibla.tip1': 'Hold your phone flat, screen up, with the top pointing away from you. Turn your whole body until the Kaaba sits under the marker at the top.',
    'qibla.tip2': 'Stay away from cars, metal railings, speakers, and magnetic phone cases. They pull the compass off.',
    'qibla.tip3': 'If the direction jumps around, move your phone in a figure-8 a few times to recalibrate.',
    'qibla.tip4': 'Nimazi adjusts for the difference between magnetic and true north where you are. Phone compasses can still be off by a few degrees, and facing the general direction of the Kaaba is enough when you can’t be certain.',
    'compass.0': 'N', 'compass.1': 'NE', 'compass.2': 'E', 'compass.3': 'SE', 'compass.4': 'S', 'compass.5': 'SW', 'compass.6': 'W', 'compass.7': 'NW',

    'guide.more': 'More', 'guide.aboutSub': 'About the app and support', 'guide.title': "Guide", 'guide.back': "Guide", 'guide.basics': 'Prayer Basics', 'guide.special': 'Special Prayers', 'guide.situations': 'Situations', 'guide.tools': 'Tools',
    'guide.qiblaSub': 'Find the direction of the Kaaba', 'guide.zakatSub': 'Calculate what you owe', 'guide.mirathSub': 'Split an inheritance by Islamic law',
    'guide.englishNote': '',

    'tools.title': 'Islamic Tools', 'tools.intro': 'Purpose-built calculators for worship and Islamic life',
    'tools.zakat': 'Zakat', 'tools.mirath': 'Mirath', 'tools.open': 'Open Calculator', 'tools.soon': 'More tools coming soon, insha\'Allah.',
    'tools.zakatDesc': 'Calculate your annual Zakat obligation across savings, gold, silver, investments, and business assets — with clear guidance on each category.',
    'tools.mirathDesc': 'Calculate Islamic inheritance shares for any estate according to the principles of Fara\'id — specifying heirs and getting a clear breakdown.',

    'title.tasbih': "Tasbih - Nimazi", 'tasbih.title': "Tasbih", 'tasbih.guideSub': "Count your dhikr", 'tasbih.after': "After Prayer", 'tasbih.noLimit': "No limit", 'tasbih.of': "of {n}", 'tasbih.step': "Step {i} of {n}", 'tasbih.undo': "Undo", 'tasbih.reset': "Reset", 'tasbih.today': "Today: {n}", 'tasbih.tap': "Tap the circle to count", 'tasbih.setDone': "{name} done", 'tasbih.complete': "All done. May Allah accept it.", 'tasbih.again': "Start again", 'tasbih.target': "Target", 'tasbih.countLabel': "Count: {n}", 'tasbih.open': "Open the Tasbih counter", 'tasbih.name.subhanallah': "SubhanAllah", 'tasbih.name.alhamdulillah': "Alhamdulillah", 'tasbih.name.allahuakbar': "Allahu Akbar", 'tasbih.name.tahlil': "La ilaha illallah", 'tasbih.name.istighfar': "Astaghfirullah", 'tasbih.name.salawat': "Salawat", 'tasbih.name.tahlilFull': "La ilaha illallahu wahdahu…", 'tasbih.m.subhanallah': "Glory be to Allah", 'tasbih.m.alhamdulillah': "All praise is for Allah", 'tasbih.m.allahuakbar': "Allah is the Greatest", 'tasbih.m.tahlil': "There is no god but Allah", 'tasbih.m.istighfar': "I seek Allah’s forgiveness", 'tasbih.m.salawat': "O Allah, send Your blessings upon Muhammad", 'tasbih.m.tahlilFull': "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.",
    'nav.quran': "Quran", 'title.quran': "Quran - Nimazi", 'quran.title': "Quran", 'quran.continue': "Continue reading", 'quran.start': "Start reading", 'quran.startAgain': "Start again", 'quran.markRead': "Mark as read", 'quran.openSurah': "Open surah", 'quran.ayahOne': "Ayah {a}", 'quran.ayahRange': "Ayahs {a}–{b}", 'quran.progress': "{pct} of the Quran read", 'quran.juz': "Juz {n}", 'quran.khatms': "Completed {n}×", 'quran.khatmDone': "You completed the Quran. May Allah accept it.", 'quran.placeSaved': "Read up to {surah}, ayah {ayah}", 'quran.placeCleared': "Reading place cleared", 'quran.undo': "Undo", 'quran.offline': "Connect to the internet to load these ayahs.", 'quran.search': "Search surah", 'quran.noResults': "No surah found", 'quran.ayahs': "{n} ayahs", 'quran.meccan': "Meccan", 'quran.medinan': "Medinan", 'quran.read': "Read", 'quran.reading': "Reading", 'quran.surahN': "Surah {n}", 'quran.allSurahs': "All surahs", 'quran.show': "Show", 'quran.arabic': "Arabic", 'quran.translit': "Transliteration", 'quran.translation': "Translation", 'quran.textSize': "Text size", 'quran.smaller': "Smaller text", 'quran.bigger': "Larger text", 'quran.continueHere': "Continue here", 'quran.loadFailed': "Couldn’t load this surah. Check your connection and try again.", 'quran.unmark': "Unmark ayah {ayah}", 'quran.markUpTo': "Mark as read up to ayah {ayah}", 'quran.surahDone': "{surah} read", 'quran.markSurah': "Mark {surah} as read", 'quran.surahs': "Surahs", 'quran.translationBy': "Translation: {name}", 'quran.source': "Quran text: Tanzil, via alquran.cloud", 'quran.hideHome': "Hide from the Prayer screen", 'quran.homeHidden': "Hidden from the Prayer screen. You can show it again in the Quran tab.", 'quran.showHome': "Show on the Prayer screen", 'quran.homeShown': "Showing on the Prayer screen", 'quran.listen': "Listen", 'quran.resume': "Resume", 'quran.play': "Play", 'quran.pause': "Pause", 'quran.reciter': "Reciter", 'quran.audioFailed': "Couldn’t play the recitation. Check your connection and try again.", 'quran.back10': "Back 10 seconds", 'quran.nextSurah': "Next surah", 'quran.closePlayer': "Stop and close", 'quran.position': "Position", 'quran.player': "Quran player", 'quran.download': "Download", 'quran.downloadSize': "Download · {size}", 'quran.downloading': "Downloading {pct}", 'quran.waiting': "Waiting…", 'quran.downloaded': "Downloaded", 'quran.cancelDownload': "Cancel download", 'quran.removeDownload': "Remove download", 'quran.removeConfirm': "Remove the downloaded recitation of {surah} ({size})?", 'quran.downloadStarted': "Downloading {surah} ({size}). Keep the Quran tab open until it finishes.", 'quran.downloadDone': "{surah} downloaded. It plays without internet.", 'quran.downloadFailed': "Download stopped. Check your connection and try again.", 'quran.noSpace': "Not enough storage on this phone.", 'quran.downloadsSummary': "Surahs downloaded for offline: {n} · {size}", 'quran.removeAll': "Remove all", 'quran.removeAllConfirm': "Remove all downloaded recitations ({size})?", 'quran.removed': "Download removed", 'quran.notDownloaded': "This surah isn’t downloaded. Connect to the internet to play it.", 'alerts.body': "It’s time for {prayer}. Tap to hear the Athan.", 'settings.alertsBlockedApp': "Notifications are turned off for Nimazi. Turn them on in your phone’s Settings, then come back here.", 'settings.alertsExactHelp': "To get the Athan right on time, allow “Alarms & reminders” for Nimazi in your phone’s Settings.", 'title.privacy': "Privacy Policy - Nimazi", 'privacy.title': "Privacy Policy", 'alerts.timeFor': "It’s time for {prayer}.",
    'log.title': "Prayer log", 'log.today': "Today: {n} of {total}", 'log.week': "Last 7 days: {n} of {total}", 'log.private': "Saved only on this phone.", 'log.mark': "Mark {prayer} as prayed", 'log.marked': "{prayer}: prayed", 'log.toastOn': "{prayer} marked as prayed", 'log.toastOff': "{prayer} unmarked", 'log.dayLabel': "{day}: {n} of 5",
    'guide.yours': "Your Prayers", 'log.screenSub': "Track the prayers you’ve prayed", 'log.month': "Last 4 weeks", 'log.month30': "Last 28 days: {n} of {total}", 'log.howTo': "Tick a prayer on the Prayer screen once you’ve prayed it, or open the prayer and tap “Mark as prayed”.", 'log.markButton': "Mark as prayed", 'log.prayedButton': "Prayed · tap to undo", 'log.less': "Fewer", 'log.more': "All five",
    'about.title': 'About', 'about.englishNote': '',

    'duration.hms': '{h}h {m}m {s}s', 'duration.hm': '{h}h {m}m',
    'hijri.era': 'AH',
    'location.unsupported': 'Geolocation is not supported by your browser',
    'location.failed': 'Unable to detect location. ', 'location.denied': 'Please enable location permissions.', 'location.unavailable': 'Location unavailable.', 'location.timeout': 'Request timeout.', 'location.tryAgain': 'Please try again.',
    'push.unavailable': 'Prayer alerts aren’t available in this browser.', 'push.blocked': 'Notifications are blocked. You can allow them in your browser or iPhone settings.', 'push.notAllowed': 'Notifications weren’t allowed.',
},

// ------------------------------------------------------------ বাংলা (Bangla)
bn: {
    'nav.prayer': 'নামাজ', 'nav.guide': "গাইড", 'nav.qibla': 'কিবলা', 'nav.settings': 'সেটিংস', 'nav.tools': 'টুলস', 'nav.about': 'পরিচিতি',
    'nav.prayerTimes': 'নামাজের সময়', 'nav.qiblaCompass': 'কিবলা কম্পাস', 'nav.moreTools': 'আরও টুলস',
    'title.home': 'নিমাজি - নামাজের সঙ্গী', 'title.settings': 'সেটিংস - নিমাজি', 'title.guide': "গাইড - নিমাজি", 'title.qibla': 'কিবলা - নিমাজি', 'title.tools': 'ইসলামিক টুলস - নিমাজি', 'title.about': 'পরিচিতি - নিমাজি',

    'prayer.Fajr': 'ফজর', 'prayer.Dhuhr': 'যোহর', 'prayer.Asr': 'আসর', 'prayer.Maghrib': 'মাগরিব', 'prayer.Isha': 'এশা',
    'ramadan.reminders': 'রমজানের রিমাইন্ডার',
    'ramadan.suhoorBefore': 'ফজরের আগে সেহরির জন্য জাগান',
    'ramadan.iftarBefore': 'মাগরিবের আগে ইফতারের রিমাইন্ডার',
    'ramadan.suhoorAlert': 'সেহরির সময় হয়েছে',
    'ramadan.iftarAlert': 'ইফতারের প্রস্তুতি নিন',
    'ramadan.reminderHelp': 'রমজানে প্রতিদিনের নামাজের সময় অনুযায়ী নোটিফিকেশন আসবে। সাইলেন্ট বা ফোকাস মোডে শব্দ নাও হতে পারে। প্রতি সপ্তাহে অন্তত একবার ইন্টারনেট চালু রেখে নিমাজি খুলুন।',
    'ramadan.reminderError': 'রিমাইন্ডার সেট করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
    'ramadan.day': 'রমজান · দিন {n}',
    'ramadan.phase.suhoor': 'সেহরির বাকি',
    'ramadan.phase.iftar': 'ইফতারের বাকি',
    'ramadan.phase.now': 'ইফতারের সময় হয়েছে',
    'ramadan.phase.schedule': 'রোজার সময়কাল',
    'ramadan.phase.sunset': 'রোজা শেষ',
    'ramadan.tarawih': 'তারাবির নিয়ম',
    'prayer.Imsak': 'ইমসাক', 'prayer.Sunrise': 'সূর্যোদয়', 'prayer.Sunset': 'সূর্যাস্ত',
    'prayer.desc.Fajr': 'ভোরের নামাজ। সূর্যোদয়ের আগে উঠে নামাজ পড়ুন এবং বরকতের সাথে দিন শুরু করুন।',
    'prayer.desc.Dhuhr': 'দুপুরের নামাজ। দিনের মাঝে আল্লাহর সাথে সম্পর্ক নতুন করে জাগিয়ে তোলার বিরতি।',
    'prayer.desc.Asr': 'বিকেলের নামাজ। সূর্য ডোবা শুরু হওয়ার আগে, বিকেলের শেষ ভাগে আদায় করা হয়।',
    'prayer.desc.Maghrib': 'সূর্যাস্তের নামাজ। সূর্য ডোবার ঠিক পরে পড়ুন; রমজানে এ সময় ইফতার করা হয়।',
    'prayer.desc.Isha': 'রাতের নামাজ। ঘুমানোর আগে ইবাদত ও চিন্তার মাধ্যমে দিন শেষ করুন।',
    'rakat.requiredCount': '{n} রাকাত (ফরজ)', 'rakat.Sunnah': 'সুন্নত', 'rakat.Fard': 'ফরজ', 'rakat.Witr': 'বিতর',
    'rakat.optional': 'ঐচ্ছিক', 'rakat.required': 'আবশ্যক', 'rakat.count': '{n} রাকাত',

    'common.loading': 'লোড হচ্ছে...', 'common.calculating': 'হিসাব করা হচ্ছে...', 'common.dismiss': 'বন্ধ করুন', 'common.cancel': 'বাতিল', 'common.save': 'সংরক্ষণ', 'common.saving': 'সংরক্ষণ হচ্ছে…',
    'common.retry': 'আবার চেষ্টা করুন', 'common.turningOn': 'চালু হচ্ছে…', 'common.turningOff': 'বন্ধ হচ্ছে…', 'common.by': '—',

    'home.prevDay': 'আগের দিন', 'home.nextDay': 'পরের দিন',
    'home.nextPrayer': 'পরবর্তী নামাজ', 'home.prayerTime': 'নামাজের সময়', 'home.timeRemaining': 'বাকি সময়',
    'home.remaining': '{time} বাকি', 'home.today': 'আজ', 'home.tomorrow': 'আগামীকাল', 'home.yesterday': 'গতকাল',
    'home.backToToday': 'আজকে ফিরুন', 'home.loadingTimes': 'নামাজের সময় লোড হচ্ছে',
    'home.allComplete': 'আজকের সব নামাজ শেষ', 'home.accepted': 'আল্লাহ আপনার নামাজ কবুল করুন',
    'home.moonPhase': 'চাঁদের অবস্থা', 'home.hijriUnavailable': 'হিজরি তারিখ পাওয়া যায়নি',
    'moon.new': 'অমাবস্যা', 'moon.waxingCrescent': 'বর্ধমান চাঁদ', 'moon.firstQuarter': 'প্রথম চতুর্থাংশ', 'moon.full': 'পূর্ণিমা', 'moon.lastQuarter': 'শেষ চতুর্থাংশ', 'moon.waningCrescent': 'ক্ষীয়মাণ চাঁদ',
    'error.timeout': 'সংযোগে বেশি সময় লাগছে — নেটওয়ার্ক ধীর হতে পারে', 'error.failed': 'নামাজের সময় লোড করা যায়নি',
    'error.checkConnection': 'ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।', 'error.failedShort': 'নামাজের সময় লোড করা যায়নি। সংযোগ দেখুন।',
    'ramadan.iftar': 'ইফতার',

    'athan.name': 'আজান', 'athan.prayerTime': '{prayer}-এর ওয়াক্ত', 'athan.stop': 'আজান বন্ধ করুন', 'athan.play': 'আজান চালান',
    'athan.notifBody': '{time} • {prayer}-এর সময় হয়েছে', 'athan.prayerDetails': 'নামাজের বিবরণ', 'athan.close': 'বন্ধ',
    'athan.previewPlay': '🔊 শুনুন', 'athan.previewStop': '⏹ থামান', 'athan.previewError': 'আজান চালানো যায়নি। আপনার অডিও সেটিংস দেখুন।',

    'bell.label': '{prayer} আজান ও অ্যালার্ট: {state}', 'bell.on': 'চালু', 'bell.off': 'বন্ধ',
    'toast.alertOn': '{prayer}: আজান ও অ্যালার্ট চালু', 'toast.alertOff': '{prayer}: আজান ও অ্যালার্ট বন্ধ',
    'toast.athanOnOpen': '{prayer}: নিমাজি খোলা থাকলে আজান বাজবে', 'toast.athanOff': '{prayer}: আজান বন্ধ',
    'toast.syncFailed': 'অ্যালার্ট আপডেট করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।',
    'toast.alertsOn': 'নামাজের অ্যালার্ট চালু।{next} কোনো নামাজ বন্ধ করতে ঘণ্টায় চাপুন।', 'toast.next': ' পরবর্তী: {prayer}, {time}।',
    'toast.enableFailed': 'নামাজের অ্যালার্ট চালু করা যায়নি।',
    'hint.text': 'নিমাজি বন্ধ থাকলেও আজানের অ্যালার্ট পান।', 'hint.turnOn': 'চালু করুন',

    'onboarding.title': 'নিমাজিতে স্বাগতম', 'onboarding.subtitle': 'আপনার ব্যক্তিগত নামাজের সঙ্গী। সঠিক নামাজের সময় পেতে আপনার অবস্থান লিখুন।',
    'onboarding.placeholder': 'শহর, পোস্ট কোড বা ঠিকানা', 'onboarding.detect': 'আমার অবস্থান খুঁজুন', 'onboarding.start': 'শুরু করুন',
    'nudge.text': 'সবচেয়ে ভালো অভিজ্ঞতার জন্য নিমাজি হোম স্ক্রিনে যোগ করুন।', 'nudge.how': 'কীভাবে?',
    'nudge.appStore': 'নিমাজি এখন অ্যাপ স্টোরে।', 'nudge.get': 'ডাউনলোড',

    'settings.title': 'সেটিংস', 'settings.location': 'অবস্থান', 'settings.yourCity': 'আপনার শহর',
    'settings.prayerTimes': 'নামাজের সময়', 'settings.method': 'হিসাবের পদ্ধতি', 'settings.methodAuto': 'স্বয়ংক্রিয় (অবস্থান অনুযায়ী)',
    'settings.methodHelpAuto': 'আপনার অঞ্চলে প্রচলিত পদ্ধতি বেছে নেয়।', 'settings.methodHelpUsing': 'বর্তমানে ব্যবহৃত: {method}।',
    'settings.methodHelpChoose': 'আপনার মসজিদ অন্য পদ্ধতি অনুসরণ করলে সেটি বেছে নিন।', 'settings.methodHelpFixed': 'যেখানেই থাকুন, এই পদ্ধতিতে সময় দেখানো হবে।',
    'settings.asr': 'আসরের সময়', 'settings.asrStandard': 'সাধারণ', 'settings.asrHanafi': 'হানাফি (আসর পরে)',
    'settings.asrHelp': 'সাধারণ পদ্ধতি শাফেয়ি, মালেকি ও হাম্বলি মাযহাব অনুসরণ করে। দক্ষিণ এশিয়া, তুরস্ক ও মধ্য এশিয়ায় হানাফি প্রচলিত।',
    'settings.adjust': 'সময় সমন্বয়', 'settings.adjustHelp': 'আপনার মসজিদের সাথে মেলাতে নামাজের সময় কয়েক মিনিট আগে বা পরে সরান।',
    'settings.minutes': '{n} মিনিট', 'settings.earlier': '{prayer} এক মিনিট আগে', 'settings.later': '{prayer} এক মিনিট পরে',
    'settings.app': 'অ্যাপ', 'settings.language': 'ভাষা', 'settings.languageAuto': 'স্বয়ংক্রিয় (ফোনের ভাষা)',
    'settings.clock': 'সময়ের ফরম্যাট', 'settings.clockAuto': 'স্বয়ংক্রিয় (ফোনের সেটিং)', 'settings.clock12': '১২ ঘণ্টা (৫:৩০ PM)', 'settings.clock24': '২৪ ঘণ্টা (১৭:৩০)',
    'settings.appIcon': 'হোম স্ক্রিনের আইকন',
    'settings.standardIcon': 'সব সময় মূল আইকন রাখুন',
    'settings.seasonalIcon': 'শুধু রমজানে রমজানের আইকন ব্যবহার করুন',
    'settings.iconError': 'আইকন পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।',
    'settings.theme': 'থিম', 'settings.themeAuto': 'স্বয়ংক্রিয় (রমজানে রমজান থিম)', 'settings.themeDefault': 'ডিফল্ট (সবুজ)', 'settings.themeRamadan': 'রমজান (সোনালি)',
    'settings.themeSimple': 'সহজ (বড় লেখা, চোখের জন্য আরামদায়ক)', 'settings.themeKids': 'শিশু (রঙিন ও মজার)',
    'settings.athanVoice': 'আজানের কণ্ঠ', 'settings.voiceDefault': 'ডিফল্ট', 'settings.athanLength': 'আজানের দৈর্ঘ্য', 'settings.athanFull': 'পূর্ণ আজান', 'settings.athanShort': 'সংক্ষিপ্ত আজান (১৫ সেকেন্ড)',
    'settings.keepScreen': 'স্ক্রিন চালু রাখুন', 'settings.off': 'বন্ধ', 'settings.keepScreenOn': 'নিমাজি খোলা থাকলে চালু',
    'settings.keepScreenHelp': 'স্ক্রিন ঘুমিয়ে পড়া বন্ধ রাখে, যাতে প্রতি নামাজে আজান বাজে। স্ট্যান্ডে রাখা ফোন বা ট্যাবলেটের জন্য উপযোগী।',
    'settings.alerts': 'নামাজের অ্যালার্ট', 'settings.alertsTurnOn': 'নামাজের অ্যালার্ট চালু করুন', 'settings.alertsTurnOff': 'নামাজের অ্যালার্ট বন্ধ করুন',
    'settings.alertsIntro': 'নিমাজি বন্ধ থাকলেও প্রতি নামাজের সময় নোটিফিকেশন পান। আজান শুনতে নোটিফিকেশনে চাপুন।',
    'settings.alertsOnStatus': 'চালু। নিমাজি বন্ধ থাকলেও প্রতি নামাজে নোটিফিকেশন পাবেন। আজান শুনতে নোটিফিকেশনে চাপুন।',
    'settings.alertsOnNext': 'চালু। নিমাজি বন্ধ থাকলেও প্রতি নামাজে নোটিফিকেশন পাবেন।{next}',
    'settings.alertsOff': 'এই ডিভাইসে নামাজের অ্যালার্ট বন্ধ।',
    'settings.alertsBellsHelp': 'কোন কোন নামাজে অ্যালার্ট চান, তা নামাজের স্ক্রিনে প্রতিটি নামাজের পাশের ঘণ্টা দিয়ে বেছে নিন।',
    'settings.alertsHomeScreen': 'আগে হোম স্ক্রিনে যোগ করুন',
    'settings.alertsHomeScreenHelp': 'আইফোন ও আইপ্যাডে নিমাজি হোম স্ক্রিনে থাকলে অ্যালার্ট কাজ করে: Share চাপুন, তারপর “Add to Home Screen”, এবং সেখান থেকে নিমাজি খুলুন।',
    'settings.alertsBlocked': 'নোটিফিকেশন বন্ধ', 'settings.alertsBlockedHelp': 'নিমাজির নোটিফিকেশন বন্ধ করা আছে। ব্রাউজার বা আইফোনের সেটিংসে চালু করে আবার এখানে আসুন।',
    'settings.alertsError': 'নামাজের অ্যালার্ট পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।', 'settings.enterCity': 'আগে আপনার শহর লিখুন।',
    'settings.needLocation': 'নামাজের সময় দেখতে একটি অবস্থান লিখুন',
    'settings.notifUnsupported': 'সমর্থিত নয়', 'settings.notifUnsupportedHelp': 'এই ব্রাউজার ওয়েব নোটিফিকেশন সমর্থন করে না।',
    'settings.notifEnabled': 'নোটিফিকেশন চালু', 'settings.notifEnabledHelp': 'এই ডিভাইসে নামাজের নোটিফিকেশন চালু আছে।',
    'settings.notifEnable': 'নোটিফিকেশন চালু করুন', 'settings.notifBlockedHelp': 'নোটিফিকেশন বন্ধ করা আছে। ব্রাউজার বা আইফোনের সেটিংসে আবার চালু করুন।',
    'settings.notifHomeScreen': 'আইফোনে ওয়েব নোটিফিকেশনের জন্য আগে নিমাজি হোম স্ক্রিনে যোগ করতে হবে।',
    'settings.notifIntro': 'নিমাজি খোলা থাকলে নামাজের অ্যালার্ট দেখাতে নোটিফিকেশন চালু করুন।',
    'settings.notifNowOn': 'এই ডিভাইসে নামাজের নোটিফিকেশন চালু হয়েছে।', 'settings.notifWasBlocked': 'নোটিফিকেশন বন্ধ করা হয়েছে। পরে ব্রাউজার বা আইফোনের সেটিংসে পরিবর্তন করতে পারবেন।',

    'qibla.title': 'কিবলা', 'qibla.finding': 'আপনার অবস্থান খোঁজা হচ্ছে…', 'qibla.findingSaved': 'সংরক্ষিত অবস্থান খোঁজা হচ্ছে…', 'qibla.start': 'কম্পাস চালু করুন',
    'qibla.calibrate': 'কম্পাসের নির্ভুলতা কম। ফোনটি ইংরেজি ৮-এর মতো ঘুরিয়ে ক্যালিব্রেট করুন।',
    'qibla.direction': 'কিবলার দিক', 'qibla.distance': 'মক্কার দূরত্ব', 'qibla.useLocation': 'আমার বর্তমান অবস্থান ব্যবহার করুন',
    'qibla.noLocation': 'এখনো কোনো অবস্থান নেই', 'qibla.tapUseLocation': 'কিবলা খুঁজতে “আমার বর্তমান অবস্থান ব্যবহার করুন” চাপুন।',
    'qibla.gettingLocation': 'আপনার বর্তমান অবস্থান নেওয়া হচ্ছে…', 'qibla.currentLocation': 'আপনার বর্তমান অবস্থান', 'qibla.savedLocation': 'সংরক্ষিত অবস্থান',
    'qibla.locationDenied': 'অবস্থানের অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংসে অনুমতি দিতে পারেন।',
    'qibla.locationFailed': 'অবস্থান পাওয়া যায়নি। বাইরে বা জানালার কাছে গিয়ে আবার চেষ্টা করুন।',
    'qibla.compassDenied': 'কম্পাসের অনুমতি দেওয়া হয়নি। অ্যাপটি বন্ধ করে আবার খুলে চেষ্টা করুন।', 'qibla.compassFailed': 'কম্পাস চালু করা যায়নি।',
    'qibla.starting': 'কম্পাস চালু হচ্ছে…', 'qibla.tapStart': '“কম্পাস চালু করুন” চাপুন, তারপর ফোনটি সমতলে ধরুন।',
    'qibla.noCompass': 'এই ডিভাইসে কম্পাস নেই। প্রকৃত উত্তর থেকে {deg} ({point}) দিকে মুখ করুন, অথবা হাতের কম্পাসে {mag}।',
    'qibla.facing': 'আপনি কিবলামুখী আছেন', 'qibla.turnRight': 'ডানে {deg} ঘুরুন', 'qibla.turnLeft': 'বামে {deg} ঘুরুন',
    'qibla.declNone': 'এখানে চৌম্বক ও প্রকৃত উত্তর মিলে যায়, তাই সংশোধনের প্রয়োজন নেই।',
    'qibla.declEast': 'চৌম্বক উত্তরের জন্য সংশোধিত — এখানে তা প্রকৃত উত্তরের {deg} পূর্বে।', 'qibla.declWest': 'চৌম্বক উত্তরের জন্য সংশোধিত — এখানে তা প্রকৃত উত্তরের {deg} পশ্চিমে।',
    'qibla.km': 'কিমি', 'qibla.mi': 'মাইল',
    'qibla.tipsTitle': 'সঠিক দিক পেতে',
    'qibla.tip1': 'ফোনটি সমতলে, স্ক্রিন উপরে রেখে ধরুন, উপরের অংশ সামনের দিকে। কাবা উপরের চিহ্নের নিচে না আসা পর্যন্ত পুরো শরীর ঘোরান।',
    'qibla.tip2': 'গাড়ি, ধাতব রেলিং, স্পিকার ও চুম্বকযুক্ত ফোন কভার থেকে দূরে থাকুন। এগুলো কম্পাসকে ভুল দিক দেখায়।',
    'qibla.tip3': 'দিক বারবার বদলালে ফোনটি কয়েকবার ইংরেজি ৮-এর মতো ঘুরিয়ে আবার ক্যালিব্রেট করুন।',
    'qibla.tip4': 'আপনার অবস্থানে চৌম্বক ও প্রকৃত উত্তরের পার্থক্য নিমাজি নিজেই সমন্বয় করে। তবুও ফোনের কম্পাস কয়েক ডিগ্রি ভুল হতে পারে; নিশ্চিত হতে না পারলে কাবার সাধারণ দিকে মুখ করাই যথেষ্ট।',
    'compass.0': 'উত্তর', 'compass.1': 'উত্তর-পূর্ব', 'compass.2': 'পূর্ব', 'compass.3': 'দক্ষিণ-পূর্ব', 'compass.4': 'দক্ষিণ', 'compass.5': 'দক্ষিণ-পশ্চিম', 'compass.6': 'পশ্চিম', 'compass.7': 'উত্তর-পশ্চিম',

    'guide.more': 'আরও', 'guide.aboutSub': 'অ্যাপ সম্পর্কে ও সহায়তা', 'guide.title': "গাইড", 'guide.back': "গাইড", 'guide.basics': 'নামাজের মূল বিষয়', 'guide.special': 'বিশেষ নামাজ', 'guide.situations': 'বিশেষ পরিস্থিতি', 'guide.tools': 'টুলস',
    'guide.qiblaSub': 'কাবার দিক খুঁজুন', 'guide.zakatSub': 'যাকাতের হিসাব করুন', 'guide.mirathSub': 'ইসলামি আইনে উত্তরাধিকার ভাগ করুন',
    'guide.englishNote': 'গাইডের বিষয়বস্তু আপাতত ইংরেজিতে।',

    'tools.title': 'ইসলামিক টুলস', 'tools.intro': 'ইবাদত ও ইসলামি জীবনের জন্য তৈরি হিসাবযন্ত্র',
    'tools.zakat': 'যাকাত', 'tools.mirath': 'মিরাস', 'tools.open': 'ক্যালকুলেটর খুলুন', 'tools.soon': 'আরও টুলস শীঘ্রই আসছে, ইনশাআল্লাহ।',
    'tools.zakatDesc': 'সঞ্চয়, সোনা, রুপা, বিনিয়োগ ও ব্যবসার সম্পদের ওপর বার্ষিক যাকাত হিসাব করুন — প্রতিটি খাতের স্পষ্ট নির্দেশনাসহ।',
    'tools.mirathDesc': 'ফারায়েজের নীতি অনুযায়ী যেকোনো সম্পত্তির ইসলামি উত্তরাধিকার ভাগ হিসাব করুন — উত্তরাধিকারী বেছে নিয়ে স্পষ্ট বণ্টন পান।',

    'title.tasbih': "তাসবিহ - নিমাজি", 'tasbih.title': "তাসবিহ", 'tasbih.guideSub': "আপনার জিকির গুনুন", 'tasbih.after': "নামাজের পর", 'tasbih.noLimit': "সীমা নেই", 'tasbih.of': "{n}-এর মধ্যে", 'tasbih.step': "ধাপ {i} / {n}", 'tasbih.undo': "আগের অবস্থা", 'tasbih.reset': "রিসেট", 'tasbih.today': "আজ: {n}", 'tasbih.tap': "গুনতে বৃত্তে চাপুন", 'tasbih.setDone': "{name} সম্পন্ন", 'tasbih.complete': "সব সম্পন্ন। আল্লাহ কবুল করুন।", 'tasbih.again': "আবার শুরু করুন", 'tasbih.target': "লক্ষ্য", 'tasbih.countLabel': "গণনা: {n}", 'tasbih.open': "তাসবিহ কাউন্টার খুলুন", 'tasbih.name.subhanallah': "সুবহানাল্লাহ", 'tasbih.name.alhamdulillah': "আলহামদুলিল্লাহ", 'tasbih.name.allahuakbar': "আল্লাহু আকবার", 'tasbih.name.tahlil': "লা ইলাহা ইল্লাল্লাহ", 'tasbih.name.istighfar': "আস্তাগফিরুল্লাহ", 'tasbih.name.salawat': "দরুদ", 'tasbih.name.tahlilFull': "লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু…", 'tasbih.m.subhanallah': "আল্লাহ পবিত্র", 'tasbih.m.alhamdulillah': "সব প্রশংসা আল্লাহর", 'tasbih.m.allahuakbar': "আল্লাহ সর্বশ্রেষ্ঠ", 'tasbih.m.tahlil': "আল্লাহ ছাড়া কোনো উপাস্য নেই", 'tasbih.m.istighfar': "আমি আল্লাহর কাছে ক্ষমা চাই", 'tasbih.m.salawat': "হে আল্লাহ, মুহাম্মাদের ওপর রহমত বর্ষণ করুন", 'tasbih.m.tahlilFull': "আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি এক, তাঁর কোনো শরিক নেই। রাজত্ব তাঁরই, প্রশংসাও তাঁর, এবং তিনি সব কিছুর ওপর ক্ষমতাবান।",
    'nav.quran': "কুরআন", 'title.quran': "কুরআন - নিমাজি", 'quran.title': "কুরআন", 'quran.continue': "পড়া চালিয়ে যান", 'quran.start': "পড়া শুরু করুন", 'quran.startAgain': "আবার শুরু করুন", 'quran.markRead': "পড়া হয়েছে", 'quran.openSurah': "সূরা খুলুন", 'quran.ayahOne': "আয়াত {a}", 'quran.ayahRange': "আয়াত {a}–{b}", 'quran.progress': "কুরআনের {pct} পড়া হয়েছে", 'quran.juz': "পারা {n}", 'quran.khatms': "{n} বার খতম", 'quran.khatmDone': "আপনি কুরআন খতম করেছেন। আল্লাহ কবুল করুন।", 'quran.placeSaved': "{surah}, আয়াত {ayah} পর্যন্ত পড়া হয়েছে", 'quran.placeCleared': "পড়ার জায়গা মুছে ফেলা হয়েছে", 'quran.undo': "ফিরিয়ে নিন", 'quran.offline': "এই আয়াতগুলো দেখতে ইন্টারনেটে যুক্ত হোন।", 'quran.search': "সূরা খুঁজুন", 'quran.noResults': "কোনো সূরা পাওয়া যায়নি", 'quran.ayahs': "{n} আয়াত", 'quran.meccan': "মাক্কী", 'quran.medinan': "মাদানী", 'quran.read': "পড়া হয়েছে", 'quran.reading': "পড়ছেন", 'quran.surahN': "সূরা {n}", 'quran.allSurahs': "সব সূরা", 'quran.show': "দেখান", 'quran.arabic': "আরবি", 'quran.translit': "উচ্চারণ", 'quran.translation': "অনুবাদ", 'quran.textSize': "লেখার আকার", 'quran.smaller': "ছোট লেখা", 'quran.bigger': "বড় লেখা", 'quran.continueHere': "এখান থেকে পড়ুন", 'quran.loadFailed': "সূরাটি লোড করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।", 'quran.unmark': "আয়াত {ayah} পড়া হয়নি হিসেবে চিহ্নিত করুন", 'quran.markUpTo': "আয়াত {ayah} পর্যন্ত পড়া হয়েছে চিহ্নিত করুন", 'quran.surahDone': "{surah} পড়া হয়েছে", 'quran.markSurah': "{surah} পড়া হয়েছে চিহ্নিত করুন", 'quran.surahs': "সূরাসমূহ", 'quran.translationBy': "অনুবাদ: {name}", 'quran.source': "কুরআনের পাঠ: Tanzil, alquran.cloud-এর মাধ্যমে", 'quran.hideHome': "নামাজের পাতা থেকে লুকান", 'quran.homeHidden': "নামাজের পাতা থেকে লুকানো হয়েছে। কুরআন ট্যাব থেকে আবার দেখাতে পারবেন।", 'quran.showHome': "নামাজের পাতায় দেখান", 'quran.homeShown': "নামাজের পাতায় দেখানো হচ্ছে", 'quran.listen': "শুনুন", 'quran.resume': "আবার চালান", 'quran.play': "চালান", 'quran.pause': "থামান", 'quran.reciter': "ক্বারী", 'quran.audioFailed': "তিলাওয়াত চালানো যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।", 'quran.back10': "১০ সেকেন্ড পিছনে", 'quran.nextSurah': "পরের সূরা", 'quran.closePlayer': "বন্ধ করুন", 'quran.position': "অবস্থান", 'quran.player': "কুরআন প্লেয়ার", 'quran.download': "ডাউনলোড", 'quran.downloadSize': "ডাউনলোড · {size}", 'quran.downloading': "ডাউনলোড হচ্ছে {pct}", 'quran.waiting': "অপেক্ষায়…", 'quran.downloaded': "ডাউনলোড হয়েছে", 'quran.cancelDownload': "ডাউনলোড বাতিল", 'quran.removeDownload': "ডাউনলোড মুছুন", 'quran.removeConfirm': "{surah}-এর ডাউনলোড করা তিলাওয়াত ({size}) মুছবেন?", 'quran.downloadStarted': "{surah} ডাউনলোড হচ্ছে ({size})। শেষ না হওয়া পর্যন্ত কুরআন ট্যাব খোলা রাখুন।", 'quran.downloadDone': "{surah} ডাউনলোড হয়েছে। ইন্টারনেট ছাড়াই চলবে।", 'quran.downloadFailed': "ডাউনলোড থেমে গেছে। সংযোগ দেখে আবার চেষ্টা করুন।", 'quran.noSpace': "ফোনে যথেষ্ট জায়গা নেই।", 'quran.downloadsSummary': "অফলাইনের জন্য ডাউনলোড করা সূরা: {n} · {size}", 'quran.removeAll': "সব মুছুন", 'quran.removeAllConfirm': "সব ডাউনলোড করা তিলাওয়াত ({size}) মুছবেন?", 'quran.removed': "ডাউনলোড মুছে ফেলা হয়েছে", 'quran.notDownloaded': "এই সূরাটি ডাউনলোড করা নেই। শুনতে ইন্টারনেটে যুক্ত হোন।", 'alerts.body': "{prayer}-এর সময় হয়েছে। আজান শুনতে চাপুন।", 'settings.alertsBlockedApp': "নিমাজির নোটিফিকেশন বন্ধ আছে। ফোনের সেটিংসে চালু করে এখানে ফিরে আসুন।", 'settings.alertsExactHelp': "ঠিক সময়ে আজান পেতে ফোনের সেটিংসে নিমাজির জন্য “অ্যালার্ম ও রিমাইন্ডার” চালু করুন।", 'title.privacy': "গোপনীয়তা নীতি - নিমাজি", 'privacy.title': "গোপনীয়তা নীতি", 'alerts.timeFor': "{prayer}-এর সময় হয়েছে।",
    'log.title': "নামাজের হিসাব", 'log.today': "আজ: {total}-এর মধ্যে {n}", 'log.week': "গত ৭ দিন: {total}-এর মধ্যে {n}", 'log.private': "শুধু এই ফোনেই সংরক্ষিত।", 'log.mark': "{prayer} আদায় হিসেবে চিহ্নিত করুন", 'log.marked': "{prayer}: আদায় হয়েছে", 'log.toastOn': "{prayer} আদায় হিসেবে চিহ্নিত", 'log.toastOff': "{prayer}-এর চিহ্ন সরানো হয়েছে", 'log.dayLabel': "{day}: ৫-এর মধ্যে {n}",
    'guide.yours': "আপনার নামাজ", 'log.screenSub': "আদায় করা নামাজের হিসাব রাখুন", 'log.month': "গত ৪ সপ্তাহ", 'log.month30': "গত ২৮ দিন: {total}-এর মধ্যে {n}", 'log.howTo': "নামাজ আদায়ের পর নামাজের স্ক্রিনে টিক দিন, অথবা নামাজটি খুলে “আদায় হিসেবে চিহ্নিত করুন” চাপুন।", 'log.markButton': "আদায় হিসেবে চিহ্নিত করুন", 'log.prayedButton': "আদায় হয়েছে · ফেরাতে চাপুন", 'log.less': "কম", 'log.more': "পাঁচ ওয়াক্তই",
    'about.title': 'পরিচিতি', 'about.englishNote': 'এই পাতাটি আপাতত ইংরেজিতে।',

    'duration.hms': '{h} ঘণ্টা {m} মিনিট {s} সেকেন্ড', 'duration.hm': '{h} ঘণ্টা {m} মিনিট',
    'hijri.era': 'হিজরি',
    'location.unsupported': 'আপনার ব্রাউজার অবস্থান নির্ণয় সমর্থন করে না',
    'location.failed': 'অবস্থান নির্ণয় করা যায়নি। ', 'location.denied': 'অবস্থানের অনুমতি চালু করুন।', 'location.unavailable': 'অবস্থান পাওয়া যাচ্ছে না।', 'location.timeout': 'সময় শেষ হয়ে গেছে।', 'location.tryAgain': 'আবার চেষ্টা করুন।',
    'push.unavailable': 'এই ব্রাউজারে নামাজের অ্যালার্ট পাওয়া যায় না।', 'push.blocked': 'নোটিফিকেশন বন্ধ করা আছে। ব্রাউজার বা আইফোনের সেটিংসে অনুমতি দিন।', 'push.notAllowed': 'নোটিফিকেশনের অনুমতি দেওয়া হয়নি।',
},

// ------------------------------------------------------------ اردو (Urdu)
ur: {
    'nav.prayer': 'نماز', 'nav.guide': "رہنمائی", 'nav.qibla': 'قبلہ', 'nav.settings': 'ترتیبات', 'nav.tools': 'ٹولز', 'nav.about': 'تعارف',
    'nav.prayerTimes': 'نماز کے اوقات', 'nav.qiblaCompass': 'قبلہ نما', 'nav.moreTools': 'مزید ٹولز',
    'title.home': 'نمازی - نماز کا ساتھی', 'title.settings': 'ترتیبات - نمازی', 'title.guide': "رہنمائی - نمازی", 'title.qibla': 'قبلہ - نمازی', 'title.tools': 'اسلامی ٹولز - نمازی', 'title.about': 'تعارف - نمازی',

    'prayer.Fajr': 'فجر', 'prayer.Dhuhr': 'ظہر', 'prayer.Asr': 'عصر', 'prayer.Maghrib': 'مغرب', 'prayer.Isha': 'عشاء',
    'ramadan.reminders': 'رمضان کی یاد دہانیاں',
    'ramadan.suhoorBefore': 'فجر سے پہلے سحری کے لیے جگائیں',
    'ramadan.iftarBefore': 'مغرب سے پہلے افطار کی یاد دہانی',
    'ramadan.suhoorAlert': 'سحری کا وقت ہو گیا ہے',
    'ramadan.iftarAlert': 'افطار کی تیاری کریں',
    'ramadan.reminderHelp': 'رمضان میں یہ اطلاعات روزانہ نماز کے اوقات کے مطابق آتی ہیں۔ سائلنٹ یا فوکس موڈ میں آواز بند ہو سکتی ہے۔ ہفتے میں کم از کم ایک بار انٹرنیٹ کے ساتھ نمازی کھولیں۔',
    'ramadan.reminderError': 'یاد دہانیاں سیٹ نہیں ہو سکیں۔ انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔',
    'ramadan.day': 'رمضان · دن {n}',
    'ramadan.phase.suhoor': 'سحری ختم ہونے میں',
    'ramadan.phase.iftar': 'افطار میں باقی',
    'ramadan.phase.now': 'افطار کا وقت ہو گیا ہے',
    'ramadan.phase.schedule': 'روزے کا دورانیہ',
    'ramadan.phase.sunset': 'روزہ مکمل ہوا',
    'ramadan.tarawih': 'تراویح کا طریقہ',
    'prayer.Imsak': 'امساک', 'prayer.Sunrise': 'طلوعِ آفتاب', 'prayer.Sunset': 'غروبِ آفتاب',
    'prayer.desc.Fajr': 'صبح صادق کی نماز۔ طلوعِ آفتاب سے پہلے اٹھ کر نماز پڑھیں اور دن کا آغاز برکت سے کریں۔',
    'prayer.desc.Dhuhr': 'دوپہر کی نماز۔ دن کے بیچ اللہ سے دوبارہ جڑنے اور روحانی تازگی کا وقفہ۔',
    'prayer.desc.Asr': 'سہ پہر کی نماز۔ سورج ڈھلنا شروع ہونے سے پہلے، دن کے آخری حصے میں ادا کی جاتی ہے۔',
    'prayer.desc.Maghrib': 'غروب کی نماز۔ سورج غروب ہوتے ہی پڑھیں؛ رمضان میں اسی وقت روزہ افطار کیا جاتا ہے۔',
    'prayer.desc.Isha': 'رات کی نماز۔ سونے سے پہلے عبادت اور غور و فکر کے ساتھ دن مکمل کریں۔',
    'rakat.requiredCount': '{n} رکعت (فرض)', 'rakat.Sunnah': 'سنت', 'rakat.Fard': 'فرض', 'rakat.Witr': 'وتر',
    'rakat.optional': 'غیر لازم', 'rakat.required': 'لازم', 'rakat.count': '{n} رکعت',

    'common.loading': 'لوڈ ہو رہا ہے...', 'common.calculating': 'حساب ہو رہا ہے...', 'common.dismiss': 'بند کریں', 'common.cancel': 'منسوخ', 'common.save': 'محفوظ کریں', 'common.saving': 'محفوظ ہو رہا ہے…',
    'common.retry': 'دوبارہ کوشش کریں', 'common.turningOn': 'آن ہو رہا ہے…', 'common.turningOff': 'آف ہو رہا ہے…', 'common.by': '—',

    'home.prevDay': 'پچھلا دن', 'home.nextDay': 'اگلا دن',
    'home.nextPrayer': 'اگلی نماز', 'home.prayerTime': 'نماز کا وقت', 'home.timeRemaining': 'باقی وقت',
    'home.remaining': '{time} باقی', 'home.today': 'آج', 'home.tomorrow': 'کل', 'home.yesterday': 'گزشتہ کل',
    'home.backToToday': 'آج پر واپس جائیں', 'home.loadingTimes': 'نماز کے اوقات لوڈ ہو رہے ہیں',
    'home.allComplete': 'آج کی تمام نمازیں مکمل', 'home.accepted': 'اللہ آپ کی نمازیں قبول فرمائے',
    'home.moonPhase': 'چاند کی حالت', 'home.hijriUnavailable': 'ہجری تاریخ دستیاب نہیں',
    'moon.new': 'نیا چاند', 'moon.waxingCrescent': 'بڑھتا ہلال', 'moon.firstQuarter': 'پہلی چوتھائی', 'moon.full': 'پورا چاند', 'moon.lastQuarter': 'آخری چوتھائی', 'moon.waningCrescent': 'گھٹتا ہلال',
    'error.timeout': 'کنکشن میں تاخیر — نیٹ ورک سست ہو سکتا ہے', 'error.failed': 'نماز کے اوقات لوڈ نہیں ہو سکے',
    'error.checkConnection': 'اپنا انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔', 'error.failedShort': 'نماز کے اوقات لوڈ نہیں ہو سکے۔ کنکشن چیک کریں۔',
    'ramadan.iftar': 'افطار',

    'athan.name': 'اذان', 'athan.prayerTime': '{prayer} کا وقت', 'athan.stop': 'اذان بند کریں', 'athan.play': 'اذان چلائیں',
    'athan.notifBody': '{time} • {prayer} کا وقت ہو گیا', 'athan.prayerDetails': 'نماز کی تفصیل', 'athan.close': 'بند کریں',
    'athan.previewPlay': '🔊 سنیں', 'athan.previewStop': '⏹ روکیں', 'athan.previewError': 'اذان نہیں چل سکی۔ اپنی آڈیو ترتیبات چیک کریں۔',

    'bell.label': '{prayer} اذان اور الرٹ: {state}', 'bell.on': 'آن', 'bell.off': 'آف',
    'toast.alertOn': '{prayer}: اذان اور الرٹ آن', 'toast.alertOff': '{prayer}: اذان اور الرٹ آف',
    'toast.athanOnOpen': '{prayer}: نمازی کھلا ہو تو اذان بجے گی', 'toast.athanOff': '{prayer}: اذان آف',
    'toast.syncFailed': 'الرٹ اپ ڈیٹ نہیں ہو سکے۔ کنکشن چیک کر کے دوبارہ کوشش کریں۔',
    'toast.alertsOn': 'نماز کے الرٹ آن ہو گئے۔{next} کسی نماز کو بند کرنے کے لیے گھنٹی دبائیں۔', 'toast.next': ' اگلی: {prayer}، {time}۔',
    'toast.enableFailed': 'نماز کے الرٹ آن نہیں ہو سکے۔',
    'hint.text': 'نمازی بند ہو تب بھی اذان کے الرٹ پائیں۔', 'hint.turnOn': 'آن کریں',

    'onboarding.title': 'نمازی میں خوش آمدید', 'onboarding.subtitle': 'آپ کا ذاتی نماز کا ساتھی۔ درست اوقاتِ نماز کے لیے اپنا مقام درج کریں۔',
    'onboarding.placeholder': 'شہر، پوسٹل کوڈ یا پتہ', 'onboarding.detect': 'میرا مقام معلوم کریں', 'onboarding.start': 'شروع کریں',
    'nudge.text': 'بہترین تجربے کے لیے نمازی کو ہوم اسکرین پر شامل کریں۔', 'nudge.how': 'کیسے؟',
    'nudge.appStore': 'نمازی اب ایپ اسٹور پر دستیاب ہے۔', 'nudge.get': 'حاصل کریں',

    'settings.title': 'ترتیبات', 'settings.location': 'مقام', 'settings.yourCity': 'آپ کا شہر',
    'settings.prayerTimes': 'نماز کے اوقات', 'settings.method': 'حساب کا طریقہ', 'settings.methodAuto': 'خودکار (مقام کے مطابق)',
    'settings.methodHelpAuto': 'آپ کے علاقے میں رائج طریقہ منتخب کرتا ہے۔', 'settings.methodHelpUsing': 'فی الحال: {method}۔',
    'settings.methodHelpChoose': 'اگر آپ کی مسجد کوئی اور طریقہ اپناتی ہے تو اسے منتخب کریں۔', 'settings.methodHelpFixed': 'آپ جہاں بھی ہوں، اوقات اسی طریقے سے ہوں گے۔',
    'settings.asr': 'عصر کا وقت', 'settings.asrStandard': 'عام', 'settings.asrHanafi': 'حنفی (عصر بعد میں)',
    'settings.asrHelp': 'عام طریقہ شافعی، مالکی اور حنبلی مسالک کے مطابق ہے۔ جنوبی ایشیا، ترکی اور وسطی ایشیا میں حنفی رائج ہے۔',
    'settings.adjust': 'اوقات میں تبدیلی', 'settings.adjustHelp': 'اپنی مسجد کے مطابق نماز کا وقت چند منٹ پہلے یا بعد میں کریں۔',
    'settings.minutes': '{n} منٹ', 'settings.earlier': '{prayer} ایک منٹ پہلے', 'settings.later': '{prayer} ایک منٹ بعد',
    'settings.app': 'ایپ', 'settings.language': 'زبان', 'settings.languageAuto': 'خودکار (فون کی زبان)',
    'settings.clock': 'وقت کا انداز', 'settings.clockAuto': 'خودکار (فون کی ترتیب)', 'settings.clock12': '12 گھنٹے (5:30 PM)', 'settings.clock24': '24 گھنٹے (17:30)',
    'settings.appIcon': 'ہوم اسکرین کا آئیکن',
    'settings.standardIcon': 'ہمیشہ اصل آئیکن رکھیں',
    'settings.seasonalIcon': 'صرف رمضان میں رمضان کا آئیکن استعمال کریں',
    'settings.iconError': 'آئیکن تبدیل نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
    'settings.theme': 'تھیم', 'settings.themeAuto': 'خودکار (رمضان میں رمضان تھیم)', 'settings.themeDefault': 'ڈیفالٹ (سبز)', 'settings.themeRamadan': 'رمضان (سنہری)',
    'settings.themeSimple': 'سادہ (بڑا متن، آنکھوں کے لیے آرام دہ)', 'settings.themeKids': 'بچے (رنگین اور دلچسپ)',
    'settings.athanVoice': 'اذان کی آواز', 'settings.voiceDefault': 'ڈیفالٹ', 'settings.athanLength': 'اذان کی لمبائی', 'settings.athanFull': 'مکمل اذان', 'settings.athanShort': 'مختصر اذان (15 سیکنڈ)',
    'settings.keepScreen': 'اسکرین آن رکھیں', 'settings.off': 'آف', 'settings.keepScreenOn': 'جب نمازی کھلا ہو',
    'settings.keepScreenHelp': 'اسکرین کو سونے سے روکتا ہے تاکہ ہر نماز پر اذان بجے۔ اسٹینڈ پر رکھے فون یا ٹیبلٹ کے لیے مفید۔',
    'settings.alerts': 'نماز کے الرٹ', 'settings.alertsTurnOn': 'نماز کے الرٹ آن کریں', 'settings.alertsTurnOff': 'نماز کے الرٹ آف کریں',
    'settings.alertsIntro': 'نمازی بند ہو تب بھی ہر نماز کے وقت اطلاع پائیں۔ اذان سننے کے لیے اطلاع پر ٹیپ کریں۔',
    'settings.alertsOnStatus': 'آن۔ نمازی بند ہو تب بھی ہر نماز پر اطلاع ملے گی۔ اذان سننے کے لیے اطلاع پر ٹیپ کریں۔',
    'settings.alertsOnNext': 'آن۔ نمازی بند ہو تب بھی ہر نماز پر اطلاع ملے گی۔{next}',
    'settings.alertsOff': 'اس ڈیوائس پر نماز کے الرٹ آف ہیں۔',
    'settings.alertsBellsHelp': 'کن نمازوں کے الرٹ چاہییں، یہ نماز کی اسکرین پر ہر نماز کے ساتھ موجود گھنٹی سے منتخب کریں۔',
    'settings.alertsHomeScreen': 'پہلے ہوم اسکرین پر شامل کریں',
    'settings.alertsHomeScreenHelp': 'آئی فون اور آئی پیڈ پر الرٹ تب کام کرتے ہیں جب نمازی ہوم اسکرین پر ہو: Share دبائیں، پھر “Add to Home Screen”، اور وہاں سے نمازی کھولیں۔',
    'settings.alertsBlocked': 'اطلاعات بند ہیں', 'settings.alertsBlockedHelp': 'نمازی کی اطلاعات بند ہیں۔ براؤزر یا آئی فون کی ترتیبات میں اجازت دے کر یہاں واپس آئیں۔',
    'settings.alertsError': 'نماز کے الرٹ تبدیل نہیں ہو سکے۔ دوبارہ کوشش کریں۔', 'settings.enterCity': 'پہلے اپنا شہر درج کریں۔',
    'settings.needLocation': 'نماز کے اوقات دیکھنے کے لیے مقام درج کریں',
    'settings.notifUnsupported': 'دستیاب نہیں', 'settings.notifUnsupportedHelp': 'یہ براؤزر ویب اطلاعات کی سہولت نہیں دیتا۔',
    'settings.notifEnabled': 'اطلاعات آن ہیں', 'settings.notifEnabledHelp': 'اس ڈیوائس پر نماز کی اطلاعات آن ہیں۔',
    'settings.notifEnable': 'اطلاعات آن کریں', 'settings.notifBlockedHelp': 'اطلاعات بند ہیں۔ انہیں براؤزر یا آئی فون کی ترتیبات میں دوبارہ آن کریں۔',
    'settings.notifHomeScreen': 'آئی فون پر ویب اطلاعات کے لیے پہلے نمازی کو ہوم اسکرین پر شامل کرنا ضروری ہے۔',
    'settings.notifIntro': 'نمازی کھلا ہونے پر نماز کا الرٹ دکھانے کے لیے اطلاعات آن کریں۔',
    'settings.notifNowOn': 'اس ڈیوائس پر نماز کی اطلاعات آن ہو گئیں۔', 'settings.notifWasBlocked': 'اطلاعات بند کر دی گئیں۔ آپ بعد میں براؤزر یا آئی فون کی ترتیبات میں تبدیلی کر سکتے ہیں۔',

    'qibla.title': 'قبلہ', 'qibla.finding': 'آپ کا مقام تلاش ہو رہا ہے…', 'qibla.findingSaved': 'محفوظ مقام تلاش ہو رہا ہے…', 'qibla.start': 'قبلہ نما شروع کریں',
    'qibla.calibrate': 'قبلہ نما کی درستگی کم ہے۔ فون کو 8 کی شکل میں گھما کر درست کریں۔',
    'qibla.direction': 'قبلے کی سمت', 'qibla.distance': 'مکہ تک فاصلہ', 'qibla.useLocation': 'میرا موجودہ مقام استعمال کریں',
    'qibla.noLocation': 'ابھی کوئی مقام نہیں', 'qibla.tapUseLocation': 'قبلہ معلوم کرنے کے لیے “میرا موجودہ مقام استعمال کریں” دبائیں۔',
    'qibla.gettingLocation': 'آپ کا موجودہ مقام حاصل ہو رہا ہے…', 'qibla.currentLocation': 'آپ کا موجودہ مقام', 'qibla.savedLocation': 'محفوظ مقام',
    'qibla.locationDenied': 'مقام کی اجازت نہیں دی گئی۔ آپ براؤزر کی ترتیبات میں اجازت دے سکتے ہیں۔',
    'qibla.locationFailed': 'مقام معلوم نہیں ہو سکا۔ باہر یا کھڑکی کے قریب جا کر دوبارہ کوشش کریں۔',
    'qibla.compassDenied': 'قبلہ نما کی اجازت نہیں دی گئی۔ ایپ بند کر کے دوبارہ کھولیں۔', 'qibla.compassFailed': 'قبلہ نما شروع نہیں ہو سکا۔',
    'qibla.starting': 'قبلہ نما شروع ہو رہا ہے…', 'qibla.tapStart': '“قبلہ نما شروع کریں” دبائیں، پھر فون کو سیدھا افقی رکھیں۔',
    'qibla.noCompass': 'اس ڈیوائس میں قطب نما نہیں۔ حقیقی شمال سے {deg} ({point}) کی طرف رخ کریں، یا ہاتھ والے قطب نما پر {mag}۔',
    'qibla.facing': 'آپ کا رخ قبلے کی طرف ہے', 'qibla.turnRight': 'دائیں {deg} مڑیں', 'qibla.turnLeft': 'بائیں {deg} مڑیں',
    'qibla.declNone': 'یہاں مقناطیسی اور حقیقی شمال ایک ہیں، اس لیے کسی تصحیح کی ضرورت نہیں۔',
    'qibla.declEast': 'مقناطیسی شمال کے لیے تصحیح شدہ — یہاں یہ حقیقی شمال سے {deg} مشرق میں ہے۔', 'qibla.declWest': 'مقناطیسی شمال کے لیے تصحیح شدہ — یہاں یہ حقیقی شمال سے {deg} مغرب میں ہے۔',
    'qibla.km': 'کلومیٹر', 'qibla.mi': 'میل',
    'qibla.tipsTitle': 'درست سمت کے لیے',
    'qibla.tip1': 'فون کو افقی، اسکرین اوپر کر کے پکڑیں اور اوپر والا حصہ سامنے رکھیں۔ جب تک کعبہ اوپر والے نشان کے نیچے نہ آئے، پورا جسم گھمائیں۔',
    'qibla.tip2': 'گاڑیوں، دھاتی ریلنگ، اسپیکروں اور مقناطیسی فون کوَر سے دور رہیں۔ یہ قبلہ نما کو غلط سمت دکھاتے ہیں۔',
    'qibla.tip3': 'اگر سمت بار بار بدلے تو فون کو چند بار 8 کی شکل میں گھما کر دوبارہ درست کریں۔',
    'qibla.tip4': 'نمازی آپ کے مقام پر مقناطیسی اور حقیقی شمال کا فرق خود درست کرتا ہے۔ پھر بھی فون کا قطب نما چند درجے غلط ہو سکتا ہے؛ یقین نہ ہو تو کعبہ کی عمومی سمت کی طرف رخ کرنا کافی ہے۔',
    'compass.0': 'شمال', 'compass.1': 'شمال مشرق', 'compass.2': 'مشرق', 'compass.3': 'جنوب مشرق', 'compass.4': 'جنوب', 'compass.5': 'جنوب مغرب', 'compass.6': 'مغرب', 'compass.7': 'شمال مغرب',

    'guide.more': 'مزید', 'guide.aboutSub': 'ایپ کے بارے میں اور تعاون', 'guide.title': "رہنمائی", 'guide.back': "رہنمائی", 'guide.basics': 'نماز کی بنیادی باتیں', 'guide.special': 'خاص نمازیں', 'guide.situations': 'خاص حالات', 'guide.tools': 'ٹولز',
    'guide.qiblaSub': 'کعبہ کی سمت معلوم کریں', 'guide.zakatSub': 'اپنی زکوٰۃ کا حساب کریں', 'guide.mirathSub': 'اسلامی قانون کے مطابق وراثت تقسیم کریں',
    'guide.englishNote': 'رہنمائی کا مواد فی الحال انگریزی میں ہے۔',

    'tools.title': 'اسلامی ٹولز', 'tools.intro': 'عبادت اور اسلامی زندگی کے لیے خاص حساب کے آلات',
    'tools.zakat': 'زکوٰۃ', 'tools.mirath': 'میراث', 'tools.open': 'کیلکولیٹر کھولیں', 'tools.soon': 'مزید ٹولز جلد آ رہے ہیں، ان شاء اللہ۔',
    'tools.zakatDesc': 'بچت، سونا، چاندی، سرمایہ کاری اور کاروباری اثاثوں پر سالانہ زکوٰۃ کا حساب کریں — ہر زمرے کی واضح رہنمائی کے ساتھ۔',
    'tools.mirathDesc': 'فرائض کے اصولوں کے مطابق کسی بھی ترکے کے اسلامی وراثتی حصوں کا حساب کریں — ورثاء منتخب کریں اور واضح تقسیم حاصل کریں۔',

    'title.tasbih': "تسبیح - نمازی", 'tasbih.title': "تسبیح", 'tasbih.guideSub': "اپنا ذکر گنیں", 'tasbih.after': "نماز کے بعد", 'tasbih.noLimit': "کوئی حد نہیں", 'tasbih.of': "{n} میں سے", 'tasbih.step': "مرحلہ {i} از {n}", 'tasbih.undo': "واپس", 'tasbih.reset': "دوبارہ شروع", 'tasbih.today': "آج: {n}", 'tasbih.tap': "گننے کے لیے دائرے پر ٹیپ کریں", 'tasbih.setDone': "{name} مکمل", 'tasbih.complete': "سب مکمل۔ اللہ قبول فرمائے۔", 'tasbih.again': "پھر سے شروع کریں", 'tasbih.target': "ہدف", 'tasbih.countLabel': "گنتی: {n}", 'tasbih.open': "تسبیح کاؤنٹر کھولیں", 'tasbih.name.subhanallah': "سبحان اللہ", 'tasbih.name.alhamdulillah': "الحمد للہ", 'tasbih.name.allahuakbar': "اللہ اکبر", 'tasbih.name.tahlil': "لا الہ الا اللہ", 'tasbih.name.istighfar': "استغفر اللہ", 'tasbih.name.salawat': "درود", 'tasbih.name.tahlilFull': "لا الہ الا اللہ وحدہ…", 'tasbih.m.subhanallah': "اللہ پاک ہے", 'tasbih.m.alhamdulillah': "تمام تعریفیں اللہ کے لیے ہیں", 'tasbih.m.allahuakbar': "اللہ سب سے بڑا ہے", 'tasbih.m.tahlil': "اللہ کے سوا کوئی معبود نہیں", 'tasbih.m.istighfar': "میں اللہ سے معافی مانگتا ہوں", 'tasbih.m.salawat': "اے اللہ! محمد پر رحمت نازل فرما", 'tasbih.m.tahlilFull': "اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔ بادشاہی اسی کی ہے اور تعریف اسی کے لیے ہے، اور وہ ہر چیز پر قادر ہے۔",
    'nav.quran': "قرآن", 'title.quran': "قرآن - نمازی", 'quran.title': "قرآن مجید", 'quran.continue': "تلاوت جاری رکھیں", 'quran.start': "تلاوت شروع کریں", 'quran.startAgain': "پھر سے شروع کریں", 'quran.markRead': "پڑھ لیا", 'quran.openSurah': "سورت کھولیں", 'quran.ayahOne': "آیت {a}", 'quran.ayahRange': "آیات {a} تا {b}", 'quran.progress': "قرآن کا {pct} پڑھ لیا", 'quran.juz': "پارہ {n}", 'quran.khatms': "{n} بار ختم", 'quran.khatmDone': "آپ نے قرآن ختم کر لیا۔ اللہ قبول فرمائے۔", 'quran.placeSaved': "{surah}، آیت {ayah} تک پڑھ لیا", 'quran.placeCleared': "پڑھنے کی جگہ ہٹا دی گئی", 'quran.undo': "واپس", 'quran.offline': "یہ آیات دیکھنے کے لیے انٹرنیٹ سے جڑیں۔", 'quran.search': "سورت تلاش کریں", 'quran.noResults': "کوئی سورت نہیں ملی", 'quran.ayahs': "{n} آیات", 'quran.meccan': "مکی", 'quran.medinan': "مدنی", 'quran.read': "پڑھ لی", 'quran.reading': "پڑھ رہے ہیں", 'quran.surahN': "سورت {n}", 'quran.allSurahs': "تمام سورتیں", 'quran.show': "دکھائیں", 'quran.arabic': "عربی", 'quran.translit': "تلفظ", 'quran.translation': "ترجمہ", 'quran.textSize': "متن کا سائز", 'quran.smaller': "چھوٹا متن", 'quran.bigger': "بڑا متن", 'quran.continueHere': "یہاں سے پڑھیں", 'quran.loadFailed': "یہ سورت لوڈ نہیں ہو سکی۔ کنکشن دیکھ کر دوبارہ کوشش کریں۔", 'quran.unmark': "آیت {ayah} کا نشان ہٹائیں", 'quran.markUpTo': "آیت {ayah} تک پڑھا ہوا نشان لگائیں", 'quran.surahDone': "{surah} پڑھ لی", 'quran.markSurah': "{surah} پڑھی ہوئی نشان زد کریں", 'quran.surahs': "سورتیں", 'quran.translationBy': "ترجمہ: {name}", 'quran.source': "قرآنی متن: Tanzil، بذریعہ alquran.cloud", 'quran.hideHome': "نماز کے صفحے سے چھپائیں", 'quran.homeHidden': "نماز کے صفحے سے چھپا دیا گیا۔ قرآن ٹیب سے دوبارہ دکھا سکتے ہیں۔", 'quran.showHome': "نماز کے صفحے پر دکھائیں", 'quran.homeShown': "نماز کے صفحے پر دکھایا جا رہا ہے", 'quran.listen': "سنیں", 'quran.resume': "جاری رکھیں", 'quran.play': "چلائیں", 'quran.pause': "روکیں", 'quran.reciter': "قاری", 'quran.audioFailed': "تلاوت نہیں چل سکی۔ کنکشن دیکھ کر دوبارہ کوشش کریں۔", 'quran.back10': "10 سیکنڈ پیچھے", 'quran.nextSurah': "اگلی سورت", 'quran.closePlayer': "بند کریں", 'quran.position': "مقام", 'quran.player': "قرآن پلیئر", 'quran.download': "ڈاؤن لوڈ", 'quran.downloadSize': "ڈاؤن لوڈ · {size}", 'quran.downloading': "ڈاؤن لوڈ ہو رہا ہے {pct}", 'quran.waiting': "انتظار…", 'quran.downloaded': "ڈاؤن لوڈ شدہ", 'quran.cancelDownload': "ڈاؤن لوڈ منسوخ کریں", 'quran.removeDownload': "ڈاؤن لوڈ ہٹائیں", 'quran.removeConfirm': "{surah} کی ڈاؤن لوڈ شدہ تلاوت ({size}) ہٹا دیں؟", 'quran.downloadStarted': "{surah} ڈاؤن لوڈ ہو رہی ہے ({size})۔ مکمل ہونے تک قرآن ٹیب کھلا رکھیں۔", 'quran.downloadDone': "{surah} ڈاؤن لوڈ ہو گئی۔ انٹرنیٹ کے بغیر چلے گی۔", 'quran.downloadFailed': "ڈاؤن لوڈ رک گیا۔ کنکشن دیکھ کر دوبارہ کوشش کریں۔", 'quran.noSpace': "فون میں کافی جگہ نہیں ہے۔", 'quran.downloadsSummary': "آف لائن کے لیے ڈاؤن لوڈ شدہ سورتیں: {n} · {size}", 'quran.removeAll': "سب ہٹائیں", 'quran.removeAllConfirm': "تمام ڈاؤن لوڈ شدہ تلاوتیں ({size}) ہٹا دیں؟", 'quran.removed': "ڈاؤن لوڈ ہٹا دیا گیا", 'quran.notDownloaded': "یہ سورت ڈاؤن لوڈ نہیں ہے۔ سننے کے لیے انٹرنیٹ سے جڑیں۔", 'alerts.body': "{prayer} کا وقت ہو گیا ہے۔ اذان سننے کے لیے ٹیپ کریں۔", 'settings.alertsBlockedApp': "نمازی کے نوٹیفکیشن بند ہیں۔ فون کی سیٹنگز میں انہیں آن کریں، پھر یہاں واپس آئیں۔", 'settings.alertsExactHelp': "اذان بالکل وقت پر سننے کے لیے فون کی سیٹنگز میں نمازی کے لیے “Alarms & reminders” کی اجازت دیں۔", 'title.privacy': "رازداری کی پالیسی - نمازی", 'privacy.title': "رازداری کی پالیسی", 'alerts.timeFor': "{prayer} کا وقت ہو گیا ہے۔",
    'log.title': "نماز کا ریکارڈ", 'log.today': "آج: {total} میں سے {n}", 'log.week': "پچھلے 7 دن: {total} میں سے {n}", 'log.private': "صرف اسی فون پر محفوظ۔", 'log.mark': "{prayer} کو ادا شدہ نشان زد کریں", 'log.marked': "{prayer}: ادا ہو گئی", 'log.toastOn': "{prayer} ادا شدہ نشان زد", 'log.toastOff': "{prayer} کا نشان ہٹا دیا گیا", 'log.dayLabel': "{day}: 5 میں سے {n}",
    'guide.yours': "آپ کی نمازیں", 'log.screenSub': "ادا کی گئی نمازوں کا حساب رکھیں", 'log.month': "پچھلے 4 ہفتے", 'log.month30': "پچھلے 28 دن: {total} میں سے {n}", 'log.howTo': "نماز ادا کرنے کے بعد نماز کی اسکرین پر نشان لگائیں، یا نماز کھول کر “ادا شدہ نشان زد کریں” دبائیں۔", 'log.markButton': "ادا شدہ نشان زد کریں", 'log.prayedButton': "ادا ہو گئی · واپس لینے کے لیے دبائیں", 'log.less': "کم", 'log.more': "پانچوں",
    'about.title': 'تعارف', 'about.englishNote': 'یہ صفحہ فی الحال انگریزی میں ہے۔',

    'duration.hms': '{h} گھنٹے {m} منٹ {s} سیکنڈ', 'duration.hm': '{h} گھنٹے {m} منٹ',
    'hijri.era': 'ہجری',
    'location.unsupported': 'آپ کا براؤزر مقام معلوم کرنے کی سہولت نہیں دیتا',
    'location.failed': 'مقام معلوم نہیں ہو سکا۔ ', 'location.denied': 'مقام کی اجازت آن کریں۔', 'location.unavailable': 'مقام دستیاب نہیں۔', 'location.timeout': 'وقت ختم ہو گیا۔', 'location.tryAgain': 'دوبارہ کوشش کریں۔',
    'push.unavailable': 'اس براؤزر میں نماز کے الرٹ دستیاب نہیں۔', 'push.blocked': 'اطلاعات بند ہیں۔ براؤزر یا آئی فون کی ترتیبات میں اجازت دیں۔', 'push.notAllowed': 'اطلاعات کی اجازت نہیں دی گئی۔',
},

// ------------------------------------------------------------ العربية (Arabic)
ar: {
    'nav.prayer': 'الصلاة', 'nav.guide': "الدليل", 'nav.qibla': 'القبلة', 'nav.settings': 'الإعدادات', 'nav.tools': 'الأدوات', 'nav.about': 'حول',
    'nav.prayerTimes': 'أوقات الصلاة', 'nav.qiblaCompass': 'بوصلة القبلة', 'nav.moreTools': 'أدوات أخرى',
    'title.home': 'نمازي - رفيق الصلاة', 'title.settings': 'الإعدادات - نمازي', 'title.guide': "الدليل - نمازي", 'title.qibla': 'القبلة - نمازي', 'title.tools': 'أدوات إسلامية - نمازي', 'title.about': 'حول - نمازي',

    'prayer.Fajr': 'الفجر', 'prayer.Dhuhr': 'الظهر', 'prayer.Asr': 'العصر', 'prayer.Maghrib': 'المغرب', 'prayer.Isha': 'العشاء',
    'ramadan.reminders': 'تذكيرات رمضان',
    'ramadan.suhoorBefore': 'التنبيه للسحور قبل الفجر',
    'ramadan.iftarBefore': 'تذكير الإفطار قبل المغرب',
    'ramadan.suhoorAlert': 'حان وقت السحور',
    'ramadan.iftarAlert': 'استعد للإفطار',
    'ramadan.reminderHelp': 'تتبع الإشعارات مواقيت الصلاة اليومية في رمضان. قد يكتم الوضع الصامت أو التركيز صوتها. افتح التطبيق مع الاتصال بالإنترنت مرة أسبوعيًا على الأقل لتحديثها.',
    'ramadan.reminderError': 'تعذّرت جدولة التذكيرات. تحقق من اتصالك بالإنترنت وحاول مجددًا.',
    'ramadan.day': 'رمضان · اليوم {n}',
    'ramadan.phase.suhoor': 'متبقي على الفجر',
    'ramadan.phase.iftar': 'متبقي على الإفطار',
    'ramadan.phase.now': 'حان وقت الإفطار',
    'ramadan.phase.schedule': 'مدة الصيام',
    'ramadan.phase.sunset': 'انتهى الصيام',
    'ramadan.tarawih': 'دليل التراويح',
    'prayer.Imsak': 'الإمساك', 'prayer.Sunrise': 'الشروق', 'prayer.Sunset': 'الغروب',
    'prayer.desc.Fajr': 'صلاة ما قبل الشروق. استيقظ قبل طلوع الشمس لتصلي وتبدأ يومك بالبركة.',
    'prayer.desc.Dhuhr': 'صلاة منتصف النهار. وقفة في وسط اليوم لتجديد الصلة بالله والتزوّد روحيًا.',
    'prayer.desc.Asr': 'صلاة العصر. تؤدّى في آخر النهار قبل أن تبدأ الشمس بالغروب.',
    'prayer.desc.Maghrib': 'صلاة الغروب. صلِّها بعد غروب الشمس مباشرة، وهو وقت الإفطار في رمضان.',
    'prayer.desc.Isha': 'صلاة الليل. اختم يومك بالعبادة والتأمل قبل النوم.',
    'rakat.requiredCount': 'ركعات الفرض: {n}', 'rakat.Sunnah': 'سنة', 'rakat.Fard': 'فرض', 'rakat.Witr': 'وتر',
    'rakat.optional': 'غير واجبة', 'rakat.required': 'واجبة', 'rakat.count': '{n} ركعات',

    'common.loading': 'جارٍ التحميل...', 'common.calculating': 'جارٍ الحساب...', 'common.dismiss': 'إغلاق', 'common.cancel': 'إلغاء', 'common.save': 'حفظ', 'common.saving': 'جارٍ الحفظ…',
    'common.retry': 'إعادة المحاولة', 'common.turningOn': 'جارٍ التفعيل…', 'common.turningOff': 'جارٍ الإيقاف…', 'common.by': '—',

    'home.prevDay': 'اليوم السابق', 'home.nextDay': 'اليوم التالي',
    'home.nextPrayer': 'الصلاة القادمة', 'home.prayerTime': 'وقت الصلاة', 'home.timeRemaining': 'الوقت المتبقي',
    'home.remaining': 'متبقٍ {time}', 'home.today': 'اليوم', 'home.tomorrow': 'غدًا', 'home.yesterday': 'أمس',
    'home.backToToday': 'العودة إلى اليوم', 'home.loadingTimes': 'جارٍ تحميل أوقات الصلاة',
    'home.allComplete': 'اكتملت صلوات اليوم', 'home.accepted': 'تقبّل الله صلاتكم',
    'home.moonPhase': 'طور القمر', 'home.hijriUnavailable': 'التاريخ الهجري غير متاح',
    'moon.new': 'محاق', 'moon.waxingCrescent': 'هلال متزايد', 'moon.firstQuarter': 'التربيع الأول', 'moon.full': 'بدر', 'moon.lastQuarter': 'التربيع الأخير', 'moon.waningCrescent': 'هلال متناقص',
    'error.timeout': 'انتهت مهلة الاتصال — قد تكون الشبكة بطيئة', 'error.failed': 'تعذّر تحميل أوقات الصلاة',
    'error.checkConnection': 'تحقّق من اتصالك بالإنترنت وحاول مرة أخرى.', 'error.failedShort': 'تعذّر تحميل أوقات الصلاة. تحقّق من الاتصال.',
    'ramadan.iftar': 'الإفطار',

    'athan.name': 'الأذان', 'athan.prayerTime': 'حان وقت صلاة {prayer}', 'athan.stop': 'إيقاف الأذان', 'athan.play': 'تشغيل الأذان',
    'athan.notifBody': '{time} • حان وقت صلاة {prayer}', 'athan.prayerDetails': 'تفاصيل الصلاة', 'athan.close': 'إغلاق',
    'athan.previewPlay': '🔊 استماع', 'athan.previewStop': '⏹ إيقاف', 'athan.previewError': 'تعذّر تشغيل الأذان. تحقّق من إعدادات الصوت.',

    'bell.label': 'أذان وتنبيه {prayer}: {state}', 'bell.on': 'مفعّل', 'bell.off': 'متوقف',
    'toast.alertOn': '{prayer}: الأذان والتنبيه مفعّلان', 'toast.alertOff': '{prayer}: بلا أذان ولا تنبيه',
    'toast.athanOnOpen': '{prayer}: يُرفع الأذان عندما يكون نمازي مفتوحًا', 'toast.athanOff': '{prayer}: الأذان متوقف',
    'toast.syncFailed': 'تعذّر تحديث التنبيهات. تحقّق من الاتصال وحاول مرة أخرى.',
    'toast.alertsOn': 'تم تفعيل تنبيهات الصلاة.{next} اضغط على الجرس لإيقاف صلاة معيّنة.', 'toast.next': ' القادمة: {prayer} الساعة {time}.',
    'toast.enableFailed': 'تعذّر تفعيل تنبيهات الصلاة.',
    'hint.text': 'احصل على تنبيهات الأذان حتى عندما يكون نمازي مغلقًا.', 'hint.turnOn': 'تفعيل',

    'onboarding.title': 'مرحبًا بك في نمازي', 'onboarding.subtitle': 'رفيقك الشخصي في الصلاة. أدخل موقعك لتحصل على أوقات صلاة دقيقة.',
    'onboarding.placeholder': 'المدينة أو الرمز البريدي أو العنوان', 'onboarding.detect': 'تحديد موقعي', 'onboarding.start': 'ابدأ',
    'nudge.text': 'أضف نمازي إلى الشاشة الرئيسية للحصول على أفضل تجربة.', 'nudge.how': 'كيف؟',
    'nudge.appStore': 'نمازي متوفر الآن على App Store.', 'nudge.get': 'تنزيل',

    'settings.title': 'الإعدادات', 'settings.location': 'الموقع', 'settings.yourCity': 'مدينتك',
    'settings.prayerTimes': 'أوقات الصلاة', 'settings.method': 'طريقة الحساب', 'settings.methodAuto': 'تلقائي (حسب الموقع)',
    'settings.methodHelpAuto': 'تختار الجهة المعتمدة في منطقتك.', 'settings.methodHelpUsing': 'المستخدمة حاليًا: {method}.',
    'settings.methodHelpChoose': 'اختر طريقة أخرى إذا كان مسجدك يعتمد طريقة مختلفة.', 'settings.methodHelpFixed': 'ستتبع الأوقات هذه الطريقة أينما كنت.',
    'settings.asr': 'وقت العصر', 'settings.asrStandard': 'الجمهور', 'settings.asrHanafi': 'الحنفي (عصر متأخر)',
    'settings.asrHelp': 'رأي الجمهور هو مذهب الشافعية والمالكية والحنابلة. والمذهب الحنفي منتشر في جنوب آسيا وتركيا وآسيا الوسطى.',
    'settings.adjust': 'ضبط الأوقات', 'settings.adjustHelp': 'قدّم الصلاة أو أخّرها بضع دقائق لتطابق مسجدك.',
    'settings.minutes': '{n} د', 'settings.earlier': '{prayer} قبل دقيقة', 'settings.later': '{prayer} بعد دقيقة',
    'settings.app': 'التطبيق', 'settings.language': 'اللغة', 'settings.languageAuto': 'تلقائي (لغة الهاتف)',
    'settings.clock': 'صيغة الوقت', 'settings.clockAuto': 'تلقائي (إعداد الهاتف)', 'settings.clock12': '١٢ ساعة (٥:٣٠ م)', 'settings.clock24': '٢٤ ساعة (١٧:٣٠)',
    'settings.appIcon': 'أيقونة الشاشة الرئيسية',
    'settings.standardIcon': 'استخدام الأيقونة الأصلية دائمًا',
    'settings.seasonalIcon': 'استخدام أيقونة رمضان خلال رمضان فقط',
    'settings.iconError': 'تعذّر تغيير الأيقونة. يُرجى المحاولة مرة أخرى.',
    'settings.theme': 'المظهر', 'settings.themeAuto': 'تلقائي (مظهر رمضان خلال رمضان)', 'settings.themeDefault': 'الافتراضي (أخضر)', 'settings.themeRamadan': 'رمضان (ذهبي)',
    'settings.themeSimple': 'بسيط (خط كبير، مريح للعين)', 'settings.themeKids': 'الأطفال (ملوّن وممتع)',
    'settings.athanVoice': 'صوت الأذان', 'settings.voiceDefault': 'الافتراضي', 'settings.athanLength': 'مدة الأذان', 'settings.athanFull': 'الأذان كاملًا', 'settings.athanShort': 'أذان قصير (١٥ ثانية)',
    'settings.keepScreen': 'إبقاء الشاشة مضاءة', 'settings.off': 'متوقف', 'settings.keepScreenOn': 'مفعّل أثناء فتح نمازي',
    'settings.keepScreenHelp': 'يمنع الشاشة من الإطفاء ليُرفع الأذان في كل صلاة. مفيد لهاتف أو جهاز لوحي موضوع على حامل.',
    'settings.alerts': 'تنبيهات الصلاة', 'settings.alertsTurnOn': 'تفعيل تنبيهات الصلاة', 'settings.alertsTurnOff': 'إيقاف تنبيهات الصلاة',
    'settings.alertsIntro': 'احصل على إشعار عند كل صلاة حتى عندما يكون نمازي مغلقًا. اضغط عليه لسماع الأذان.',
    'settings.alertsOnStatus': 'مفعّلة. سيصلك إشعار عند كل صلاة حتى عندما يكون نمازي مغلقًا. اضغط عليه لسماع الأذان.',
    'settings.alertsOnNext': 'مفعّلة. سيصلك إشعار عند كل صلاة حتى عندما يكون نمازي مغلقًا.{next}',
    'settings.alertsOff': 'تنبيهات الصلاة متوقفة على هذا الجهاز.',
    'settings.alertsBellsHelp': 'اختر الصلوات من الجرس بجانب كل صلاة في شاشة الصلاة.',
    'settings.alertsHomeScreen': 'أضِفه إلى الشاشة الرئيسية أولًا',
    'settings.alertsHomeScreenHelp': 'على آيفون وآيباد تعمل التنبيهات عندما يكون نمازي على الشاشة الرئيسية: اضغط مشاركة، ثم “إضافة إلى الشاشة الرئيسية”، وافتح نمازي من هناك.',
    'settings.alertsBlocked': 'الإشعارات محظورة', 'settings.alertsBlockedHelp': 'إشعارات نمازي محظورة. اسمح بها من إعدادات المتصفح أو الآيفون ثم عُد إلى هنا.',
    'settings.alertsError': 'تعذّر تغيير تنبيهات الصلاة. حاول مرة أخرى.', 'settings.enterCity': 'أدخل مدينتك أولًا.',
    'settings.needLocation': 'أدخل موقعًا لعرض أوقات الصلاة',
    'settings.notifUnsupported': 'غير مدعوم', 'settings.notifUnsupportedHelp': 'هذا المتصفح لا يدعم إشعارات الويب.',
    'settings.notifEnabled': 'الإشعارات مفعّلة', 'settings.notifEnabledHelp': 'إشعارات الصلاة مفعّلة على هذا الجهاز.',
    'settings.notifEnable': 'تفعيل الإشعارات', 'settings.notifBlockedHelp': 'الإشعارات محظورة. أعد تفعيلها من إعدادات المتصفح أو الآيفون.',
    'settings.notifHomeScreen': 'على الآيفون، تتطلب إشعارات الويب إضافة نمازي إلى الشاشة الرئيسية أولًا.',
    'settings.notifIntro': 'فعّل الإشعارات ليعرض نمازي تنبيه الصلاة أثناء فتحه.',
    'settings.notifNowOn': 'تم تفعيل إشعارات الصلاة على هذا الجهاز.', 'settings.notifWasBlocked': 'تم حظر الإشعارات. يمكنك تغيير ذلك لاحقًا من إعدادات المتصفح أو الآيفون.',

    'qibla.title': 'القبلة', 'qibla.finding': 'جارٍ تحديد موقعك…', 'qibla.findingSaved': 'جارٍ البحث عن موقعك المحفوظ…', 'qibla.start': 'تشغيل البوصلة',
    'qibla.calibrate': 'دقة البوصلة منخفضة. حرّك هاتفك على شكل الرقم 8 لمعايرتها.',
    'qibla.direction': 'اتجاه القبلة', 'qibla.distance': 'المسافة إلى مكة', 'qibla.useLocation': 'استخدم موقعي الحالي',
    'qibla.noLocation': 'لا يوجد موقع بعد', 'qibla.tapUseLocation': 'اضغط “استخدم موقعي الحالي” لمعرفة القبلة.',
    'qibla.gettingLocation': 'جارٍ تحديد موقعك الحالي…', 'qibla.currentLocation': 'موقعك الحالي', 'qibla.savedLocation': 'الموقع المحفوظ',
    'qibla.locationDenied': 'لم يُسمح بالوصول إلى الموقع. يمكنك السماح به من إعدادات المتصفح.',
    'qibla.locationFailed': 'تعذّر تحديد موقعك. حاول مرة أخرى في الخارج أو قرب نافذة.',
    'qibla.compassDenied': 'لم يُسمح باستخدام البوصلة. أغلق التطبيق وأعد فتحه للمحاولة مجددًا.', 'qibla.compassFailed': 'تعذّر تشغيل البوصلة.',
    'qibla.starting': 'جارٍ تشغيل البوصلة…', 'qibla.tapStart': 'اضغط “تشغيل البوصلة” ثم أمسك هاتفك بشكل مستوٍ.',
    'qibla.noCompass': 'لا توجد بوصلة في هذا الجهاز. اتجه {deg} ({point}) من الشمال الحقيقي، أو {mag} على البوصلة اليدوية.',
    'qibla.facing': 'أنت متجه نحو القبلة', 'qibla.turnRight': 'استدر يمينًا {deg}', 'qibla.turnLeft': 'استدر يسارًا {deg}',
    'qibla.declNone': 'الشمال المغناطيسي والحقيقي متطابقان هنا، فلا حاجة إلى تصحيح.',
    'qibla.declEast': 'مصحّح للشمال المغناطيسي، الذي يقع هنا {deg} شرق الشمال الحقيقي.', 'qibla.declWest': 'مصحّح للشمال المغناطيسي، الذي يقع هنا {deg} غرب الشمال الحقيقي.',
    'qibla.km': 'كم', 'qibla.mi': 'ميل',
    'qibla.tipsTitle': 'لأدق قراءة',
    'qibla.tip1': 'أمسك هاتفك مستويًا والشاشة للأعلى، وأعلاه متجه أمامك. استدر بجسمك كله حتى تصبح الكعبة تحت العلامة في الأعلى.',
    'qibla.tip2': 'ابتعد عن السيارات والدرابزين المعدني ومكبرات الصوت وأغطية الهاتف المغناطيسية، فهي تُضلّل البوصلة.',
    'qibla.tip3': 'إذا تذبذب الاتجاه، حرّك هاتفك على شكل الرقم 8 عدة مرات لإعادة المعايرة.',
    'qibla.tip4': 'يصحّح نمازي الفرق بين الشمال المغناطيسي والحقيقي في موقعك. ومع ذلك قد تخطئ بوصلة الهاتف ببضع درجات، ويكفي التوجه إلى جهة الكعبة عند عدم التيقن.',
    'compass.0': 'شمال', 'compass.1': 'شمال شرق', 'compass.2': 'شرق', 'compass.3': 'جنوب شرق', 'compass.4': 'جنوب', 'compass.5': 'جنوب غرب', 'compass.6': 'غرب', 'compass.7': 'شمال غرب',

    'guide.more': 'المزيد', 'guide.aboutSub': 'عن التطبيق والدعم', 'guide.title': "الدليل", 'guide.back': "الدليل", 'guide.basics': 'أساسيات الصلاة', 'guide.special': 'صلوات خاصة', 'guide.situations': 'حالات خاصة', 'guide.tools': 'الأدوات',
    'guide.qiblaSub': 'اعرف اتجاه الكعبة', 'guide.zakatSub': 'احسب زكاتك', 'guide.mirathSub': 'قسّم الميراث وفق الشريعة',
    'guide.englishNote': 'محتوى الدليل متاح بالإنجليزية حاليًا.',

    'tools.title': 'أدوات إسلامية', 'tools.intro': 'حاسبات مخصّصة للعبادة والحياة الإسلامية',
    'tools.zakat': 'الزكاة', 'tools.mirath': 'الميراث', 'tools.open': 'افتح الحاسبة', 'tools.soon': 'المزيد من الأدوات قريبًا، إن شاء الله.',
    'tools.zakatDesc': 'احسب زكاتك السنوية على المدخرات والذهب والفضة والاستثمارات وعروض التجارة — مع إرشاد واضح لكل فئة.',
    'tools.mirathDesc': 'احسب أنصبة الميراث الشرعية لأي تركة وفق علم الفرائض — حدّد الورثة واحصل على توزيع واضح.',

    'title.tasbih': "التسبيح - نمازي", 'tasbih.title': "التسبيح", 'tasbih.guideSub': "عُدّ أذكارك", 'tasbih.after': "أذكار بعد الصلاة", 'tasbih.noLimit': "بلا حد", 'tasbih.of': "من {n}", 'tasbih.step': "المرحلة {i} من {n}", 'tasbih.undo': "تراجع", 'tasbih.reset': "إعادة", 'tasbih.today': "اليوم: {n}", 'tasbih.tap': "اضغط على الدائرة للعدّ", 'tasbih.setDone': "اكتمل: {name}", 'tasbih.complete': "اكتملت الأذكار. تقبّل الله.", 'tasbih.again': "ابدأ من جديد", 'tasbih.target': "العدد", 'tasbih.countLabel': "العدد: {n}", 'tasbih.open': "افتح عدّاد التسبيح", 'tasbih.name.subhanallah': "سبحان الله", 'tasbih.name.alhamdulillah': "الحمد لله", 'tasbih.name.allahuakbar': "الله أكبر", 'tasbih.name.tahlil': "لا إله إلا الله", 'tasbih.name.istighfar': "أستغفر الله", 'tasbih.name.salawat': "الصلاة على النبي", 'tasbih.name.tahlilFull': "لا إله إلا الله وحده…", 'tasbih.m.subhanallah': "", 'tasbih.m.alhamdulillah': "", 'tasbih.m.allahuakbar': "", 'tasbih.m.tahlil': "", 'tasbih.m.istighfar': "", 'tasbih.m.salawat': "", 'tasbih.m.tahlilFull': "تمام المئة",
    'nav.quran': "القرآن", 'title.quran': "القرآن الكريم - نمازي", 'quran.title': "القرآن الكريم", 'quran.continue': "تابع القراءة", 'quran.start': "ابدأ القراءة", 'quran.startAgain': "ابدأ من جديد", 'quran.markRead': "تمت القراءة", 'quran.openSurah': "افتح السورة", 'quran.ayahOne': "الآية {a}", 'quran.ayahRange': "الآيات {a} إلى {b}", 'quran.progress': "قرأت {pct} من القرآن", 'quran.juz': "الجزء {n}", 'quran.khatms': "ختمات: {n}", 'quran.khatmDone': "أتممت ختم القرآن. تقبّل الله منك.", 'quran.placeSaved': "قرأت حتى {surah}، الآية {ayah}", 'quran.placeCleared': "أُزيل موضع القراءة", 'quran.undo': "تراجع", 'quran.offline': "اتصل بالإنترنت لتحميل هذه الآيات.", 'quran.search': "ابحث عن سورة", 'quran.noResults': "لا توجد سورة مطابقة", 'quran.ayahs': "{n} آية", 'quran.meccan': "مكية", 'quran.medinan': "مدنية", 'quran.read': "مقروءة", 'quran.reading': "تقرأ الآن", 'quran.surahN': "سورة رقم {n}", 'quran.allSurahs': "كل السور", 'quran.show': "عرض", 'quran.arabic': "العربية", 'quran.translit': "النطق اللاتيني", 'quran.translation': "التفسير", 'quran.textSize': "حجم الخط", 'quran.smaller': "خط أصغر", 'quran.bigger': "خط أكبر", 'quran.continueHere': "تابع من هنا", 'quran.loadFailed': "تعذّر تحميل السورة. تحقق من الاتصال وحاول مرة أخرى.", 'quran.unmark': "إلغاء تحديد الآية {ayah}", 'quran.markUpTo': "تحديد القراءة حتى الآية {ayah}", 'quran.surahDone': "تمت قراءة {surah}", 'quran.markSurah': "تحديد {surah} كمقروءة", 'quran.surahs': "السور", 'quran.translationBy': "التفسير: {name}", 'quran.source': "نص القرآن: Tanzil عبر alquran.cloud", 'quran.hideHome': "إخفاء من صفحة الصلاة", 'quran.homeHidden': "أُخفيت من صفحة الصلاة. يمكنك إظهارها من تبويب القرآن.", 'quran.showHome': "إظهار في صفحة الصلاة", 'quran.homeShown': "تظهر الآن في صفحة الصلاة", 'quran.listen': "استمع", 'quran.resume': "تابع الاستماع", 'quran.play': "تشغيل", 'quran.pause': "إيقاف مؤقت", 'quran.reciter': "القارئ", 'quran.audioFailed': "تعذّر تشغيل التلاوة. تحقق من الاتصال وحاول مرة أخرى.", 'quran.back10': "رجوع 10 ثوانٍ", 'quran.nextSurah': "السورة التالية", 'quran.closePlayer': "إيقاف وإغلاق", 'quran.position': "الموضع", 'quran.player': "مشغّل القرآن", 'quran.download': "تنزيل", 'quran.downloadSize': "تنزيل · {size}", 'quran.downloading': "جارٍ التنزيل {pct}", 'quran.waiting': "في الانتظار…", 'quran.downloaded': "تم التنزيل", 'quran.cancelDownload': "إلغاء التنزيل", 'quran.removeDownload': "حذف التنزيل", 'quran.removeConfirm': "حذف تلاوة {surah} المنزّلة ({size})؟", 'quran.downloadStarted': "جارٍ تنزيل {surah} ({size}). أبقِ تبويب القرآن مفتوحًا حتى ينتهي.", 'quran.downloadDone': "تم تنزيل {surah}. تعمل دون إنترنت.", 'quran.downloadFailed': "توقف التنزيل. تحقق من الاتصال وحاول مرة أخرى.", 'quran.noSpace': "لا توجد مساحة كافية على الهاتف.", 'quran.downloadsSummary': "السور المنزّلة للاستماع دون اتصال: {n} · {size}", 'quran.removeAll': "حذف الكل", 'quran.removeAllConfirm': "حذف كل التلاوات المنزّلة ({size})؟", 'quran.removed': "تم حذف التنزيل", 'quran.notDownloaded': "هذه السورة غير منزّلة. اتصل بالإنترنت لتشغيلها.", 'alerts.body': "حان وقت صلاة {prayer}. اضغط لسماع الأذان.", 'settings.alertsBlockedApp': "الإشعارات متوقفة لتطبيق نمازي. فعّلها من إعدادات الهاتف ثم عد إلى هنا.", 'settings.alertsExactHelp': "لسماع الأذان في وقته تمامًا، اسمح لنمازي بـ«المنبّهات والتذكيرات» في إعدادات الهاتف.", 'title.privacy': "سياسة الخصوصية - نمازي", 'privacy.title': "سياسة الخصوصية", 'alerts.timeFor': "حان وقت صلاة {prayer}.",
    'log.title': "سجل الصلاة", 'log.today': "اليوم: {n} من {total}", 'log.week': "آخر ٧ أيام: {n} من {total}", 'log.private': "محفوظ على هذا الهاتف فقط.", 'log.mark': "تحديد صلاة {prayer} كمؤدّاة", 'log.marked': "{prayer}: أُدّيت", 'log.toastOn': "تم تحديد صلاة {prayer} كمؤدّاة", 'log.toastOff': "أُلغي تحديد صلاة {prayer}", 'log.dayLabel': "{day}: {n} من 5",
    'guide.yours': "صلواتك", 'log.screenSub': "تابع الصلوات التي أدّيتها", 'log.month': "آخر ٤ أسابيع", 'log.month30': "آخر ٢٨ يومًا: {n} من {total}", 'log.howTo': "ضع علامة على الصلاة في شاشة الصلاة بعد أدائها، أو افتح الصلاة واضغط “تحديد كمؤدّاة”.", 'log.markButton': "تحديد كمؤدّاة", 'log.prayedButton': "أُدّيت · اضغط للتراجع", 'log.less': "أقل", 'log.more': "الخمس كلها",
    'about.title': 'حول', 'about.englishNote': 'هذه الصفحة متاحة بالإنجليزية حاليًا.',

    'duration.hms': '{h} س {m} د {s} ث', 'duration.hm': '{h} س {m} د',
    'hijri.era': 'هـ',
    'location.unsupported': 'متصفحك لا يدعم تحديد الموقع',
    'location.failed': 'تعذّر تحديد الموقع. ', 'location.denied': 'يرجى السماح بالوصول إلى الموقع.', 'location.unavailable': 'الموقع غير متاح.', 'location.timeout': 'انتهت المهلة.', 'location.tryAgain': 'حاول مرة أخرى.',
    'push.unavailable': 'تنبيهات الصلاة غير متاحة في هذا المتصفح.', 'push.blocked': 'الإشعارات محظورة. اسمح بها من إعدادات المتصفح أو الآيفون.', 'push.notAllowed': 'لم يُسمح بالإشعارات.',
},

// ------------------------------------------------------------ Bahasa Indonesia
id: {
    'nav.prayer': 'Salat', 'nav.guide': "Panduan", 'nav.qibla': 'Kiblat', 'nav.settings': 'Pengaturan', 'nav.tools': 'Alat', 'nav.about': 'Tentang',
    'nav.prayerTimes': 'Waktu Salat', 'nav.qiblaCompass': 'Kompas Kiblat', 'nav.moreTools': 'Alat Lainnya',
    'title.home': 'Nimazi - Teman Salat', 'title.settings': 'Pengaturan - Nimazi', 'title.guide': "Panduan - Nimazi", 'title.qibla': 'Kiblat - Nimazi', 'title.tools': 'Alat Islami - Nimazi', 'title.about': 'Tentang - Nimazi',

    'prayer.Fajr': 'Subuh', 'prayer.Dhuhr': 'Zuhur', 'prayer.Asr': 'Asar', 'prayer.Maghrib': 'Magrib', 'prayer.Isha': 'Isya',
    'ramadan.reminders': 'Pengingat Ramadan',
    'ramadan.suhoorBefore': 'Bangun sahur sebelum Subuh',
    'ramadan.iftarBefore': 'Pengingat berbuka sebelum Magrib',
    'ramadan.suhoorAlert': 'Waktunya sahur',
    'ramadan.iftarAlert': 'Bersiaplah untuk berbuka',
    'ramadan.reminderHelp': 'Notifikasi mengikuti waktu salat harian selama Ramadan. Mode hening atau Fokus dapat membisukannya. Buka Nimazi saat terhubung ke internet setidaknya seminggu sekali agar jadwal tetap diperbarui.',
    'ramadan.reminderError': 'Pengingat gagal dijadwalkan. Periksa koneksi internet dan coba lagi.',
    'ramadan.day': 'Ramadan · Hari ke-{n}',
    'ramadan.phase.suhoor': 'Sahur berakhir dalam',
    'ramadan.phase.iftar': 'Berbuka dalam',
    'ramadan.phase.now': 'Waktunya berbuka',
    'ramadan.phase.schedule': 'Durasi puasa',
    'ramadan.phase.sunset': 'Puasa berakhir',
    'ramadan.tarawih': 'Panduan Tarawih',
    'prayer.Imsak': 'Imsak', 'prayer.Sunrise': 'Terbit', 'prayer.Sunset': 'Terbenam',
    'prayer.desc.Fajr': 'Salat sebelum fajar. Bangunlah sebelum matahari terbit untuk salat dan mulai hari dengan berkah.',
    'prayer.desc.Dhuhr': 'Salat tengah hari. Jeda di tengah hari untuk kembali terhubung dengan Allah dan menyegarkan jiwa.',
    'prayer.desc.Asr': 'Salat sore. Dikerjakan di sore hari sebelum matahari mulai terbenam.',
    'prayer.desc.Maghrib': 'Salat saat matahari terbenam. Kerjakan tepat setelah matahari terbenam, saat berbuka puasa di bulan Ramadan.',
    'prayer.desc.Isha': 'Salat malam. Tutup hari Anda dengan ibadah dan perenungan sebelum tidur.',
    'rakat.requiredCount': '{n} rakaat (wajib)', 'rakat.Sunnah': 'Sunah', 'rakat.Fard': 'Fardu', 'rakat.Witr': 'Witir',
    'rakat.optional': 'Opsional', 'rakat.required': 'Wajib', 'rakat.count': '{n} rakaat',

    'common.loading': 'Memuat...', 'common.calculating': 'Menghitung...', 'common.dismiss': 'Tutup', 'common.cancel': 'Batal', 'common.save': 'Simpan', 'common.saving': 'Menyimpan…',
    'common.retry': 'Coba lagi', 'common.turningOn': 'Menyalakan…', 'common.turningOff': 'Mematikan…', 'common.by': 'oleh',

    'home.prevDay': 'Hari sebelumnya', 'home.nextDay': 'Hari berikutnya',
    'home.nextPrayer': 'Salat Berikutnya', 'home.prayerTime': 'Waktu Salat', 'home.timeRemaining': 'Sisa Waktu',
    'home.remaining': '{time} lagi', 'home.today': 'Hari ini', 'home.tomorrow': 'Besok', 'home.yesterday': 'Kemarin',
    'home.backToToday': 'Kembali ke Hari Ini', 'home.loadingTimes': 'Memuat waktu salat',
    'home.allComplete': 'Semua salat hari ini selesai', 'home.accepted': 'Semoga salat Anda diterima',
    'home.moonPhase': 'Fase Bulan', 'home.hijriUnavailable': 'Tanggal Hijriah tidak tersedia',
    'moon.new': 'Bulan Baru', 'moon.waxingCrescent': 'Sabit Awal', 'moon.firstQuarter': 'Kuartal Pertama', 'moon.full': 'Purnama', 'moon.lastQuarter': 'Kuartal Akhir', 'moon.waningCrescent': 'Sabit Akhir',
    'error.timeout': 'Koneksi terlalu lama — jaringan mungkin lambat', 'error.failed': 'Gagal memuat waktu salat',
    'error.checkConnection': 'Periksa koneksi internet Anda lalu coba lagi.', 'error.failedShort': 'Gagal memuat waktu salat. Periksa koneksi Anda.',
    'ramadan.iftar': 'Berbuka',

    'athan.name': 'Azan', 'athan.prayerTime': 'Waktu Salat {prayer}', 'athan.stop': 'Hentikan Azan', 'athan.play': 'Putar Azan',
    'athan.notifBody': '{time} • Waktunya salat {prayer}', 'athan.prayerDetails': 'Detail Salat', 'athan.close': 'Tutup',
    'athan.previewPlay': '🔊 Putar', 'athan.previewStop': '⏹ Hentikan', 'athan.previewError': 'Azan tidak dapat diputar. Periksa pengaturan audio Anda.',

    'bell.label': 'Azan dan pengingat {prayer}: {state}', 'bell.on': 'nyala', 'bell.off': 'mati',
    'toast.alertOn': '{prayer}: azan dan pengingat nyala', 'toast.alertOff': '{prayer}: tanpa azan dan pengingat',
    'toast.athanOnOpen': '{prayer}: azan berbunyi saat Nimazi terbuka', 'toast.athanOff': '{prayer}: azan mati',
    'toast.syncFailed': 'Pengingat gagal diperbarui. Periksa koneksi lalu coba lagi.',
    'toast.alertsOn': 'Pengingat salat nyala.{next} Ketuk lonceng untuk mematikan salat tertentu.', 'toast.next': ' Berikutnya: {prayer} pukul {time}.',
    'toast.enableFailed': 'Pengingat salat gagal dinyalakan.',
    'hint.text': 'Dapatkan pengingat azan meski Nimazi tertutup.', 'hint.turnOn': 'Nyalakan',

    'onboarding.title': 'Selamat datang di Nimazi', 'onboarding.subtitle': 'Teman salat pribadi Anda. Masukkan lokasi Anda untuk mendapatkan waktu salat yang akurat.',
    'onboarding.placeholder': 'Kota, kode pos, atau alamat', 'onboarding.detect': 'Deteksi lokasi saya', 'onboarding.start': 'Mulai',
    'nudge.text': 'Tambahkan Nimazi ke layar utama untuk pengalaman terbaik.', 'nudge.how': 'Caranya?',
    'nudge.appStore': 'Nimazi kini tersedia di App Store.', 'nudge.get': 'Unduh',

    'settings.title': 'Pengaturan', 'settings.location': 'Lokasi', 'settings.yourCity': 'Kota Anda',
    'settings.prayerTimes': 'Waktu Salat', 'settings.method': 'Metode Perhitungan', 'settings.methodAuto': 'Otomatis (sesuai lokasi)',
    'settings.methodHelpAuto': 'Memilih lembaga yang berlaku di wilayah Anda.', 'settings.methodHelpUsing': 'Saat ini: {method}.',
    'settings.methodHelpChoose': 'Pilih metode lain jika masjid Anda memakai metode berbeda.', 'settings.methodHelpFixed': 'Waktu akan mengikuti metode ini di mana pun Anda berada.',
    'settings.asr': 'Waktu Asar', 'settings.asrStandard': 'Standar', 'settings.asrHanafi': 'Hanafi (Asar lebih akhir)',
    'settings.asrHelp': 'Standar mengikuti mazhab Syafi\'i, Maliki, dan Hanbali. Hanafi umum di Asia Selatan, Turki, dan Asia Tengah.',
    'settings.adjust': 'Sesuaikan Waktu', 'settings.adjustHelp': 'Majukan atau mundurkan waktu salat beberapa menit agar sesuai dengan masjid Anda.',
    'settings.minutes': '{n} mnt', 'settings.earlier': '{prayer} satu menit lebih awal', 'settings.later': '{prayer} satu menit lebih akhir',
    'settings.app': 'Aplikasi', 'settings.language': 'Bahasa', 'settings.languageAuto': 'Otomatis (bahasa ponsel)',
    'settings.clock': 'Format Waktu', 'settings.clockAuto': 'Otomatis (pengaturan ponsel)', 'settings.clock12': '12 jam (5.30 PM)', 'settings.clock24': '24 jam (17.30)',
    'settings.appIcon': 'Ikon layar utama',
    'settings.standardIcon': 'Selalu gunakan ikon asli',
    'settings.seasonalIcon': 'Gunakan ikon Ramadan hanya selama Ramadan',
    'settings.iconError': 'Ikon gagal diubah. Silakan coba lagi.',
    'settings.theme': 'Tema', 'settings.themeAuto': 'Otomatis (tema Ramadan saat Ramadan)', 'settings.themeDefault': 'Bawaan (Hijau)', 'settings.themeRamadan': 'Ramadan (Emas)',
    'settings.themeSimple': 'Sederhana (teks besar, nyaman di mata)', 'settings.themeKids': 'Anak-anak (Ceria & Seru)',
    'settings.athanVoice': 'Suara Azan', 'settings.voiceDefault': 'Bawaan', 'settings.athanLength': 'Durasi Azan', 'settings.athanFull': 'Azan Lengkap', 'settings.athanShort': 'Azan Singkat (15 detik)',
    'settings.keepScreen': 'Layar Tetap Menyala', 'settings.off': 'Mati', 'settings.keepScreenOn': 'Nyala saat Nimazi terbuka',
    'settings.keepScreenHelp': 'Mencegah layar mati agar azan berbunyi di setiap waktu salat. Berguna untuk ponsel atau tablet di dudukan.',
    'settings.alerts': 'Pengingat Salat', 'settings.alertsTurnOn': 'Nyalakan Pengingat Salat', 'settings.alertsTurnOff': 'Matikan Pengingat Salat',
    'settings.alertsIntro': 'Dapatkan notifikasi di setiap waktu salat, meski Nimazi tertutup. Ketuk untuk mendengarkan azan.',
    'settings.alertsOnStatus': 'Nyala. Anda akan mendapat notifikasi di setiap waktu salat, meski Nimazi tertutup. Ketuk untuk mendengarkan azan.',
    'settings.alertsOnNext': 'Nyala. Anda akan mendapat notifikasi di setiap waktu salat, meski Nimazi tertutup.{next}',
    'settings.alertsOff': 'Pengingat salat mati di perangkat ini.',
    'settings.alertsBellsHelp': 'Pilih salat yang diingatkan lewat lonceng di samping setiap salat pada layar Salat.',
    'settings.alertsHomeScreen': 'Tambahkan ke Layar Utama Dulu',
    'settings.alertsHomeScreenHelp': 'Di iPhone dan iPad, pengingat berfungsi jika Nimazi ada di layar utama: ketuk Bagikan, lalu “Tambahkan ke Layar Utama”, dan buka Nimazi dari sana.',
    'settings.alertsBlocked': 'Notifikasi Diblokir', 'settings.alertsBlockedHelp': 'Notifikasi Nimazi diblokir. Izinkan di pengaturan browser atau iPhone, lalu kembali ke sini.',
    'settings.alertsError': 'Pengingat salat gagal diubah. Silakan coba lagi.', 'settings.enterCity': 'Masukkan kota Anda terlebih dahulu.',
    'settings.needLocation': 'Masukkan lokasi untuk melihat waktu salat',
    'settings.notifUnsupported': 'Tidak Didukung', 'settings.notifUnsupportedHelp': 'Browser ini tidak mendukung notifikasi web.',
    'settings.notifEnabled': 'Notifikasi Aktif', 'settings.notifEnabledHelp': 'Notifikasi salat aktif di perangkat ini.',
    'settings.notifEnable': 'Aktifkan Notifikasi', 'settings.notifBlockedHelp': 'Notifikasi diblokir. Aktifkan lagi di pengaturan browser atau iPhone.',
    'settings.notifHomeScreen': 'Di iPhone, notifikasi web memerlukan Nimazi ditambahkan ke layar utama terlebih dahulu.',
    'settings.notifIntro': 'Aktifkan notifikasi agar Nimazi dapat menampilkan pengingat salat saat aplikasi terbuka.',
    'settings.notifNowOn': 'Notifikasi salat kini aktif di perangkat ini.', 'settings.notifWasBlocked': 'Notifikasi diblokir. Anda dapat mengubahnya nanti di pengaturan browser atau iPhone.',

    'qibla.title': 'Kiblat', 'qibla.finding': 'Mencari lokasi Anda…', 'qibla.findingSaved': 'Mencari lokasi tersimpan…', 'qibla.start': 'Mulai kompas',
    'qibla.calibrate': 'Akurasi kompas rendah. Gerakkan ponsel membentuk angka 8 untuk kalibrasi.',
    'qibla.direction': 'Arah kiblat', 'qibla.distance': 'Jarak ke Makkah', 'qibla.useLocation': 'Gunakan lokasi saya saat ini',
    'qibla.noLocation': 'Belum ada lokasi', 'qibla.tapUseLocation': 'Ketuk “Gunakan lokasi saya saat ini” untuk menemukan kiblat.',
    'qibla.gettingLocation': 'Mengambil lokasi Anda saat ini…', 'qibla.currentLocation': 'Lokasi Anda saat ini', 'qibla.savedLocation': 'Lokasi tersimpan',
    'qibla.locationDenied': 'Izin lokasi ditolak. Anda dapat mengizinkannya di pengaturan browser.',
    'qibla.locationFailed': 'Lokasi tidak ditemukan. Coba lagi di luar ruangan atau dekat jendela.',
    'qibla.compassDenied': 'Izin kompas ditolak. Tutup dan buka kembali aplikasi untuk mencoba lagi.', 'qibla.compassFailed': 'Kompas gagal dimulai.',
    'qibla.starting': 'Memulai kompas…', 'qibla.tapStart': 'Ketuk “Mulai kompas”, lalu pegang ponsel mendatar.',
    'qibla.noCompass': 'Perangkat ini tidak memiliki kompas. Hadap {deg} ({point}) dari utara sejati, atau {mag} pada kompas genggam.',
    'qibla.facing': 'Anda menghadap kiblat', 'qibla.turnRight': 'Putar ke kanan {deg}', 'qibla.turnLeft': 'Putar ke kiri {deg}',
    'qibla.declNone': 'Utara magnetik dan utara sejati sejajar di sini, jadi tidak perlu koreksi.',
    'qibla.declEast': 'Dikoreksi untuk utara magnetik, yang di sini {deg} ke timur dari utara sejati.', 'qibla.declWest': 'Dikoreksi untuk utara magnetik, yang di sini {deg} ke barat dari utara sejati.',
    'qibla.km': 'km', 'qibla.mi': 'mil',
    'qibla.tipsTitle': 'Agar arah akurat',
    'qibla.tip1': 'Pegang ponsel mendatar, layar menghadap ke atas, dengan bagian atas mengarah ke depan. Putar seluruh badan hingga Ka\'bah berada di bawah penanda di atas.',
    'qibla.tip2': 'Jauhi mobil, pagar logam, pengeras suara, dan casing ponsel bermagnet. Benda-benda itu mengganggu kompas.',
    'qibla.tip3': 'Jika arah terus berubah, gerakkan ponsel membentuk angka 8 beberapa kali untuk kalibrasi ulang.',
    'qibla.tip4': 'Nimazi menyesuaikan selisih antara utara magnetik dan utara sejati di lokasi Anda. Kompas ponsel tetap bisa meleset beberapa derajat, dan menghadap ke arah Ka\'bah secara umum sudah cukup bila tidak yakin.',
    'compass.0': 'Utara', 'compass.1': 'Timur Laut', 'compass.2': 'Timur', 'compass.3': 'Tenggara', 'compass.4': 'Selatan', 'compass.5': 'Barat Daya', 'compass.6': 'Barat', 'compass.7': 'Barat Laut',

    'guide.more': 'Lainnya', 'guide.aboutSub': 'Tentang aplikasi dan dukungan', 'guide.title': "Panduan", 'guide.back': "Panduan", 'guide.basics': 'Dasar Salat', 'guide.special': 'Salat Khusus', 'guide.situations': 'Keadaan Khusus', 'guide.tools': 'Alat',
    'guide.qiblaSub': 'Temukan arah Ka\'bah', 'guide.zakatSub': 'Hitung zakat Anda', 'guide.mirathSub': 'Bagi warisan menurut hukum Islam',
    'guide.englishNote': 'Isi panduan saat ini masih dalam bahasa Inggris.',

    'tools.title': 'Alat Islami', 'tools.intro': 'Kalkulator khusus untuk ibadah dan kehidupan Islami',
    'tools.zakat': 'Zakat', 'tools.mirath': 'Waris', 'tools.open': 'Buka Kalkulator', 'tools.soon': 'Alat lainnya segera hadir, insyaallah.',
    'tools.zakatDesc': 'Hitung kewajiban zakat tahunan atas tabungan, emas, perak, investasi, dan aset usaha — dengan panduan jelas untuk setiap kategori.',
    'tools.mirathDesc': 'Hitung bagian warisan Islam untuk harta apa pun sesuai ilmu faraid — tentukan ahli waris dan dapatkan rincian yang jelas.',

    'title.tasbih': "Tasbih - Nimazi", 'tasbih.title': "Tasbih", 'tasbih.guideSub': "Hitung zikir Anda", 'tasbih.after': "Setelah Salat", 'tasbih.noLimit': "Tanpa batas", 'tasbih.of': "dari {n}", 'tasbih.step': "Tahap {i} dari {n}", 'tasbih.undo': "Urungkan", 'tasbih.reset': "Ulang", 'tasbih.today': "Hari ini: {n}", 'tasbih.tap': "Ketuk lingkaran untuk menghitung", 'tasbih.setDone': "{name} selesai", 'tasbih.complete': "Semua selesai. Semoga Allah menerimanya.", 'tasbih.again': "Mulai lagi", 'tasbih.target': "Target", 'tasbih.countLabel': "Hitungan: {n}", 'tasbih.open': "Buka penghitung tasbih", 'tasbih.name.subhanallah': "Subhanallah", 'tasbih.name.alhamdulillah': "Alhamdulillah", 'tasbih.name.allahuakbar': "Allahu Akbar", 'tasbih.name.tahlil': "La ilaha illallah", 'tasbih.name.istighfar': "Astaghfirullah", 'tasbih.name.salawat': "Selawat", 'tasbih.name.tahlilFull': "La ilaha illallahu wahdahu…", 'tasbih.m.subhanallah': "Mahasuci Allah", 'tasbih.m.alhamdulillah': "Segala puji bagi Allah", 'tasbih.m.allahuakbar': "Allah Mahabesar", 'tasbih.m.tahlil': "Tiada tuhan selain Allah", 'tasbih.m.istighfar': "Aku memohon ampun kepada Allah", 'tasbih.m.salawat': "Ya Allah, limpahkan selawat kepada Muhammad", 'tasbih.m.tahlilFull': "Tiada tuhan selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan pujian, dan Dia Mahakuasa atas segala sesuatu.",
    'nav.quran': "Al-Qur'an", 'title.quran': "Al-Qur'an - Nimazi", 'quran.title': "Al-Qur'an", 'quran.continue': "Lanjutkan membaca", 'quran.start': "Mulai membaca", 'quran.startAgain': "Mulai lagi", 'quran.markRead': "Tandai sudah dibaca", 'quran.openSurah': "Buka surah", 'quran.ayahOne': "Ayat {a}", 'quran.ayahRange': "Ayat {a}–{b}", 'quran.progress': "{pct} Al-Qur'an sudah dibaca", 'quran.juz': "Juz {n}", 'quran.khatms': "Khatam {n}×", 'quran.khatmDone': "Anda telah mengkhatamkan Al-Qur'an. Semoga Allah menerimanya.", 'quran.placeSaved': "Dibaca sampai {surah}, ayat {ayah}", 'quran.placeCleared': "Posisi baca dihapus", 'quran.undo': "Urungkan", 'quran.offline': "Sambungkan ke internet untuk memuat ayat ini.", 'quran.search': "Cari surah", 'quran.noResults': "Surah tidak ditemukan", 'quran.ayahs': "{n} ayat", 'quran.meccan': "Makkiyah", 'quran.medinan': "Madaniyah", 'quran.read': "Sudah dibaca", 'quran.reading': "Sedang dibaca", 'quran.surahN': "Surah ke-{n}", 'quran.allSurahs': "Semua surah", 'quran.show': "Tampilkan", 'quran.arabic': "Arab", 'quran.translit': "Transliterasi", 'quran.translation': "Terjemahan", 'quran.textSize': "Ukuran teks", 'quran.smaller': "Teks lebih kecil", 'quran.bigger': "Teks lebih besar", 'quran.continueHere': "Lanjutkan di sini", 'quran.loadFailed': "Surah ini tidak dapat dimuat. Periksa koneksi lalu coba lagi.", 'quran.unmark': "Batalkan tanda ayat {ayah}", 'quran.markUpTo': "Tandai sudah dibaca sampai ayat {ayah}", 'quran.surahDone': "{surah} sudah dibaca", 'quran.markSurah': "Tandai {surah} sudah dibaca", 'quran.surahs': "Daftar surah", 'quran.translationBy': "Terjemahan: {name}", 'quran.source': "Teks Al-Qur'an: Tanzil, melalui alquran.cloud", 'quran.hideHome': "Sembunyikan dari layar Salat", 'quran.homeHidden': "Disembunyikan dari layar Salat. Tampilkan lagi dari tab Al-Qur'an.", 'quran.showHome': "Tampilkan di layar Salat", 'quran.homeShown': "Ditampilkan di layar Salat", 'quran.listen': "Dengarkan", 'quran.resume': "Lanjutkan", 'quran.play': "Putar", 'quran.pause': "Jeda", 'quran.reciter': "Qari", 'quran.audioFailed': "Murotal tidak dapat diputar. Periksa koneksi lalu coba lagi.", 'quran.back10': "Mundur 10 detik", 'quran.nextSurah': "Surah berikutnya", 'quran.closePlayer': "Hentikan dan tutup", 'quran.position': "Posisi", 'quran.player': "Pemutar Al-Qur'an", 'quran.download': "Unduh", 'quran.downloadSize': "Unduh · {size}", 'quran.downloading': "Mengunduh {pct}", 'quran.waiting': "Menunggu…", 'quran.downloaded': "Sudah diunduh", 'quran.cancelDownload': "Batalkan unduhan", 'quran.removeDownload': "Hapus unduhan", 'quran.removeConfirm': "Hapus murotal {surah} yang diunduh ({size})?", 'quran.downloadStarted': "Mengunduh {surah} ({size}). Biarkan tab Al-Qur'an terbuka sampai selesai.", 'quran.downloadDone': "{surah} sudah diunduh. Bisa diputar tanpa internet.", 'quran.downloadFailed': "Unduhan terhenti. Periksa koneksi lalu coba lagi.", 'quran.noSpace': "Penyimpanan ponsel tidak cukup.", 'quran.downloadsSummary': "Surah yang diunduh untuk offline: {n} · {size}", 'quran.removeAll': "Hapus semua", 'quran.removeAllConfirm': "Hapus semua murotal yang diunduh ({size})?", 'quran.removed': "Unduhan dihapus", 'quran.notDownloaded': "Surah ini belum diunduh. Sambungkan ke internet untuk memutarnya.", 'alerts.body': "Waktunya salat {prayer}. Ketuk untuk mendengarkan azan.", 'settings.alertsBlockedApp': "Notifikasi Nimazi dimatikan. Nyalakan di Pengaturan ponsel, lalu kembali ke sini.", 'settings.alertsExactHelp': "Agar azan tepat waktu, izinkan “Alarm & pengingat” untuk Nimazi di Pengaturan ponsel.", 'title.privacy': "Kebijakan Privasi - Nimazi", 'privacy.title': "Kebijakan Privasi", 'alerts.timeFor': "Waktunya salat {prayer}.",
    'log.title': "Catatan salat", 'log.today': "Hari ini: {n} dari {total}", 'log.week': "7 hari terakhir: {n} dari {total}", 'log.private': "Hanya tersimpan di ponsel ini.", 'log.mark': "Tandai {prayer} sudah dikerjakan", 'log.marked': "{prayer}: sudah dikerjakan", 'log.toastOn': "{prayer} ditandai sudah dikerjakan", 'log.toastOff': "Tanda {prayer} dihapus", 'log.dayLabel': "{day}: {n} dari 5",
    'guide.yours': "Salat Anda", 'log.screenSub': "Catat salat yang sudah dikerjakan", 'log.month': "4 minggu terakhir", 'log.month30': "28 hari terakhir: {n} dari {total}", 'log.howTo': "Centang salat di layar Salat setelah mengerjakannya, atau buka salat itu lalu ketuk “Tandai sudah dikerjakan”.", 'log.markButton': "Tandai sudah dikerjakan", 'log.prayedButton': "Sudah dikerjakan · ketuk untuk batal", 'log.less': "Sedikit", 'log.more': "Kelima-limanya",
    'about.title': 'Tentang', 'about.englishNote': 'Halaman ini saat ini masih dalam bahasa Inggris.',

    'duration.hms': '{h} j {m} mnt {s} dtk', 'duration.hm': '{h} j {m} mnt',
    'hijri.era': 'H',
    'location.unsupported': 'Browser Anda tidak mendukung geolokasi',
    'location.failed': 'Lokasi tidak dapat dideteksi. ', 'location.denied': 'Aktifkan izin lokasi.', 'location.unavailable': 'Lokasi tidak tersedia.', 'location.timeout': 'Waktu permintaan habis.', 'location.tryAgain': 'Silakan coba lagi.',
    'push.unavailable': 'Pengingat salat tidak tersedia di browser ini.', 'push.blocked': 'Notifikasi diblokir. Izinkan di pengaturan browser atau iPhone.', 'push.notAllowed': 'Notifikasi tidak diizinkan.',
},
};

// Islamic month names (1–12). English uses the API's transliteration.
const HIJRI_MONTHS = {
    bn: ['মহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'],
    ur: ['محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'],
    ar: ['المحرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
    id: ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'],
};

// ==================== LANGUAGE ====================

function resolveLanguage(pref) {
    if (pref && pref !== 'auto' && LANGUAGES[pref]) return pref;
    for (const tag of (navigator.languages || [navigator.language || 'en'])) {
        const base = String(tag).toLowerCase().split('-')[0];
        if (LANGUAGES[base]) return base;
    }
    return 'en';
}

const APP_LANG = resolveLanguage(loadSettingsFromStorage().language);
const APP_LOCALE = LANGUAGES[APP_LANG].locale;

function t(key, vars) {
    let s = (I18N[APP_LANG] && I18N[APP_LANG][key]) ?? I18N.en[key];
    if (s === undefined) { console.warn('[i18n] missing key:', key); return key; }
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return s;
}

// Prayer name in the app language (keys: Fajr, Dhuhr, Asr, Maghrib, Isha, Imsak, Sunrise, Sunset)
function prayerLabel(key) {
    return I18N.en['prayer.' + key] ? t('prayer.' + key) : key;
}

// ==================== FORMATTING ====================

// 12- or 24-hour, from Settings → Time Format ('auto' follows the phone)
function use24HourClock() {
    const pref = loadSettingsFromStorage().clock;
    if (pref === '24') return true;
    if (pref === '12') return false;
    try {
        const opts = new Intl.DateTimeFormat(navigator.language || 'en-US', { hour: 'numeric' }).resolvedOptions();
        return opts.hourCycle ? (opts.hourCycle === 'h23' || opts.hourCycle === 'h24') : opts.hour12 === false;
    } catch (e) { return false; }
}

const CLOCK_24 = use24HourClock();

function formatNumber(n, opts) {
    return new Intl.NumberFormat(APP_LOCALE, opts).format(n);
}

/** Clock time for a Date, e.g. "5:43 PM" / "17:43" / "১৭:৪৩" */
function formatClock(date, { timeZone, pad = false } = {}) {
    const opts = { hour: pad ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: CLOCK_24 ? 'h23' : 'h12' };
    if (timeZone) opts.timeZone = timeZone;
    return new Intl.DateTimeFormat(APP_LOCALE, opts).format(date);
}

/** "HH:MM" prayer time from the API → localised clock time */
function formatTimeOfDay(hhmm) {
    const [h, m] = String(hhmm).split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
    return formatClock(new Date(Date.UTC(2000, 0, 1, h, m)), { timeZone: 'UTC' });
}

function formatLongDate(date, { timeZone } = {}) {
    const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    if (timeZone) opts.timeZone = timeZone;
    return new Intl.DateTimeFormat(APP_LOCALE, opts).format(date);
}

function formatShortDate(date, withYear) {
    return new Intl.DateTimeFormat(APP_LOCALE, { weekday: 'short', month: 'short', day: 'numeric', year: withYear ? 'numeric' : undefined }).format(date);
}

/** Hijri date from the Aladhan hijri object (day, month.number, month.en, year) */
function formatHijri(h) {
    const day = formatNumber(Number(h.day), { useGrouping: false });
    const year = formatNumber(Number(h.year), { useGrouping: false });
    const num = Number(h.month && h.month.number);
    const month = APP_LANG === 'en' || !HIJRI_MONTHS[APP_LANG] || !num ? (h.month && h.month.en) : HIJRI_MONTHS[APP_LANG][num - 1];
    return `${day} ${month} ${year} ${t('hijri.era')}`;
}

/** Countdown, e.g. "5h 23m 56s" in the app language */
function formatDuration(ms, { seconds = true } = {}) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = formatNumber(Math.floor(total / 3600)), m = formatNumber(Math.floor((total % 3600) / 60)), s = formatNumber(total % 60);
    return t(seconds ? 'duration.hms' : 'duration.hm', { h, m, s });
}

function formatDegrees(deg) {
    return `${formatNumber(Math.round(deg))}°`;
}

// ==================== PAGE ====================

// Direction + language before first paint; language font loaded on demand.
(function setupDocumentLanguage() {
    const lang = LANGUAGES[APP_LANG];
    document.documentElement.lang = APP_LANG;
    document.documentElement.dir = lang.dir;
    if (lang.font) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${lang.font}&display=swap`;
        document.head.appendChild(link);
        document.documentElement.style.setProperty('--lang-font', `'${lang.family}'`);
    }
})();

/** Replace static text marked with data-i18n* attributes. */
function applyI18n(root = document) {
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder)));
    root.querySelectorAll('[data-i18n-title]').forEach(el => el.setAttribute('title', t(el.dataset.i18nTitle)));
    root.querySelectorAll('[data-i18n-note]').forEach(el => {   // "available in English" notes: hidden in English
        const text = t(el.dataset.i18nNote);
        el.textContent = text;
        el.hidden = !text;
    });
}
