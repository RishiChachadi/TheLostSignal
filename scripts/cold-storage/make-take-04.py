"""Generate fictional Take 04 as local mono Opus. Requires FFmpeg only for authoring."""

import math
import random
import struct
import subprocess
from pathlib import Path

RATE = 24000
DURATION = 10.85
DESTINATION = Path(__file__).resolve().parents[2] / "src/assets/audio/cold-take-04.ogg"
NOTES = ((1.68, 146.83, 0.23), (2.25, 220.00, 0.17), (3.63, 329.63, 0.15), (6.33, 196.00, 0.115))
randomizer = random.Random(404)


def packet(t, start, length):
    local = (t - start) / length
    return math.sin(math.pi * local) ** 2 if 0 < local < 1 else 0


def note(t, start, frequency, level):
    position = t - start
    if position < 0:
        return 0
    slow_drift = math.sin(t * 2.9) * 0.008 + math.sin(t * 14.2) * 0.0007
    fundamental = 2 * math.pi * frequency * position + slow_drift * frequency
    sound = (
        math.sin(fundamental)
        + 0.31 * math.sin(fundamental * 2.002) * math.exp(-position * 1.9)
        + 0.16 * math.sin(fundamental * 3.009) * math.exp(-position * 2.8)
        + 0.07 * math.sin(fundamental * 4.021) * math.exp(-position * 6.4)
    )
    return level * sound * (1 - math.exp(-position * 240)) * math.exp(-position * 1.72)


def main():
    samples = bytearray()
    previous = 0
    for index in range(round(RATE * DURATION)):
        t = index / RATE
        noise = randomizer.uniform(-1, 1)
        previous = previous * 0.92 + noise * 0.08
        sound = 0.010 * noise + 0.020 * previous + 0.012 * math.sin(2 * math.pi * 58 * t)
        sound += packet(t, 0.41, 0.46) * previous * 0.47
        sound += packet(t, 9.91, 0.71) * (noise * 0.052 + previous * 0.082)
        sound += sum(note(t, start, frequency, gain) for start, frequency, gain in NOTES)
        sound *= min(1, t / 0.065, (DURATION - t) / 0.16)
        samples.extend(struct.pack("<h", round(max(-1, min(1, sound)) * 32767)))
    subprocess.run(
        [
            "ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ac", "1",
            "-ar", str(RATE), "-i", "pipe:0", "-c:a", "libopus", "-b:a", "22k",
            "-map_metadata", "-1", str(DESTINATION),
        ],
        input=samples,
        check=True,
    )


if __name__ == "__main__":
    main()
