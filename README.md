# 枕梦的舞萌收藏品查询网站（收藏品 · 乐曲 · 资料 · 工具）

舞萌DX（maimai DX）1.60 收藏品与乐曲资料查询站。**纯静态 HTML 页面**，由 GitHub + Vercel 托管，不需要构建、不需要后端、不需要环境变量。

入口文件：**[index.html](index.html)**　·　线上地址：<https://www.maimaipaika.top/>

## 功能

### 收藏品

- 六类收藏品：**称号、头像、姓名框、背景、旅行伙伴、搭档**，共 **7,056** 件（称号 3,644 / 头像 1,289 / 姓名框 462 / 背景 439 / 旅行伙伴 1,195 / 搭档 27）
- 每件收藏品显示 ID、图片、解锁条件；**日文解锁条件下方提供「中文翻译」**
  - 4,892 条不同条件生成中文对照，覆盖 5,848 件收藏品；原本就是中文的条件不重复显示翻译
  - 中文为按固定句式与词表整理的**非官方对照译文**；歌曲名、角色名、区域名等专有名词保留原文
- 点开收藏品可看大图、完整原文与中文译文；称号使用 CSS 徽章显示稀有度配色
- 多选收藏品，底部托盘批量复制 ID；跨分类选择自动带分类名
- 深链接：`#/title/5101`、`#/character/201`、`#/music/8`、`#/areas/1`、`#/courses/601001` 等

### 乐曲

- 共 **1,439** 首乐曲、**5,692** 个谱面
- 按曲名、曲师、ID、BPM 或分类搜索；按分类、版本筛选
- 每首乐曲：ID、**400×400 高清曲绘**、曲名、曲师、BPM、分类、版本
- 详细谱面表：BASIC / ADVANCED / EXPERT / MASTER / Re:MASTER（及宴会場「宴」），等级、定数、谱师，以及 **TAP / HOLD / SLIDE / TOUCH / BREAK / 合计**物量
- 17 个宴会場 L/R 双人谱显示左右两侧合计（与官方 maxNotes 一致）
- 乐曲详情内额外提供：
  - **完整圆形谱面回放**：接入落雪咖啡屋开源的 `@lxns-network/maimai-chart-engine`（MIT，本地打包为 `assets/chart/lxns-engine.js`）与公开 simai 谱面。按游戏按键布局，**1 = 右上，顺时针 2–8，8 = 左上**；支持完整 SLIDE 轨迹、HOLD、TOUCH、BREAK 音符、打击特效、实时 FPS 显示、随谱面 BPM 事件变化的 BPM、小节和连击 / BREAK 计数，以及播放 / 暂停、0.5× / 1× / 1.5× / 2×、进度拖动和难度切换。回放画面使用该引擎的 `MainRenderer`（四拍入场、`&first` 偏移和所有打击效果）；若在线谱面获取失败或 `11879` 未收录，则退回本机 `data/chart_notes.bin` 的简化圆形渲染
  - **官方 AWB 音源（推荐，最准确）**：点「选择官方 AWB」选 `Sinmai_Data/StreamingAssets/A000/SoundData/musicXXXXXX.awb`，或点「选择 SoundData 文件夹」后按当前乐曲自动匹配；用浏览器内 HCA WASM 解码游戏原始音源（`cueName.id` 映射，例如宴曲 100018 使用 `music000018.awb`），无需上传、不请求外部服务器。官方服务器只对外提供加密的 option / patch 包，没有可用的全曲音频直链接；`SoundData` 的 1,444 个 `.awb` 约 9.3 GB，不能直接放进 100 MB 的静态站
  - **LXNS 在线音源 / 完整谱面预览**：打开回放时会自动尝试载入落雪咖啡屋（LXNS）公开资源 CDN 的同曲 MP3（`https://assets2.lxns.net/maimai/music/{cueId}.mp3`，CORS `*`）；乐曲详情里的「查分器完整预览 ↗」会用 iframe 加载 `https://maimai.lxns.net/chart?game=maimai&chart_id={歌曲ID}&difficulty={难度}` 的公开「谱面预览（测试版）」，由对方页面渲染完整 SLIDE 路径、TOUCH 判定区、音频、打击音效与时间轴。本站 `song.id` 与对方的 `chart_id` 对照目前匹配 1,438 / 1,439 首（`11879` 暂未收录，本站不显示该按钮）。这是第三方服务，需要联网，页面结构与脚本可能变化；打不开时可在浮层点「新窗口打开」
  - **key 音（落雪默认音）**：使用落雪查分器的默认打击音 WAV（`answer` / `tap` / `slide` / `touch` / `touch_hold` / `break` / `ex` / `cheer` / `break_slide` / `break_slide_cheer`），并以引擎的 `prepareAudioEvents` 事件为准：普通 TAP 播 `tap`；星星（SLIDE）头部播 `tap` 判定音，滑条阶段在延迟时刻播 `slide`；BREAK 播 `break` + `cheer`，BREAK SLIDE 播 `break_slide`；TOUCH / TOUCH HOLD / EX 分别用对应默认音。这些 WAV 统一带 50ms 前置静音，播放时会自动跳过/补偿，避免打击音比谱面晚；默认音量 100%，带限幅器，可开关/调音量；与音频同步。可选本机 MP3 / WAV / OGG / FLAC / M4A，带音画偏移/起始位置（秒，默认 0，可自己填写）；也可「在线找同曲音源」搜索 MajdataNet 同名玩家上传音频（第三方，可能不是官方版本，也可能对不上；官方 AWB 最准）
  - **谱面密度图**：每 4 小节一根柱，颜色由音符类型构成
  - **物量节奏示意**：按密度段抽样的 5 轨动画，支持 0.5× / 1× / 2×、进度拖动；按谱面数据聚合，**不是实际键位与节拍还原**
  - **相似乐曲推荐**：按 BPM、最高定数、最高物量、分类与曲师接近程度推荐 5 首
  - **全屏查看曲绘 / 下载曲绘 PNG**

### 游戏资料页

- **区域地图** `#/areas`：179 个区域、2,048 个距离奖励节点；查看各区域路线、奖励与解锁条件线索，可跳到对应收藏品或乐曲
- **段位课程** `#/courses`：176 套课程（当前版本 30 套），每套 4 首曲目；生命、回复与判定扣血规则
- **挑战** `#/challenges`：32 个挑战，每个含 5 天 Relax 日程、目标乐曲与生命 / 难度
- **商店** `#/shop`：233 个条目，其中 11 个当前可见；分类、兑换价格与库存
- **活动** `#/events`：897 条活动记录，其中 698 条带说明文字
- **搭档亲密度奖励**：25 位搭档 × 6 个亲密度档位的 150 条奖励，已加入搭档详情

### 工具（顶栏「工具」）

| 工具 | 说明 |
|---|---|
| **名片工坊** `#/card` | 选称号、头像、姓名框、背景、旅行伙伴、搭档并输入玩家名，实时生成「舞萌DX」风格名片；Canvas 输出 1200×680 PNG，分享链接携带全部收藏品 ID 与玩家名 |
| **版本差分** `#/updates` | 任选两个 `releaseTag`，比较新增 / 移除的收藏品与乐曲；大列表折叠，旅行伙伴因没有 `releaseTag` 不参与 |
| **段位模拟器** `#/simulator` | 当前版本 30 套课程；每首输入 GREAT / GOOD / MISS，按 Course.xml 的 life / recover / 扣血规则逐步模拟生命值与是否通过 |
| **并排对比** `#/compare` | 两件收藏品并排比较图片、条件、稀有度和元数据；或两首乐曲并排比较曲绘、BPM、等级、定数、物量 |
| **Rating 计算器** `#/rating` | 按定数、达成率与评级系数计算单曲 Rating；输入当前 / 目标 Rating 做粗略目标规划 |
| **段位 · 挑战日历** `#/calendar` | 按月浏览段位课程开放、挑战开始日期与活动说明的日期分布；点击日期查看当天记录 |
| **打印 / 导出** `#/print` | 任意收藏品、乐曲、区域、课程详情可点「打印」得到干净详情页；导出收藏品 / 谱面 / 区域奖励 / 课程 CSV，全站 JSON 和 Markdown 摘要 |
| **图鉴画廊** `#/gallery` | 七类图片（头像、姓名框、背景、称号、旅行伙伴、搭档、曲绘）的大图预览、上一张 / 下一张、3 秒自动轮播与分页缩略图 |

### 搜索增强

- 收藏品与乐曲支持**空格分隔多关键词**（AND）、全角 / 半角归一化、平假名 / 片假名统一
- 乐曲支持数值条件：`定数>=13.7`、`bpm>180`、`tap>400`、`hold>=20`、`slide>10`、`touch>0`、`break<50`、`total>800`，可用 `const` / `物量` / `合计` / `=` 等写法；条件与普通关键词可混用
- 示例：`定数>=13.7`、`bpm>180 定数>=14`、`MASTER tap>400`

### 离线 / PWA

- `manifest.webmanifest` + Service Worker (`sw.js`)；支持添加到主屏幕（standalone、主题色、192/512/maskable 图标）
- 页脚「保存离线资源」会缓存 95 个图片资源（约 81.2 MiB）；应用外壳、五个数据文件（含压缩谱面回放数据）、谱面贴图、key 音、HCA 解码器、LXNS 渲染引擎与工具页面脚本随 Service Worker 安装缓存，可断网打开收藏品、乐曲、谱面回放与工具（未载入音频时仍可静音播放并触发 key 音；完整谱面在线获取失败时自动用本机简化渲染）
- 所有核心查询与工具都在同源静态文件内，无第三方图片外链；只有主动点击「在线找同曲音源」时才会请求 MajdataNet 的公开 API/CDN

### 移动端

- 响应式布局：顶栏横向滑动、卡片网格、详情弹窗、工具表单、画廊与日历在 390px 宽度下无横向溢出

## 数据源（逆向到游戏客户端源头）

数据不是从第三方收藏品网站转抄的，全部从 **maimai DX 1.60 官方客户端文件**重新提取：

| 内容 | 源文件 |
|---|---|
| 称号 / 头像 / 姓名框 / 背景 / 搭档 / 旅行伙伴 | `A000/{title,icon,plate,frame,partner,chara}/*/*.xml` |
| 旅行伙伴距离奖励 | `A000/map/*/Map.xml` + `A000/mapTreasure/*/MapTreasure.xml` |
| 搭档亲密度奖励 | `A000/partnerCloseness/*/PartnerCloseness.xml` |
| 收藏品图片 | `A000/AssetBundleImages/{icon,nameplate,frame,partner,chara}/ui_*.ab` |
| 乐曲资料 | `A000/music/*/Music.xml`、`A000/musicLevel/*/MusicLevel.xml`、`A000/musicGenre/*`、`A000/musicVersion/*` |
| 谱面物量 | `A000/music/*/*.ma2` 末尾的 `T_NUM_*` / `T_REC_*` 统计 |
| 谱面密度时间轴 | `A000/music/*/*.ma2` 的音符行，按小节聚合为每 4 小节的类型计数 |
| 谱面回放数据 | `A000/music/*/*.ma2` 的音符行、BPM 事件、RESOLUTION；编码为 `data/chart_notes.bin`（gzip JSON，约 2.59 MB，5,692 张谱面） |
| 官方音源映射 | `A000/music/*/Music.xml` 的 `cueName.id` → `SoundData/musicXXXXXX.awb` |
| 默认打击音（key 音） | 落雪查分器公开音效：`public/assets/maimai/chart/{answer,tap,slide,touch,touch_hold,break,ex,cheer,break_slide,break_slide_cheer}.wav`；用其 `prepareAudioEvents` 计算触发时刻和音效层 |
| 在线音源 / 完整谱面预览 | 落雪咖啡屋 maimai DX 查分器：`assets2.lxns.net/maimai/chart/*.txt`（simai）、`assets2.lxns.net/maimai/music/*.mp3`、`maimai.lxns.net/chart` 的 iframe 嵌入，以及 MIT 开源的 `maimai-chart-engine`（打包为 `assets/chart/lxns-engine.js`）；属于第三方公开服务，不是正式数据源 |
| 音符贴图 | `Sinmai_Data/resources.assets`（UnityPy 提取 Sprite）：`Tap_01`、`Hold_00`、`Star_00`、`UI_NOTES_Touch_01`、`Break_01` |
| 曲绘 | `A000/AssetBundleImages/jacket/ui_jacket_*` 的 400px 版本（用 Music.xml 的 `movieName.id` 对应） |
| 区域 / 课程 / 挑战 / 商店 / 活动 | `A000/{map,course,challenge,shopItem,event}/*` 对应 XML |

- 收藏品：`normText` 原文保留，另加 `conditionZh` 中文对照（见 `tools/condition_zh.json`）
- 旅行伙伴：1,008 条由 `map` / `mapTreasure` 计算为「在某某区域达到某距离后获得」；其余 187 条没有距离记录，显示所属区域并注明以游戏内为准
- 物量拆分规则：`TAP = T_NUM_TAP − T_REC_TTP`、`HOLD = T_NUM_HLD − T_REC_THO`、`TOUCH = T_REC_TTP + T_REC_THO`、`SLIDE = T_NUM_SLD`、`BREAK = T_NUM_BRK`，合计等于该谱面的 `maxNotes`
- 段位模拟器的规则直接来自 `Course.xml` 的 `life` / `recover` / `*damage` 字段，是简化模型，不是官方模拟器
- 密度与节奏图的音符类型分类为近似归类；柱状图与节奏图只用于观察难点段分布
- 谱面回放使用浏览器内 HCA WASM 解码本地 AWB（cricodecs 的 HCA 解码器，ISC 许可，许可文件在 `assets/chart/hca-LICENSE.txt`）；官方服务器只有加密 option / patch 包，因此官方音源必须从本机游戏目录读取
- 完整谱面回放使用落雪咖啡屋开源项目 [maimai-prober-frontend](https://github.com/Lxns-Network/maimai-prober-frontend) 的 `packages/maimai-chart-engine`（MIT，许可文件在 `assets/chart/lxns-engine-LICENSE.txt`），用 esbuild 打成浏览器 bundle；`assets/chart/sensor.webp` 来自其公开的 `public/assets/maimai/chart/sensor.webp`

### 图片打包

- 收藏品 3,423 张独立图片打包为 **69 张 WebP 雪碧图**（`assets/sprites/`）
- 1,312 张不同曲绘打包为 **17 张 400px WebP 雪碧图**（`assets/music/jackets/`）
- 首页保留 5 张收藏品预览小图（`assets/previews/`）
- 谱面回放使用 **5 张原始音符贴图** + **10 个 LXNS 默认打击音 WAV** + HCA WASM 解码器 + LXNS 谱面引擎/sensor（共 21 个文件，`assets/chart/`）
- 当前总计约 **144 个文件、95.0 MiB**（99,659,744 字节）；其中离线图片资源 95 个、约 81.2 MiB，数据 5 个文件、约 9.7 MiB
- 为适配 Vercel Hobby 的 **100 MB 源文件上传上限**，收藏品雪碧图使用 WebP 质量 78、曲绘雪碧图使用质量 68 重新压缩；分辨率与雪碧图坐标未变。请勿直接添加未压缩大图

> 注：1 个旅行伙伴「希望钥匙」ID `559999` 没有对应图片，页面自动显示占位；称号本来就是文字徽章，用 CSS 渲染。数据为 1.60 客户端主数据中的全部条目（含以后游戏版本标签的条目）。

## 目录结构

```
.
├── index.html
├── styles.css
├── app.js
├── sw.js                      Service Worker（离线壳 + 图片缓存 + 保存离线资源）
├── manifest.webmanifest
├── offline-assets.json        「保存离线资源」的图片清单
├── favicon.svg
├── vercel.json
├── data/
│   ├── collections.js         收藏品数据 + sprite 坐标 + conditionZh
│   ├── music.js               乐曲 / 谱面 / 物量 / 400px 曲绘坐标
│   ├── extras.js              区域奖励 / 课程 / 挑战 / 商店 / 活动 / 搭档亲密度
│   ├── chart_density.js       5,692 张谱面的 4 小节密度直方图
│   └── chart_notes.bin        5,692 张谱面的音符时间轴（gzip JSON，供谱面回放）
├── assets/
│   ├── icons/                 192 / 512 / maskable 512 PWA 图标
│   ├── sprites/               69 张收藏品雪碧图 + manifest.json
│   ├── previews/              5 张首页预览图
│   ├── chart/                 原始音符贴图 5 张、LXNS 默认打击音 WAV 10 个、HCA WASM/JS（ISC 许可）、LXNS 谱面引擎/sensor（MIT 许可）
│   └── music/
│       ├── jackets/           17 张 400px 曲绘雪碧图
│       └── manifest.json
├── tools/
│   ├── extract_assets.py          从游戏 AssetBundle 提取收藏品单图
│   ├── build_sprites.py           收藏品单图 -> 雪碧图
│   ├── build_data.py              收藏品数据 + 雪碧图坐标
│   ├── translate_conditions.py    日文条件 -> 中文对照（+ condition_zh.json）
│   ├── build_music_assets.py      曲绘提取 + 雪碧图打包（--hd 用 400px 原始资源；需 UnityPy）
│   ├── build_music_data.py        Music.xml / MusicLevel / .ma2 -> data/music.js
│   ├── build_extra_data.py        区域、课程、挑战、商店、活动、搭档亲密度 -> data/extras.js
│   ├── build_chart_density.py     .ma2 音符行 -> data/chart_density.js
│   ├── build_chart_notes.py       .ma2 音符 + BPM -> data/chart_notes.bin（gzip）
│   ├── build_pwa_icons.py         生成 PWA 图标（Pillow）
│   └── build_offline_manifest.py  生成 offline-assets.json
├── README.md
└── .gitignore
```

## 部署到 GitHub + Vercel

### 用 GitHub Desktop（本项目的发布方式）

1. 在 GitHub Desktop 中 Clone 仓库 `lixiang206/wumengpaika`（或 Add Local Repository 选择本地仓库）。
2. 将本项目文件夹中的内容复制进仓库根目录，确保看到 `index.html`、`data/`、`assets/` 等。
3. 在 GitHub Desktop 左侧确认变更 → 填写 Summary → **Commit to main** → **Push origin**。
4. Vercel 已连接仓库时会自动部署；没有连接时到 Vercel **Add New → Project** 导入仓库。
   - Framework Preset：`Other`
   - Build Command / Install Command：留空
   - Output Directory：`.`

也可以本地预览：

```bash
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

> GitHub 网页一次最多 100 个文件、单文件 25 MB。本项目有 144 个文件，**请直接用 GitHub Desktop / git 推送，不要用网页逐批上传**。Zip 压缩包只用于下载和解压。

## 后续更新数据

需要 Python 3 + Pillow；曲绘/图标提取需要 UnityPy：

```bash
pip install UnityPy Pillow

# 收藏品单图（先放临时目录，不要直接传单图到 GitHub）
python tools/extract_assets.py --game "E:\path\to\maimaiDX" --out "E:\path\to\individual_assets" --quality 80
python tools/build_sprites.py --source "E:\path\to\individual_assets" --out assets --quality 78

# 400px 曲绘 + 乐曲数据（本包使用 quality 68 控制体积）
python tools/build_music_assets.py --game "E:\path\to\maimaiDX" --out assets/music --hd --quality 68
python tools/build_music_data.py --game "E:\path\to\maimaiDX"

# 收藏品数据（读取 tools/condition_zh.json 写入 conditionZh）
python tools/build_data.py --game "E:\path\to\maimaiDX"
python tools/translate_conditions.py --write   # 如条件文本有变动

# 资料页、谱面密度、谱面回放、PWA 资源
python tools/build_extra_data.py --game "E:\path\to\maimaiDX"
python tools/build_chart_density.py --game "E:\path\to\maimaiDX"
python tools/build_chart_notes.py --game "E:\path\to\maimaiDX"
python tools/build_pwa_icons.py
python tools/build_offline_manifest.py
```

`--game` 指向包含 `Sinmai_Data/StreamingAssets/A000` 的游戏根目录。更新数据或图片后，请同步修改 `index.html` / `sw.js` 的 `20261222-21` 版本号并重新运行 `build_offline_manifest.py`，避免 Service Worker 使用旧缓存。

## 声明

非官方爱好者工具，与 SEGA / 华立科技无关。收藏品名称、解锁条件、图片、乐曲资料、谱面物量、区域与课程数据和曲绘均来自「舞萌DX」游戏客户端文件，版权归相关权利人所有。中文译文为非官方对照，段位模拟器与 Rating 目标规划仅为参考，请以游戏内实际内容为准。请勿用于商业用途或违反游戏服务条款的用途。
