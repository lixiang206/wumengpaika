#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Extract song jackets from the game's jacket_s AssetBundles and pack them.

The Music.xml `movieName.id` is the jacket index (it is not always equal to
the music id).  We read that index for every track, extract the 200x200
Texture2D from `AssetBundleImages/jacket_s/ui_jacket_NNNNNN_s.ab`, and pack
all unique jackets into 10x8 grids of WebP sprite sheets.

Requirements: pip install UnityPy Pillow
Outputs: assets/music/jacket-00.webp ... jacket-17.webp, assets/music/manifest.json
"""
import argparse
import json
import os
import time
import xml.etree.ElementTree as ET

from PIL import Image

COLS, ROWS = 10, 8
PAD = 2


def jacket_id_of(music_root):
    out = {}
    for name in sorted(os.listdir(music_root)):
        f = os.path.join(music_root, name, "Music.xml")
        if not os.path.isfile(f):
            continue
        r = ET.parse(f).getroot()
        mid = int(r.findtext("dataName").replace("music", ""))
        j = int(r.find("movieName").find("id").text)
        out[mid] = j
    return out


def extract_jacket(path, size):
    import UnityPy

    env = UnityPy.load(path)
    best = None
    for obj in env.objects:
        if obj.type.name != "Texture2D":
            continue
        try:
            img = obj.read().image
        except Exception:
            continue
        if img is None:
            continue
        if best is None or img.width * img.height > best.width * best.height:
            best = img
    if best is None:
        raise RuntimeError("no Texture2D in " + path)
    if best.mode not in ("RGB", "RGBA"):
        best = best.convert("RGBA")
    if best.size != (size, size):
        best = best.resize((size, size), Image.Resampling.LANCZOS)
    return best


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=os.path.dirname(os.path.dirname(here)))
    ap.add_argument("--out", default=os.path.join(project, "assets", "music"))
    ap.add_argument("--quality", type=int, default=None)
    ap.add_argument("--hd", action="store_true", help="use the 400px jacket bundles (high resolution)")
    args = ap.parse_args()

    a000 = os.path.join(args.game, "Sinmai_Data", "StreamingAssets", "A000")
    music_root = os.path.join(a000, "music")
    size = 400 if args.hd else 200
    pad = 4 if args.hd else 2
    quality = args.quality if args.quality is not None else (78 if args.hd else 82)
    src_root = os.path.join(a000, "AssetBundleImages", "jacket" if args.hd else "jacket_s")
    mapping = jacket_id_of(music_root)
    unique_jids = sorted(set(mapping.values()))
    print("songs", len(mapping), "unique jackets", len(unique_jids))

    sheets_root = os.path.join(args.out, "jackets")
    os.makedirs(sheets_root, exist_ok=True)
    for fn in os.listdir(sheets_root):
        if fn.endswith(".webp"):
            os.remove(os.path.join(sheets_root, fn))

    cell = size + pad * 2
    sheet_w, sheet_h = COLS * cell, ROWS * cell
    cap = COLS * ROWS
    sprite_by_jid = {}
    sheet = None
    sheet_idx = -1
    saved_bytes = 0
    started = time.time()

    def save_sheet():
        nonlocal sheet, saved_bytes
        if sheet is None:
            return
        dest = os.path.join(sheets_root, f"jacket-{sheet_idx:02d}.webp")
        sheet.save(dest, "WEBP", quality=quality, method=4)
        saved_bytes += os.path.getsize(dest)

    for i, jid in enumerate(unique_jids):
        if i % cap == 0:
            if sheet is not None:
                save_sheet()
            sheet_idx = i // cap
            sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
        src = os.path.join(src_root, f"ui_jacket_{jid:06d}{'' if args.hd else '_s'}.ab")
        if not os.path.isfile(src):
            print("MISSING jacket", jid, src)
            sprite_by_jid[jid] = None
            continue
        img = extract_jacket(src, size)
        col = i % cap
        x = (col % COLS) * cell + pad
        y = (col // COLS) * cell + pad
        sheet.alpha_composite(img, (x, y))
        sprite_by_jid[jid] = {
            "u": f"assets/music/jackets/jacket-{sheet_idx:02d}.webp",
            "x": x, "y": y, "w": size, "h": size,
            "sw": sheet_w, "sh": sheet_h,
        }
        if i and i % 100 == 0:
            print(f"  {i}/{len(unique_jids)}  {time.time()-started:.1f}s", flush=True)

    save_sheet()
    manifest = {}
    for mid, jid in mapping.items():
        manifest[f"{mid:06d}"] = sprite_by_jid.get(jid)
    with open(os.path.join(args.out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, separators=(",", ":"))
    print(f"done: {sheet_idx + 1} sheets, {saved_bytes/1048576:.1f} MiB, manifest {len(manifest)} songs")


if __name__ == "__main__":
    main()
