# 枕梦收藏品查询网站

舞萌DX（maimai DX）1.60 收藏品图鉴 / 查询站，**纯静态 HTML 页面**，可直接上传到 GitHub 并由 Vercel 托管，不需要构建、不需要后端、不需要环境变量。

入口文件：**[index.html](index.html)**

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
- 支持深链接，例如 `#/title/5101`（千本樱称号）、`#/character/201`（水野舞衣）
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

图片从原始 Unity AssetBundle 解码后导出为 WebP（保留透明通道）：头像 128px、姓名框 720px 宽、背景 720px 宽、旅行伙伴 256px、搭档 128px。共导出 3,423 张图片，约 51 MiB。

> 注：数据为游戏 1.60 客户端主数据中的全部条目（含以后游戏版本标签的条目）；1 个旅行伙伴「希望钥匙」ID `559999` 没有对应图片，页面会自动显示占位。称号在游戏中本身就是文字徽章，页面用 CSS 渲染，不依赖固定图片。

## 目录结构

```
.
├── index.html              入口（纯 HTML）
├── styles.css              页面样式
├── app.js                  查询/筛选/分页/多选/弹窗/路由
├── favicon.svg             站点图标
├── docs/                   页面预览截图
├── vercel.json             Vercel 静态托管头配置（可选）
├── data/
│   └── collections.js      由游戏数据生成的数据集（约 3 MB）
├── assets/
│   ├── manifest.json       图片尺寸/文件大小记录
│   ├── icon/               1,293 张 WebP
│   ├── plate/              464 张 WebP
│   ├── frame/              443 张 WebP
│   ├── chara/              1,195 张 WebP
│   └── partner/             28 张 WebP
└── tools/
    ├── extract_assets.py   从游戏 AssetBundle 提取图片
    └── build_data.py       从游戏 Table XML / Map 生成数据集
```

## 部署到 GitHub + Vercel

1. 把**整个文件夹的内容**放到一个 GitHub 仓库根目录（不要只上传 `index.html`，`data/` 和 `assets/` 必须一起上传）。
2. 在 Vercel 点击 **Add New → Project**，Import 这个仓库。
3. 设置：
   - Framework Preset：`Other`
   - Build Command：留空（不需要构建）
   - Output Directory：默认 `.`
   - Install Command：留空
4. Deploy。Vercel 会自动把根目录的 `index.html` 作为首页。

也可以在任何静态服务器上直接运行，例如本地：

```bash
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

直接双击 `index.html` 也能打开（数据通过 `<script>` 加载，图片用相对路径，不需要本地服务器）。使用哈希路由，不需要 Vercel rewrite 配置。

## 后续更新数据（需要新版客户端）

需要 Python + Pillow + UnityPy：

```bash
pip install UnityPy Pillow

# 1) 从新版游戏客户端重新导出图片（会覆盖 assets 下的对应目录）
python tools/extract_assets.py --game "E:\path\to\maimaiDX" --out assets --quality 80

# 2) 重新生成 data/collections.js
python tools/build_data.py --game "E:\path\to\maimaiDX"

# 3) 如果版本号变了，把 tools/build_data.py 里 meta.version 改成新版本号
```

（`--game` 指向包含 `Sinmai_Data/StreamingAssets/A000` 的游戏根目录。）

## 声明

非官方爱好者工具，与 SEGA / 华立科技无关。收藏品名称、解锁条件与图片均来自「舞萌DX」游戏客户端文件，版权归相关权利人所有。请勿用于商业用途或违反游戏服务条款的用途。
