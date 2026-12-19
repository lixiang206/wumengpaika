# 枕梦收藏品查询网站（收藏品 + 乐曲查询）

舞萌DX（maimai DX）1.60 收藏品图鉴与乐曲资料查询站。**纯静态 HTML 页面**，可直接由 GitHub + Vercel 托管，不需要构建、不需要后端、不需要环境变量。

入口文件：**[index.html](index.html)**

## 功能

- 六类收藏品：**称号、头像、姓名框、背景、旅行伙伴、搭档**，共 **7,056** 件（称号 3,644 / 头像 1,289 / 姓名框 462 / 背景 439 / 旅行伙伴 1,195 / 搭档 27）
- 每件收藏品显示 ID、图片、解锁条件；**日文解锁条件下方新增「中文翻译」**
  - 已为 4,892 条不同条件生成中文对照，覆盖 5,848 件收藏品；原本就是中文的条件不重复显示翻译
  - 中文为按固定句式与词表整理的**非官方对照译文**；歌曲名、角色名、区域名等专有名词保留原文
  - 支持按中文译文搜索
- 点开收藏品详情可看大图、完整解锁条件与中文译文；称号用 CSS 徽章显示稀有度配色
- 多选收藏品，底部托盘批量复制 ID；跨分类选择自动带分类名
- **乐曲查询**：共 **1,439** 首乐曲、**5,692** 个谱面
  - 按曲名、曲师、ID、BPM 或分类搜索；按分类、版本筛选
  - 每首乐曲：ID、曲绘、曲名、曲师、BPM、分类、版本
  - 详细谱面表：BASIC / ADVANCED / EXPERT / MASTER / Re:MASTER（及宴会場「宴」），等级、定数、谱师，以及 **TAP / HOLD / SLIDE / TOUCH / BREAK / 合计**物量
  - 17 个宴会場 L/R 双人谱显示的是左右两侧合计（与官方 maxNotes 一致）
- 深链接：`#/title/5101`、`#/character/201`、`#/music/8`
- 移动端适配；没有外部 API、没有第三方图片外链、不保留外部主站链接

## 预览

![首页](docs/preview-home.png)

![称号图鉴（含中文译文）](docs/preview-title.png)

![乐曲查询](docs/preview-music.png)

![乐曲谱面物量](docs/preview-music-chart.png)

## 数据源（逆向到游戏客户端源头）

数据不是从第三方收藏品网站转抄的，全部从 **maimai DX 1.60 官方客户端文件**重新提取：

| 内容 | 源文件 |
|---|---|
| 称号 | `Sinmai_Data/StreamingAssets/A000/title/*/Title.xml` |
| 头像 | `.../A000/icon/*/Icon.xml` |
| 姓名框 | `.../A000/plate/*/Plate.xml` |
| 背景 | `.../A000/frame/*/Frame.xml` |
| 搭档 | `.../A000/partner/*/Partner.xml` |
| 旅行伙伴 | `.../A000/chara/*/Chara.xml` |
| 旅行伙伴距离奖励 | `.../A000/map/*/Map.xml` + `.../A000/mapTreasure/*/MapTreasure.xml` |
| 收藏品图片 | `.../A000/AssetBundleImages/{icon,nameplate,frame,partner,chara}/ui_*.ab` |
| 乐曲资料 | `.../A000/music/*/Music.xml`、`.../A000/musicLevel/*/MusicLevel.xml` |
| 谱面物量 | `.../A000/music/*/*.ma2` 末尾的 `T_NUM_*` / `T_REC_*` 统计 |
| 曲绘 | `.../A000/AssetBundleImages/jacket_s/ui_jacket_*_s.ab`（用 Music.xml 的 `movieName.id` 对应，不是 music id） |

- 收藏品：`normText` 原文保留，另加 `conditionZh` 中文对照（见 `tools/condition_zh.json`）
- 旅行伙伴：1,008 条由 `map` / `mapTreasure` 计算为「在某某区域达到某距离后获得（区域奖励）」；其余 187 条没有距离记录，显示所属区域并注明以游戏内为准
- 乐曲：1,439 首；谱面数 5,692；物量拆分规则为 `TAP = T_NUM_TAP − T_REC_TTP`、`HOLD = T_NUM_HLD − T_REC_THO`、`TOUCH = T_REC_TTP + T_REC_THO`、`SLIDE = T_NUM_SLD`、`BREAK = T_NUM_BRK`，合计等于该谱面的 `maxNotes`
- 故事类称号条件也做了人工中文对照

### 图片打包

- 收藏品 3,423 张独立图片打包为 **69 张 WebP 雪碧图**（`assets/sprites/`）
- 1,312 张不同曲绘打包为 **17 张 WebP 雪碧图**（`assets/music/jackets/`）
- 首页保留 5 张收藏品预览小图（`assets/previews/`）
- 当前总计约 **113 个文件、83.9 MiB**：`assets` 93 个文件、`data` 4.63 MiB、`docs` 4 张预览图、`tools` 7 个文件

> 注：1 个旅行伙伴「希望钥匙」ID `559999` 没有对应图片，页面自动显示占位；称号本来就是文字徽章，用 CSS 渲染。数据为 1.60 客户端主数据中的全部条目（含以后游戏版本标签的条目）。

## 目录结构

```
.
├── index.html
├── styles.css
├── app.js
├── favicon.svg
├── vercel.json
├── data/
│   ├── collections.js      收藏品数据 + 每件的 sprite 坐标 + conditionZh
│   └── music.js            乐曲 / 谱面 / 物量 / 曲绘坐标
├── assets/
│   ├── sprites/            69 张收藏品雪碧图 + manifest.json
│   ├── previews/           5 张首页预览图
│   └── music/
│       ├── jackets/        17 张曲绘雪碧图
│       └── manifest.json
├── docs/                   页面预览截图
├── tools/
│   ├── extract_assets.py       从游戏 AssetBundle 提取收藏品单图
│   ├── build_sprites.py        收藏品单图 -> 雪碧图
│   ├── build_data.py           收藏品数据 + 雪碧图坐标
│   ├── translate_conditions.py 日本语条件 -> 中文对照（+ condition_zh.json）
│   ├── build_music_assets.py   曲绘提取 + 雪碧图打包（需 UnityPy）
│   └── build_music_data.py     Music.xml / MusicLevel / .ma2 -> data/music.js
├── README.md
└── .gitignore
```

## 部署到 GitHub + Vercel

### 用 GitHub Desktop（推荐，本项目的发布方式）

1. 在 GitHub Desktop 中 Clone 你的仓库（或 `Add Local Repository` 选择本地仓库）。
2. 将本项目文件夹中的内容复制进仓库根目录，确保看到 `index.html`、`data/`、`assets/` 等。
3. 在 GitHub Desktop 左侧确认变更 → 填写 Summary → **Commit to main** → **Push origin**。
4. Vercel 已连接仓库时会自动部署；没有连接时到 Vercel **Add New → Project** 导入仓库。
   - Framework Preset：`Other`
   - Build Command / Install Command：留空
   - Output Directory：`.`

### GitHub 网页上传的限制

GitHub 网页一次最多 100 个文件、单文件 25 MB。早期版本有 3,423 张独立图片需要拆成雪碧图才能网页上传；现在已经把图片合并，又增加了乐曲功能，总文件数约 113 个，**请直接用 GitHub Desktop / git 推送，不要再用网页逐批上传**。Zip 压缩包只用于下载和解压，不能直接当 GitHub 仓库上传。

Vercel 的 `vercel.json` 仅设置静态资源缓存头，不需要任何重写规则。也可以本地预览：

```bash
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

## 后续更新数据（需要新版客户端）

需要 Python 3 + Pillow + UnityPy：

```bash
pip install UnityPy Pillow

# 收藏品单图（先放临时目录，不要直接传单图到 GitHub）
python tools/extract_assets.py --game "E:\path\to\maimaiDX" --out "E:\path\to\individual_assets" --quality 80
python tools/build_sprites.py --source "E:\path\to\individual_assets" --out assets --quality 86

# 曲绘 + 乐曲数据
python tools/build_music_assets.py --game "E:\path\to\maimaiDX" --out assets/music --quality 82
python tools/build_music_data.py --game "E:\path\to\maimaiDX"

# 收藏品数据（会读取 tools/condition_zh.json 写入 conditionZh）
python tools/build_data.py --game "E:\path\to\maimaiDX"
# 如条件文本有变动，可重新生成译文表并写回 collections.js
python tools/translate_conditions.py --write
```

`--game` 指向包含 `Sinmai_Data/StreamingAssets/A000` 的游戏根目录。

## 声明

非官方爱好者工具，与 SEGA / 华立科技无关。收藏品名称、解锁条件、图片、乐曲资料、谱面物量与曲绘均来自「舞萌DX」游戏客户端文件，版权归相关权利人所有。中文译文为非官方对照，仅供参考。请勿用于商业用途或违反游戏服务条款的用途。
