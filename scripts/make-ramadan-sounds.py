"""Generate non-musical notification pulses with the macOS audio converter."""
import math
import subprocess
import tempfile
import wave
from array import array
from pathlib import Path

root = Path(__file__).resolve().parents[1]
rate = 22050


def render(name, repeats, frequency):
    samples = array('h')
    for i in range(int(rate * (2 * repeats - 0.8))):
        time = i / rate
        pulse = time % 2
        elapsed = pulse % 0.4
        envelope = min(1, elapsed / 0.012) * math.exp(-10 * elapsed)
        if pulse >= 0.8:
            envelope = 0
        amplitude = min(1, 0.4 + time / 14) if repeats > 1 else 0.6
        phase = 2 * math.pi * frequency * elapsed
        samples.append(int(24000 * amplitude * envelope * (math.sin(phase) + 0.2 * math.sin(2 * phase))))
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / 'pulses.wav'
        with wave.open(str(source), 'wb') as audio:
            audio.setparams((1, 2, rate, 0, 'NONE', 'NONE'))
            audio.writeframes(samples.tobytes())
        for fmt, codec, path in [('caff', 'ima4', 'ios/App/App/Sounds/' + name + '.caf'),
                                 ('m4af', 'aac', 'android/app/src/main/res/raw/' + name + '.m4a')]:
            subprocess.run(['afconvert', '-f', fmt, '-d', codec, source, root / path], check=True)


render('ramadan_suhoor', 12, 820)
render('ramadan_iftar', 1, 660)
