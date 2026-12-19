#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build Chinese translations for the Japanese unlock-condition texts.

The source game data stores most `normText` unlock conditions in Japanese.
This script adds a `conditionZh` field to the non-chara categories.  It is a
rule-based translator built around maimai's recurring condition templates, so
it runs offline and is reproducible.  Proper nouns (song titles, partner
names, area names) are kept in their original form.

Usage:
    python tools/translate_conditions.py --write
    python tools/translate_conditions.py --audit
"""
import argparse
import json
import os
import re
import sys

KANA = re.compile(r"[\u3040-\u30ff]")

# Whole-condition translations that are not template based.
SPECIAL = {
    "はじめから所持": "初始持有",
    "SEGAからのプレゼントです": "来自 SEGA 的礼物",
    "アットホームな職場です": "温馨的职场",
    "アットホームな社食です": "温馨的员工食堂",
    "特定の条件を達成して獲得": "达成特定条件后获得",
    "スタンダードコースに登録": "报名标准课程",
    "KALEIDXSCOPEモードをクリア": "通关 KALEIDXSCOPE 模式",
    "プリズムタワーをクリア": "通关棱镜塔",
    "キットクマガシッテイル": "熊肯定知道",
    "オトモダチ[Ｂｒｅａｋ]に勝利": "战胜好友[Break]",
    "アイコン「SEGA本社」をセットして若い力[でらっくす]/MASTER/ALL PERFECT": "设置头像「SEGA本社」后，游玩《若い力》（DX谱面） / MASTER / ALL PERFECT",
    "アイコン「SEGA本社」をセットして若い力[でらっくす]/MASTER/RANK S": "设置头像「SEGA本社」后，游玩《若い力》（DX谱面） / MASTER / S 评级",
    "アイコン「月ノ美兎」をセットしてVirtual to LIVE[でらっくす]/プレイ": "设置头像「月ノ美兎」后，游玩《Virtual to LIVE》（DX谱面）",
    "称号「刀削麺を知っているか？」をセットしたプレイヤーとマッチングプレイ": "与设置了称号「刀削麺を知っているか？」的玩家匹配游玩",
    "称号「こんにちさくさく～」をセットしたプレイヤーと称号「こんばんゆいゆい～」をセットしたプレイヤーの2人でプレイ": "与分别设置了称号「こんにちさくさく～」和「こんばんゆいゆい～」的两位玩家一起游玩",
    "はじまりのちほー/青春ちほー/メトロポリスちほー/ドラゴンちほー/天界ちほー制覇": "制霸 はじまりのちほー、青春ちほー、メトロポリスちほー、ドラゴンちほー、天界ちほー",
    # Story conditions (narrative texts shown as unlock conditions).
    "これは今から少し昔の話、この世界を壊してしまった始まりの物語。": "这是稍早以前的故事，是一个毁掉这个世界的最初的故事。",
    "ちょっとエラーを発生させるだけのつもりだった。でも、流転者は黒く染まり、フィラーとなってデータを破壊し始めた……。": "本来只是想让系统发生一点错误。可是流转者被染黑，变成了填充者，开始破坏数据……。",
    "どこかの世界にいる名前も分からない誰かさん、私の声は届いているのかしら。": "在某个世界里的某位连名字都不知道的人，我的声音能传达到吗？",
    "どこかの世界にいる名前も知らない誰かさん、あなたが知ってる物語はきっとここから始まるのでしょうね。": "在某个世界里的某位连名字都不知道的人，你所知道的故事一定是从这里开始的吧。",
    "データの破壊、バグの侵食は局地的には収まらず、やがて世界を繋ぐ6つの扉まで及んだ。": "数据的破坏与 Bug 的侵蚀并未只停留在局部，最终波及到连接世界的六扇门。",
    "ペンダントの黒い水晶で流転者が持つフラグメントに触れた。": "用吊坠上的黑色水晶触碰了流转者持有的碎片。",
    "小さな黒い水晶がついたペンダントが胸元でかすかに揺れる。それは中央の空に浮かぶ巨大な水晶にどこか似ていた。": "胸前挂着的镶有小块黑色水晶的吊坠轻轻摇晃。它似乎和中央天空中漂浮的巨大水晶有几分相似。",
    "扉も再び繋がって、私が始めた物語はここで終わり。でもそれで良かったのかもしれない……。": "门再次相连，由我开始的故事也在这里结束。不过，这样或许也不错……",
    "本来の力を取り戻した彼女のおかげでフィラーは消え、扉も再生されていった。でも扉は世界とのリンクを失ったまま。": "多亏她取回了原本的力量，填充者消失了，门也重新生成。然而门依然失去了与世界的连接。",
    "異常を察知して集まったゲートキーパーたちも次々とシャットダウンしてしまった。": "察觉异常而聚集起来的守门人也一个接一个地宕机了。",
    "私は、私だけは、彼女の本当の望みを知っている……。": "我，只有我知道，她真正的愿望是……。",
    "6つの扉は閉ざされ、鍵もノイズと共に消えてしまった。": "六扇门被封闭，钥匙也随着噪声一同消失了。",
}

SLASH_MAP = {
    "全難易度": "全难度",
    "全難易度プレイ": "全难度游玩",
    "プレイ": "游玩",
    "一回のクレジットでプレイ": "单次投币内游玩",
    "一回のクレジットでALL PERFECT": "单次投币内 ALL PERFECT",
    "一回のクレジットで3回プレイ": "单次投币内游玩 3 次",
    "一回のクレジットでFULL SYNC DX": "单次投币内 FULL SYNC DX",
    "2人以上でプレイ": "2 人以上游玩",
    "2人以上": "2 人以上",
    "4人でプレイ": "4 人游玩",
    "マッチングプレイ": "匹配游玩",
    "トラックスキップ発動": "发动跳曲功能",
    "勝利": "获胜",
    "敗北": "失败",
    "CLEAR": "通关",
    "1P側": "1P 侧",
    "2P側": "2P 侧",
    "SPEED SONIC": "速度 SONIC",
    "SPEED 1": "速度 1",
    "上下ミラー": "上下镜像",
    "左右ミラー": "左右镜像",
    "全曲": "全曲目",
    "ムービーの明るさ「暗い」でプレイ": "将影片亮度设为「暗」后游玩",
    "お気に入りカテゴリからプレイ": "从收藏分类中游玩",
    "ALL PERFECT+を2回達成": "达成 ALL PERFECT+ 2 次",
    "天界ちほー制覇": "制霸天界区域",
    # Game terms kept as Chinese players normally use them.
    "ALL PERFECT": "ALL PERFECT",
    "ALL PERFECT+": "ALL PERFECT+",
    "FULL COMBO": "FULL COMBO",
    "FULL COMBO+": "FULL COMBO+",
    "FULL SYNC": "FULL SYNC",
    "FULL SYNC+": "FULL SYNC+",
    "FULL SYNC DX": "FULL SYNC DX",
    "FULL SYNC DX+": "FULL SYNC DX+",
    "1 MISS": "1 MISS",
    "15 MISS": "15 MISS",
    "BASIC": "BASIC",
    "ADVANCED": "ADVANCED",
    "EXPERT": "EXPERT",
    "MASTER": "MASTER",
    "Re:Master": "Re:MASTER",
    "Re:MASTER": "Re:MASTER",
    "BASIC～MASTER": "BASIC～MASTER",
    "BASIC～Re:MASTER": "BASIC～Re:MASTER",
}

RANK_RE = re.compile(r"^RANK ([A-Z+]+)$")
GOAL_TERMS = {
    "ALL PERFECT": "ALL PERFECT",
    "ALL PERFECT+": "ALL PERFECT+",
    "FULL COMBO": "FULL COMBO",
    "FULL COMBO+": "FULL COMBO+",
    "FULL SYNC": "FULL SYNC",
    "FULL SYNC+": "FULL SYNC+",
    "FULL SYNC DX": "FULL SYNC DX",
    "FULL SYNC DX+": "FULL SYNC DX+",
    "CLEAR": "通关",
}


def localize_name(s):
    """Translate generic nouns that appear inside partner/stamp names."""
    return (
        s.replace("アイコン[", "头像[")
         .replace("フレーム[", "背景[")
         .replace("プレート[", "姓名框[")
    )


def localize_game(s):
    return s.replace("maimai でらっくす", "maimai DX")


def localize_place(s):
    # Names of areas/objects used in "clear X" conditions.
    return (
        s.replace("希望の扉", "希望之门")
         .replace("白の扉", "白色之门")
         .replace("赤の扉", "红色之门")
         .replace("青の扉", "蓝色之门")
         .replace("黄の扉", "黄色之门")
         .replace("紫の扉", "紫色之门")
         .replace("黒の扉", "黑色之门")
         .replace("プリズムタワー", "棱镜塔")
    )


def translate_song_part(p):
    if p in SLASH_MAP:
        return SLASH_MAP[p]
    m = RANK_RE.match(p)
    if m:
        return m.group(1) + " 评级"
    # Song annotations: [でらっくす] = DX chart, [スタンダード] = standard chart.
    m = re.match(r"^(.+)\[でらっくす\]$", p)
    if m:
        return "《" + m.group(1) + "》（DX谱面）"
    m = re.match(r"^(.+)\[スタンダード\]$", p)
    if m:
        return "《" + m.group(1) + "》（标准谱面）"
    m = re.match(r"^(.+)\[でらっくす\]をプレイ$", p)
    if m:
        return "游玩《" + m.group(1) + "》（DX谱面）"
    m = re.match(r"^(.+)\[スタンダード\]をプレイ$", p)
    if m:
        return "游玩《" + m.group(1) + "》（标准谱面）"
    m = re.match(r"^(\d+)回プレイ$", p)
    if m:
        return "游玩 " + m.group(1) + " 次"
    m = re.match(r"^(.+)を(\d+)回プレイ$", p)
    if m:
        return "游玩《" + m.group(1) + "》" + m.group(2) + " 次"
    m = re.match(r"^称号「(.+)」をセットしたプレイヤーと2人でプレイ$", p)
    if m:
        return "与设置了称号「" + m.group(1) + "」的玩家双人游玩"
    m = re.match(r"^称号「(.+)」をセットしたプレイヤーとマッチングプレイ$", p)
    if m:
        return "与设置了称号「" + m.group(1) + "」的玩家匹配游玩"
    m = re.match(r"^称号「(.+)」をセット$", p)
    if m:
        return "设置称号「" + m.group(1) + "」"
    m = re.match(r"^アイコン\[(.+)\]をセット$", p)
    if m:
        return "设置头像[" + m.group(1) + "]"
    m = re.match(r"^つあーメンバー「(.+)」をセット$", p)
    if m:
        return "设置旅行伙伴「" + m.group(1) + "」"
    m = re.match(r"^パートナー「(.+)」をセット$", p)
    if m:
        return "设置伙伴「" + m.group(1) + "」"
    m = re.match(r"^(.+)をつあーメンバーにセット$", p)
    if m:
        return "将「" + m.group(1) + "」设为旅行伙伴"
    m = re.match(r"^(.+)をセットしてプレイ$", p)
    if m:
        return "设置「" + m.group(1) + "」后游玩"
    # A handful of conditions use 全楽曲 rather than 全曲.
    q = p.replace("全曲", "全曲目").replace("全楽曲", "全曲目")
    if q != p:
        return q
    return p


def translate_condition(c):
    s = c.strip()
    if s in SPECIAL:
        return SPECIAL[s]
    # Song-accomplishment conditions use "/" to separate songs, difficulty
    # and the goal.  Handle simple awakening templates first (their character
    # names can themselves contain "/").
    m = re.match(r"^(.+?)のキャラクターを(\d+)回ずつ覚醒$", s)
    if m:
        return "将「" + m.group(1) + "」的角色各觉醒 " + m.group(2) + " 次"
    m = re.match(r"^(.+?)のキャラクターを(\d+)回覚醒$", s)
    if m:
        return "将「" + m.group(1) + "」的角色觉醒 " + m.group(2) + " 次"
    m = re.match(r"^(.+?)を(\d+)回ずつ覚醒$", s)
    if m:
        return "将「" + m.group(1) + "」各觉醒 " + m.group(2) + " 次"
    m = re.match(r"^(.+?)を(\d+)回覚醒$", s)
    if m:
        return "将「" + m.group(1) + "」觉醒 " + m.group(2) + " 次"
    m = re.match(r"^(.+?)のスタンプを(\d+)個集める$", s)
    if m:
        return "收集「" + localize_name(m.group(1)) + "」的 " + m.group(2) + " 个印章"
    m = re.match(r"^(.+?)の親密度が([\d,]+)に到達$", s)
    if m:
        return "与「" + localize_name(m.group(1)) + "」的亲密度达到 " + m.group(2)
    m = re.match(r"^つあーメンバーの合計覚醒数が([\d,]+)回に到達$", s)
    if m:
        return "旅行伙伴累计觉醒次数达到 " + m.group(1) + " 次"
    m = re.match(r"^(.+?)で遭遇するオトモダチに(\d+)連勝$", s)
    if m:
        place = "区域中" if m.group(1) == "ちほー" else "「" + localize_place(m.group(1)) + "」中"
        return "战胜在" + place + "遇到的伙伴，取得 " + m.group(2) + " 连胜"
    m = re.match(r"^(.+?)で遭遇するオトモダチに(\d+)勝$", s)
    if m:
        place = "区域中" if m.group(1) == "ちほー" else "「" + localize_place(m.group(1)) + "」中"
        return "战胜在" + place + "遇到的伙伴，取得 " + m.group(2) + " 胜"
    m = re.match(r"^全国オトモダチ対戦で(\d+)連勝$", s)
    if m:
        return "在全国好友对战中取得 " + m.group(1) + " 连胜"
    m = re.match(r"^全国オトモダチ対戦で(\d+)勝$", s)
    if m:
        return "在全国好友对战中取得 " + m.group(1) + " 胜"
    m = re.match(r"^(.+?)でレーティング([\d,]+)達成$", s)
    if m:
        return "在 " + localize_game(m.group(1)) + " 中 Rating 达到 " + m.group(2)
    m = re.match(r"^レーティング([\d,]+)達成$", s)
    if m:
        return "Rating 达到 " + m.group(1)
    m = re.match(r"^(.+?)で初心者を抜けた$", s)
    if m:
        return "在 " + localize_game(m.group(1)) + " 中脱离新手阶段"
    m = re.match(r"^(.+?)で段位(.+?)到達$", s)
    if m:
        return "在 " + localize_game(m.group(1)) + " 中达到段位" + m.group(2).replace("皆伝", "皆传")
    m = re.match(r"^(.+?)を(1P側|2P側)でプレイ$", s)
    if m:
        return "使用 " + ("1P 侧" if m.group(2) == "1P側" else "2P 侧") + " 游玩 " + localize_game(m.group(1))
    m = re.match(r"^(.+?)をプレイ$", s)
    if m:
        name = localize_game(m.group(1))
        if name.endswith("[でらっくす]"):
            name = "《" + name[:-len("[でらっくす]")] + "》（DX谱面）"
        return "游玩 " + name
    m = re.match(r"^(.+?)をクリア$", s)
    if m:
        return "通关「" + localize_place(m.group(1)) + "」"
    m = re.match(r"^(.+?)制覇$", s)
    if m:
        return "制霸 " + m.group(1)
    m = re.match(r"^サークルクラス(.+?)に到達$", s)
    if m:
        return "Circle 等级达到 " + m.group(1)
    m = re.match(r"^サークルフェスタ シーズン(\d+)[　 ](.+)$", s)
    if m:
        prize = {"上位入賞": "上位奖", "参加賞": "参赛奖"}.get(m.group(2), m.group(2))
        return "Circle Festival 第 " + m.group(1) + " 赛季 " + prize
    m = re.match(r"^(\d{4})年(\d{1,2})月 サークルポイント報酬$", s)
    if m:
        return m.group(1) + "年" + m.group(2) + "月 Circle 点数奖励"
    m = re.match(r"^累計(\d+)日ログイン$", s)
    if m:
        return "累计登录 " + m.group(1) + " 天"
    m = re.match(r"^連続(\d+)日ログイン$", s)
    if m:
        return "连续登录 " + m.group(1) + " 天"
    m = re.match(r"^累計移動距離 ([\d,]+)K[ｍm]$", s)
    if m:
        return "累计移动距离 " + m.group(1) + " km"
    m = re.match(r"^(真|裏)?(.+?) 合格$", s)
    if m:
        rank = (m.group(1) or "") + m.group(2)
        rank = rank.replace("裏皆伝", "里皆传")
        return "通过「" + rank.replace("皆伝", "皆传") + "」"
    m = re.match(r"^(.+?)を(\d+)回達成$", s)
    if m:
        term = GOAL_TERMS.get(m.group(1), m.group(1))
        return "达成 " + term + " " + m.group(2) + " 次"
    if "/" in s:
        parts = s.split("/")
        new = [translate_song_part(p) for p in parts]
        if new != parts:
            return " / ".join(new)
        return None
    m = re.match(r"^(.+?)で獲得$", s)
    if m:
        return "在「" + m.group(1) + "」中获得"
    m = re.match(r"^(.+?) [Cc]omplete$", s)
    if m:
        return "完成「" + m.group(1) + "」"
    m = re.match(r"^maimai楽曲の豆知識[　 ]楽曲「(.+?)」と「(.+?)」のジャンル名です$", s)
    if m:
        return "maimai 乐曲小知识：乐曲《" + m.group(1) + "》和《" + m.group(2) + "》的曲风名称。"
    m = re.match(r"^maimai楽曲の豆知識[　 ]楽曲「(.+?)」のジャンル名です$", s)
    if m:
        return "maimai 乐曲小知识：乐曲《" + m.group(1) + "》的曲风名称。"
    m = re.match(r"^パートナー「(.+)」をセットしてプレイ$", s)
    if m:
        return "设置伙伴「" + m.group(1) + "」后游玩"
    m = re.match(r"^(.+?)をセットしてプレイ$", s)
    if m:
        return "设置「" + m.group(1) + "」后游玩"
    return None


def load_data(path):
    s = open(path, encoding="utf-8").read()
    prefix = "window.ZM_COLLECTION_DATA = "
    data = json.loads(s.split(prefix, 1)[1].rstrip(";\n"))
    return s, data


def collect_translations(data):
    cats = ["title", "icon", "plate", "frame", "partner"]
    conds = sorted({it["condition"] for cat in cats for it in data["items"][cat]})
    result = {}
    unmatched = []
    for c in conds:
        t = translate_condition(c)
        if t and t != c:
            result[c] = t
        elif KANA.search(c) and t is None:
            unmatched.append(c)
        # conditions without kana that stay unchanged are already Chinese /
        # game terms and do not need a separate translation line.
    return result, unmatched


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    project = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.join(project, "data", "collections.js"))
    ap.add_argument("--map", default=os.path.join(here, "condition_zh.json"))
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--audit", action="store_true")
    args = ap.parse_args()

    raw, data = load_data(args.data)
    result, unmatched = collect_translations(data)
    print("translated unique conditions:", len(result), "| unmatched (kana):", len(unmatched))
    if args.audit:
        for c in unmatched:
            print("UNMATCHED", repr(c))
        # Also show slash conditions where no segment could be translated.
        return
    if not args.write:
        return
    with open(args.map, "w", encoding="utf-8", newline="\n") as f:
        json.dump(result, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    # Add conditionZh to the generated data.  Items without a translation keep
    # no extra field; the frontend checks `it.conditionZh`.
    for cat in ("title", "icon", "plate", "frame", "partner"):
        for it in data["items"][cat]:
            if it["condition"] in result:
                it["conditionZh"] = result[it["condition"]]
            else:
                it.pop("conditionZh", None)
    for cat in ("chara",):
        for it in data["items"][cat]:
            it.pop("conditionZh", None)
    with open(args.data, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Generated by tools/build_data.py + tools/translate_conditions.py — data source: maimai DX 1.60 game files */\n")
        f.write("window.ZM_COLLECTION_DATA = ")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("wrote", args.map, "and", args.data)
    if unmatched:
        print("NOTE: run with --audit to list untouched kana conditions")


if __name__ == "__main__":
    main()
