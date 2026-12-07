"""Prepare a local, tileable material map with Pillow.

The input is an official source map downloaded separately. With no albedo
arguments, the script preserves the colour channels and uses lossless WebP.
"""
import argparse
from pathlib import Path

from PIL import Image, ImageStat


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--edge", type=int, required=True)
    parser.add_argument("--albedo-mean", type=float)
    parser.add_argument("--contrast", type=float, default=1)
    parser.add_argument("--chroma", type=float, default=1)
    parser.add_argument("--secondary-albedo", type=Path)
    parser.add_argument("--secondary-contrast", type=float, default=0)
    args = parser.parse_args()
    if args.edge < 1:
        parser.error("--edge must be positive")
    if args.secondary_albedo and args.albedo_mean is None:
        parser.error("--secondary-albedo requires --albedo-mean")

    image = Image.open(args.source).convert("RGB")
    scale = args.edge / max(image.size)
    size = tuple(max(1, round(length * scale)) for length in image.size)
    image = image.resize(size, Image.Resampling.LANCZOS)
    if args.albedo_mean is not None:
        # These textures multiply the authored vertex tints and lighting.
        # Recenter source luminance in sRGB and retain restrained source chroma.
        grey = image.convert("L")
        mean = ImageStat.Stat(grey).mean[0]
        tones = grey.tobytes()
        offsets = [0] * len(tones)
        if args.secondary_albedo:
            with Image.open(args.secondary_albedo) as reference:
                variation = reference.convert("L").resize(image.size, Image.Resampling.LANCZOS)
            variation_mean = ImageStat.Stat(variation).mean[0]
            offsets = [(tone - variation_mean) * args.secondary_contrast for tone in variation.tobytes()]
        pixels = []
        channels = image.tobytes()
        for index, (tone, offset) in enumerate(zip(tones, offsets)):
            rgb = channels[index * 3:index * 3 + 3]
            base = args.albedo_mean + (tone - mean) * args.contrast + offset
            pixels.append(tuple(round(max(0, min(255, base + (c - tone) * args.chroma))) for c in rgb))
        image.putdata(pixels)

    args.destination.parent.mkdir(parents=True, exist_ok=True)
    image.save(args.destination, "WEBP", lossless=args.albedo_mean is None, quality=87, method=6)


if __name__ == "__main__":
    main()
