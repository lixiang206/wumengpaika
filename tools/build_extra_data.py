#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build data/extras.js: areas, dan courses, challenges, shop items and events.

Sources (all from the 1.60 game client):
  A000/map/*/Map.xml             Map metadata + TreasureExDatas (Distance / TreasureId)
  A000/mapTreasure/*/MapTreasure.xml  treasure type, item id and name
  A000/course/*/Course.xml       dan course songs, life and damage rules
  A000/challenge/*/Challenge.xml challenge schedule and target song
  A000/shopItem/*/ShopItem.xml   exchange shop entries
  A000/event/*/Event.xml         event / release records
"""
import argparse
import datetime
import glob
import json
import os
import re
import xml.etree.ElementTree as ET

COURSE_MODE_ORDER = {"段位认定": 0, "真段位认定": 1, "随机段位认定": 2}
RANK_ORDER = [
    "初心者", "初段", "二段", "三段", "四段", "五段", "六段", "七段", "八段", "九段", "十段",
    "真初段", "真二段", "真三段", "真四段", "真五段", "真六段", "真七段", "真八段", "真九段", "真十段",
    "真皆传", "里皆传",
]
DIFF_KEYS = ["basic", "advanced", "expert", "master", "remaster"]


def txt(el, tag):
    x = el.find(tag)
    if x is None:
        return ""
    s = x.find("str")
    return (s.text or "") if s is not None else ((x.text or "").strip())


def pair(el, tag):
    x = el.find(tag)
    if x is None:
        return "", ""
    return ((x.findtext("id") or "").strip(), (x.findtext("str") or "").strip())


def load_js(path, marker):
    s = open(path, encoding="utf-8").read()
    return json.loads(s.split(marker, 1)[1].rstrip(";\n"))


def build_areas(a000, collection_ids, music_ids):
    treasure = {}
    for f in glob.glob(os.path.join(a000, "mapTreasure", "*", "MapTreasure.xml")):
        r = ET.parse(f).getroot()
        name_id = r.findtext("name/id")
        if not name_id:
            continue
        treasure[name_id] = {
            "type": (r.findtext("TreasureType") or "").strip(),
            "item": (r.findtext("itemID") or "").strip(),
            "name": (r.findtext("name/str") or "").strip(),
        }

    type_to_collection = {
        "Character": ("character", "chara"),
        "Title": ("title", "title"),
        "Icon": ("icon", "icon"),
        "NamePlate": ("nameplate", "plate"),
        "Frame": ("frame", "frame"),
    }
    areas = []
    for f in glob.glob(os.path.join(a000, "map", "*", "Map.xml")):
        r = ET.parse(f).getroot()
        m = re.search(r"(\d+)$", r.findtext("dataName") or os.path.basename(os.path.dirname(f)))
        aid = int(m.group(1)) if m else 0
        rewards = []
        ex = r.find("TreasureExDatas")
        for x in (list(ex) if ex is not None else []):
            tid = x.findtext("TreasureId/id")
            t = treasure.get(tid)
            if not t:
                continue
            try:
                item = int(t["item"])
            except (TypeError, ValueError):
                item = None
            link = None
            typ = t["type"]
            if typ in type_to_collection and item is not None:
                route, cat = type_to_collection[typ]
                if item in collection_ids[cat]:
                    link = route
            elif typ in ("MusicNew", "MapTaskMusic") and item in music_ids:
                link = "music"
            try:
                distance = int(x.findtext("Distance") or 0)
            except ValueError:
                distance = 0
            rewards.append({
                "distance": distance,
                "type": typ,
                "id": item,
                "name": t["name"],
                "link": link,
            })
        rewards.sort(key=lambda z: (z["distance"], z["name"]))
        areas.append({
            "id": aid,
            "name": txt(r, "name"),
            "island": txt(r, "IslandId"),
            "color": txt(r, "ColorId"),
            "release": txt(r, "netOpenName"),
            "bonus": txt(r, "BonusMusicId"),
            "isCollabo": (r.findtext("IsCollabo") or "").strip() == "true",
            "rewards": rewards,
        })
    areas.sort(key=lambda a: a["id"])
    return areas


def build_courses(a000, music_by_id):
    courses = []
    for f in glob.glob(os.path.join(a000, "course", "*", "Course.xml")):
        r = ET.parse(f).getroot()
        raw_name = txt(r, "name")
        mm = re.match(r"^([\d.]+)_(.+)$", raw_name)
        if mm:
            version, name = mm.group(1), mm.group(2)
        else:
            version, name = "current", raw_name
        name = name.replace("裏皆伝", "里皆传").replace("皆伝", "皆传").replace("裏", "里")
        rank = txt(r, "baseDaniId").replace("裏皆伝", "里皆传").replace("皆伝", "皆传").replace("裏", "里")
        dm = re.search(r"(\d+)$", r.findtext("dataName") or os.path.basename(os.path.dirname(f)))
        cid = int(dm.group(1)) if dm else 0
        songs = []
        cm = r.find("courseMusicData")
        for item in (list(cm) if cm is not None else []):
            mid_raw = item.findtext("musicId/id") or "0"
            try:
                mid = int(mid_raw)
            except ValueError:
                mid = 0
            diff_str = txt(item, "difficulty")
            try:
                did = int(item.findtext("difficulty/id") or 0)
            except ValueError:
                did = 0
            ckey = DIFF_KEYS[did] if 0 <= did < len(DIFF_KEYS) else None
            chart = None
            song = music_by_id.get(mid)
            if song and ckey:
                chart = next((c for c in song.get("charts", []) if c.get("d") == ckey), None)
            songs.append({
                "musicId": mid,
                "title": txt(item, "musicId") or (song or {}).get("name", ""),
                "difficulty": "Re:MASTER" if diff_str.lower() == "remaster" else diff_str,
                "d": ckey,
                "level": chart.get("level") if chart else None,
                "constant": chart.get("constant") if chart else None,
            })
        courses.append({
            "id": cid,
            "name": name,
            "mode": txt(r, "courseMode"),
            "rank": rank,
            "version": version,
            "netOpen": txt(r, "netOpenName"),
            "life": int(r.findtext("life") or 0),
            "recover": int(r.findtext("recover") or 0),
            "damage": {
                "perfect": int(r.findtext("perfectDamage") or 0),
                "great": int(r.findtext("greatDamage") or 0),
                "good": int(r.findtext("goodDamage") or 0),
                "miss": int(r.findtext("missDamage") or 0),
            },
            "songs": songs,
        })
    def sortkey(c):
        v = c["version"]
        vparts = tuple(-int(p) if p.isdigit() else 0 for p in v.split(".")) if v != "current" else (0,)
        rank = RANK_ORDER.index(c["rank"]) if c["rank"] in RANK_ORDER else 99
        return (0 if v == "current" else 1, v if v == "current" else "", vparts, COURSE_MODE_ORDER.get(c["mode"], 9), rank, c["name"])
    courses.sort(key=sortkey)
    return courses


def build_challenges(a000, music_by_id):
    out = []
    for f in glob.glob(os.path.join(a000, "challenge", "*", "Challenge.xml")):
        r = ET.parse(f).getroot()
        m = re.search(r"(\d+)$", r.findtext("dataName") or os.path.basename(os.path.dirname(f)))
        cid = int(m.group(1)) if m else 0
        mid = int(r.findtext("Music/id") or 0)
        relax = []
        ex = r.find("Relax")
        for x in (list(ex) if ex is not None else []):
            relax.append({
                "day": int(x.findtext("Day") or 0),
                "life": int(x.findtext("Life") or 0),
                "difficulty": (x.findtext("ReleaseDiff/str") or "").strip(),
            })
        out.append({
            "id": cid,
            "name": txt(r, "name"),
            "musicId": mid,
            "music": (music_by_id.get(mid) or {}).get("name") or txt(r, "Music"),
            "event": txt(r, "EventName"),
            "startDate": event_date(txt(r, "EventName")),
            "relax": relax,
        })
    out.sort(key=lambda c: c["id"])
    return out


def build_shop(a000):
    out = []
    for f in glob.glob(os.path.join(a000, "shopItem", "*", "ShopItem.xml")):
        r = ET.parse(f).getroot()
        m = re.search(r"(\d+)$", r.findtext("dataName") or os.path.basename(os.path.dirname(f)))
        sid = int(m.group(1)) if m else 0
        out.append({
            "id": sid,
            "name": txt(r, "name"),
            "category": txt(r, "shopItemCategoryName"),
            "itemId": (r.findtext("itemId") or "").strip(),
            "release": txt(r, "releaseTagName"),
            "cost": int(r.findtext("itemCost") or 0),
            "stock": int(r.findtext("itemStock") or 0),
            "exchangeNum": int(r.findtext("exchangeNum") or 0),
            "event": txt(r, "eventName"),
            "visible": (r.findtext("inGameVisable") or "").strip() == "true",
            "stockVisible": (r.findtext("stockVisable") or "").strip() == "true",
            "netOpen": txt(r, "netOpenName"),
        })
    out.sort(key=lambda x: (not x["visible"], x["category"], x["name"], x["id"]))
    return out


def build_events(a000):
    out = []
    for f in glob.glob(os.path.join(a000, "event", "*", "Event.xml")):
        r = ET.parse(f).getroot()
        m = re.search(r"(\d+)$", r.findtext("dataName") or os.path.basename(os.path.dirname(f)))
        eid = int(m.group(1)) if m else 0
        name = txt(r, "name")
        date = ""
        dm = re.match(r"^(\d{2})(\d{2})(\d{2})_", name)
        if dm:
            yy, mo, dd = dm.groups()
            date = f"20{yy}-{mo}-{dd}"
        out.append({
            "id": eid,
            "name": name,
            "date": date,
            "hasDescription": "：" in name,
            "alwaysOpen": (r.findtext("alwaysOpen") or "").strip() == "true",
            "infoType": (r.findtext("infoType") or "").strip(),
            "disableArea": txt(r, "disableArea"),
        })
    out.sort(key=lambda x: (x["date"] or "0000-00-00", x["name"]), reverse=True)
    return out


def build_partner_rewards(a000, collection_ids):
    """Partner intimacy rewards (partnerCloseness, thresholds 10..1000)."""
    field_for_type = {"Title": ("title", "title"), "Icon": ("icon", "icon"), "Plate": ("nameplate", "plate"), "Frame": ("frame", "frame")}
    out = {}
    for f in glob.glob(os.path.join(a000, "partnerCloseness", "*", "PartnerCloseness.xml")):
        r = ET.parse(f).getroot()
        pid = int(r.findtext("partnerName/id") or 0)
        typ = (r.findtext("partnerRewardType") or "").strip()
        if typ not in field_for_type:
            continue
        route, cat = field_for_type[typ]
        field = "NamePlate" if typ == "Plate" else typ
        x = r.find(field)
        if x is None:
            continue
        rid = int(x.findtext("id") or 0)
        entry = {
            "closeness": int(r.findtext("closeness") or 0),
            "type": typ,
            "id": rid,
            "name": (x.findtext("str") or "").strip(),
            "link": route if rid in collection_ids[cat] else None,
        }
        out.setdefault(str(pid), []).append(entry)
    for arr in out.values():
        arr.sort(key=lambda z: z["closeness"])
    return out


def event_date(name):
    m = re.match(r"^(\d{2})(\d{2})(\d{2})_", name or "")
    if not m:
        return ""
    yy, mo, dd = m.groups()
    return f"20{yy}-{mo}-{dd}"


def build_information(a000):
    out = []
    for f in glob.glob(os.path.join(a000, "information", "*", "Information.xml")):
        r = ET.parse(f).getroot()
        m = re.search(r"(\d+)$", r.findtext("dataName") or os.path.basename(os.path.dirname(f)))
        iid = int(m.group(1)) if m else 0
        out.append({
            "id": iid,
            "name": txt(r, "name"),
            "text": txt(r, "infoText"),
            "kind": txt(r, "infoKind"),
            "event": txt(r, "eventName"),
            "date": event_date(txt(r, "name")),
        })
    out.sort(key=lambda x: (x["date"] or "", x["id"]), reverse=True)
    return out


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=os.path.dirname(project))
    ap.add_argument("--out", default=os.path.join(project, "data", "extras.js"))
    args = ap.parse_args()
    a000 = os.path.join(args.game, "Sinmai_Data", "StreamingAssets", "A000")
    coll = load_js(os.path.join(project, "data", "collections.js"), "window.ZM_COLLECTION_DATA = ")
    music = load_js(os.path.join(project, "data", "music.js"), "window.ZM_MUSIC_DATA = ")
    collection_ids = {k: {it["id"] for it in coll["items"][k]} for k in ("title", "icon", "plate", "frame", "chara")}
    music_ids = {s["id"] for s in music["songs"]}
    music_by_id = {s["id"]: s for s in music["songs"]}

    areas = build_areas(a000, collection_ids, music_ids)
    courses = build_courses(a000, music_by_id)
    challenges = build_challenges(a000, music_by_id)
    shop = build_shop(a000)
    events = build_events(a000)
    partner_rewards = build_partner_rewards(a000, collection_ids)
    data = {
        "meta": {
            "version": "1.60",
            "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "counts": {
                "areas": len(areas),
                "areaNodes": sum(len(a["rewards"]) for a in areas),
                "courses": len(courses),
                "challenges": len(challenges),
                "shop": len(shop),
                "shopVisible": sum(1 for x in shop if x["visible"]),
                "events": len(events),
                "eventsDescribed": sum(1 for x in events if x["hasDescription"]),
                "partnerRewards": sum(len(v) for v in partner_rewards.values()),
            },
        },
        "areas": areas,
        "courses": courses,
        "challenges": challenges,
        "shop": shop,
        "events": events,
        "partnerRewards": partner_rewards,
    }
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Generated by tools/build_extra_data.py — source: maimai DX 1.60 game files */\n")
        f.write("window.ZM_EXTRA_DATA = ")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(json.dumps(data["meta"]["counts"], ensure_ascii=False))
    print("wrote", args.out, os.path.getsize(args.out), "bytes")


if __name__ == "__main__":
    main()
