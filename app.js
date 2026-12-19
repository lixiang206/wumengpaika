/* 枕梦收藏品查询网站 — static single-page application */
(function () {
  'use strict';

  const DATA = window.ZM_COLLECTION_DATA;
  const viewEl = document.getElementById('view');
  if (!DATA || !DATA.items) {
    viewEl.innerHTML = '<div class="empty-state"><h3>收藏品数据加载失败</h3><p>请确认 data/collections.js 与 index.html 在同一个站点目录中。</p></div>';
    return;
  }

  const META = DATA.meta;
  const CATS = DATA.categories.slice();
  const CATS_BY_KEY = new Map(CATS.map((c) => [c.key, c]));
  const ITEMS = DATA.items;
  const ITEM_BY_KEY = new Map();
  const NAV_KEYS = CATS.map((c) => c.key);
  const CAT_TO_ROUTE = { title: 'title', icon: 'icon', plate: 'nameplate', frame: 'frame', chara: 'character', partner: 'partner' };
  const ROUTE_TO_CAT = { title: 'title', icon: 'icon', plate: 'plate', nameplate: 'plate', frame: 'frame', character: 'chara', chara: 'chara', partner: 'partner' };
  const MUSIC = window.ZM_MUSIC_DATA || { meta: {}, songs: [] };
  const SONGS = Array.isArray(MUSIC.songs) ? MUSIC.songs : [];
  const MUSIC_META = MUSIC.meta || {};
  const SONG_BY_ID = new Map(SONGS.map((s) => [s.id, s]));
  const MUSIC_GENRE_LABELS = new Map(SONGS.map((s) => [s.genre, s.genreZh || s.genre]));

  const RARE_CLASS = { Normal: 'normal', Bronze: 'bronze', Silver: 'silver', Gold: 'gold', Rainbow: 'rainbow' };
  const RARE_LABEL = { Normal: '普通', Bronze: '青铜', Silver: '白银', Gold: '黄金', Rainbow: '彩虹' };
  const RARE_ORDER = ['Normal', 'Bronze', 'Silver', 'Gold', 'Rainbow'];
  const PREVIEW_IDS = { title: 1, icon: 11, plate: 11, frame: 100101, chara: 101, partner: 11 };
  const PREVIEW_CLASS = { icon: 'icon-preview', plate: 'plate-preview', frame: 'frame-preview', chara: 'chara-preview', partner: 'partner-preview' };
  const PREVIEW_FILES = {
    icon: 'assets/previews/icon-000011.webp',
    plate: 'assets/previews/plate-000011.webp',
    frame: 'assets/previews/frame-100101.webp',
    chara: 'assets/previews/chara-000101.webp',
    partner: 'assets/previews/partner-000011.webp'
  };

  const ICONS = {
    title: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2l2.55 5.2 5.75.84-4.15 4.05.98 5.72L12 16.3l-5.13 2.7.98-5.72L3.7 9.24l5.75-.84z"/></svg>',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.2 20c.7-3.6 3.2-5.6 6.8-5.6s6.1 2 6.8 5.6"/></svg>',
    plate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6.2" width="18" height="11.6" rx="3.2"/><path d="M7 10.2h10M7 14h6"/></svg>',
    frame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.3" cy="9.4" r="1.5"/><path d="M4 17l5-4 4 3 2.7-2.7L20 17"/></svg>',
    chara: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.8-6.2 6.8-12A6.8 6.8 0 1 0 5.2 9c0 5.8 6.8 12 6.8 12z"/><circle cx="12" cy="9" r="2.3"/></svg>',
    partner: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18.2V5.8l10-2v12.4"/><ellipse cx="6.6" cy="18.6" rx="2.7" ry="2.1"/><ellipse cx="16.6" cy="16.8" rx="2.7" ry="2.1"/><path d="M9 9.3l10-2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="M15.6 15.6L20.5 20.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2l2.2 6.3 6.4 2.2-6.4 2.2L12 19.2l-2.2-6.3L3.4 10.7l6.4-2.2z"/></svg>',
    empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.2 16.2L21 21M8.3 9.6c.5-.6 1.1-.9 1.8-.9M8.3 13.2h5.4"/></svg>'
  };

  // Precompute search text and maps.
  for (const cat of NAV_KEYS) {
    for (const it of ITEMS[cat]) {
      it._id6 = pad6(it.id);
      ITEM_BY_KEY.set(cat + ':' + it.id, it);
      it._search = [it.name, it._id6, String(it.id), it.genre, it.release, it.open, it.event, it.area, it.condition, it.conditionZh]
        .filter(Boolean).join('\n').toLowerCase();
    }
  }
  for (const song of SONGS) {
    song._id6 = pad6(song.id);
    song._search = [
      song.name, song._id6, String(song.id), song.artist, song.genre, song.genreZh,
      song.version, song.release, String(song.bpm),
      ...song.charts.map((c) => c.name + ' ' + c.level + ' ' + c.designer)
    ].filter(Boolean).join('\n').toLowerCase();
  }

  const state = {
    route: 'home',
    views: {},
    selection: new Map(),
    modal: null,
    modalReturnFocus: null,
    musicView: { query: '', genre: 'all', release: 'all', page: 1, pageSize: 24 }
  };

  const els = {
    nav: document.getElementById('category-nav'),
    tray: document.getElementById('selection-tray'),
    trayCount: document.getElementById('tray-count'),
    toast: document.getElementById('toast'),
    modalRoot: document.getElementById('modal-root')
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }
  function pad6(n) { return String(n).padStart(6, '0'); }
  function num(n) { return Number(n || 0).toLocaleString('zh-CN'); }
  function catLabel(cat) { return cat === 'music' ? '乐曲查询' : (CATS_BY_KEY.get(cat)?.label || cat); }
  function rareSlug(v) { return RARE_CLASS[v] || 'normal'; }
  function getView(cat) {
    if (!state.views[cat]) {
      state.views[cat] = { query: '', genre: 'all', release: 'all', rare: 'all', page: 1, pageSize: 24 };
    }
    return state.views[cat];
  }
  function freshView() { return { query: '', genre: 'all', release: 'all', rare: 'all', page: 1, pageSize: 24 }; }
  function navRoute(cat) { return CAT_TO_ROUTE[cat] || cat; }
  function parseHash() {
    const parts = (location.hash || '').replace(/^#\/?/, '').split(/[/?]/).filter(Boolean);
    const first = parts[0] ? parts[0].toLowerCase() : '';
    if (first === 'music') {
      let id = null;
      if (parts[1] && /^\d+$/.test(parts[1])) {
        const n = parseInt(parts[1], 10);
        if (SONG_BY_ID.has(n)) id = n;
      }
      return { cat: 'music', id };
    }
    const cat = first ? (ROUTE_TO_CAT[first] || 'home') : 'home';
    let id = null;
    if (cat !== 'home' && parts[1] && /^\d+$/.test(parts[1])) {
      const n = parseInt(parts[1], 10);
      if (ITEM_BY_KEY.has(cat + ':' + n)) id = n;
    }
    return { cat, id };
  }
  function iconFor(cat) { return '<span class="cat-icon" aria-hidden="true">' + (ICONS[cat] || '') + '</span>'; }
  function navIconFor(cat) { return '<span class="nav-icon" aria-hidden="true">' + (ICONS[cat] || '') + '</span>'; }
  function titleBadgeHtml(it, large) {
    const slug = rareSlug(it.rareType);
    return '<div class="title-badge rare-' + slug + (large ? ' large' : '') + '" title="' + esc(it.name) + '">' +
      '<span class="tb-star" aria-hidden="true">✦</span><span class="tb-text">' + esc(it.name) + '</span><span class="tb-star" aria-hidden="true">✦</span>' +
      '</div>';
  }
  function rarityChipHtml(it) {
    if (!it.rareType) return '';
    return '<span class="rarity-chip rare-' + rareSlug(it.rareType) + '">' + esc(RARE_LABEL[it.rareType] || it.rareType) + '</span>';
  }
  function fallbackMedia(cat, title) {
    return '<div class="card-media is-fallback">' + '<span class="fallback-icon">' + (ICONS[cat] || '') + '</span>' + '<span>' + esc(title || '暂无图片') + '</span></div>';
  }
  function spriteStyle(s) {
    if (!s) return '';
    const posX = s.sw === s.w ? 0 : (s.x / (s.sw - s.w)) * 100;
    const posY = s.sh === s.h ? 0 : (s.y / (s.sh - s.h)) * 100;
    const sizeX = (s.sw / s.w) * 100;
    const sizeY = (s.sh / s.h) * 100;
    return "background-image:url('" + esc(s.u) + "');" +
      'background-size:' + sizeX.toFixed(4) + '% ' + sizeY.toFixed(4) + '%;' +
      'background-position:' + posX.toFixed(4) + '% ' + posY.toFixed(4) + '%;' +
      'aspect-ratio:' + s.w + ' / ' + s.h + ';';
  }
  function spriteHtml(s, label, extraClass) {
    if (!s) return '';
    return '<div class="sprite' + (extraClass ? ' ' + extraClass : '') + '" role="img" aria-label="' + esc(label) + '" style="' + spriteStyle(s) + '"></div>';
  }

  /* ---------- navigation ---------- */
  function renderNav() {
    const categoryLinks = CATS.map((c) =>
      '<a class="nav-link" href="#/' + navRoute(c.key) + '" data-cat="' + c.key + '">' +
        navIconFor(c.key) + '<span>' + esc(c.label) + '</span>' +
      '</a>'
    ).join('');
    els.nav.innerHTML = categoryLinks +
      '<a class="nav-link nav-link-music" href="#/music" data-cat="music">' +
        navIconFor('music') + '<span>乐曲查询</span>' +
      '</a>';
  }
  function updateNav(activeCat) {
    els.nav.querySelectorAll('.nav-link').forEach((a) => {
      const on = a.dataset.cat === activeCat;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- home ---------- */
  function previewFor(cat) {
    if (cat === 'title') {
      const it = ITEM_BY_KEY.get('title:1') || ITEMS.title[0];
      return it ? titleBadgeHtml(it) : '';
    }
    if (PREVIEW_FILES[cat]) {
      return '<img class="' + (PREVIEW_CLASS[cat] || '') + '" src="' + PREVIEW_FILES[cat] + '" alt="" loading="lazy" decoding="async">';
    }
    return '<span class="fallback-icon">' + (ICONS[cat] || '') + '</span>';
  }
  function renderHome() {
    const total = NAV_KEYS.reduce((sum, k) => sum + ITEMS[k].length, 0);
    const title = META.siteTitle || '枕梦收藏品查询网站';
    const cardsHtml = CATS.map((c) =>
      '<a class="category-card" href="#/' + navRoute(c.key) + '">' +
        '<div class="cat-preview">' + previewFor(c.key) + '</div>' +
        '<div class="cat-info">' + iconFor(c.key) +
          '<div><span class="cat-name">' + esc(c.label) + '</span><p class="cat-desc">' + esc(c.description) + '</p></div>' +
          '<span class="cat-count">' + num(ITEMS[c.key].length) + '</span>' +
        '</div>' +
      '</a>'
    ).join('');
    const promoIndexes = SONGS.length ? [0, Math.floor(SONGS.length / 3), Math.floor(SONGS.length * 2 / 3), SONGS.length - 1] : [];
    const promoSongs = Array.from(new Set(promoIndexes.map((i) => SONGS[i]).filter(Boolean)));
    const promoHtml = promoSongs.length
      ? '<section class="home-music-promo" aria-label="乐曲查询">' +
          '<div class="home-music-promo-copy">' +
            '<span class="promo-kicker">♪ NEW · SONG DATABASE</span>' +
            '<h2 class="promo-title">乐曲查询</h2>' +
            '<p class="promo-text">已收录 <b>' + num(SONGS.length) + '</b> 首乐曲。按曲名、曲师或 ID 搜索，查看曲绘、BPM、等级与谱面物量：<b>TAP / HOLD / SLIDE / TOUCH / BREAK</b>。</p>' +
            '<a class="hero-btn hero-btn-primary" href="#/music">进入乐曲查询</a>' +
          '</div>' +
          '<div class="home-music-promo-art">' +
            promoSongs.map((s) => '<a class="home-music-jacket" href="#/music/' + s.id + '" title="' + esc(s.name) + '" aria-label="查看乐曲 ' + esc(s.name) + '">' +
              spriteHtml(s.jacket, s.name, 'promo-jacket-sprite') + '</a>').join('') +
          '</div>' +
        '</section>'
      : '';
    viewEl.innerHTML =
      '<section class="home-hero">' +
        '<span class="hero-kicker">✦ MAIMAI DX · COLLECTION ARCHIVE ✦</span>' +
        '<h1 class="hero-title"><span class="hero-star">✦</span> ' + esc(title) + ' <span class="hero-star">✦</span></h1>' +
        '<p class="hero-lead">在梦境里挑一件喜欢的收藏品吧。收录「舞萌DX」头像、姓名框、背景、称号、旅行伙伴与搭档，支持按名称、ID 和解锁条件搜索；并新增 ' + num(SONGS.length) + ' 首乐曲查询，可查看曲绘、BPM 与谱面物量。</p>' +
        '<div class="hero-stats">' +
          '<span class="stat-pill"><b>' + num(total) + '</b> 件收藏品</span>' +
          '<span class="stat-pill"><b>' + CATS.length + '</b> 个分类</span>' +
          '<span class="stat-pill"><b>' + num(SONGS.length) + '</b> 首乐曲</span>' +
          '<span class="stat-pill"><b>Ver ' + esc(META.version) + '</b> 数据版本</span>' +
          '<span class="stat-pill"><b>' + num(ITEMS.chara.filter((x) => x.mapRewards && x.mapRewards.length).length) + '</b> 条区域奖励解锁线索</span>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<a class="hero-btn hero-btn-primary" href="#/title">开始浏览收藏品</a>' +
          '<a class="hero-btn" href="#/icon">先看看头像</a>' +
          '<a class="hero-btn" href="#/music">♪ 乐曲查询</a>' +
        '</div>' +
        '<div class="notice-box">' +
          '<span class="notice-badge">说明</span>' +
          '<p class="notice-text">点击上方分类或下方卡片即可进入图鉴。支持按名称、ID 与解锁条件搜索；点击卡片可以查看大图和完整解锁方式，并附中文译文。卡片右上角的 <b>＋</b> 可以多选，底部会汇总你选中的收藏品 ID。</p>' +
        '</div>' +
      '</section>' +
      '<section class="home-categories" aria-label="收藏品分类">' +
        '<div class="home-section-head"><h2 class="home-section-title">探索六类收藏品</h2><span class="home-section-sub">选择分类开始查询</span></div>' +
        '<div class="home-categories-grid">' + cardsHtml + '</div>' +
        '<p class="home-footnote">数据取自「舞萌DX」' + esc(META.version) + ' 客户端主数据与资源包；收藏品、乐曲谱面与图片均来自游戏客户端文件，非从其他收藏品网站转抄。</p>' +
      '</section>' + promoHtml;
  }

  /* ---------- music ---------- */
  function freshMusicView() { return { query: '', genre: 'all', release: 'all', page: 1, pageSize: 24 }; }
  function musicFiltered() {
    const v = state.musicView;
    let arr = SONGS;
    if (v.genre !== 'all') arr = arr.filter((s) => s.genre === v.genre);
    if (v.release !== 'all') arr = arr.filter((s) => s.release === v.release);
    const q = v.query.trim().toLowerCase();
    if (q) arr = arr.filter((s) => s._search.includes(q));
    return arr;
  }
  function musicCardHtml(song) {
    const charts = song.charts.length
      ? song.charts.map((c) => '<span class="diff-pill diff-' + c.d + '" title="' + esc(c.name + ' ' + c.level + ' · ' + (c.designer || '—')) + '">' + esc(c.name) + ' <b>' + esc(c.level) + '</b></span>').join('')
      : '<span class="music-nocharts">暂无谱面</span>';
    const jacket = song.jacket
      ? spriteHtml(song.jacket, song.name + ' 曲绘', 'music-jacket-sprite')
      : '<span class="music-jacket-fallback">' + ICONS.music + '</span>';
    return '<article class="music-card" data-music-id="' + song.id + '" tabindex="0" role="button" aria-label="乐曲 ' + esc(song.name) + '，ID ' + esc(song._id6) + '，点击查看谱面物量">' +
      '<div class="music-jacket">' + jacket + '</div>' +
      '<div class="music-card-body">' +
        '<div class="music-topline"><span class="id-code">ID ' + esc(song._id6) + '</span><span class="music-genre">' + esc(song.genreZh) + '</span></div>' +
        '<h3 class="music-title">' + esc(song.name) + '</h3>' +
        '<p class="music-artist" title="' + esc(song.artist) + '">' + esc(song.artist || '—') + '</p>' +
        '<div class="music-subline"><span>BPM ' + esc(song.bpm) + '</span><span>' + esc(song.version) + '</span><span>' + song.charts.length + ' 个谱面</span></div>' +
        '<div class="music-diff-list">' + charts + '</div>' +
        '<span class="music-more">查看 TAP / SLIDE / TOUCH 等物量 →</span>' +
      '</div>' +
    '</article>';
  }
  function renderMusic() {
    const v = state.musicView;
    const genres = Array.from(new Set(SONGS.map((s) => s.genre).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'ja'));
    if (v.genre !== 'all' && !genres.includes(v.genre)) v.genre = 'all';
    const releases = Array.from(new Set(SONGS.map((s) => s.release).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (v.release !== 'all' && !releases.includes(v.release)) v.release = 'all';
    let toolbarHtml = '<div class="toolbar" role="search">' +
      '<div class="search-box"><span class="search-box-icon">' + ICONS.search + '</span>' +
        '<input class="search-input" id="search-input" type="search" autocomplete="off" spellcheck="false" ' +
          'placeholder="搜索乐曲名 / 曲师 / ID / BPM…" aria-label="搜索乐曲" value="' + esc(v.query) + '"></div>';
    if (genres.length > 1) {
      toolbarHtml += '<label class="filter-field"><span>分类</span><select id="filter-genre" aria-label="按乐曲分类筛选">' +
        '<option value="all"' + (v.genre === 'all' ? ' selected' : '') + '>全部分类</option>' +
        selectOptions(genres, v.genre, (x) => MUSIC_GENRE_LABELS.get(x) || x) + '</select></label>';
    }
    if (releases.length > 1) {
      toolbarHtml += '<label class="filter-field"><span>版本</span><select id="filter-release" aria-label="按版本筛选乐曲">' +
        '<option value="all"' + (v.release === 'all' ? ' selected' : '') + '>全部版本</option>' +
        selectOptions(releases, v.release) + '</select></label>';
    }
    toolbarHtml += '<div class="toolbar-actions">' +
      '<label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示乐曲数量">' +
        [24, 48, 96].map((n) => '<option value="' + n + '"' + (n === v.pageSize ? ' selected' : '') + '>' + n + ' 首</option>').join('') +
      '</select></label>' +
      '<button class="reset-btn" type="button" data-reset="true">重置筛选</button>' +
    '</div></div>';
    viewEl.innerHTML =
      '<section class="category-page music-page" data-category="music">' +
        '<div class="category-head">' +
          '<div class="category-heading">' +
            '<div class="category-title-line">' +
              '<span class="category-symbol" aria-hidden="true">' + ICONS.music + '</span>' +
              '<h1>乐曲查询</h1>' +
              '<span class="category-count">' + num(SONGS.length) + ' 首</span>' +
            '</div>' +
            '<p class="category-desc">收录「舞萌DX」1.60 乐曲资料。查看 ID、曲绘、BPM、曲师及多个难度的 TAP / HOLD / SLIDE / TOUCH / BREAK 谱面物量。</p>' +
          '</div>' +
          '<a class="back-home" href="#/">← 返回首页</a>' +
        '</div>' +
        toolbarHtml +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="music-grid" id="music-grid"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';
    renderMusicResults();
  }
  function renderMusicResults(scrollAfter) {
    const v = state.musicView;
    const filtered = musicFiltered();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    if (v.page > totalPages) v.page = totalPages;
    if (v.page < 1) v.page = 1;
    const start = (v.page - 1) * v.pageSize;
    const pageItems = filtered.slice(start, start + v.pageSize);
    const grid = document.getElementById('music-grid');
    const metaEl = document.getElementById('results-meta');
    const pager = document.getElementById('pagination');
    if (!grid || !metaEl || !pager) return;
    grid.innerHTML = pageItems.length
      ? pageItems.map(musicCardHtml).join('')
      : '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + '</div><h3>没有找到匹配的乐曲</h3><p>试试换一个关键词，或点击“重置筛选”。</p></div>';
    const active = v.query.trim() || v.genre !== 'all' || v.release !== 'all';
    metaEl.innerHTML =
      '<span>共 <b>' + num(total) + '</b> 首' + (active ? ' <span class="results-filter-note">· 已筛选</span>' : '') + '</span>' +
      '<span>' + (total ? '第 <b>' + v.page + '</b> / <b>' + totalPages + '</b> 页 · 每页 <b>' + v.pageSize + '</b> 首' : '暂无结果') + '</span>';
    pager.innerHTML = paginationHtml(total, v.page, totalPages);
    if (scrollAfter) {
      const top = grid.getBoundingClientRect().top + window.scrollY - 150;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }
  function openMusicModal(id, fromRoute) {
    const song = SONG_BY_ID.get(id);
    if (!song) return;
    state.modal = { cat: 'music', id: song.id };
    state.modalReturnFocus = document.activeElement;
    const jacket = song.jacket
      ? spriteHtml(song.jacket, song.name + ' 曲绘', 'music-modal-sprite')
      : '<span class="music-jacket-fallback">' + ICONS.music + '</span>';
    const facts = [
      ['乐曲 ID', song._id6],
      ['BPM', song.bpm],
      ['分类', song.genreZh],
      ['版本', song.version],
      ['版本标签', song.release]
    ].filter(([k, val]) => val != null && val !== '').map(([k, val]) => metaItem(k, val)).join('');
    const rows = song.charts.map((c) => {
      const lv = '<span class="chart-level-main">' + esc(c.level) + '</span>' +
        (Number.isFinite(Number(c.constant)) ? ' <span class="chart-constant">' + Number(c.constant).toFixed(1) + '</span>' : '');
      return '<tr>' +
        '<th scope="row"><span class="diff-badge diff-' + c.d + '">' + esc(c.name) + (c.lr ? ' <i class="chart-lr">L/R</i>' : '') + '</span></th>' +
        '<td class="chart-level">' + lv + '</td>' +
        '<td>' + num(c.tap) + '</td>' +
        '<td>' + num(c.hold) + '</td>' +
        '<td>' + num(c.slide) + '</td>' +
        '<td>' + num(c.touch) + '</td>' +
        '<td>' + num(c.break) + '</td>' +
        '<td class="chart-total">' + num(c.total) + '</td>' +
        '<td class="chart-designer" title="' + esc(c.designer || '—') + '">' + esc(c.designer || '—') + '</td>' +
      '</tr>';
    }).join('');
    els.modalRoot.innerHTML =
      '<div class="modal-backdrop">' +
        '<div class="modal music-modal" data-category="music" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
          '<button class="modal-close" type="button" data-modal-close="true" aria-label="关闭乐曲详情">×</button>' +
          '<div class="music-modal-head">' +
            '<div class="music-modal-jacket">' + jacket + '</div>' +
            '<div class="music-modal-info">' +
              '<div class="modal-category">' + iconFor('music') + '<span>乐曲查询</span></div>' +
              '<h2 class="modal-name" id="modal-title">' + esc(song.name) + '</h2>' +
              '<p class="music-modal-artist">' + esc(song.artist || '—') + '</p>' +
              '<dl class="meta-grid music-facts">' + facts + '</dl>' +
            '</div>' +
          '</div>' +
          '<div class="chart-section">' +
            '<div class="chart-section-title"><span class="chart-section-icon">' + ICONS.music + '</span>谱面与物量</div>' +
            '<div class="chart-scroll-hint" aria-hidden="true">← 左右滑动查看完整物量表 →</div>' +
            '<div class="chart-table-wrap"><table class="chart-table">' +
              '<thead><tr><th scope="col">难度</th><th scope="col">等级 / 定数</th><th scope="col">TAP</th><th scope="col">HOLD</th><th scope="col">SLIDE</th><th scope="col">TOUCH</th><th scope="col">BREAK</th><th scope="col">合计</th><th scope="col">谱师</th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table></div>' +
            '<p class="chart-note">物量来自谱面文件的 T_NUM_* 统计；TOUCH 为触摸点按与触摸长按之和，合计与该谱面 maxNotes 一致。带 <b>L/R</b> 的宴会場谱面为左右两侧合计。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    const dialog = els.modalRoot.querySelector('.modal');
    if (dialog) dialog.focus({ preventScroll: true });
    if (!fromRoute) {
      try { history.replaceState(null, '', '#/music/' + song.id); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- category toolbar/results ---------- */
  function selectOptions(values, current, labelFn) {
    return values.map((v) => '<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') + '>' + esc(labelFn ? labelFn(v) : v) + '</option>').join('');
  }
  function renderCategory(cat) {
    if (!CATS_BY_KEY.has(cat)) { renderHome(); return; }
    const meta = CATS_BY_KEY.get(cat);
    const v = getView(cat);
    const items = ITEMS[cat];
    const genres = Array.from(new Set(items.map((x) => x.genre).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'ja'));
    if (v.genre !== 'all' && !genres.includes(v.genre)) v.genre = 'all';
    const releases = Array.from(new Set(items.map((x) => x.release).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (v.release !== 'all' && !releases.includes(v.release)) v.release = 'all';
    const rares = RARE_ORDER.filter((r) => items.some((x) => (x.rareType || 'Normal') === r));
    if (v.rare !== 'all' && !rares.includes(v.rare)) v.rare = 'all';

    let toolbarHtml = '<div class="toolbar" role="search">' +
      '<div class="search-box"><span class="search-box-icon">' + ICONS.search + '</span>' +
        '<input class="search-input" id="search-input" type="search" autocomplete="off" spellcheck="false" ' +
          'placeholder="搜索' + esc(meta.label) + '名称 / ID / 解锁条件…" aria-label="搜索' + esc(meta.label) + '" value="' + esc(v.query) + '"></div>';

    if (genres.length > 1) {
      toolbarHtml += '<label class="filter-field"><span>分类</span><select id="filter-genre" aria-label="按分类筛选">' +
        '<option value="all"' + (v.genre === 'all' ? ' selected' : '') + '>全部分类</option>' +
        selectOptions(genres, v.genre) + '</select></label>';
    }
    if (releases.length > 1) {
      toolbarHtml += '<label class="filter-field"><span>版本</span><select id="filter-release" aria-label="按版本筛选">' +
        '<option value="all"' + (v.release === 'all' ? ' selected' : '') + '>全部版本</option>' +
        selectOptions(releases, v.release) + '</select></label>';
    }
    if (rares.length > 1) {
      toolbarHtml += '<label class="filter-field"><span>稀有度</span><select id="filter-rare" aria-label="按稀有度筛选">' +
        '<option value="all"' + (v.rare === 'all' ? ' selected' : '') + '>全部稀有度</option>' +
        selectOptions(rares, v.rare, (x) => RARE_LABEL[x] || x) + '</select></label>';
    }
    toolbarHtml += '<div class="toolbar-actions">' +
      '<label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示数量">' +
        [24, 48, 96].map((n) => '<option value="' + n + '"' + (n === v.pageSize ? ' selected' : '') + '>' + n + ' 条</option>').join('') +
      '</select></label>' +
      '<button class="reset-btn" type="button" data-reset="true">重置筛选</button>' +
    '</div></div>';

    viewEl.innerHTML =
      '<section class="category-page" data-category="' + cat + '">' +
        '<div class="category-head">' +
          '<div class="category-heading">' +
            '<div class="category-title-line">' +
              '<span class="category-symbol" aria-hidden="true">' + (ICONS[cat] || '') + '</span>' +
              '<h1>' + esc(meta.label) + '</h1>' +
              '<span class="category-count">' + num(items.length) + ' 件</span>' +
            '</div>' +
            '<p class="category-desc">' + esc(meta.description) + '</p>' +
          '</div>' +
          '<a class="back-home" href="#/">← 返回首页</a>' +
        '</div>' +
        toolbarHtml +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="cards-grid" id="cards-grid" data-category="' + cat + '"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';

    renderCategoryResults(cat);
  }

  function getFiltered(cat) {
    const v = getView(cat);
    let arr = ITEMS[cat];
    if (v.genre !== 'all') arr = arr.filter((x) => x.genre === v.genre);
    if (v.release !== 'all') arr = arr.filter((x) => x.release === v.release);
    if (v.rare !== 'all') arr = arr.filter((x) => (x.rareType || 'Normal') === v.rare);
    const q = v.query.trim().toLowerCase();
    if (q) arr = arr.filter((x) => x._search.includes(q));
    return arr;
  }

  function cardHtml(it, cat) {
    const key = cat + ':' + it.id;
    const selected = state.selection.has(key);
    const classes = 'item-card' + (selected ? ' selected' : '') + (it.disabled ? ' is-disabled' : '');
    const id6 = it._id6;
    const label = catLabel(cat);
    const aria = label + ' ' + it.name + '，ID ' + id6;
    let media;
    if (cat === 'title') {
      media = '<div class="card-media title-media">' + titleBadgeHtml(it) + '</div>';
    } else if (it.sprite) {
      media = '<div class="card-media">' + spriteHtml(it.sprite, it.name) + '</div>';
    } else {
      media = fallbackMedia(cat);
    }
    const top =
      '<div class="card-topline">' +
        '<span class="id-code">ID ' + esc(id6) + '</span>' +
        rarityChipHtml(it) +
        (it.genre ? '<span class="genre-text" title="' + esc(it.genre) + '">' + esc(it.genre) + '</span>' : '') +
      '</div>';
    const name = cat === 'title' ? '<span class="sr-only">' + esc(it.name) + '</span>' : '<h3 class="card-name">' + esc(it.name) + '</h3>';
    const cond = '<div class="card-conds">' +
      '<p class="card-condition"><span class="cond-label">解锁条件</span><span class="condition-clip">' + esc(it.condition || '—') + '</span></p>' +
      (it.conditionZh ? '<p class="card-condition card-condition-zh"><span class="cond-label cond-label-zh">中文翻译</span><span class="condition-clip">' + esc(it.conditionZh) + '</span></p>' : '') +
      '</div>';
    return '<article class="' + classes + '" data-category="' + cat + '" data-id="' + it.id + '" tabindex="0" role="button" aria-label="' + esc(aria) + '">' +
      media +
      '<button class="select-btn" type="button" data-action="select" data-category="' + cat + '" data-id="' + it.id + '" aria-pressed="' + (selected ? 'true' : 'false') + '" aria-label="' + (selected ? '取消选择 ' : '选择 ') + esc(it.name) + '" title="' + (selected ? '取消选择' : '选择') + '"><span aria-hidden="true">✓</span></button>' +
      '<div class="card-body">' + top + name + cond + '</div>' +
    '</article>';
  }

  function pageList(current, totalPages) {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const set = new Set([1, totalPages, current - 1, current, current + 1]);
    if (current <= 3) [2, 3, 4].forEach((n) => set.add(n));
    if (current >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((n) => set.add(n));
    const sorted = Array.from(set).filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push('…');
      out.push(sorted[i]);
    }
    return out;
  }

  function paginationHtml(total, page, totalPages) {
    if (total === 0) return '';
    const buttons = [];
    buttons.push('<button class="page-btn" type="button" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + ' aria-label="上一页">‹ 上一页</button>');
    pageList(page, totalPages).forEach((p) => {
      if (p === '…') { buttons.push('<span class="page-ellipsis">…</span>'); return; }
      buttons.push('<button class="page-btn' + (p === page ? ' active' : '') + '" type="button" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : '') + '>' + p + '</button>');
    });
    buttons.push('<button class="page-btn" type="button" data-page="' + (page + 1) + '"' + (page >= totalPages ? ' disabled' : '') + ' aria-label="下一页">下一页 ›</button>');
    if (totalPages > 1) buttons.push('<span class="page-summary">第 ' + page + ' / ' + totalPages + ' 页</span>');
    return buttons.join('');
  }

  function renderCategoryResults(cat, scrollAfter) {
    const v = getView(cat);
    const filtered = getFiltered(cat);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    if (v.page > totalPages) v.page = totalPages;
    if (v.page < 1) v.page = 1;
    const start = (v.page - 1) * v.pageSize;
    const pageItems = filtered.slice(start, start + v.pageSize);
    const grid = document.getElementById('cards-grid');
    const metaEl = document.getElementById('results-meta');
    const pager = document.getElementById('pagination');
    if (!grid || !metaEl || !pager) return;

    grid.innerHTML = pageItems.length
      ? pageItems.map((it) => cardHtml(it, cat)).join('')
      : '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + '</div><h3>没有找到匹配的收藏品</h3><p>试试换一个关键词，或点击“重置筛选”。</p></div>';

    const active = v.query.trim() || v.genre !== 'all' || v.release !== 'all' || v.rare !== 'all';
    metaEl.innerHTML =
      '<span>共 <b>' + num(total) + '</b> 条' + (active ? ' <span class="results-filter-note">· 已筛选</span>' : '') + '</span>' +
      '<span>' + (total ? '第 <b>' + v.page + '</b> / <b>' + totalPages + '</b> 页 · 每页 <b>' + v.pageSize + '</b> 条' : '暂无结果') + '</span>';
    pager.innerHTML = paginationHtml(total, v.page, totalPages);

    if (scrollAfter) {
      const top = grid.getBoundingClientRect().top + window.scrollY - 150;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }

  /* ---------- selection ---------- */
  function toggleSelection(cat, id) {
    const key = cat + ':' + id;
    if (state.selection.has(key)) state.selection.delete(key);
    else state.selection.set(key, { cat, id });
    updateSelectionUI();
  }
  function clearSelection() {
    state.selection.clear();
    updateSelectionUI();
  }
  function updateSelectionUI() {
    document.querySelectorAll('.item-card').forEach((card) => {
      const key = card.dataset.category + ':' + card.dataset.id;
      const on = state.selection.has(key);
      card.classList.toggle('selected', on);
      const btn = card.querySelector('.select-btn');
      if (btn) {
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.title = on ? '取消选择' : '选择';
        const name = ITEM_BY_KEY.get(key)?.name || '';
        btn.setAttribute('aria-label', (on ? '取消选择 ' : '选择 ') + name);
      }
    });
    const n = state.selection.size;
    els.tray.hidden = n === 0;
    els.trayCount.innerHTML = n ? '已选 <b>' + n + '</b> 项' : '';
    if (state.modal) {
      const on = state.selection.has(state.modal.cat + ':' + state.modal.id);
      const btn = els.modalRoot.querySelector('[data-modal-action="select"]');
      if (btn) {
        btn.classList.toggle('is-selected', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '已选择 ✓' : '选择此收藏品';
      }
    }
  }
  function selectedIdsText() {
    const entries = Array.from(state.selection.values());
    const cats = new Set(entries.map((e) => e.cat));
    entries.sort((a, b) => {
      const ai = NAV_KEYS.indexOf(a.cat), bi = NAV_KEYS.indexOf(b.cat);
      return ai === bi ? a.id - b.id : ai - bi;
    });
    return entries.map((e) => {
      const it = ITEM_BY_KEY.get(e.cat + ':' + e.id);
      return cats.size === 1 ? it._id6 : catLabel(e.cat) + ' ' + it._id6;
    }).join('\n');
  }
  function copyText(text, message) {
    const done = () => toast(message);
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? done() : toast('复制失败，请手动选择文本');
      } catch (e) { toast('复制失败，请手动选择文本'); }
    };
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }
  let toastTimer = 0;
  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1900);
  }

  /* ---------- modal ---------- */
  function metaItem(label, value) {
    if (value == null || value === '') return '';
    return '<div class="meta-item"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }
  function modalMediaHtml(it, cat) {
    if (cat === 'title') return titleBadgeHtml(it, true);
    if (it.sprite) {
      return spriteHtml(it.sprite, it.name, 'modal-sprite');
    }
    return '<div style="text-align:center"><span class="fallback-icon">' + (ICONS[cat] || '') + '</span><div class="fallback-label">暂无图片</div></div>';
  }
  function openModal(cat, id, fromRoute) {
    const it = ITEM_BY_KEY.get(cat + ':' + id);
    if (!it) return;
    const meta = CATS_BY_KEY.get(cat);
    state.modal = { cat, id };
    state.modalReturnFocus = document.activeElement;
    const selected = state.selection.has(cat + ':' + id);
    const fields = [];
    fields.push(['分类', it.genre]);
    fields.push(['版本标签', it.release]);
    fields.push(['开放标记', it.open]);
    fields.push(['事件', it.event]);
    if (it.rareType) fields.push(['稀有度', RARE_LABEL[it.rareType] || it.rareType]);
    if (cat === 'chara') {
      fields.push(['所属区域', it.area]);
      if (it.mapRewards && it.mapRewards.length) {
        fields.push(['区域奖励', it.mapRewards.map((m) => m.map + ' · 距离 ' + Number(m.distance).toLocaleString('zh-CN')).join('；')]);
      }
      if (it.isCopyright === 'true') fields.push(['版权标记', '是']);
    }
    if (it.disabled) fields.push(['状态', '未启用']);
    const metaHtml = fields.filter(([k, v]) => v != null && v !== '').map(([k, v]) => metaItem(k, v)).join('');
    const media = modalMediaHtml(it, cat);
    els.modalRoot.innerHTML =
      '<div class="modal-backdrop">' +
        '<div class="modal" data-category="' + cat + '" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
          '<button class="modal-close" type="button" data-modal-close="true" aria-label="关闭详情">×</button>' +
          '<div class="modal-layout">' +
            '<div class="modal-media' + (cat === 'title' ? ' title-modal-media' : '') + '">' + media + '</div>' +
            '<div class="modal-info">' +
              '<div class="modal-category">' + iconFor(cat) + '<span>' + esc(meta.label) + '</span></div>' +
              '<h2 class="modal-name" id="modal-title">' + esc(it.name) + '</h2>' +
              '<div class="modal-id-line"><span>收藏品 ID</span><span class="id-code">' + esc(it._id6) + '</span>' +
                '<button class="copy-inline-btn" type="button" data-modal-copy="id">复制 ID</button>' + rarityChipHtml(it) + '</div>' +
              '<div class="condition-box">' +
                '<div class="condition-title">' + ICONS.spark + '解锁条件</div>' +
                '<p class="condition-text">' + esc(it.condition || '—') + '</p>' +
                (it.conditionZh ? '<div class="condition-zh"><div class="condition-zh-label">中文翻译</div><p class="condition-zh-text">' + esc(it.conditionZh) + '</p></div>' : '') +
                '<div class="condition-source">来源：' + esc(it.conditionSource || '游戏主数据') + '</div>' +
              '</div>' +
              '<dl class="meta-grid">' + metaHtml + '</dl>' +
              '<div class="modal-actions">' +
                '<button class="action-btn action-btn-primary' + (selected ? ' is-selected' : '') + '" type="button" data-modal-action="select" aria-pressed="' + (selected ? 'true' : 'false') + '">' + (selected ? '已选择 ✓' : '选择此收藏品') + '</button>' +
                '<button class="action-btn" type="button" data-modal-copy="id">复制 ID</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    const dialog = els.modalRoot.querySelector('.modal');
    if (dialog) dialog.focus({ preventScroll: true });
    if (!fromRoute) {
      try { history.replaceState(null, '', '#/' + navRoute(cat) + '/' + id); } catch (e) { /* ignore */ }
    }
  }
  function closeModal(fromRoute) {
    if (!state.modal) return;
    state.modal = null;
    els.modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (state.modalReturnFocus && document.contains(state.modalReturnFocus)) {
      try { state.modalReturnFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    state.modalReturnFocus = null;
    if (!fromRoute && state.route && state.route !== 'home') {
      try { history.replaceState(null, '', '#/' + navRoute(state.route)); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- routing ---------- */
  function renderRoute() {
    if (state.modal) closeModal(true);
    const parsed = parseHash();
    const cat = parsed.cat;
    state.route = cat;
    updateNav(cat === 'home' ? null : cat);
    document.title = cat === 'home' ? META.siteTitle : catLabel(cat) + ' · ' + META.siteTitle;
    if (cat === 'home') renderHome();
    else if (cat === 'music') renderMusic();
    else renderCategory(cat);
    window.scrollTo(0, 0);
    viewEl.focus({ preventScroll: true });
    if (cat === 'music') {
      if (parsed.id != null) openMusicModal(parsed.id, true);
    } else if (cat !== 'home' && parsed.id != null) {
      openModal(cat, parsed.id, true);
    }
  }

  /* ---------- events ---------- */
  viewEl.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'search-input') {
      const cat = state.route;
      if (cat === 'music') {
        state.musicView.query = e.target.value;
        state.musicView.page = 1;
        renderMusicResults();
        return;
      }
      const v = getView(cat);
      v.query = e.target.value;
      v.page = 1;
      renderCategoryResults(cat);
    }
  });
  viewEl.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !state.route || state.route === 'home') return;
    if (state.route === 'music') {
      const v = state.musicView;
      if (t.id === 'filter-genre') { v.genre = t.value; v.page = 1; renderMusicResults(); }
      else if (t.id === 'filter-release') { v.release = t.value; v.page = 1; renderMusicResults(); }
      else if (t.id === 'page-size') { v.pageSize = parseInt(t.value, 10) || 24; v.page = 1; renderMusicResults(); }
      return;
    }
    const v = getView(state.route);
    if (t.id === 'filter-genre') { v.genre = t.value; v.page = 1; renderCategoryResults(state.route); }
    else if (t.id === 'filter-release') { v.release = t.value; v.page = 1; renderCategoryResults(state.route); }
    else if (t.id === 'filter-rare') { v.rare = t.value; v.page = 1; renderCategoryResults(state.route); }
    else if (t.id === 'page-size') { v.pageSize = parseInt(t.value, 10) || 24; v.page = 1; renderCategoryResults(state.route); }
  });
  viewEl.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-reset]')) {
      const cat = state.route;
      if (cat === 'music') {
        state.musicView = freshMusicView();
        renderMusic();
        return;
      }
      state.views[cat] = freshView();
      renderCategory(cat);
      return;
    }
    const pageBtn = t.closest('[data-page]');
    if (pageBtn) {
      if (pageBtn.disabled) return;
      const cat = state.route;
      const page = parseInt(pageBtn.dataset.page, 10);
      if (!Number.isFinite(page)) return;
      if (cat === 'music') {
        state.musicView.page = page;
        renderMusicResults(true);
        return;
      }
      const v = getView(cat);
      v.page = page;
      renderCategoryResults(cat, true);
      return;
    }
    const selectBtn = t.closest('[data-action="select"]');
    if (selectBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleSelection(selectBtn.dataset.category, parseInt(selectBtn.dataset.id, 10));
      return;
    }
    const musicCard = t.closest('.music-card');
    if (musicCard) {
      openMusicModal(parseInt(musicCard.dataset.musicId, 10));
      return;
    }
    const card = t.closest('.item-card');
    if (card) {
      openModal(card.dataset.category, parseInt(card.dataset.id, 10));
    }
  });
  viewEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target;
    if (!t || !t.classList) return;
    if (t.classList.contains('music-card')) {
      e.preventDefault();
      openMusicModal(parseInt(t.dataset.musicId, 10));
      return;
    }
    if (!t.classList.contains('item-card')) return;
    e.preventDefault();
    openModal(t.dataset.category, parseInt(t.dataset.id, 10));
  });

  els.modalRoot.addEventListener('click', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.classList && t.classList.contains('modal-backdrop')) { closeModal(false); return; }
    if (t.closest && t.closest('[data-modal-close]')) { closeModal(false); return; }
    if (!state.modal) return;
    const action = t.closest && t.closest('[data-modal-action="select"]');
    if (action) {
      e.preventDefault();
      toggleSelection(state.modal.cat, state.modal.id);
      return;
    }
    if (t.closest && t.closest('[data-modal-copy="id"]')) {
      const it = ITEM_BY_KEY.get(state.modal.cat + ':' + state.modal.id);
      if (it) copyText(it._id6, '已复制 ID ' + it._id6);
    }
  });

  els.tray.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-tray-action]');
    if (!btn) return;
    if (btn.dataset.trayAction === 'copy') {
      if (!state.selection.size) return;
      copyText(selectedIdsText(), '已复制 ' + state.selection.size + ' 个 ID');
    } else if (btn.dataset.trayAction === 'clear') {
      clearSelection();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.modal) closeModal(false);
  });
  window.addEventListener('hashchange', renderRoute);

  /* ---------- boot ---------- */
  document.getElementById('brand-title').textContent = META.siteTitle;
  document.getElementById('footer-brand').textContent = META.siteTitle;
  document.getElementById('version-pill').textContent = 'Ver ' + META.version;
  const totalCount = NAV_KEYS.reduce((s, k) => s + ITEMS[k].length, 0);
  document.getElementById('total-pill').textContent = num(totalCount) + ' 件';
  document.getElementById('footer-meta').textContent = '数据版本 ' + META.version + ' · 收藏品 ' + num(totalCount) + ' 件 · 乐曲 ' + num(SONGS.length) + ' 首 · 生成于 ' + META.generatedAt + ' · ' + META.source;
  renderNav();
  renderRoute();
})();
