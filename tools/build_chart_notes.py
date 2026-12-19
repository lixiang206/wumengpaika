#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build data/chart_notes.bin: compact chart playback data for all enabled charts.

The file is gzip-compressed JSON.  Each chart stores:
  r: ticks per measure (usually 384, from RESOLUTION)
  b: [[tick, bpm], ...] change points (first at tick 0)
  n: [[deltaTick, code], [deltaTick, code, durationTicks?], ...]
     code = category * 8 + lane (lane 0..7)
     categories: 0 TAP, 1 HOLD, 2 SLIDE, 3 TOUCH, 4 BREAK
     durationTicks is stored only for holds/break-holds that have a numeric field.

This is a simplified playback model derived from the official ma2 files.  It
does not reconstruct detailed slide tracks or touch zones; those notes are
still rendered at their start lane and time.  BPM timing assumes 4/4 measures
for the simplified player (the site displays a note about this).
"""
import argparse
import glob
import gzip
import json
import math
import os
import re
import xml.etree.ElementTree as ET

DIFF_KEYS = ["basic", "advanced", "expert", "master", "remaster"]
SKIP = {"VERSION", "FES_MODE", "BPM_DEF", "MET_DEF", "RESOLUTION", "CLK_DEF", "COMPATIBLE_CODE", "BPM", "MET"}


def classify(op):
    if "TTP" in op or "THO" in op:
        return 3
    if "BRK" in op or op.startswith(("BR", "BX", "BST")):
        return 4
    if "HLD" in op or "XHO" in op:
        return 1
    if any(x in op for x in ("SI_", "STR", "SCR", "SCL", "SUR", "SUL", "SV_", "SXL", "SXR", "SF_", "SLR", "SLL", "SSL", "SSR")):
        return 2
    return 0


def read_chart(path):
    lines = open(path, encoding="utf-8-sig").read().splitlines()
    res = 384
    header_bpm = 150.0
    for line in lines:
        p = line.split("\t")
        if not p:
            continue
        if p[0] == "RESOLUTION" and len(p) >= 2:
            try:
                res = int(p[1])
            except ValueError:
                pass
        elif p[0] == "BPM_DEF" and len(p) >= 2:
            try:
                header_bpm = float(p[1])
            except ValueError:
                pass
    notes = []
    bpms = []
    for line in lines:
        p = line.split("\t")
        if not p or not p[0]:
            continue
        op = p[0]
        if op == "BPM" and len(p) >= 4:
            try:
                bpms.append((int(p[1]) * res + int(p[2]), round(float(p[3]), 3)))
            except ValueError:
                pass
            continue
        if op in SKIP or op.startswith(("T_", "TTM_")) or len(p) < 4:
            continue
        if not (p[1].isdigit() and p[2].isdigit() and p[3].isdigit()):
            continue
        tick = int(p[1]) * res + int(p[2])
        lane = int(p[3])
        if lane < 0 or lane > 7:
            lane = 0
        cat = classify(op)
        dur = 0
        if cat in (1, 4) and len(p) >= 5 and p[4].isdigit():
            dur = int(p[4])
        notes.append((tick, cat, lane, dur))
    return res, header_bpm, bpms, notes


def pack_chart(paths):
    res = 384
    header_bpm = 150.0
    bpms = []
    notes = []
    for path in paths:
        r, h, b, n = read_chart(path)
        if res == 384:
            res = r
        if header_bpm == 150.0:
            header_bpm = h
        bpms.extend(b)
        notes.extend(n)
    notes.sort(key=lambda x: x[0])
    if not notes:
        return None
    # collapse BPM changes at the same tick (last one wins), ensure tick 0 exists
    by_tick = {}
    for tick, bpm in bpms:
        by_tick[tick] = bpm
    seq = sorted(by_tick.items())
    b_out = []
    current = None
    if not seq or seq[0][0] > 0:
        b_out.append([0, round(header_bpm, 3)])
        current = round(header_bpm, 3)
    for tick, bpm in seq:
        bpm = round(bpm, 3)
        if current is None or abs(bpm - current) > 1e-6:
            b_out.append([tick, bpm])
            current = bpm
    if not b_out:
        b_out = [[0, round(header_bpm, 3)]]
    # delta encoded events
    n_out = []
    prev = 0
    for tick, cat, lane, dur in notes:
        dt = tick - prev
        prev = tick
        code = cat * 8 + lane
        if dur:
            n_out.append([dt, code, dur])
        else:
            n_out.append([dt, code])
    return {"r": res, "b": b_out, "n": n_out}


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=os.path.dirname(project))
    ap.add_argument("--out", default=os.path.join(project, "data", "chart_notes.bin"))
    args = ap.parse_args()
    a000 = os.path.join(args.game, "Sinmai_Data", "StreamingAssets", "A000")
    charts = {}
    for folder in sorted(glob.glob(os.path.join(a000, "music", "music*"))):
        mf = os.path.join(folder, "Music.xml")
        if not os.path.isfile(mf):
            continue
        r = ET.parse(mf).getroot()
        mid = int(r.findtext("dataName").replace("music", ""))
        genre = r.findtext("genreName/str") or ""
        for i, n in enumerate(r.find("notesData") or []):
            if n.findtext("isEnable") != "true":
                continue
            rel = n.find("file").findtext("path")
            p = os.path.join(folder, rel)
            paths = []
            if os.path.isfile(p):
                paths = [p]
            else:
                l = os.path.join(folder, rel[:-4] + "_L.ma2")
                rr = os.path.join(folder, rel[:-4] + "_R.ma2")
                if os.path.isfile(l) and os.path.isfile(rr):
                    paths = [l, rr]
            if not paths:
                continue
            key = "utage" if genre == "宴会場" else DIFF_KEYS[i]
            packed = pack_chart(paths)
            if packed:
                charts[f"{mid}|{key}"] = packed
    payload = json.dumps({"version": 1, "charts": charts}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    blob = gzip.compress(payload, compresslevel=9, mtime=0)
    with open(args.out, "wb") as f:
        f.write(blob)
    print("charts", len(charts), "raw", len(payload), "gzip", len(blob))
    # sanity check one chart
    check = charts.get("8|master")
    if check:
        print("sample 8|master events", len(check["n"]), "bpm points", len(check["b"]))


if __name__ == "__main__":
    main()
