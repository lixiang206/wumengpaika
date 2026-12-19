#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Extract maimai DX collection images from the game's own Unity AssetBundles.

Source (official game files):
  Sinmai_Data/StreamingAssets/A000/AssetBundleImages/{icon,nameplate,frame,partner,chara}/ui_*.ab

The extracted images are resized and encoded as WebP for a small static site.
Requires: pip install UnityPy
"""
import argparse
import json
import os
import sys
import time
import traceback
from concurrent.futures import ProcessPoolExecutor, as_completed

try:
    from PIL import Image
except Exception as exc:  # pragma: no cover
    print("Pillow is required:", exc)
    raise

# category -> (source folder, source filename prefix, max output width)
ASSET_SPECS = {
    "icon": ("icon", "ui_icon_", 128),
    "plate": ("nameplate", "ui_plate_", 720),
    "frame": ("frame", "ui_frame_", 720),
    "partner": ("partner", "ui_partner_", 128),
    "chara": ("chara", "ui_chara_", 256),
}


def extract_one(task):
    """Worker: extract the largest Texture2D in one .ab bundle."""
    category, item_id, src, dst, max_width, quality = task
    try:
        import UnityPy  # imported in the worker for Windows spawn

        env = UnityPy.load(src)
        textures = []
        for obj in env.objects:
            if obj.type.name != "Texture2D":
                continue
            data = obj.read()
            try:
                img = data.image
            except Exception:
                continue
            if img is None:
                continue
            textures.append((img.size[0] * img.size[1], img))
        if not textures:
            return {"ok": False, "category": category, "id": item_id, "error": "no Texture2D"}
        textures.sort(key=lambda x: x[0], reverse=True)
        img = textures[0][1]
        w, h = img.size
        if max_width and w > max_width:
            new_h = max(1, round(h * max_width / w))
            img = img.resize((max_width, new_h), Image.Resampling.LANCZOS)
        # Keep transparency for plates/frames/icons, but normalise unusual modes.
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGBA" if "A" in img.getbands() or img.mode == "P" else "RGB")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        img.save(dst, "WEBP", quality=quality, method=4)
        return {
            "ok": True,
            "category": category,
            "id": item_id,
            "w": img.size[0],
            "h": img.size[1],
            "bytes": os.path.getsize(dst),
            "src": os.path.relpath(src, os.path.dirname(os.path.dirname(os.path.dirname(dst)))),
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "ok": False,
            "category": category,
            "id": item_id,
            "error": f"{type(exc).__name__}: {exc}",
            "trace": traceback.format_exc(limit=2),
        }


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    default_game = os.path.dirname(os.path.dirname(here))
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=default_game, help="maimai DX game directory")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(here), "assets"), help="output assets dir")
    ap.add_argument("--quality", type=int, default=80)
    ap.add_argument("--workers", type=int, default=min(8, os.cpu_count() or 4))
    args = ap.parse_args()

    ab_root = os.path.join(args.game, "Sinmai_Data", "StreamingAssets", "A000", "AssetBundleImages")
    if not os.path.isdir(ab_root):
        raise SystemExit("AssetBundleImages not found: " + ab_root)
    os.makedirs(args.out, exist_ok=True)

    tasks = []
    for category, (folder, prefix, max_width) in ASSET_SPECS.items():
        src_dir = os.path.join(ab_root, folder)
        if not os.path.isdir(src_dir):
            print("missing folder", src_dir)
            continue
        n = 0
        for fn in os.listdir(src_dir):
            if not (fn.startswith(prefix) and fn.endswith(".ab")):
                continue
            number = fn[len(prefix):-3]
            if not number.isdigit():
                continue
            item_id = int(number)
            src = os.path.join(src_dir, fn)
            dst = os.path.join(args.out, category, f"{item_id:06d}.webp")
            tasks.append((category, item_id, src, dst, max_width, args.quality))
            n += 1
        print(f"{category}: {n} bundles")

    manifest = {}
    started = time.time()
    failed = []
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(extract_one, t): t for t in tasks}
        for i, fut in enumerate(as_completed(futures), 1):
            r = fut.result()
            cat = r["category"]
            manifest.setdefault(cat, {})
            if r.get("ok"):
                manifest[cat][f"{r['id']:06d}"] = {
                    "w": r["w"], "h": r["h"], "bytes": r["bytes"]
                }
            else:
                failed.append(r)
                manifest[cat][f"{r['id']:06d}"] = {"error": r.get("error")}
            if i % 100 == 0 or i == len(tasks):
                print(f"  {i}/{len(tasks)}  elapsed {time.time()-started:.1f}s  failed {len(failed)}", flush=True)

    with open(os.path.join(args.out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    total_bytes = sum(v.get("bytes", 0) for c in manifest.values() for v in c.values())
    print(f"done: {sum(1 for c in manifest.values() for v in c.values() if 'w' in v)} images, {total_bytes/1048576:.1f} MiB")
    if failed:
        print("failed:", json.dumps(failed[:8], ensure_ascii=False)[:2000])


if __name__ == "__main__":
    main()
