#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Render the PWA app icons (192, 512 and a maskable 512 PNG) with Pillow."""
import os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "icons")


def make_icon(size, rounded=True, maskable=False):
    # diagonal pink -> lilac gradient
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    a, b = (255, 145, 196), (157, 140, 255)
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size - 2)
            px[x, y] = (round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t), round(a[2] + (b[2] - a[2]) * t), 255)
    if rounded and not maskable:
        alpha = Image.new("L", (size, size), 0)
        d = ImageDraw.Draw(alpha)
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.3), fill=255)
        img.putalpha(alpha)
    # crescent moon (white circle minus offset circle)
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    c = size * 0.5
    r = size * 0.27
    d.ellipse((c - r - size * .065, c - r - size * .06, c + r - size * .065, c + r - size * .06), fill=255)
    d.ellipse((c - r * .88 - size * .12, c - r * .88 - size * .14, c + r * .88 - size * .12, c + r * .88 - size * .14), fill=0)
    moon = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    img.paste(moon, (0, 0), mask)
    # 4-point star sparkle
    star = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(star)
    cx, cy, rr = size * 0.70, size * 0.28, size * 0.115
    pts = [(cx, cy - rr), (cx + rr * .27, cy - rr * .27), (cx + rr, cy), (cx + rr * .27, cy + rr * .27), (cx, cy + rr), (cx - rr * .27, cy + rr * .27), (cx - rr, cy), (cx - rr * .27, cy - rr * .27)]
    sd.polygon(pts, fill=(255, 255, 255, 255))
    img.alpha_composite(star)
    img = img.filter(ImageFilter.SMOOTH_MORE) if size <= 256 else img
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    make_icon(192).save(os.path.join(OUT, "icon-192.png"), "PNG")
    make_icon(512).save(os.path.join(OUT, "icon-512.png"), "PNG")
    make_icon(512, rounded=False, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"), "PNG")
    print("wrote PWA icons to", OUT)


if __name__ == "__main__":
    main()
