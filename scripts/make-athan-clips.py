#!/usr/bin/env python3
"""
Notification sounds for the iOS and Android apps, made from athan/*.mp3.

Phones play a notification's sound from a file inside the app, and iOS only
plays sounds up to 30 seconds (anything longer gets the default chime). So
each Athan voice becomes a 29-second clip that fades out:

  iOS:     ios/App/App/Sounds/athan_<voice>.caf        (IMA4, in the app bundle)
  Android: android/app/src/main/res/raw/athan_<voice>.m4a   (AAC)

Android also plays the whole Athan at prayer time (com.nimazi.app.athan), so
the full recordings are copied too: res/raw/athan_full_<voice>.mp3

Uses macOS's afconvert (no other tools needed). Run from the repo root:
  python3 scripts/make-athan-clips.py
"""
import array, os, re, shutil, subprocess, sys, tempfile, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'athan')
IOS_OUT = os.path.join(ROOT, 'ios', 'App', 'App', 'Sounds')
ANDROID_OUT = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res', 'raw')
CLIP_SECONDS = 29.0     # iOS limit is 30
FADE_SECONDS = 2.5


def voice_key(filename):
    """'Al-Hussaini.mp3' -> 'al_hussaini' (Android resource names: a-z, 0-9, _)."""
    return re.sub(r'[^a-z0-9]+', '_', os.path.splitext(filename)[0].lower()).strip('_')


def run(*args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def make_clip(mp3, wav_out):
    """Decode, keep the first CLIP_SECONDS, fade out the end."""
    with tempfile.TemporaryDirectory() as tmp:
        full = os.path.join(tmp, 'full.wav')
        run('afconvert', '-f', 'WAVE', '-d', 'LEI16', mp3, full)
        with wave.open(full, 'rb') as w:
            ch, width, rate = w.getnchannels(), w.getsampwidth(), w.getframerate()
            frames = w.readframes(min(w.getnframes(), int(CLIP_SECONDS * rate)))
    samples = array.array('h', frames)
    total = len(samples) // ch
    fade = int(FADE_SECONDS * rate)
    for i in range(max(0, total - fade), total):
        gain = (total - i) / fade
        for c in range(ch):
            samples[i * ch + c] = int(samples[i * ch + c] * gain)
    with wave.open(wav_out, 'wb') as w:
        w.setnchannels(ch)
        w.setsampwidth(width)
        w.setframerate(rate)
        w.writeframes(samples.tobytes())
    return total / rate


def main():
    os.makedirs(IOS_OUT, exist_ok=True)
    os.makedirs(ANDROID_OUT, exist_ok=True)
    for name in sorted(os.listdir(SRC)):
        if not name.lower().endswith('.mp3'):
            continue
        key = voice_key(name)
        with tempfile.TemporaryDirectory() as tmp:
            clip = os.path.join(tmp, 'clip.wav')
            secs = make_clip(os.path.join(SRC, name), clip)
            run('afconvert', '-f', 'caff', '-d', 'ima4', clip, os.path.join(IOS_OUT, f'athan_{key}.caf'))
            run('afconvert', '-f', 'm4af', '-d', 'aac', clip, os.path.join(ANDROID_OUT, f'athan_{key}.m4a'))
        shutil.copyfile(os.path.join(SRC, name), os.path.join(ANDROID_OUT, f'athan_full_{key}.mp3'))
        print(f'{name:24} -> athan_{key}  ({secs:.1f} s) + athan_full_{key}.mp3')


if __name__ == '__main__':
    sys.exit(main())
