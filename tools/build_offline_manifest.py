#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""List the runtime image assets for the PWA "save offline" action."""
import argparse
import json
import os

def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(project, "offline-assets.json"))
    args = ap.parse_args()
    urls = []
    for sub in ("assets/sprites", "assets/previews", "assets/music/jackets", "assets/icons"):
        root = os.path.join(project, sub)
        for name in sorted(os.listdir(root)) if os.path.isdir(root) else []:
            if os.path.splitext(name)[1].lower() in (".webp", ".png", ".jpg"):
                urls.append(sub + "/" + name)
    urls.append("favicon.svg")
    total = sum(os.path.getsize(os.path.join(project, u)) for u in urls if os.path.isfile(os.path.join(project, u)))
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump({"version": "20261219-13", "bytes": total, "urls": urls}, f, ensure_ascii=False, separators=(",", ":"))
    print("assets", len(urls), "bytes", total, "=", round(total / 1048576, 1), "MiB")

if __name__ == "__main__":
    main()
