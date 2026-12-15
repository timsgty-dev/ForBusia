"""
The things of the film «Одолжил» (src/lib/yadvigaFilm): the clock, the switch,
the steps, the lid, the note, the window, the steps on
the roofs. The app plays the result, src/assets/quest/theme/yadviga-sounds.aac.

    python scripts/yadviga-sounds.py out.wav
    ffmpeg -i out.wav -c:a aac -b:a 128k src/assets/quest/theme/yadviga-sounds.aac

The seconds are the same as in src/lib/yadvigaFilm/times.ts.
"""

import sys
import wave

import numpy as np

RATE = 44100
DARK, SHADOW, PLATE, PAST, LID = 4.45, 4.95, 6.6, 7.6, 8.9
NOTE, BOW, REACH, HOLD, DROP, SCREW = 11.45, 12.6, 14.4, 16.0, 18.6, 19.4
BURST, ROOFS, DAWN, JAR = 21.45, 22.7, 25.5, 28.0
LENGTH = 32.28

rng = np.random.default_rng(2208)
out = np.zeros((2, int(LENGTH * RATE) + RATE))


def add(at, sound, loud=1.0, pan=0.0):
    i = int(at * RATE)
    sound = sound[: out.shape[1] - i]
    left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    out[0, i : i + len(sound)] += sound * loud * left * 1.41
    out[1, i : i + len(sound)] += sound * loud * right * 1.41


def time(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def env(seconds, attack, decay):
    t = time(seconds)
    return np.minimum(t / max(attack, 1e-4), 1) * np.exp(-np.maximum(t - attack, 0) / decay)


def band(sound, low, high):
    spectrum = np.fft.rfft(sound)
    f = np.fft.rfftfreq(len(sound), 1 / RATE)
    spectrum[(f < low) | (f > high)] = 0
    return np.fft.irfft(spectrum, len(sound))


def noise(seconds):
    return rng.uniform(-1, 1, int(seconds * RATE))


def tone(seconds, freq, to=None):
    t = time(seconds)
    f = np.full_like(t, freq) if to is None else freq * (to / freq) ** (t / seconds)
    return np.sin(2 * np.pi * np.cumsum(f) / RATE)


def tick(tock):
    s = band(noise(0.06), 1400 if tock else 2000, 4200) * env(0.06, 0.001, 0.008)
    s[: int(0.05 * RATE)] += tone(0.05, 900 if tock else 1150) * env(0.05, 0.001, 0.01) * 0.3
    return s


def click():
    return band(noise(0.05), 2000, 7000) * env(0.05, 0.0005, 0.006) + tone(0.05, 180) * env(0.05, 0.001, 0.01) * 0.4






def rustle(seconds):
    t = time(seconds)
    grains = band(noise(seconds), 600, 5000)
    shape = np.abs(rng.standard_normal(len(t))) ** 0
    shape = np.convolve(rng.uniform(0, 1, len(t)) ** 6, np.ones(400) / 400, "same") * 5
    return grains * np.clip(shape, 0, 1) * np.sin(np.pi * t / seconds)


def whoosh(seconds, low, high):
    t = time(seconds)
    parts = []
    n = 8
    chunk = len(t) // n
    for i in range(n):
        f = low + (high - low) * (i / n)
        parts.append(band(noise(chunk / RATE), f * 0.6, f * 1.6))
    s = np.concatenate(parts)
    t = time(len(s) / RATE)
    return s * np.sin(np.pi * t / t[-1]) ** 2


def step(muffled=False):
    # only the crunch of snow or a soft sole, no boom
    if muffled:
        return band(noise(0.12), 500, 2500) * env(0.12, 0.004, 0.025)
    s = band(noise(0.16), 1200, 6000) * env(0.16, 0.002, 0.035)
    return s + band(noise(0.16), 400, 1200) * env(0.16, 0.002, 0.02) * 0.5


def ratchet(seconds, rate):
    # the thread of a metal lid: a row of tiny dry clicks
    out = np.zeros(int(seconds * RATE))
    at = 0.0
    while at < seconds - 0.03:
        click = band(noise(0.02), 3000, 9000) * env(0.02, 0.0003, 0.003)
        i = int(at * RATE)
        out[i : i + len(click)] += click * rng.uniform(0.5, 1)
        at += 1 / rate * rng.uniform(0.7, 1.3)
    return out * np.sin(np.pi * time(seconds) / seconds) ** 0.5


def tap():
    # paper lands on glass
    return band(noise(0.06), 1500, 6000) * env(0.06, 0.001, 0.01)


def knock():
    # the frame hits the wall, the panes rattle
    s = band(noise(0.5), 300, 3000) * env(0.5, 0.001, 0.03)
    for ratio, level in [(1, 1), (2.7, 0.5), (5.1, 0.25)]:
        s += tone(0.5, 2300 * ratio) * env(0.5, 0.001, 0.05) * level * 0.25
    return s


def clink():
    s = np.zeros(int(0.8 * RATE))
    for ratio, level in [(1, 1), (2.32, 0.5), (4.25, 0.3), (6.8, 0.15)]:
        s += tone(0.8, 1850 * ratio) * env(0.8, 0.0005, 0.12 / ratio ** 0.5) * level
    return s * 0.4 + band(noise(0.8), 3000, 9000) * env(0.8, 0.0005, 0.004)






# the clock: loud in the warm kitchen, quieter later, every beat
for second in range(0, 31):
    loud = 0.5 if second < DARK else 0.22 if second < NOTE else 0.12 if second < BURST else 0.2 if second >= DAWN else 0
    if loud:
        add(second, tick(second % 2 == 1), loud, 0.5)

# the room tone: a low hum of the night, the wind in the gap of the window
add(0, band(noise(LENGTH), 200, 700) * 0.025)
t = time(LENGTH)
wind = band(noise(LENGTH), 300, 1400) * (0.3 + 0.7 * np.sin(2 * np.pi * 0.21 * t) ** 2)
level = np.interp(t, [0, DARK, DARK + 1, BURST - 0.3, BURST, BURST + 0.4, DAWN, DAWN + 2, LENGTH], [0.04, 0.04, 0.09, 0.09, 0.09, 0.3, 0.08, 0.02, 0.02])
add(0, wind * level, 1, -0.5)

# the light goes out
add(DARK - 0.04, click(), 0.9, 0.2)

# soft steps of somebody careful
for at, pan in [(SHADOW + 0.3, -0.6), (SHADOW + 1.0, -0.4), (PAST + 0.2, 0.2), (PAST + 0.8, 0.4)]:
    add(at, step(True), 0.4, pan)

# the lid is unscrewed: four turns of the thread, then a little pop of air
for i in range(4):
    add(LID + 0.45 + i * 0.5, ratchet(0.36, 38), 0.45, 0.1)
add(NOTE - 0.65, band(noise(0.05), 2500, 8000) * env(0.05, 0.001, 0.01), 0.4)

# the bow: the coat rustles
add(BOW + 0.2, rustle(0.6), 0.35, -0.2)
add(BOW + 1.1, rustle(0.5), 0.3, -0.1)
add(REACH + 0.3, step(True), 0.35, 0.3)

# the folded note in his fingers, then into the jar
add(HOLD + 0.2, rustle(0.35), 0.4, 0)
add(DROP, whoosh(0.4, 900, 3000), 0.12, 0)
add(DROP + 0.48, clink(), 0.45, 0)
add(DROP + 0.5, tap(), 0.5, 0)

# the lid back on, softly
add(SCREW + 0.45, band(noise(0.04), 2500, 8000) * env(0.04, 0.001, 0.008), 0.4)
for i in range(4):
    add(SCREW + 0.6 + i * 0.32, ratchet(0.26, 40), 0.35, -0.1)

# the window flies open: a knock, the gust, the curtain flaps
add(BURST - 0.02, knock(), 0.9, -0.4)
add(BURST, whoosh(1.4, 400, 3000), 0.9, -0.2)
for i in range(6):
    add(BURST + 0.15 + i * 0.17, rustle(0.16), 0.5 - i * 0.06, -0.3)

# the steps over the roofs, the jump, the landing
run_from, run_to = ROOFS + 0.3, DAWN - 0.3
middle = (run_from + run_to) / 2
at = run_from
while at < run_to:
    if abs(at - middle) > 0.32:
        pan = -0.9 + 1.8 * (at - run_from) / (run_to - run_from)
        add(at, step(), 0.4, pan)
    at += 0.19
add(middle - 0.32, whoosh(0.6, 600, 2400), 0.35, 0)
add(middle + 0.32, step(), 0.7, 0.1)

# the morning: a soft chime of the dawn, a bird far away
for i, freq in enumerate([1318.5, 1567.98, 1975.5]):
    add(DAWN + 0.6 + i * 0.35, tone(2.5, freq) * env(2.5, 0.01, 0.7), 0.08, 0.3)
for i in range(3):
    add(DAWN + 1.4 + i * 0.22, tone(0.12, 3200, 4200) * env(0.12, 0.01, 0.04), 0.06, 0.7)

# the note unfolds
add(JAR + 0.6, rustle(0.45), 0.7, 0)
add(JAR + 1.05, rustle(0.45), 0.6, 0)

out = out[:, : int(LENGTH * RATE)]
out *= 0.89 / np.abs(out).max()
fade = int(0.02 * RATE)
out[:, :fade] *= np.linspace(0, 1, fade)

with wave.open(sys.argv[1], "wb") as file:
    file.setnchannels(2)
    file.setsampwidth(2)
    file.setframerate(RATE)
    file.writeframes((out.T * 32767).astype("<i2").tobytes())
