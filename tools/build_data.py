#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the browser dataset from the maimai DX game master data.

Source tables (official client files):
  Sinmai_Data/StreamingAssets/A000/{title,icon,plate,frame,partner,chara}/*/*.xml
  Sinmai_Data/StreamingAssets/A000/map/*/Map.xml
  Sinmai_Data/StreamingAssets/A000/mapTreasure/*/MapTreasure.xml
  Sinmai_Data/StreamingAssets/A000/AssetBundleImages/... (images -> assets/)

The output is one dependency-free JS file (data/collections.js) so the site can
be hosted on GitHub + Vercel with no backend and no build step.
"""
import argparse
import datetime
import json
import os
import sys
import xml.etree.ElementTree as ET

CATEGORIES = [
    # key, table dir, xml file, UI label, image manifest key, has images
    ("title", "title", "Title.xml", "称号", None),
    ("icon", "icon", "Icon.xml", "头像", "icon"),
    ("plate", "plate", "Plate.xml", "姓名框", "plate"),
    ("frame", "frame", "Frame.xml", "背景", "frame"),
    ("chara", "chara", "Chara.xml", "旅行伙伴", "chara"),
    ("partner", "partner", "Partner.xml", "搭档", "partner"),
]

CATEGORY_DESCRIPTIONS = {
    "title": "称号徽章 · 可设置于玩家信息顶部",
    "icon": "玩家头像 · 个人资料与成绩页显示",
    "plate": "姓名框 · 玩家名称外框",
    "frame": "背景 · 玩家信息页面背景",
    "chara": "旅行伙伴 · ちほー区域中相遇的伙伴",
    "partner": "搭档 · 语音与外观搭档",
}


def t(root, path):
    el = root.find(path)
    return "" if el is None or el.text is None else el.text.strip()


def sub_id_str(root, field):
    return t(root, field + "/id"), t(root, field + "/str")


def parse_item_tables(table_root):
    """Return dict key -> list of raw dicts."""
    by_cat = {}
    for key, table, xmlfile, label, asset_key in CATEGORIES:
        d = os.path.join(table_root, table)
        items = []
        if not os.path.isdir(d):
            print("missing table dir:", d)
            by_cat[key] = items
            continue
        for folder in sorted(os.listdir(d)):
            p = os.path.join(d, folder, xmlfile)
            if not os.path.isfile(p):
                continue
            try:
                r = ET.parse(p).getroot()
            except Exception as exc:  # noqa: BLE001
                print("XML parse failed:", p, exc)
                continue
            nid, name = sub_id_str(r, "name")
            if not nid:
                continue
            gid, genre = sub_id_str(r, "genre")
            rid, release = sub_id_str(r, "releaseTagName")
            oid, open_name = sub_id_str(r, "netOpenName")
            eid, event = sub_id_str(r, "eventName")
            item = {
                "id": int(nid),
                "name": name,
                "genre": genre,
                "genreId": gid,
                "release": release,
                "open": open_name,
                "event": event,
                "isDefault": t(r, "isDefault") == "true",
                "disabled": t(r, "disable") == "true",
                "condition": t(r, "normText"),
                "dispCond": t(r, "dispCond"),
                "priority": int(t(r, "priority") or "0"),
            }
            for opt in ("rareType", "isEffect", "isCopyright", "color"):
                v = t(r, opt)
                if v:
                    item[opt] = v
            # Keep the raw source folder name (useful when cross-checking the DB).
            item["_folder"] = folder
            items.append(item)
        items.sort(key=lambda x: x["id"])
        by_cat[key] = items
        print(f"{key}: {len(items)} rows")
    return by_cat


def map_chara_conditions(table_root):
    """Use mapTreasure (TreasureType=Character) + Map.xml reward distances.

    Returns cid -> list of {map, distance}.
    """
    treasure_to_chara = {}
    mt_root = os.path.join(table_root, "mapTreasure")
    if os.path.isdir(mt_root):
        for folder in os.listdir(mt_root):
            p = os.path.join(mt_root, folder, "MapTreasure.xml")
            if not os.path.isfile(p):
                continue
            try:
                r = ET.parse(p).getroot()
            except Exception:
                continue
            if (r.findtext("TreasureType") or "").strip() != "Character":
                continue
            cid = t(r, "CharacterId/id")
            tid = t(r, "name/id")
            if cid and tid:
                treasure_to_chara[int(tid)] = int(cid)

    reward = {}
    maps_root = os.path.join(table_root, "map")
    if os.path.isdir(maps_root):
        for folder in os.listdir(maps_root):
            p = os.path.join(maps_root, folder, "Map.xml")
            if not os.path.isfile(p):
                continue
            try:
                r = ET.parse(p).getroot()
            except Exception:
                continue
            map_name = t(r, "name/str")
            for ex in r.findall("TreasureExDatas/MapTreasureExData"):
                tid_el = ex.find("TreasureId/id")
                if tid_el is None or not (tid_el.text or "").strip().isdigit():
                    continue
                tid = int(tid_el.text)
                cid = treasure_to_chara.get(tid)
                if cid is None:
                    continue
                distance = (ex.findtext("Distance") or "").strip()
                entry = {"map": map_name, "distance": distance}
                arr = reward.setdefault(cid, [])
                if entry not in arr:
                    arr.append(entry)
    return reward


def format_distance(v):
    if v in (None, ""):
        return "?"
    try:
        return f"{int(v):,}"
    except Exception:
        return str(v)


def attach_sprites(items_by_cat, sprite_manifest, project_root):
    """Attach sprite-sheet crop information for every collection image.

    Each entry is {"u": sheet path, "x","y","w","h": crop in sheet pixels,
    "sw","sh": sheet size}. The frontend turns that into a CSS background crop.
    """
    for key, table, xmlfile, label, asset_key in CATEGORIES:
        if not asset_key:
            for it in items_by_cat[key]:
                it["sprite"] = None
            continue
        cat_manifest = sprite_manifest.get(asset_key, {})
        missing = 0
        for it in items_by_cat[key]:
            padded = f"{it['id']:06d}"
            m = cat_manifest.get(padded)
            if m and m.get("u") and os.path.isfile(os.path.join(project_root, m["u"])):
                it["sprite"] = m
                it["w"] = m["w"]
                it["h"] = m["h"]
            else:
                it["sprite"] = None
                missing += 1
        print(f"sprites {key}: {len(items_by_cat[key])-missing}/{len(items_by_cat[key])}, missing {missing}")


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(here)
    default_game = os.path.dirname(project_root)
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=default_game)
    ap.add_argument("--out", default=os.path.join(project_root, "data", "collections.js"))
    args = ap.parse_args()

    table_root = os.path.join(args.game, "Sinmai_Data", "StreamingAssets", "A000")
    if not os.path.isdir(table_root):
        raise SystemExit("table root not found: " + table_root)
    manifest_path = os.path.join(project_root, "assets", "sprites", "manifest.json")
    if not os.path.isfile(manifest_path):
        raise SystemExit("sprite manifest not found; run tools/build_sprites.py first: " + manifest_path)
    sprite_manifest = json.load(open(manifest_path, encoding="utf-8"))

    by_cat = parse_item_tables(table_root)

    # Travel partner conditions: map rewards come from the official map XMLs.
    reward = map_chara_conditions(table_root)
    matched = unmatched = 0
    for it in by_cat.get("chara", []):
        rr = reward.get(it["id"], [])
        it["area"] = it.get("genre", "")
        if rr:
            matched += 1
            it["mapRewards"] = rr
            it["condition"] = "；".join(
                f"在「{x['map']}」中达到 {format_distance(x['distance'])} 距离后获得（区域奖励）"
                for x in rr
            )
            it["conditionSource"] = "Map / MapTreasure（游戏区域奖励数据）"
        else:
            unmatched += 1
            it["mapRewards"] = []
            it["condition"] = (
                f"所属区域：{it.get('genre', '')}；未在区域奖励距离表找到记录（活动/其他方式，以游戏内为准）"
            )
            it["conditionSource"] = "Chara（游戏角色数据，未记录具体距离）"
    print(f"chara conditions: map={matched}, fallback={unmatched}")

    for it in by_cat.get("title", []):
        it["conditionSource"] = "Title.normText（游戏内条件文本）"
    for key in ("icon", "plate", "frame", "partner"):
        for it in by_cat.get(key, []):
            it["conditionSource"] = "normText（游戏内条件文本）"

    attach_sprites(by_cat, sprite_manifest, project_root)

    # Chinese condition translations produced by tools/translate_conditions.py.
    zh_path = os.path.join(here, "condition_zh.json")
    if os.path.isfile(zh_path):
        zh_map = json.load(open(zh_path, encoding="utf-8"))
        for key in ("title", "icon", "plate", "frame", "partner"):
            for it in by_cat.get(key, []):
                if zh_map.get(it.get("condition")):
                    it["conditionZh"] = zh_map[it["condition"]]
        print(f"conditionZh: {sum(1 for k in ('title','icon','plate','frame','partner') for it in by_cat[k] if it.get('conditionZh'))} items")

    # Strip internal bookkeeping fields.
    for key in by_cat:
        for it in by_cat[key]:
            it.pop("_folder", None)

    categories = []
    for key, table, xmlfile, label, asset_key in CATEGORIES:
        categories.append({
            "key": key,
            "label": label,
            "table": table,
            "description": CATEGORY_DESCRIPTIONS[key],
            "count": len(by_cat[key]),
            "images": bool(asset_key),
        })

    data = {
        "meta": {
            "siteTitle": "枕梦收藏品查询网站",
            "game": "maimai DX 舞萌DX",
            "version": "1.60",
            "source": "游戏客户端 1.60 主数据（Table XML）+ 原始 AssetBundle 图片（雪碧图打包）",
            "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "counts": {c["key"]: c["count"] for c in categories},
        },
        "categories": categories,
        "items": by_cat,
    }

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Generated by tools/build_data.py — data source: maimai DX 1.60 game files */\n")
        f.write("window.ZM_COLLECTION_DATA = ")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("wrote", args.out, os.path.getsize(args.out), "bytes")


if __name__ == "__main__":
    main()
