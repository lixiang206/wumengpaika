#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build data/music.js from the 1.60 game music tables and ma2 charts.

Fields per song: id, name, artist, genre, bpm, version, release, jacket sprite,
and one entry per enabled chart with level, constant, designer and note counts
(TAP / HOLD / SLIDE / TOUCH / BREAK / total).

Note counts come from the chart's own T_NUM_* metadata at the end of the .ma2
file.  For the 17 two-player (L/R) utage charts both halves are summed, which
matches the official maxNotes in Music.xml.

Requirements: Python 3, Pillow (for build_music_assets.py only), UnityPy.
No UnityPy import is needed here.
"""
import argparse
import datetime
import glob
import json
import os
import re
import xml.etree.ElementTree as ET

DIFF_KEYS = ["basic", "advanced", "expert", "master", "remaster"]
DIFF_NAMES = ["BASIC", "ADVANCED", "EXPERT", "MASTER", "Re:MASTER"]
GENRE_LABELS = {
    "maimai": "maimai",
    "niconicoボーカロイド": "niconico VOCALOID",
    "ゲームバラエティ": "游戏 & 综合",
    "東方Project": "东方Project",
    "オンゲキCHUNITHM": "音击 & CHUNITHM",
    "POPSアニメ": "POPS & 动画",
    "宴会場": "宴会场",
}
VERSION_LABELS = {
    "maimai": "maimai",
    "maimaiPLUS": "maimai PLUS",
    "GreeN": "GreeN",
    "GreeNPLUS": "GreeN PLUS",
    "ORANGE": "ORANGE",
    "ORANGEPLUS": "ORANGE PLUS",
    "PiNK": "PiNK",
    "PiNKPLUS": "PiNK PLUS",
    "MURASAKi": "MURASAKi",
    "MURASAKiPLUS": "MURASAKi PLUS",
    "MiLK": "MiLK",
    "MiLKPLUS": "MiLK PLUS",
    "FiNALE": "FiNALE",
    "maimaDX": "maimai DX",
    "Splash": "Splash",
    "UNiVERSE": "UNiVERSE",
    "FESTiVAL": "FESTiVAL",
    "BUDDiES": "BUDDiES",
    "PRiSM": "PRiSM",
    "PRiSMPLUS": "PRiSM PLUS",
    "CiRCLE": "CiRCLE",
}


def t(el, tag):
    x = el.find(tag)
    if x is None:
        return ""
    s = x.find("str")
    if s is not None:
        return s.text or ""
    return (x.text or "").strip()


def level_map(a000):
    out = {}
    for f in glob.glob(os.path.join(a000, "musicLevel", "*", "MusicLevel.xml")):
        r = ET.parse(f).getroot()
        dn = os.path.basename(os.path.dirname(f))
        m = re.search(r"(\d+)$", dn)
        if m:
            out[int(m.group(1))] = (r.findtext("levelNum") or "").strip()
    return out


def read_meta(path):
    """Return the T_* numeric metadata block at the end of a ma2 file."""
    out = {}
    with open(path, encoding="utf-8-sig") as f:
        for line in f:
            p = line.rstrip("\r\n").split("\t")
            if len(p) >= 2 and p[0].startswith("T_"):
                try:
                    out[p[0]] = int(p[1])
                except ValueError:
                    pass
    return out


def half_counts(meta):
    """Split T_NUM metadata into TAP/HOLD/SLIDE/TOUCH/BREAK/total.

    T_NUM_TAP includes touch taps (T_REC_TTP) and T_NUM_HLD includes touch
    holds (T_REC_THO), so subtract those to get the separate TOUCH column.
    """
    ttp = meta.get("T_REC_TTP", 0)
    tho = meta.get("T_REC_THO", 0)
    return {
        "tap": meta["T_NUM_TAP"] - ttp,
        "hold": meta["T_NUM_HLD"] - tho,
        "slide": meta["T_NUM_SLD"],
        "touch": ttp + tho,
        "break": meta["T_NUM_BRK"],
        "total": meta["T_NUM_ALL"],
    }


def chart_counts(music_dir, relpath, label):
    """Read one chart; for L/R utage charts read and sum both halves."""
    path = os.path.join(music_dir, relpath)
    files = []
    lr = False
    if os.path.isfile(path):
        files = [path]
    else:
        left = os.path.join(music_dir, relpath[:-4] + "_L.ma2")
        right = os.path.join(music_dir, relpath[:-4] + "_R.ma2")
        if os.path.isfile(left) and os.path.isfile(right):
            files = [left, right]
            lr = True
        else:
            raise FileNotFoundError(relpath)
    totals = {k: 0 for k in ("tap", "hold", "slide", "touch", "break", "total")}
    for f in files:
        c = half_counts(read_meta(f))
        for k in totals:
            totals[k] += c[k]
    return totals, lr


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=os.path.dirname(project))
    ap.add_argument("--out", default=os.path.join(project, "data", "music.js"))
    ap.add_argument("--jacket-manifest", default=os.path.join(project, "assets", "music", "manifest.json"))
    args = ap.parse_args()

    a000 = os.path.join(args.game, "Sinmai_Data", "StreamingAssets", "A000")
    music_root = os.path.join(a000, "music")
    levels = level_map(a000)
    jackets = json.load(open(args.jacket_manifest, encoding="utf-8")) if os.path.isfile(args.jacket_manifest) else {}

    songs = []
    chart_count = 0
    issues = []
    for folder in sorted(glob.glob(os.path.join(music_root, "music*"))):
        mf = os.path.join(folder, "Music.xml")
        if not os.path.isfile(mf):
            continue
        r = ET.parse(mf).getroot()
        mid = int(r.findtext("dataName").replace("music", ""))
        genre = t(r, "genreName")
        is_utage = genre == "宴会場"
        raw_bpm = (r.findtext("bpm") or "").strip()
        try:
            bpm = float(raw_bpm)
            if bpm.is_integer():
                bpm = int(bpm)
        except ValueError:
            bpm = raw_bpm
        charts = []
        for i, n in enumerate(r.find("notesData") or []):
            if n.findtext("isEnable") != "true":
                continue
            relpath = n.find("file").findtext("path")
            try:
                counts, lr = chart_counts(folder, relpath, i)
            except Exception as exc:  # keep building; surface the problem
                issues.append((mid, i, str(exc)))
                continue
            max_notes = int(n.findtext("maxNotes") or 0)
            if counts["total"] != max_notes:
                issues.append((mid, i, "total != maxNotes", counts["total"], max_notes))
            level = float(f"{int(n.findtext('level') or 0)}.{n.findtext('levelDecimal') or 0}")
            level_id = int(n.findtext("musicLevelID") or 0)
            lv_display = levels.get(level_id)
            if not lv_display:
                lv_display = str(int(n.findtext("level") or 0))
            if is_utage:
                dkey, dname = "utage", "宴"
            else:
                dkey, dname = DIFF_KEYS[i], DIFF_NAMES[i]
            charts.append({
                "d": dkey,
                "name": dname,
                "level": lv_display,
                "constant": level,
                "designer": t(n, "notesDesigner"),
                "tap": counts["tap"],
                "hold": counts["hold"],
                "slide": counts["slide"],
                "touch": counts["touch"],
                "break": counts["break"],
                "total": counts["total"],
                **({"lr": True} if lr else {}),
            })
            chart_count += 1
        version = t(r, "AddVersion")
        cue_el = r.find("cueName")
        cue_id = None
        if cue_el is not None:
            try:
                cue_id = int(cue_el.findtext("id") or 0)
            except ValueError:
                cue_id = None
        if not cue_id:
            cue_id = mid
        songs.append({
            "id": mid,
            "cueId": cue_id,
            "name": t(r, "name"),
            "artist": t(r, "artistName"),
            "genre": genre,
            "genreZh": GENRE_LABELS.get(genre, genre),
            "bpm": bpm,
            "version": VERSION_LABELS.get(version, version),
            "release": t(r, "releaseTagName"),
            "jacket": jackets.get(f"{mid:06d}"),
            "charts": charts,
        })

    songs.sort(key=lambda s: s["id"])
    data = {
        "meta": {
            "sectionTitle": "乐曲查询",
            "game": "maimai DX 舞萌DX",
            "version": "1.60",
            "count": len(songs),
            "chartCount": chart_count,
            "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "source": "游戏客户端 1.60 Music.xml / MusicLevel / ma2 谱面 / jacket_s AssetBundle（雪碧图打包）",
        },
        "songs": songs,
    }
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Generated by tools/build_music_data.py — source: maimai DX 1.60 game files */\n")
        f.write("window.ZM_MUSIC_DATA = ")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("songs", len(songs), "charts", chart_count, "no jacket", sum(1 for s in songs if not s["jacket"]), "issues", len(issues))
    for x in issues[:10]:
        print(" issue", x)
    print("wrote", args.out, os.path.getsize(args.out), "bytes")


if __name__ == "__main__":
    main()
