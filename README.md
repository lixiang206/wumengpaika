# 枕梦收藏品查询网站（GitHub 网页上传版）

舞萌DX（maimai DX）1.60 收藏品图鉴 / 查询站，**纯静态 HTML 页面**，可直接上传到 GitHub 并由 Vercel 托管，不需要构建、不需要后端、不需要环境变量。

入口文件：**[index.html](index.html)**

## 为什么有这个版本

原版 `assets/` 里有 **3,423 张单独的 WebP 图片**。GitHub 的网页上传一次最多 100 个文件，直接拖拽几千张图片会失败；官方 `.zip` 也超过 GitHub 单文件 25 MB 的网页上传限制。

这个版本把图片重新打包进了 **69 张 WebP 雪碧图（sprite sheets）**，并只保留 5 张首页预览小图：

| 内容 | 文件数 | 大小 |
|---|---:|---:|
| `assets/sprites/icon-*.webp` | 6 | 约 7.3 MiB |
| `assets/sprites/chara-*.webp` | 19 | 约 21.0 MiB |
| `assets/sprites/frame-*.webp` | 28 | 约 20.5 MiB |
| `assets/sprites/plate-*.webp` | 15 | 约 9.6 MiB |
| `assets/sprites/partner-*.webp` | 1 | 约 0.2 MiB |
| `assets/sprites/manifest.json` | 1 | 约 0.3 MiB |
| `assets/previews/*.webp` | 5 | 很小 |

整个 `assets` 目录现在只有 **75 个文件、约 59 MiB**，单张雪碧图最大约 1.5 MiB。整个仓库共 **88 个文件、约 64 MiB**，小于 GitHub 网页一次 100 个文件的限制，**不要上传 zip 压缩包，要解压后上传文件**。

页面通过 CSS `background-position` 从雪碧图裁出每一张收藏品图片，视觉上和原版单图版一致。原来的单图版仍在 `zhenmeng-collection`（其 `assets1/` 是原图片目录）。

## 预览

![首页](docs/preview-home.png)

![称号图鉴](docs/preview-title.png)

## 功能

- 六类收藏品：**称号、头像、姓名框、背景、旅行伙伴、搭档**
- 共 **7,056** 件：称号 3,644 / 头像 1,289 / 姓名框 462 / 背景 439 / 旅行伙伴 1,195 / 搭档 27
- 按名称、ID、解锁条件搜索；支持分类、版本、稀有度筛选、分页、每页 24/48/96 条
- 每件收藏品显示 **ID、图片、解锁条件**，点开有详情弹窗
  - 称号：CSS 徽章（根据游戏 `rareType` 用铜/银/金/彩虹配色渲染）
  - 旅行伙伴：解锁条件由官方 `map` / `mapTreasure` 数据换算为「在某某区域达到某距离后获得（区域奖励）」
  - 其他：使用游戏表中的 `normText`（游戏原文）
- 多选收藏品，底部托盘可批量复制 ID；跨分类选择时自动带上分类名（如 `称号 000302`）
- 深链接：`#/title/5101`（千本樱称号）、`#/character/201`（水野舞衣）
- 移动端适配；所有数据、图片随站点一起托管，**不依赖第三方收藏品网站或图片外链**
- 站点名：**枕梦收藏品查询网站**；不保留外部主站链接

## 数据源（逆向到游戏客户端源头）

数据不是从第三方收藏品网站转抄的，而是从 **maimai DX 1.60 官方客户端文件**重新提取：

| 内容 | 源文件 |
|---|---|
| 称号 | `Sinmai_Data/StreamingAssets/A000/title/*/Title.xml` |
| 头像 | `.../A000/icon/*/Icon.xml` |
| 姓名框 | `.../A000/plate/*/Plate.xml` |
| 背景 | `.../A000/frame/*/Frame.xml` |
| 搭档 | `.../A000/partner/*/Partner.xml` |
| 旅行伙伴 | `.../A000/chara/*/Chara.xml` |
| 旅行伙伴距离奖励 | `.../A000/map/*/Map.xml` + `.../A000/mapTreasure/*/MapTreasure.xml` |
| 图片 | `.../A000/AssetBundleImages/{icon,nameplate,frame,partner,chara}/ui_*.ab` |

提取出的字段包括 `normText`（解锁条件原文）、`genre`、`releaseTagName`、`netOpenName`、`dispCond`、`rareType`、`isDefault` 等。旅行伙伴的 `TreasureType=Character` 与其 `Map.xml` 中的 `Distance` 组合成区域奖励解锁条件（1,008 条有具体距离；其余 187 条在源数据中没有记录距离，显示区域名并标注以游戏内为准）。

图片先由 UnityPy 从原始 AssetBundle 解码为单张 WebP（头像 128px、姓名框 720px 宽、背景 720px 宽、旅行伙伴 256px、搭档 128px），再用 Pillow 打进雪碧图。共 3,423 张单图、69 张雪碧图。

> 注：数据为游戏 1.60 客户端主数据中的全部条目（含以后游戏版本标签的条目）；1 个旅行伙伴「希望钥匙」ID `559999` 没有对应图片，页面会自动显示占位。称号在游戏中本身就是文字徽章，用 CSS 渲染。

## 目录结构

```
.
├── index.html              入口（纯 HTML）
├── styles.css              页面样式（含雪碧图裁剪）
├── app.js                  查询/筛选/分页/多选/弹窗/路由
├── favicon.svg
├── vercel.json             Vercel 缓存头配置
├── data/
│   └── collections.js      游戏数据 + 每件收藏品的 sprite 坐标（约 3.2 MB）
├── assets/
│   ├── sprites/            69 张雪碧图 + manifest.json
│   └── previews/           5 张首页预览图
├── docs/                   页面预览截图
├── tools/
│   ├── extract_assets.py   从游戏 AssetBundle 提取单图
│   ├── build_sprites.py    把单图打包成雪碧图
│   └── build_data.py       从游戏 Table XML / Map 生成数据 + 雪碧图坐标
├── README.md
└── .gitignore
```

所有非 `assets` 文件加起来约 5 MB。

## 部署到 GitHub + Vercel

### 方法 A：用 GitHub 网页上传（推荐这个拆分版）

1. 解压本项目的 zip（**不要直接把 zip 拖进 GitHub**，GitHub 网页上传有 25 MB 单文件限制）。
2. 在 GitHub 打开你的仓库 `main` 分支，把旧文件更新为新版：
   - 上传/覆盖 `index.html`、`app.js`、`styles.css`、`data/collections.js` 等根目录文件；
   - 确保仓库里存在新的 `assets/` 目录（包含 `sprites/` 和 `previews/`，一共 75 个文件）；
   - 旧仓库里如果还有空的/旧的 `assets`，先删掉，再上传新的 `assets`。
3. 每次 GitHub 网页上传尽量不超过 100 个文件；这个版本整个目录共 88 个文件，可以 1 次传完（如果一次拖拽失败，就拆成根目录文件、`data/`、`assets/` 两次传）。
4. Vercel 会自动重新部署。

### 方法 B：用 GitHub Desktop / git（更适合以后维护）

GitHub 网页的上传限制只针对网页上传。**用 git 推送不用拆分**，原来 3,423 张单图（54 MB）本身完全在 GitHub 仓库正常大小范围内。若不想以后每次受 100 文件限制，建议用 GitHub Desktop 把整个文件夹提交：

```bash
git init
git add .
git commit -m "deploy zhenmeng collection sprite edition"
git branch -M main
git remote add origin https://github.com/<你的账号>/<仓库>.git
git push -u origin main
```

Vercel 设置：**Add New → Project → Import Git Repository → Framework Preset: Other → Build Command 留空 → Output Directory `.` → Deploy**。

也可以任何静态服务器直接运行：

```bash
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

直接双击 `index.html` 也能打开（数据用 `<script>` 加载、图片是站点内相对路径，无需本地服务器）。使用哈希路由，不需要 rewrite 配置。

## 后续更新数据（需要新版客户端）

需要 Python + Pillow + UnityPy：

```bash
pip install UnityPy Pillow

# 1) 从新版客户端提取单张图片到临时目录（不要把单图直接传到 GitHub）
python tools/extract_assets.py --game "E:\path\to\maimaiDX" --out "E:\path\to\individual_assets" --quality 80

# 2) 打包成雪碧图（写入 assets/sprites 和 assets/previews）
python tools/build_sprites.py --source "E:\path\to\individual_assets" --out assets --quality 86

# 3) 重新生成 data/collections.js（带 sprite 坐标）
python tools/build_data.py --game "E:\path\to\maimaiDX"

# 4) 如果版本号变了，把 tools/build_data.py 里 meta.version 改成新版本号
```

（`--game` 指向包含 `Sinmai_Data/StreamingAssets/A000` 的游戏根目录。）

## 声明

非官方爱好者工具，与 SEGA / 华立科技无关。收藏品名称、解锁条件与图片均来自「舞萌DX」游戏客户端文件，版权归相关权利人所有。请勿用于商业用途或违反游戏服务条款的用途。
