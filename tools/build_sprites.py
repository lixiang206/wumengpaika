#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pack the extracted collection images into a small number of WebP sprite sheets.

GitHub's web upload accepts at most 100 files per upload, so 3,423 individual
images cannot be uploaded that way.  Each category has fixed-size tiles, so we
pack them into grids:

  icon     16x16 = 256 per sheet  ->  6 sheets (2112 x 2112)
  partner   8x4  =  32 per sheet  ->  1 sheet  (1056 x 528)
  chara     8x8  =  64 per sheet  -> 19 sheets (2080 x 2080)
  plate     4x8  =  32 per sheet  -> 15 sheets (2896 x 960)
  frame     4x4  =  16 per sheet  -> 28 sheets (2896 x 1220)
  -----------------------------------------------------------------
  total: 69 sprite sheets + 5 small home-page preview images

The original per-item image paths are still available in the old edition, but
this edition draws each image by CSS background-position from a sheet.
"""
import argparse
import json
import os
import shutil

from PIL import Image

LAYOUT = {
    "icon": (16, 16),
    "partner": (8, 4),
    "chara": (8, 8),
    "plate": (4, 8),
    "frame": (4, 4),
}
PREVIEW_IDS = {
    "icon": "000011",
    "plate": "000011",
    "frame": "100101",
    "chara": "000101",
    "partner": "000011",
}
PAD = 2


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, help="directory containing icon/, plate/, frame/, chara/, partner/ and manifest.json")
    ap.add_argument("--out", default=os.path.join(project, "assets"), help="output assets dir")
    ap.add_argument("--quality", type=int, default=86)
    args = ap.parse_args()

    source = os.path.abspath(args.source)
    manifest_path = os.path.join(source, "manifest.json")
    if not os.path.isfile(manifest_path):
        raise SystemExit("source manifest.json not found: " + manifest_path)
    src_manifest = json.load(open(manifest_path, encoding="utf-8"))
    sprite_root = os.path.join(args.out, "sprites")
    os.makedirs(sprite_root, exist_ok=True)
    # Remove only old sheet files from a previous run.
    for fn in os.listdir(sprite_root):
        if fn.endswith(".webp") or fn == "manifest.json":
            os.remove(os.path.join(sprite_root, fn))

    sprites = {}
    total_bytes = 0
    total_sheets = 0
    for category, (cols, rows) in LAYOUT.items():
        cat_dir = os.path.join(source, category)
        entries = sorted(
            ((k, v) for k, v in src_manifest.get(category, {}).items() if "w" in v),
            key=lambda kv: int(kv[0]),
        )
        if not entries:
            print("skip empty category", category)
            continue
        max_w = max(v["w"] for _, v in entries)
        max_h = max(v["h"] for _, v in entries)
        cell_w = max_w + PAD * 2
        cell_h = max_h + PAD * 2
        sheet_w = cols * cell_w
        sheet_h = rows * cell_h
        capacity = cols * rows
        cat_result = {}
        sheet = None
        sheet_index = -1
        for i, (sid, meta) in enumerate(entries):
            col = i % capacity
            if col == 0:
                if sheet is not None:
                    out_path = os.path.join(sprite_root, f"{category}-{sheet_index:02d}.webp")
                    sheet.save(out_path, "WEBP", quality=args.quality, method=4)
                    total_bytes += os.path.getsize(out_path)
                    total_sheets += 1
                sheet_index = i // capacity
                sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
            cx = col % cols
            cy = col // cols
            src_path = os.path.join(cat_dir, f"{sid}.webp")
            img = Image.open(src_path).convert("RGBA")
            if img.size != (meta["w"], meta["h"]):
                print("dimension mismatch", src_path, img.size, meta)
            x = cx * cell_w + PAD
            y = cy * cell_h + PAD
            sheet.alpha_composite(img, (x, y))
            cat_result[sid] = {
                "u": f"assets/sprites/{category}-{sheet_index:02d}.webp",
                "x": x, "y": y, "w": img.width, "h": img.height,
                "sw": sheet_w, "sh": sheet_h,
            }
        if sheet is not None:
            out_path = os.path.join(sprite_root, f"{category}-{sheet_index:02d}.webp")
            sheet.save(out_path, "WEBP", quality=args.quality, method=4)
            total_bytes += os.path.getsize(out_path)
            total_sheets += 1
        sprites[category] = cat_result
        print(f"{category}: {len(entries)} images -> {sheet_index + 1} sheets of {sheet_w}x{sheet_h}")

    with open(os.path.join(sprite_root, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(sprites, f, ensure_ascii=False, separators=(",", ":"))

    # Small home-page preview images (not sprites; <10 KB each).
    preview_root = os.path.join(args.out, "previews")
    os.makedirs(preview_root, exist_ok=True)
    for category, sid in PREVIEW_IDS.items():
        src = os.path.join(source, category, f"{sid}.webp")
        if os.path.isfile(src):
            shutil.copyfile(src, os.path.join(preview_root, f"{category}-{sid}.webp"))

    print(f"done: {total_sheets} sheets, {total_bytes/1048576:.1f} MiB of sheets")


if __name__ == "__main__":
    main()
