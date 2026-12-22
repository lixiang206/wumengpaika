/* 枕梦的舞萌收藏品查询网站 — static single-page application */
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
  const EXTRA = window.ZM_EXTRA_DATA || { meta: {}, areas: [], courses: [], challenges: [], shop: [], events: [] };
  const DENSITY = window.ZM_CHART_DENSITY || { bin: 4, charts: {} };
  const AREAS = Array.isArray(EXTRA.areas) ? EXTRA.areas : [];
  const COURSES = Array.isArray(EXTRA.courses) ? EXTRA.courses : [];
  const CHALLENGES = Array.isArray(EXTRA.challenges) ? EXTRA.challenges : [];
  const SHOP_ITEMS = Array.isArray(EXTRA.shop) ? EXTRA.shop : [];
  const EVENTS = Array.isArray(EXTRA.events) ? EXTRA.events : [];
  const AREA_BY_ID = new Map(AREAS.map((a) => [a.id, a]));
  const COURSE_BY_ID = new Map(COURSES.map((c) => [c.id, c]));
  const EXTRA_META = {
    areas: { label: '区域地图', route: 'areas', description: '按区域查看旅行路线与奖励节点' },
    courses: { label: '段位课程', route: 'courses' },
    challenges: { label: '挑战', route: 'challenges' },
    shop: { label: '商店', route: 'shop' },
    events: { label: '活动', route: 'events' }
  };
  const EXTRA_ROUTES = Object.keys(EXTRA_META);
  const TOOL_META = {
    tools: { label: '工具' },
    card: { label: '名片工坊' },
    updates: { label: '版本差分' },
    simulator: { label: '段位模拟器' },
    compare: { label: '并排对比' },
    rating: { label: 'Rating 计算器' },
    calendar: { label: '段位·挑战日历' },
    print: { label: '打印 / 导出' },
    gallery: { label: '图鉴画廊' }
  };
  const TOOL_ROUTES = Object.keys(TOOL_META).filter((k) => k !== 'tools');
  const AREA_TYPE_LABELS = {
    Character: '旅行伙伴', MapTaskMusic: '区域乐曲', MusicNew: '新增乐曲',
    NamePlate: '姓名框', Frame: '背景', Title: '称号', Icon: '头像',
    Challenge: '挑战', Present: '礼物', Gate: '门扉'
  };
  const PARTNER_REWARD_LABELS = { Title: '称号', Icon: '头像', Plate: '姓名框', Frame: '背景' };
  const PARTNER_REWARDS = new Map(Object.entries(EXTRA.partnerRewards || {}).map(([k, v]) => [parseInt(k, 10), v]));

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
    areas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5l5.2-2 6.6 2 5.2-2v13l-5.2 2-6.6-2-5.2 2z"/><path d="M8.7 4.5v13M15.3 6.5v13"/></svg>',
    courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.2"/><path d="M8.5 13.4L7 21l5-2.6 5 2.6-1.5-7.6M9.4 9l1.7 1.7 3.5-3.5"/></svg>',
    challenges: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.1 12H6.1z"/><path d="M8.5 8V6.6a3.5 3.5 0 0 1 7 0V8"/></svg>',
    events: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.2" y="5" width="17.6" height="15" rx="2.6"/><path d="M3.2 10h17.6M7.5 3v4M16.5 3v4M7.5 14h2M12 14h2M16.5 14h.1M7.5 17.2h2M12 17.2h2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="M15.6 15.6L20.5 20.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2l2.2 6.3 6.4 2.2-6.4 2.2L12 19.2l-2.2-6.3L3.4 10.7l6.4-2.2z"/></svg>',
    empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.2 16.2L21 21M8.3 9.6c.5-.6 1.1-.9 1.8-.9M8.3 13.2h5.4"/></svg>'
  };
  ICONS.tools = ICONS.spark;
  ICONS.card = ICONS.spark;
  ICONS.updates = ICONS.events;
  ICONS.simulator = ICONS.courses;
  ICONS.compare = ICONS.areas;
  ICONS.rating = ICONS.spark;
  ICONS.calendar = ICONS.events;
  ICONS.print = ICONS.title;
  ICONS.gallery = ICONS.frame;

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
  for (const a of AREAS) {
    a._search = [String(a.id), a.name, a.island, a.color, a.release, a.bonus,
      ...a.rewards.map((x) => x.name + ' ' + (AREA_TYPE_LABELS[x.type] || x.type) + ' ' + x.id)]
      .filter(Boolean).join('\n').toLowerCase();
  }
  for (const c of COURSES) {
    c._search = [String(c.id), c.name, c.mode, c.rank, c.version, ...c.songs.map((s) => s.title + ' ' + String(s.musicId))]
      .filter(Boolean).join('\n').toLowerCase();
  }
  for (const c of CHALLENGES) {
    c._search = [String(c.id), c.name, c.music, c.event, ...c.relax.map((r) => r.difficulty)]
      .filter(Boolean).join('\n').toLowerCase();
  }
  for (const s of SHOP_ITEMS) {
    s._search = [String(s.id), s.name, s.category, s.release, s.event, s.itemId, s.netOpen].filter(Boolean).join('\n').toLowerCase();
  }
  for (const e of EVENTS) {
    e._search = [String(e.id), e.name, e.date, e.alwaysOpen ? '常时开放' : ''].filter(Boolean).join('\n').toLowerCase();
  }

  const state = {
    route: 'home',
    views: {},
    selection: new Map(),
    modal: null,
    modalReturnFocus: null,
    musicView: { query: '', genre: 'all', release: 'all', page: 1, pageSize: 24 },
    extraViews: {
      areas: { query: '', page: 1, pageSize: 24 },
      courses: { query: '', mode: 'all', version: 'current', page: 1, pageSize: 12 },
      challenges: { query: '', page: 1, pageSize: 12 },
      shop: { query: '', category: 'all', scope: 'visible', page: 1, pageSize: 24 },
      events: { query: '', scope: 'described', page: 1, pageSize: 24 }
    },
    card: { name: '枕梦', title: 5101, icon: 11, plate: 11, frame: 100101, chara: 201, partner: 11 },
    rating: { musicId: 8, diff: 'master', ach: '100.5000', current: '', target: '' }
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
  function catLabel(cat) {
    if (cat === 'music') return '乐曲查询';
    if (EXTRA_META[cat]) return EXTRA_META[cat].label;
    if (TOOL_META[cat]) return TOOL_META[cat].label;
    return CATS_BY_KEY.get(cat)?.label || cat;
  }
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
    if (first === 'areas' || first === 'courses') {
      let id = null;
      if (parts[1] && /^\d+$/.test(parts[1])) {
        const n = parseInt(parts[1], 10);
        if ((first === 'areas' && AREA_BY_ID.has(n)) || (first === 'courses' && COURSE_BY_ID.has(n))) id = n;
      }
      return { cat: first, id };
    }
    if (EXTRA_ROUTES.includes(first)) return { cat: first, id: null };
    if (first === 'tools' || TOOL_ROUTES.includes(first)) return { cat: first, id: null };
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
    const extraLinks = EXTRA_ROUTES.map((key) =>
      '<a class="nav-link nav-link-extra" href="#/' + key + '" data-cat="' + key + '">' +
        navIconFor(key) + '<span>' + esc(EXTRA_META[key].label) + '</span>' +
      '</a>'
    ).join('');
    els.nav.innerHTML = categoryLinks +
      '<a class="nav-link nav-link-music" href="#/music" data-cat="music">' +
        navIconFor('music') + '<span>乐曲查询</span>' +
      '</a>' + extraLinks +
      '<a class="nav-link nav-link-tools" href="#/tools" data-cat="tools">' +
        navIconFor('tools') + '<span>工具</span>' +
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
    const title = META.siteTitle || '枕梦的舞萌收藏品查询网站';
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
            '<p class="promo-text">已收录 <b>' + num(SONGS.length) + '</b> 首乐曲。按曲名、曲师或 ID 搜索，查看曲绘、BPM、等级、谱面物量，以及<b>真实谱面回放与音频</b>。</p>' +
            '<a class="hero-btn hero-btn-primary" href="#/music">进入乐曲查询</a>' +
          '</div>' +
          '<div class="home-music-promo-art">' +
            promoSongs.map((s) => '<a class="home-music-jacket" href="#/music/' + s.id + '" title="' + esc(s.name) + '" aria-label="查看乐曲 ' + esc(s.name) + '">' +
              spriteHtml(s.jacket, s.name, 'promo-jacket-sprite') + '</a>').join('') +
          '</div>' +
        '</section>'
      : '';
    const extrasHtml =
      '<section class="home-extras" aria-label="更多资料">' +
        '<div class="home-section-head"><h2 class="home-section-title">更多资料</h2><span class="home-section-sub">区域 · 段位 · 挑战 · 商店 · 活动 · 工具</span></div>' +
        '<div class="home-extras-grid">' +
          [
            ['areas', AREAS.length + ' 个区域', '旅行路线与距离奖励'],
            ['courses', COURSES.length + ' 套课程', '段位认定曲目与规则'],
            ['challenges', CHALLENGES.length + ' 个挑战', '目标乐曲与生命日程'],
            ['shop', SHOP_ITEMS.length + ' 个条目', '兑换价格与库存'],
            ['events', EVENTS.length + ' 条记录', '活动 / 开放标记']
          ].map(([key, count, sub]) =>
            '<a class="home-extra-card" href="#/' + key + '">' + iconFor(key) +
              '<span class="home-extra-copy"><b>' + esc(EXTRA_META[key].label) + '</b><small>' + esc(count) + ' · ' + esc(sub) + '</small></span>' +
              '<span class="home-extra-arrow" aria-hidden="true">→</span>' +
            '</a>'
          ).join('') +
          '<a class="home-extra-card" href="#/tools">' + iconFor('tools') +
            '<span class="home-extra-copy"><b>工具</b><small>8 个工具 · 名片 / 模拟 / 对比 / 画廊</small></span>' +
            '<span class="home-extra-arrow" aria-hidden="true">→</span>' +
          '</a>' +
        '</div>' +
      '</section>';
    viewEl.innerHTML =
      '<section class="home-hero">' +
        '<span class="hero-kicker">✦ MAIMAI DX · COLLECTION ARCHIVE ✦</span>' +
        '<h1 class="hero-title"><span class="hero-star">✦</span> ' + esc(title) + ' <span class="hero-star">✦</span></h1>' +
        '<p class="hero-lead">在梦境里挑一件喜欢的收藏品吧。收录「舞萌DX」头像、姓名框、背景、称号、旅行伙伴与搭档，支持按名称、ID 和解锁条件搜索；并新增 ' + num(SONGS.length) + ' 首乐曲查询，可查看曲绘、BPM、谱面物量与真实谱面回放。</p>' +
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
      '</section>' + promoHtml + extrasHtml;
  }

  /* ---------- music ---------- */
  function smartNorm(s) {
    return String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  }
  function smartTokens(q) { return smartNorm(q).split(/\s+/).filter(Boolean); }
  function searchNormFor(x) { if (!x._searchNorm) x._searchNorm = smartNorm(x._search); return x._searchNorm; }
  function musicConditionToken(token) {
    const m = /^(定数|const|bpm|tap|hold|slide|touch|break|total|物量|合计)(>=|<=|>|<|=)(\d+(?:\.\d+)?)$/.exec(token);
    if (!m) return null;
    const field = m[1], op = m[2], val = parseFloat(m[3]);
    const cmp = (x) => op === '>=' ? x >= val : op === '<=' ? x <= val : op === '>' ? x > val : op === '<' ? x < val : Math.abs(x - val) < 1e-9;
    if (field === 'bpm') return (s) => cmp(Number(s.bpm));
    if (field === '定数' || field === 'const') return (s) => s.charts.some((c) => cmp(Number(c.constant)));
    const f = field === '物量' || field === '合计' ? 'total' : field;
    return (s) => s.charts.some((c) => cmp(Number(c[f])));
  }
  function smartTextMatch(x, q) {
    const tokens = smartTokens(q);
    if (!tokens.length) return true;
    const hay = searchNormFor(x);
    return tokens.every((t) => hay.includes(t));
  }
  function freshMusicView() { return { query: '', genre: 'all', release: 'all', page: 1, pageSize: 24 }; }
  function musicFiltered() {
    const v = state.musicView;
    let arr = SONGS;
    if (v.genre !== 'all') arr = arr.filter((s) => s.genre === v.genre);
    if (v.release !== 'all') arr = arr.filter((s) => s.release === v.release);
    const tokens = smartTokens(v.query);
    if (tokens.length) {
      arr = arr.filter((s) => tokens.every((t) => {
        const fn = musicConditionToken(t);
        return fn ? fn(s) : searchNormFor(s).includes(t);
      }));
    }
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
    stopDensityPlayback();
    densityState = { songId: song.id, chart: (song.charts[song.charts.length - 1] || {}).d || null, timer: 0, pos: 0, speed: densityState.speed || 1, raf: 0, playing: false, bins: [], events: [] };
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
              '<div class="music-jacket-tools"><button class="copy-inline-btn" type="button" data-jacket-fullscreen="true">全屏查看曲绘</button>' +
                '<button class="copy-inline-btn" type="button" data-jacket-download="true">下载曲绘</button></div>' +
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
          densitySectionHtml(song) +
          similarSectionHtml(song) +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    const dialog = els.modalRoot.querySelector('.modal');
    if (dialog) dialog.focus({ preventScroll: true });
    renderDensity();
    if (!fromRoute) {
      try { history.replaceState(null, '', '#/music/' + song.id); } catch (e) { /* ignore */ }
    }
  }

  let densityState = { songId: null, chart: null, timer: 0, pos: 0, speed: 1, raf: 0, playing: false, bins: [], events: [] };
  function densitySectionHtml(song) {
    return '<div class="chart-section density-section">' +
      '<div class="chart-section-title"><span class="chart-section-icon">' + ICONS.music + '</span>谱面密度 / 节奏预览</div>' +
      '<div class="density-controls-row"><label class="rating-field"><span>谱面</span><select id="density-chart">' +
        song.charts.map((c) => '<option value="' + c.d + '"' + (c.d === densityState.chart ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
      '</select></label>' +
      '<button class="action-btn action-btn-primary" type="button" data-density-play="true">▶ 播放节奏</button>' +
      '<button class="action-btn" type="button" data-open-chart-player="true">▶ 谱面回放</button>' +
      (song.id !== 11879 ? '<button class="action-btn" type="button" data-open-lxns-preview="true">查分器完整预览 ↗</button>' : '') +
      '<span class="density-info" id="density-info"></span></div>' +
      '<div class="density-bars" id="density-bars" role="img" aria-label="谱面每 4 小节音符数量柱状图"></div>' +
      '<div class="rhythm-preview"><div class="rhythm-head"><b>物量节奏示意</b>' +
        '<label class="rhythm-speed-label"><span>速度</span><select id="rhythm-speed">' +
          [0.5, 1, 2].map((sp) => '<option value="' + sp + '"' + (sp === (densityState.speed || 1) ? ' selected' : '') + '>' + sp + '×</option>').join('') +
        '</select></label>' +
        '<span class="rhythm-time" id="rhythm-progress">0%</span>' +
        '<input class="rhythm-seek" id="rhythm-seek" type="range" min="0" max="1" step="1" value="0" aria-label="节奏预览进度">' +
      '</div>' +
      '<canvas id="rhythm-canvas" width="920" height="270" aria-label="谱面物量节奏预览示意图"></canvas></div>' +
      '<p class="chart-note">柱状图和节奏预览都按每 4 小节聚合的物量生成：颜色区分 TAP / HOLD / SLIDE / TOUCH / BREAK；播放时按相同比例抽样成示意音符，速度可选 0.5× / 1× / 2×，并可拖动进度。它不是实际键位与节拍还原，只用于观察难点段分布。</p>' +
    '</div>';
  }
  function renderDensity() {
    const bars = document.getElementById('density-bars');
    if (!bars || !densityState.chart) return;
    const bins = (DENSITY.charts || {})[densityState.songId + '|' + densityState.chart] || [];
    const info = document.getElementById('density-info');
    densityState.bins = bins;
    densityState.events = rhythmEventsFromBins(bins);
    if (!bins.length) { bars.innerHTML = '<div class="density-empty">该谱面暂无密度数据</div>'; if (info) info.textContent = ''; return; }
    const max = Math.max(...bins.map((b) => b[0]), 1);
    const tallest = bins.reduce((best, b, i) => (b[0] > bins[best][0] ? i : best), 0);
    bars.innerHTML = bins.map((b, i) => {
      const h = Math.max(2, Math.round(b[0] / max * 100));
      return '<span class="density-bar" data-density-bin="' + i + '" style="height:' + h + '%" title="第 ' + (i * 4 + 1) + '–' + (i * 4 + 4) + ' 小节：' + num(b[0]) + ' 个音符（TAP ' + b[1] + ' / HOLD ' + b[2] + ' / SLIDE ' + b[3] + ' / TOUCH ' + b[4] + ' / BREAK ' + b[5] + '）"></span>';
    }).join('');
    if (info) info.textContent = '共 ' + bins.length + ' 段 · 最高 ' + num(bins[tallest][0]) + '（第 ' + (tallest * 4 + 1) + '–' + (tallest * 4 + 4) + ' 小节）';
    const seek = document.getElementById('rhythm-seek');
    if (seek) { seek.max = String(Math.max(0, bins.length - 1)); seek.value = String(Math.min(bins.length - 1, Math.max(0, Math.floor(densityState.pos || 0)))); }
    drawRhythmCanvas();
  }
  function stopDensityPlayback() {
    densityState.playing = false;
    if (densityState.raf) { cancelAnimationFrame(densityState.raf); densityState.raf = 0; }
    if (densityState.timer) { clearInterval(densityState.timer); densityState.timer = 0; }
    document.querySelectorAll('.density-bar.is-active').forEach((el) => el.classList.remove('is-active'));
    const btn = document.querySelector('[data-density-play]');
    if (btn) btn.textContent = '▶ 播放节奏';
  }
  function rhythmEventsFromBins(bins) {
    const events = [];
    bins.forEach((b, bi) => {
      for (let type = 1; type <= 5; type++) {
        const n = b[type] || 0;
        if (!n) continue;
        const shown = Math.min(n, 8);
        for (let j = 0; j < shown; j++) events.push({ t: bi + (j + 0.5) / shown, lane: type - 1 });
      }
    });
    return events;
  }
  function drawRhythmCanvas() {
    const canvas = document.getElementById('rhythm-canvas');
    if (!canvas) return;
    const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    const colors = ['#58b8ff', '#ffbe55', '#ff82ba', '#988cff', '#ff647e'];
    const names = ['TAP', 'HOLD', 'SLIDE', 'TOUCH', 'BREAK'];
    ctx.fillStyle = '#fffbfe'; cardRoundRect(ctx, 0, 0, W, H, 18); ctx.fill();
    const left = 78, laneW = (W - left - 18) / 5, top = 28, hitY = 232;
    for (let i = 0; i < 5; i++) {
      const x = left + i * laneW;
      ctx.fillStyle = i % 2 ? 'rgba(250,241,255,.66)' : 'rgba(255,247,252,.56)';
      ctx.fillRect(x, top, laneW, hitY - top + 10);
      ctx.fillStyle = colors[i]; ctx.globalAlpha = .2; ctx.fillRect(x, top, laneW, 4); ctx.globalAlpha = 1;
      ctx.fillStyle = colors[i]; ctx.font = '700 15px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(names[i], x + laneW / 2, 15);
      ctx.fillStyle = 'rgba(124, 92, 150, 0.5)'; ctx.font = '600 12px sans-serif';
      ctx.fillText(String(i + 1), 34, top + (hitY - top) / 2);
    }
    ctx.fillStyle = 'rgba(124, 92, 150, 0.75)'; ctx.font = '600 13px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('击打线', left - 8, hitY + 2);
    const bins = densityState.bins || [];
    const total = Math.max(1, bins.length);
    const ct = densityState.pos || 0;
    const windowBins = 1.25;
    for (const ev of densityState.events || []) {
      const d = ev.t - ct;
      if (d < -0.08 || d > windowBins) continue;
      const y = hitY - (d / windowBins) * (hitY - top);
      const x = left + ev.lane * laneW + laneW / 2 + Math.sin(ev.t * 17.3 + ev.lane) * laneW * 0.21;
      const hot = Math.abs(d) < 0.055;
      ctx.save();
      ctx.globalAlpha = d < 0 ? Math.max(0, 1 - Math.abs(d) / 0.08) : Math.min(1, 0.4 + (windowBins - d) / windowBins * 0.6);
      ctx.fillStyle = colors[ev.lane];
      if (hot) { ctx.shadowColor = colors[ev.lane]; ctx.shadowBlur = 18; }
      if (ev.lane === 1) { cardRoundRect(ctx, x - 7, y - 16, 14, 32, 7); ctx.fill(); }
      else if (ev.lane === 2) { ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 10, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 10, y); ctx.closePath(); ctx.fill(); }
      else if (ev.lane === 4) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5; const r = k % 2 ? 5 : 11; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x, y, ev.lane === 3 ? 10 : 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(117, 78, 148, 0.55)'; ctx.fillRect(left, hitY + 14, W - left - 18, 2);
    const pct = Math.round(Math.min(1, ct / total) * 100);
    const prog = document.getElementById('rhythm-progress'); if (prog) prog.textContent = pct + '%';
  }
  function toggleDensityPlayback() {
    if (densityState.playing) { stopDensityPlayback(); return; }
    const barEls = Array.from(document.querySelectorAll('#density-bars .density-bar'));
    if (!barEls.length) return;
    const btn = document.querySelector('[data-density-play]');
    if (btn) btn.textContent = '⏸ 暂停';
    densityState.playing = true;
    densityState.lastTs = performance.now();
    const total = Math.max(1, densityState.bins.length);
    const step = (ts) => {
      if (!densityState.playing) return;
      if (state.route !== 'music' || !els.modalRoot.querySelector('.density-section')) { stopDensityPlayback(); return; }
      const dt = Math.min(0.12, (ts - densityState.lastTs) / 1000);
      densityState.lastTs = ts;
      densityState.pos += dt / (1.35 / (densityState.speed || 1));
      if (densityState.pos >= total) densityState.pos = 0;
      const bi = Math.floor(densityState.pos) % Math.max(1, barEls.length);
      barEls.forEach((el, i) => el.classList.toggle('is-active', i === bi));
      const seek = document.getElementById('rhythm-seek');
      if (seek) seek.value = String(Math.min(total - 1, Math.floor(densityState.pos)));
      drawRhythmCanvas();
      densityState.raf = requestAnimationFrame(step);
    };
    densityState.raf = requestAnimationFrame(step);
  }
  function similarSongs(song) {
    const a = { bpm: Number(song.bpm) || 0, max: Math.max(...song.charts.map((c) => Number(c.constant) || 0)), notes: Math.max(...song.charts.map((c) => c.total || 0)) };
    return SONGS.filter((x) => x.id !== song.id).map((x) => {
      const b = { bpm: Number(x.bpm) || 0, max: Math.max(...x.charts.map((c) => Number(c.constant) || 0)), notes: Math.max(...x.charts.map((c) => c.total || 0)) };
      let score = Math.abs(Math.log((b.bpm + 1) / (a.bpm + 1))) * 8 + Math.abs(b.max - a.max) * 1.3 + Math.abs(b.notes - a.notes) / 260;
      if (x.genre === song.genre) score -= 0.9; else score += 0.8;
      if (x.artist === song.artist) score -= 1.2;
      return { x, score };
    }).sort((u, v) => u.score - v.score).slice(0, 5).map((z) => z.x);
  }
  function similarSectionHtml(song) {
    const list = similarSongs(song);
    if (!list.length) return '';
    return '<div class="chart-section similar-section"><div class="chart-section-title"><span class="chart-section-icon">' + ICONS.music + '</span>相似乐曲推荐</div>' +
      '<div class="similar-grid">' + list.map((s) => '<a class="similar-song" href="#/music/' + s.id + '">' +
        '<div class="similar-jacket">' + (s.jacket ? spriteHtml(s.jacket, s.name + ' 曲绘', 'similar-sprite') : '') + '</div>' +
        '<div class="similar-copy"><b>' + esc(s.name) + '</b><small>BPM ' + esc(s.bpm) + ' · 最高定数 ' + Math.max(...s.charts.map((c) => Number(c.constant) || 0)).toFixed(1) + ' · ' + esc(s.genreZh) + '</small></div>' +
      '</a>').join('') + '</div>' +
      '<p class="chart-note">按 BPM、最高定数、最高物量、分类与曲师接近程度推荐，仅供练习参考。</p></div>';
  }
  function openJacketLightbox(songId) {
    const s = SONG_BY_ID.get(songId); if (!s) return;
    const old = document.getElementById('lightbox'); if (old) old.remove();
    const root = document.createElement('div');
    root.id = 'lightbox'; root.className = 'lightbox'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', s.name + ' 曲绘');
    root.innerHTML = '<button class="lightbox-close" type="button" data-lightbox-close="true" aria-label="关闭全屏曲绘">×</button>' +
      '<div class="lightbox-media">' + spriteHtml(s.jacket, s.name + ' 曲绘', 'lightbox-sprite') + '</div>' +
      '<div class="lightbox-caption">' + esc(s.name) + ' · ' + esc(s._id6) + ' · ' + esc(s.artist) + '</div>';
    document.body.appendChild(root);
    root.addEventListener('click', (e) => { if (e.target === root || (e.target.closest && e.target.closest('[data-lightbox-close]'))) root.remove(); });
  }
  async function downloadJacketImage(songId) {
    const s = SONG_BY_ID.get(songId); if (!s || !s.jacket) return;
    const img = await loadCardImage(s.jacket.u);
    const c = document.createElement('canvas'); c.width = 400; c.height = 400;
    c.getContext('2d').drawImage(img, s.jacket.x, s.jacket.y, s.jacket.w, s.jacket.h, 0, 0, 400, 400);
    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = s.name + ' 曲绘.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); toast('已下载曲绘');
    }, 'image/png');
  }

  /* ---------- real chart player (actual ma2 note timeline) ---------- */
  let chartNotesData = null;
  let chartNotesPromise = null;
let cpState = null;
let chartPlayerDomReady = false;
let cpRenderer = null;
let cpFpsSampleAt = 0;
let cpFpsFrames = 0;
const lxnsChartTextCache = new Map();
  const CHART_TYPE_COLORS = ['#6cd3ff', '#ffd166', '#ff7fbe', '#bf9aff', '#ff657c'];
  const CHART_TYPE_NAMES = ['TAP', 'HOLD', 'SLIDE', 'TOUCH', 'BREAK'];
  const CHART_SPRITE_URLS = ['assets/chart/tap.png', 'assets/chart/hold.png', 'assets/chart/slide.png', 'assets/chart/touch.png', 'assets/chart/break.png'];
  let chartSprites = null;
  let chartSpritesPromise = null;
  let gameSoundDirHandle = null;
  let hcaWasmPromise = null;
  let keyAudioCtx = null;
  let keyAudioMaster = null;
  let keyAudioBuffers = null;
  let keyAudioPromise = null;
  const KEY_SOUND_FILES = [
    ['answer', 'assets/chart/answer.wav'], ['tap', 'assets/chart/tap.wav'], ['slide', 'assets/chart/slide.wav'],
    ['touch', 'assets/chart/touch.wav'], ['break', 'assets/chart/break.wav'], ['ex', 'assets/chart/ex.wav'],
    ['cheer', 'assets/chart/cheer.wav'], ['breakSlide', 'assets/chart/break_slide.wav'],
    ['breakSlideCheer', 'assets/chart/break_slide_cheer.wav'], ['touchHold', 'assets/chart/touch_hold.wav']
  ];
  const KEY_SOUND_GAIN = { answer: 1.5, tap: 2.5, slide: 2.5, touch: 2.5, break: 2.5, ex: 2.5, cheer: 2.5, breakSlide: 2.5, breakSlideCheer: 2.5, touchHold: 2.5 };
  const KEY_SOUND_LEAD_SEC = 0.05;
  const KEY_SOUND_LOOKAHEAD_SEC = 0.2;
  function loadChartSprites() {
    if (chartSprites) return Promise.resolve(chartSprites);
    if (!chartSpritesPromise) {
      chartSpritesPromise = Promise.all(CHART_SPRITE_URLS.map((url) => loadCardImage(url).catch(() => null))).then((arr) => { chartSprites = arr; return arr; });
    }
    return chartSpritesPromise;
  }
  function getKeyAudioContext() {
    if (!keyAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      keyAudioCtx = new AC();
      keyAudioMaster = keyAudioCtx.createGain();
      try {
        const limiter = keyAudioCtx.createDynamicsCompressor();
        limiter.threshold.value = -10; limiter.knee.value = 6; limiter.ratio.value = 12;
        limiter.attack.value = 0.003; limiter.release.value = 0.12;
        keyAudioMaster.connect(limiter); limiter.connect(keyAudioCtx.destination);
      } catch (err) { keyAudioMaster.connect(keyAudioCtx.destination); }
    }
    return keyAudioCtx;
  }
  function preloadKeySounds() {
    const ctx = getKeyAudioContext();
    if (!ctx) return Promise.resolve(null);
    if (keyAudioBuffers) return Promise.resolve(keyAudioBuffers);
    if (!keyAudioPromise) {
      keyAudioPromise = (async () => {
        const entries = await Promise.all(KEY_SOUND_FILES.map(async ([name, url]) => {
          try {
            const res = await fetch(url); if (!res.ok) throw new Error('HTTP ' + res.status);
            return [name, await ctx.decodeAudioData(await res.arrayBuffer())];
          } catch (err) { return [name, null]; }
        }));
        const buffers = {}; let loaded = 0;
        for (const [name, buf] of entries) { if (buf) { buffers[name] = buf; loaded++; } }
        if (!loaded) throw new Error('key sound load failed');
        keyAudioBuffers = buffers;
        return buffers;
      })().catch(() => { keyAudioPromise = null; return null; });
    }
    return keyAudioPromise;
  }
  function playKeyVoice(s, name, durationSec, lateSec, loop, whenCtx) {
    if (!s.keySoundOn || !keyAudioCtx || !keyAudioBuffers) return;
    const buf = keyAudioBuffers[name];
    if (!buf) return;
    if (keyAudioCtx.state === 'suspended') { keyAudioCtx.resume().catch(() => {}); }
    const src = keyAudioCtx.createBufferSource();
    src.buffer = buf;
    const gain = keyAudioCtx.createGain();
    gain.gain.value = (s.keyVolume == null ? 1 : s.keyVolume) * (KEY_SOUND_GAIN[name] || 0.7);
    src.connect(gain); gain.connect(keyAudioMaster || keyAudioCtx.destination);
    const offset = Math.min(KEY_SOUND_LEAD_SEC, Math.max(0, buf.duration - 0.005));
    const remain = durationSec > 0 && Number.isFinite(durationSec) ? durationSec : 0;
    if (loop && remain > 0 && buf.duration > offset) {
      src.loop = true; src.loopStart = offset; src.loopEnd = buf.duration;
    }
    const startAt = whenCtx > keyAudioCtx.currentTime ? whenCtx : keyAudioCtx.currentTime;
    try {
      src.start(startAt, offset);
      if (remain > 0) src.stop(startAt + Math.max(0.01, remain));
    } catch (e) { /* ignore */ }
    if (s.keyVoices) { s.keyVoices.add(src); src.addEventListener('ended', () => s.keyVoices.delete(src), { once: true }); }
  }
  function playKeyVoices(s, ev, lateSec, whenCtx) {
    if (!ev) return;
    const gap = (ms) => Number.isFinite(ms) && ms > 0 ? ms / 1000 / (s.speed || 1) : 0;
    if (ev.hasBaseSound || ev.hasTouchSound || ev.hasFireworkSound || ev.hasHoldEndSound || ev.hasTouchHoldEndSound || ev.hasTouchHoldEndFireworkSound) {
      playKeyVoice(s, 'answer', 0, lateSec, false, whenCtx);
    }
    if (ev.hasTapJudgeSound || ev.hasHoldEndSound) playKeyVoice(s, 'tap', 0, lateSec, false, whenCtx);
    if (ev.hasBreakJudgeSound) { playKeyVoice(s, 'break', gap(ev.breakGapMs), lateSec, false, whenCtx); playKeyVoice(s, 'cheer', gap(ev.breakGapMs), lateSec, false, whenCtx); }
    if (ev.hasTouchSound || ev.hasTouchHoldSound || ev.hasTouchHoldEndSound) playKeyVoice(s, 'touch', 0, lateSec, false, whenCtx);
    if (ev.hasTouchHoldSound) {
      const holdMs = Math.min(ev.touchHoldDurationMs || 0, Number.isFinite(ev.touchHoldGapMs) ? ev.touchHoldGapMs : Infinity);
      playKeyVoice(s, 'touchHold', holdMs > 0 ? holdMs / 1000 / (s.speed || 1) : 0, lateSec, false, whenCtx);
    }
    if (ev.hasSlideSound) playKeyVoice(s, 'slide', gap(ev.slideGapMs), lateSec, false, whenCtx);
    if (ev.hasBreakSlideSound) playKeyVoice(s, 'breakSlide', gap(ev.breakSlideGapMs), lateSec, false, whenCtx);
    if (ev.hasBreakSlideCheerSound) playKeyVoice(s, 'breakSlideCheer', gap(ev.breakSlideCheerGapMs), lateSec, false, whenCtx);
  }
  function playLegacyKeySound(s, cat, lateSec, whenCtx) {
    playKeyVoice(s, ['tap', 'tap', 'slide', 'touch', 'break'][cat] || 'tap', 0, lateSec, false, whenCtx);
  }
  function playKeySoundsBetween(s, from, to) {
    if (!s.keySoundOn || to <= from || to - from > 0.4) return;
    if (s.lxAudioEvents && s.lxAudioEvents.length) {
      for (const ev of s.lxAudioEvents) {
        if (ev.time > to) break;
        if (ev.time > from) playKeyVoices(s, ev, Math.max(0, to - ev.time));
      }
      for (const ev of s.exEvents || []) {
        if (ev.time > to) break;
        if (ev.time > from) {
          const exDur = ev.durationSec > 0 ? ev.durationSec / (s.speed || 1) : 0;
          playKeyVoice(s, 'ex', exDur, 0, exDur > 0);
        }
      }
      return;
    }
    for (const ev of s.events) {
      if (ev.time > from && ev.time <= to) playLegacyKeySound(s, ev.cat, Math.max(0, to - ev.time));
    }
  }
  function resetChartKeyCursor(s, time) {
    if (!s) return;
    const evs = s.keyEvents || [];
    let lo = 0, hi = evs.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (evs[mid].time <= time) lo = mid + 1; else hi = mid; }
    s.keyCursor = lo;
  }
  function cancelScheduledKeyVoices(s) {
    if (!s || !s.keyVoices) return;
    for (const src of [...s.keyVoices]) { try { src.stop(0); } catch (e) { /* already ended */ } }
    s.keyVoices.clear();
  }
  function scheduleChartKeySounds(s) {
    if (!s || !s.keySoundOn || !keyAudioCtx || !keyAudioBuffers) return;
    const evs = s.keyEvents || [], speed = s.speed || 1;
    const horizon = s.time + KEY_SOUND_LOOKAHEAD_SEC * speed;
    while (s.keyCursor < evs.length && evs[s.keyCursor].time <= horizon) {
      const ev = evs[s.keyCursor++];
      const delay = (ev.time - s.time) / speed;
      if (delay < -0.12) continue;
      const whenCtx = keyAudioCtx.currentTime + Math.max(0, delay);
      if (ev.kind === 'lx') playKeyVoices(s, ev.ev, 0, whenCtx);
      else if (ev.kind === 'ex') {
        const exDur = ev.durationSec > 0 ? ev.durationSec / speed : 0;
        playKeyVoice(s, 'ex', exDur, 0, exDur > 0, whenCtx);
      } else if (ev.kind === 'legacy') playLegacyKeySound(s, ev.cat, 0, whenCtx);
    }
  }
  function ensureHcaWasm() {
    if (!window.ChartHCA) return Promise.reject(new Error('HCA 解码脚本未加载'));
    if (!hcaWasmPromise) hcaWasmPromise = window.ChartHCA.init('assets/chart/hca_wasm_bg.wasm').catch((err) => { hcaWasmPromise = null; throw err; });
    return hcaWasmPromise;
  }
  function afs2FirstFile(buffer) {
    if (buffer.byteLength < 16) throw new Error('AWB 文件太小');
    if (String.fromCharCode(...new Uint8Array(buffer, 0, 4)) !== 'AFS2') throw new Error('不是 AFS2 (.awb) 文件');
    const view = new DataView(buffer);
    let pos = 4;
    pos += 1; // version
    const offsetSize = view.getUint8(pos); pos += 1;
    const waveidAlign = view.getUint16(pos, true); pos += 2;
    const fileCount = view.getUint32(pos, true); pos += 4;
    const offsetAlign = view.getUint16(pos, true); pos += 2;
    const key = view.getUint16(pos, true); pos += 2;
    if (!fileCount) throw new Error('AFS2 中没有音频');
    pos += waveidAlign * fileCount;
    const readOffset = () => { const n = offsetSize === 2 ? view.getUint16(pos, true) : offsetSize === 4 ? view.getUint32(pos, true) : 0; pos += offsetSize; return n; };
    if (offsetSize !== 2 && offsetSize !== 4) throw new Error('AFS2 offsetSize 不支持');
    let start = readOffset();
    const alignUp = (n) => { if (!offsetAlign) return n; const m = n % offsetAlign; return m ? n + offsetAlign - m : n; };
    start = alignUp(start);
    for (let i = 0; i < fileCount; i++) {
      const end = readOffset();
      if (i === 0) {
        if (end <= start || end > buffer.byteLength) throw new Error('AFS2 音频范围无效');
        return { start, end, key, fileCount };
      }
      start = alignUp(end);
    }
    throw new Error('AFS2 没有文件');
  }
  async function decodeOfficialAwb(buffer) {
    await ensureHcaWasm();
    const info = afs2FirstFile(buffer);
    return window.ChartHCA.decodeHca(new Uint8Array(buffer, info.start, info.end - info.start), 0x7F4551499DF55E68n, info.key);
  }
  function expectedAwbName(song) { return 'music' + String(song.cueId || song.id).padStart(6, '0') + '.awb'; }
  async function handleOfficialAwbFile(file) {
    const s = cpState; if (!s) return;
    const st = document.getElementById('cp-online-status');
    if (st) st.textContent = '正在解码官方 AWB：' + file.name + '…';
    try {
      const wav = await decodeOfficialAwb(await file.arrayBuffer());
      if (cpState !== s) return;
      const blob = new Blob([wav], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      attachChartAudio(url, file.name, 'official', url);
      if (st) st.textContent = '已载入官方 AWB：' + file.name;
    } catch (err) {
      if (st) st.textContent = '官方 AWB 解码失败：' + (err && err.message || err);
    }
  }
  async function loadOfficialFromDirectory(silent) {
    const s = cpState; if (!s || !gameSoundDirHandle) return false;
    const st = document.getElementById('cp-online-status');
    const name = expectedAwbName(s.song);
    try {
      const fh = await gameSoundDirHandle.getFileHandle(name);
      const file = await fh.getFile();
      if (cpState !== s) return false;
      await handleOfficialAwbFile(file);
      return true;
    } catch (err) {
      if (cpState === s && st) st.textContent = 'SoundData 文件夹里没有找到 ' + name + '。';
      return false;
    }
  }
  async function chooseGameSoundDirectory() {
    if (!cpState) return;
    const st = document.getElementById('cp-online-status');
    if (!('showDirectoryPicker' in window)) { if (st) st.textContent = '当前浏览器不支持文件夹选择，请用「选择官方 AWB」。'; return; }
    try {
      gameSoundDirHandle = await window.showDirectoryPicker();
      await loadOfficialFromDirectory(false);
    } catch (err) {
      if (err && err.name !== 'AbortError' && st) st.textContent = '选择 SoundData 文件夹失败：' + (err.message || err);
    }
  }
  function lxnsChartUrl(song, chartD) {
    const idx = { basic: 0, advanced: 1, expert: 2, master: 3, remaster: 4 }[chartD];
    const q = new URLSearchParams({ game: 'maimai', chart_id: String(song.id), difficulty: String(idx == null ? 0 : idx) });
    return 'https://maimai.lxns.net/chart?' + q.toString();
  }
  function closeLxnsPreview() {
    const el = document.getElementById('lxns-preview');
    if (el) el.remove();
  }
  function openLxnsPreview(songId, chartD) {
    const song = SONG_BY_ID.get(Number(songId));
    if (!song) return;
    if (song.id === 11879) { toast('LXNS 的曲库暂未收录这张谱面'); return; }
    if (cpState) pauseChartPlayback();
    closeLxnsPreview();
    const url = lxnsChartUrl(song, chartD);
    const wrap = document.createElement('div');
    wrap.id = 'lxns-preview'; wrap.className = 'lxns-preview';
    wrap.innerHTML =
      '<div class="lxns-head"><div class="lxns-title"><b>谱面预览 · 完整版</b><small>落雪咖啡屋 maimai DX 查分器 · 第三方页面</small></div>' +
        '<div class="lxns-actions"><a class="cp-btn" href="' + esc(url) + '" target="_blank" rel="noopener">新窗口打开 ↗</a>' +
        '<button class="cp-btn cp-btn-primary" type="button" data-lxns-close="true">关闭预览</button></div></div>' +
      '<iframe class="lxns-frame" src="' + esc(url) + '" title="LXNS 谱面预览" allow="autoplay; fullscreen; clipboard-write" allowfullscreen loading="eager"></iframe>' +
      '<div class="lxns-foot">由 maimai.lxns.net 提供 · 需要联网 · 完整 SLIDE / TOUCH、原曲与打击音效由查分器页面加载。若空白或提示加载失败，可点「新窗口打开」。</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-lxns-close]')) closeLxnsPreview(); });
  }
  async function loadLxnsOnlineAudio(silent) {
    const s = cpState; if (!s || s.song.id === 11879) return false;
    const st = document.getElementById('cp-online-status');
    if (!silent && st) st.textContent = '正在载入 LXNS 在线音源…';
    const cue = s.song.cueId || (s.song.id % 10000);
    const name = 'music' + String(cue).padStart(6, '0') + '.mp3';
    const url = 'https://assets2.lxns.net/maimai/music/' + encodeURIComponent(cue) + '.mp3';
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (cpState !== s) return false;
      attachChartAudio(url, name, 'lxns');
      if (st) st.textContent = '已载入 LXNS 在线音源。';
      return true;
    } catch (err) {
      if (cpState === s && st && (!silent || !st.textContent)) st.textContent = 'LXNS 在线音源载入失败：' + (err && err.message || err) + '。可改用官方 AWB 或本地音频。';
      return false;
    }
  }
  async function loadChartNotesData() {
    if (chartNotesData) return chartNotesData;
    if (!chartNotesPromise) {
      chartNotesPromise = (async () => {
        if (!('DecompressionStream' in window)) throw new Error('当前浏览器不支持 DecompressionStream，无法解压谱面数据');
        const res = await fetch('data/chart_notes.bin', { cache: 'default' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).text();
        const obj = JSON.parse(text);
        chartNotesData = obj.charts || {};
        return chartNotesData;
      })();
      chartNotesPromise.catch(() => { chartNotesPromise = null; });
    }
    return chartNotesPromise;
  }
  function chartTimeAtTick(segs, res, tick) {
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].tick <= tick) lo = m; else hi = m - 1; }
    const s = segs[lo];
    return s.time + (tick - s.tick) * 240 / (s.bpm * res);
  }
  function chartTickAtTime(segs, res, time) {
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].time <= time) lo = m; else hi = m - 1; }
    const s = segs[lo];
    return s.tick + (time - s.time) * s.bpm * res / 240;
  }
  function buildChartSegments(cd) {
    const res = Number(cd.r) || 384;
    const bpms = (cd.b && cd.b.length ? cd.b : [[0, 150]]).slice().sort((a, b) => a[0] - b[0]);
    const segs = [];
    let seg = { tick: 0, time: 0, bpm: Number(bpms[0][1]) || 150 };
    segs.push(seg);
    for (let i = 1; i < bpms.length; i++) {
      const tick = Number(bpms[i][0]);
      const bpm = Number(bpms[i][1]) || seg.bpm;
      if (tick <= seg.tick) { if (tick === seg.tick) seg.bpm = bpm; continue; }
      const time = seg.time + (tick - seg.tick) * 240 / (seg.bpm * res);
      if (Math.abs(bpm - seg.bpm) < 1e-9) { seg.tick = tick; seg.time = time; continue; }
      seg = { tick, time, bpm };
      segs.push(seg);
    }
    return { segs, res };
  }
  function decodeChartEvents(cd, segs, res) {
    const events = [];
    let tick = 0;
    for (const n of cd.n) {
      tick += n[0];
      const code = n[1];
      const cat = code >> 3;
      const lane = code & 7;
      const dur = n[2] || 0;
      const time = chartTimeAtTick(segs, res, tick);
      const durSec = dur ? Math.max(0, chartTimeAtTick(segs, res, tick + dur) - time) : 0;
      events.push({ tick, cat, lane, dur, time, durSec });
    }
    return events;
  }
  function ensureChartPlayerDom() {
    if (chartPlayerDomReady) return;
    const root = document.createElement('div');
    root.id = 'chart-player'; root.className = 'chart-player'; root.hidden = true;
    root.innerHTML =
      '<div class="chart-player-dialog" role="dialog" aria-modal="true" aria-labelledby="cp-title">' +
        '<div class="cp-head"><div><div class="cp-kicker">◆ 谱面回放 · 真实音符时间轴</div><h2 class="cp-title" id="cp-title"></h2></div>' +
          '<button class="cp-close" type="button" data-cp-close="true" aria-label="关闭谱面回放">×</button></div>' +
        '<div class="cp-metabar"><label class="cp-field"><span>难度</span><select id="cp-chart"></select></label>' +
          '<span class="cp-meta" id="cp-meta"></span><span class="cp-warning">完整谱面引擎 · 非官方 · 无视频</span>' +
          '<button class="cp-btn cp-btn-mini" id="cp-lxns-open" type="button">查分器完整预览 ↗</button></div>' +
        '<div class="chart-player-stage"><div class="cp-canvas-wrap"><canvas id="chart-player-canvas" aria-label="圆形谱面回放"></canvas>' +
          '<div class="cp-loading" id="cp-loading">谱面载入中…</div></div>' +
          '<div class="cp-legend"><span class="cp-legend-title">音符类型</span>' +
            CHART_TYPE_NAMES.map((nm, i) => '<span class="cp-legend-item"><img class="cp-legend-icon" src="assets/chart/' + ['tap', 'hold', 'slide', 'touch', 'break'][i] + '.png" alt="">' + nm + '</span>').join('') +
          '<span class="cp-legend-note">1=右上 · 顺时针 2–8 · 8=左上</span></div></div>' +
        '<div class="cp-controls"><button class="cp-btn cp-btn-primary" id="cp-play" type="button">▶ 播放</button>' +
          '<span class="cp-time" id="cp-time">0:00 / 0:00</span>' +
          '<input class="cp-seek" id="cp-seek" type="range" min="0" max="1" step="0.01" value="0" aria-label="谱面回放进度">' +
          '<label class="cp-speed"><span>速度</span><select id="cp-speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>' +
          '<label class="cp-note-speed"><span>音符流速</span><input id="cp-note-speed" type="range" min="3" max="9" step="0.5" value="6" aria-label="音符流速"><span id="cp-note-speed-val">6.0</span></label>' +
          '<span class="cp-bpm" id="cp-bpm"></span>' +
          '<label class="cp-key-toggle"><input id="cp-key-on" type="checkbox" checked><span>key音</span></label>' +
          '<input class="cp-key-vol" id="cp-key-volume" type="range" min="0" max="1" step="0.05" value="1" aria-label="key音音量">' +
          '<label class="cp-vol-label"><span>音乐</span><input class="cp-key-vol cp-audio-vol" id="cp-audio-volume" type="range" min="0" max="1" step="0.05" value="0.8" aria-label="音乐音量"></label></div>' +
        '<div class="cp-audio-row"><label class="cp-file-btn">选择官方 AWB<input id="cp-awb-file" type="file" accept=".awb"></label>' +
          '<button class="cp-btn" id="cp-sounddir" type="button">选择 SoundData 文件夹</button>' +
          '<button class="cp-btn" id="cp-lxns-audio" type="button">载入 LXNS 在线音源</button>' +
          '<label class="cp-file-btn">选择本地音频<input id="cp-audio-file" type="file" accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a"></label>' +
          '<button class="cp-btn" id="cp-online" type="button">在线找同曲音源</button>' +
          '<button class="cp-btn" id="cp-audio-clear" type="button" hidden>清除音源</button>' +
          '<label class="cp-offset-label" title="谱面时间 = 音频时间 + 偏移秒数，默认 0；包内没有单独的起始偏移字段">偏移/起始 <input id="cp-offset" type="number" step="0.01" value="0"> 秒</label>' +
          '<span class="cp-audio-name" id="cp-audio-name">未载入音频（可静音看谱面）</span></div>' +
        '<div class="cp-online-status" id="cp-online-status" aria-live="polite"></div>' +
      '</div>';
    document.body.appendChild(root);
    chartPlayerDomReady = true;
    if (window.LXNSChartEngine) {
      try {
        cpRenderer = new window.LXNSChartEngine.MainRenderer(document.getElementById('chart-player-canvas'), { sensorImagePath: 'assets/chart/sensor.webp' });
        cpRenderer.setHiSpeed(6);
        cpRenderer.setSlideRotation(true);
        cpRenderer.setJudgmentLineDesign('simple');
        cpRenderer.setIsPlaying(false);
      } catch (err) { cpRenderer = null; }
    }
    window.addEventListener('resize', () => {
      if (cpState && cpRenderer) { cpRenderer.resize(); drawChartPlayer(); }
    });
    root.addEventListener('click', (e) => {
      if (e.target === root || (e.target.closest && e.target.closest('[data-cp-close]'))) closeChartPlayer();
    });
    root.querySelector('#cp-play').addEventListener('click', toggleChartPlayback);
    root.querySelector('#cp-chart').addEventListener('change', (e) => { if (cpState) loadChartForPlayer(e.target.value); });
    root.querySelector('#cp-speed').addEventListener('change', (e) => {
      if (!cpState) return;
      cancelScheduledKeyVoices(cpState);
      cpState.speed = parseFloat(e.target.value) || 1;
      if (cpState.audio) cpState.audio.playbackRate = cpState.speed;
      resetChartKeyCursor(cpState, cpState.time);
    });
    root.querySelector('#cp-note-speed').addEventListener('input', (e) => {
      if (!cpState) return;
      const v = Math.max(3, Math.min(9, parseFloat(e.target.value) || 6));
      cpState.noteSpeed = v;
      if (cpRenderer) cpRenderer.setHiSpeed(v);
      const out = document.getElementById('cp-note-speed-val'); if (out) out.textContent = v.toFixed(1);
      drawChartPlayer();
    });
    root.querySelector('#cp-seek').addEventListener('input', (e) => { if (cpState) seekChartPlayer(parseFloat(e.target.value) || 0); });
    root.querySelector('#cp-offset').addEventListener('input', (e) => {
      if (!cpState) return;
      const s = cpState; s.offset = parseFloat(e.target.value) || 0;
      cancelScheduledKeyVoices(s);
      if (s.audio) s.time = Math.max(0, Math.min(s.duration || 0, s.audio.currentTime + s.offset));
      s.sfxCursor = s.time; resetChartKeyCursor(s, s.time);
    });
    root.querySelector('#cp-audio-file').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f && cpState) handleChartAudioFile(f);
      e.target.value = '';
    });
    root.querySelector('#cp-awb-file').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f && cpState) handleOfficialAwbFile(f);
      e.target.value = '';
    });
    root.querySelector('#cp-sounddir').addEventListener('click', chooseGameSoundDirectory);
    root.querySelector('#cp-lxns-audio').addEventListener('click', () => loadLxnsOnlineAudio(false));
    root.querySelector('#cp-lxns-open').addEventListener('click', () => { if (cpState) openLxnsPreview(cpState.song.id, cpState.chartD); });
    root.addEventListener('pointerdown', () => {
      const ctx = keyAudioCtx || getKeyAudioContext();
      if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    });
    if (!('showDirectoryPicker' in window)) root.querySelector('#cp-sounddir').hidden = true;
    root.querySelector('#cp-key-on').addEventListener('change', (e) => {
      if (!cpState) return;
      cpState.keySoundOn = e.target.checked;
      if (!cpState.keySoundOn) cancelScheduledKeyVoices(cpState);
      else resetChartKeyCursor(cpState, cpState.time);
    });
    root.querySelector('#cp-key-volume').addEventListener('input', (e) => { if (cpState) cpState.keyVolume = parseFloat(e.target.value) || 0; });
    root.querySelector('#cp-audio-volume').addEventListener('input', (e) => {
      if (!cpState) return;
      cpState.audioVolume = Math.max(0, Math.min(1, parseFloat(e.target.value) || 0));
      if (cpState.audio) cpState.audio.volume = cpState.audioVolume;
    });
    root.querySelector('#cp-online').addEventListener('click', searchOnlineChartAudio);
    root.querySelector('#cp-audio-clear').addEventListener('click', () => {
      if (!cpState) return;
      pauseChartPlayback();
      releaseChartAudio();
      updateChartPlayerUI();
      const st = document.getElementById('cp-online-status'); if (st) st.textContent = '已清除音源。';
    });
  }
  async function openChartPlayer(songId, chartD) {
    const song = SONG_BY_ID.get(Number(songId));
    if (!song) return;
    if (!song.charts.length) { toast('这首乐曲没有可用谱面'); return; }
    ensureChartPlayerDom();
    if (cpState) closeChartPlayer();
    stopDensityPlayback();
    const d = song.charts.some((c) => c.d === chartD) ? chartD : song.charts[song.charts.length - 1].d;
    cpState = { song, chartD: d, events: [], segs: [], res: 384, duration: 0, time: 0, playing: false, speed: 1, noteSpeed: 6, offset: 0, raf: 0, lastTs: 0, loading: true, loadToken: 0, audio: null, audioName: '', audioObjectUrl: null, audioSource: '', keySoundOn: true, keyVolume: 1, audioVolume: 0.8, sfxCursor: 0, lxChart: null, lxTimeline: null, lxAudioEvents: null, exEvents: [], keyEvents: [], keyCursor: 0, keyVoices: new Set() };
    const root = document.getElementById('chart-player');
    root.hidden = false;
    if (cpRenderer) cpRenderer.resize();
    document.getElementById('cp-title').textContent = song.name;
    const sel = document.getElementById('cp-chart');
    sel.innerHTML = song.charts.map((c) => '<option value="' + c.d + '">' + esc(c.name + ' · ' + c.level) + '</option>').join('');
    sel.value = d;
    document.getElementById('cp-meta').textContent = song.artist || '';
    document.getElementById('cp-speed').value = '1';
    document.getElementById('cp-note-speed').value = '6';
    document.getElementById('cp-note-speed-val').textContent = '6.0';
    if (cpRenderer) cpRenderer.setHiSpeed(6);
    document.getElementById('cp-offset').value = '0';
    document.getElementById('cp-online-status').textContent = '';
    document.getElementById('cp-audio-name').textContent = '未载入音频（可静音看谱面）';
    document.getElementById('cp-audio-clear').hidden = true;
    document.getElementById('cp-audio-file').value = '';
    document.getElementById('cp-awb-file').value = '';
    document.getElementById('cp-key-on').checked = true;
    document.getElementById('cp-key-volume').value = '1';
    document.getElementById('cp-audio-volume').value = '0.8';
    updateChartPlayerUI();
    await loadChartForPlayer(d);
    if (cpState && cpState.song === song) {
      let officialLoaded = false;
      if (gameSoundDirHandle) officialLoaded = await loadOfficialFromDirectory(true);
      if (!officialLoaded && cpState && cpState.song === song) loadLxnsOnlineAudio(true);
    }
  }
  function closeChartPlayer() {
    if (!cpState) { const r = document.getElementById('chart-player'); if (r) r.hidden = true; return; }
    pauseChartPlayback();
    releaseChartAudio();
    cpState = null;
    const root = document.getElementById('chart-player');
    if (root) root.hidden = true;
  }
  async function loadLxnsChartData(song, chartD) {
    if (!window.LXNSChartEngine || !song || song.id === 11879) return null;
    let text = lxnsChartTextCache.get(song.id);
    if (!text) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetch('https://assets2.lxns.net/maimai/chart/' + song.id + '.txt', { signal: ctrl.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        text = await res.text();
      } finally { clearTimeout(timer); }
      lxnsChartTextCache.set(song.id, text);
    }
    const E = window.LXNSChartEngine;
    const available = E.getAvailableDifficulties(text);
    const want = { basic: 2, advanced: 3, expert: 4, master: 5, remaster: 6 }[chartD];
    let difficulty = want && available[want] ? want : 0;
    if (!difficulty) {
      const keys = Object.keys(available).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
      difficulty = keys[0] || 0;
    }
    if (!difficulty) throw new Error('没有可预览的谱面');
    return E.parseSimaiChart(text, difficulty);
  }
  async function loadChartForPlayer(chartD) {
    if (!cpState) return;
    const s = cpState;
    const token = ++s.loadToken;
    pauseChartPlayback();
    s.chartD = chartD;
    s.loading = true;
    s.time = 0;
    if (cpRenderer) cpRenderer.setFps(0);
    s.events = [];
    s.duration = 0;
    s.lxChart = null;
    s.lxTimeline = null;
    s.lxAudioEvents = null;
    s.exEvents = [];
    s.keyEvents = [];
    s.keyCursor = 0;
    cancelScheduledKeyVoices(s);
    document.getElementById('cp-chart').value = chartD;
    const loadEl = document.getElementById('cp-loading');
    loadEl.style.display = 'flex'; loadEl.textContent = '谱面载入中…';
    document.getElementById('cp-meta').textContent = '载入中…';
    updateChartPlayerUI();
    try {
      const charts = await loadChartNotesData();
      if (!cpState || cpState !== s || token !== s.loadToken) return;
      const cd = charts[s.song.id + '|' + chartD];
      if (!cd) throw new Error('没有这张难度的谱面数据');
      const t = buildChartSegments(cd);
      s.segs = t.segs; s.res = t.res;
      s.events = decodeChartEvents(cd, t.segs, t.res);
      if (!s.events.length) throw new Error('谱面没有音符事件');
      let lxChart = null;
      if (window.LXNSChartEngine) {
        try { lxChart = await loadLxnsChartData(s.song, chartD); } catch (err) { lxChart = null; }
      }
      if (cpState !== s || token !== s.loadToken) return;
      s.lxChart = lxChart;
      s.lxTimeline = lxChart ? window.LXNSChartEngine.TimingTimeline.fromChart(lxChart) : null;
      if (lxChart && window.LXNSChartEngine.prepareAudioEvents) {
        const leadInMs = 60000 * 4 / (Number(lxChart.bpm) || 1);
        const firstMs = lxChart.firstMs || 0;
        s.lxAudioEvents = window.LXNSChartEngine.prepareAudioEvents(lxChart.notes).map((ev) => ({ ...ev, time: (ev.timeMs - leadInMs + firstMs) / 1000 }));
        const exByTime = new Map();
        for (const n of lxChart.notes) {
          if (!n.isEx) continue;
          const time = (n.timingMs - leadInMs + firstMs) / 1000;
          let durMs = 0;
          if (n.type === 'slide') durMs = (Number(n.delayMs) || 0) + (Number(n.durationMs) || 0);
          else if (n.type.startsWith('hold-start') || n.type.startsWith('touch-hold-start')) {
            if (Number(n.durationMs) > 0) durMs = Number(n.durationMs);
            else if (Number(n.duration) > 0) durMs = Number(n.duration) * 60000 / (Number(n.bpm) || Number(lxChart.bpm) || 1);
          }
          const key = time.toFixed(3), prev = exByTime.get(key);
          if (!prev || prev.durationSec < durMs / 1000) exByTime.set(key, { time, durationSec: durMs / 1000 });
        }
        s.exEvents = [...exByTime.values()].sort((a, b) => a.time - b.time);
      }
      s.keyEvents = [];
      if (s.lxAudioEvents && s.lxAudioEvents.length) {
        for (const ev of s.lxAudioEvents) s.keyEvents.push({ time: ev.time, kind: 'lx', ev });
        for (const ev of s.exEvents) s.keyEvents.push({ time: ev.time, kind: 'ex', durationSec: ev.durationSec || 0 });
      } else {
        for (const ev of s.events) s.keyEvents.push({ time: ev.time, kind: 'legacy', cat: ev.cat });
      }
      s.keyEvents.sort((a, b) => a.time - b.time);
      s.keyCursor = 0;
      await loadChartSprites();
      if (cpState !== s || token !== s.loadToken) return;
      const last = s.events[s.events.length - 1];
      s.duration = last.time + (last.durSec || 0) + 1.2;
      s.time = 0;
      s.sfxCursor = 0;
      await preloadKeySounds();
      if (cpState !== s || token !== s.loadToken) return;
      s.loading = false;
      loadEl.style.display = 'none';
      const chart = s.song.charts.find((c) => c.d === chartD);
      document.getElementById('cp-meta').textContent = (chart ? chart.name + ' ' + chart.level + ' · 定数 ' + Number(chart.constant).toFixed(1) + ' · ' : '') + num(s.events.length) + ' 个音符事件';
      updateChartPlayerUI();
      drawChartPlayer();
    } catch (err) {
      if (!cpState || cpState !== s || token !== s.loadToken) return;
      s.loading = false;
      loadEl.style.display = 'flex'; loadEl.textContent = '谱面载入失败：' + (err && err.message || err);
      updateChartPlayerUI();
    }
  }
  function chartBpmNumberAtTime(s, time) {
    if (!s || !s.segs.length) return 0;
    const tick = chartTickAtTime(s.segs, s.res, Math.max(0, time));
    let b = s.segs[0].bpm;
    for (const seg of s.segs) { if (seg.tick <= tick + 0.0001) b = seg.bpm; else break; }
    return b;
  }
  function chartPlayerBpmAtTime(s, time) {
    if (!s || !s.segs.length) return '';
    return 'BPM ' + (Math.round(chartBpmNumberAtTime(s, time) * 100) / 100);
  }
  function updateChartPlayerUI() {
    const s = cpState;
    if (!s) return;
    const play = document.getElementById('cp-play');
    if (play) { play.textContent = s.playing ? '⏸ 暂停' : '▶ 播放'; play.disabled = s.loading || !s.events.length; }
    const seek = document.getElementById('cp-seek');
    if (seek) { seek.disabled = s.loading || !s.events.length; seek.max = String(Math.max(0.01, s.duration || 0.01)); seek.value = String(Math.min(s.duration || 0, Math.max(0, s.time))); }
    const timeEl = document.getElementById('cp-time');
    if (timeEl) timeEl.textContent = formatChartTime(s.time) + ' / ' + formatChartTime(s.duration);
    const bpmEl = document.getElementById('cp-bpm');
    if (bpmEl) bpmEl.textContent = chartPlayerBpmAtTime(s, s.time);
    const clean = document.getElementById('cp-audio-clear'); if (clean) clean.hidden = !s.audio;
  }
  function formatChartTime(t) {
    if (!Number.isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60), sec = Math.floor(t % 60);
    return m + ':' + String(sec).padStart(2, '0');
  }
  function chartLaneAngle(lane) { return -Math.PI / 2 + Math.PI / 8 + lane * Math.PI / 4; }
  function drawChartSprite(ctx, x, y, cat, size, alpha, hot) {
    const img = chartSprites && chartSprites[cat];
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (hot) { ctx.shadowColor = CHART_TYPE_COLORS[cat] || '#fff'; ctx.shadowBlur = 24; }
    if (img) {
      const w = size, h = size * img.height / img.width;
      ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    } else {
      ctx.fillStyle = CHART_TYPE_COLORS[cat] || '#fff';
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, y, size * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  function chartBeatsFromAudioTime(s, time) {
    if (!s || !s.lxTimeline || !s.lxChart) return 0;
    const leadInMs = 60000 * 4 / (Number(s.lxChart.bpm) || 1);
    return s.lxTimeline.beatFromMs(time * 1000 + leadInMs - (s.lxChart.firstMs || 0));
  }
  function drawChartPlayer() {
    const s = cpState;
    const canvas = document.getElementById('chart-player-canvas');
    if (!s || !canvas) return;
    if (s.lxChart && s.lxTimeline && cpRenderer) {
      cpRenderer.setIsPlaying(s.playing);
      cpRenderer.renderFrame(s.lxChart, chartBeatsFromAudioTime(s, s.time), 4);
      return;
    }
    const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.48, R = Math.min(W * 0.2, H * 0.35);
    const bg = ctx.createRadialGradient(cx, cy, R * 0.12, cx, cy, R * 1.55);
    bg.addColorStop(0, '#161a2e'); bg.addColorStop(0.55, '#0b0d18'); bg.addColorStop(1, '#03040a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (const k of [0.33, 0.66]) {
      ctx.strokeStyle = 'rgba(255,255,255,0.055)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = chartLaneAngle(i);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.93)'; ctx.lineWidth = Math.max(4, R * 0.025);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    // 8 button positions: 1 upper-right, clockwise to 8 upper-left.
    for (let i = 0; i < 8; i++) {
      const a = chartLaneAngle(i);
      const bx = cx + Math.cos(a) * R, by = cy + Math.sin(a) * R;
      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,0.45)'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#f7f5ff'; ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#15131f'; ctx.font = '800 15px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), bx, by + 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    const now = s.time, win = 1.65 * 6 / (s.noteSpeed || 6), r0 = R * 0.12, base = R * 0.26;
    let passed = 0, breakPassed = 0, touchPassed = 0, breakTotal = 0, touchTotal = 0;
    for (const ev of s.events) {
      if (ev.time <= now) { passed++; if (ev.cat === 4) breakPassed++; else if (ev.cat === 3) touchPassed++; }
      if (ev.cat === 4) breakTotal++;
      else if (ev.cat === 3) touchTotal++;
      const diff = ev.time - now;
      const ang = chartLaneAngle(ev.lane);
      const cos = Math.cos(ang), sin = Math.sin(ang);
      if (ev.cat === 1 && ev.durSec > 0) {
        if (diff > win || diff + ev.durSec < -0.02) continue;
        if (now >= ev.time) {
          const bx = cx + cos * R, by = cy + sin * R;
          const rem = Math.max(0.04, Math.min(1, (ev.time + ev.durSec - now) / Math.max(0.01, ev.durSec)));
          ctx.save(); ctx.strokeStyle = 'rgba(255,209,102,0.68)'; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.arc(bx, by, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rem); ctx.stroke(); ctx.restore();
          drawChartSprite(ctx, bx, by, 1, base * 0.92, 1, false);
          continue;
        }
        const prog = Math.max(0, Math.min(1, 1 - diff / win));
        const rr = r0 + (R - r0) * prog;
        drawChartSprite(ctx, cx + cos * rr, cy + sin * rr, 1, base * (0.52 + 0.48 * prog), 1, diff < 0.055);
        continue;
      }
      if (diff > win || diff < -0.02) continue;
      const prog = Math.max(0, Math.min(1, 1 - diff / win));
      const rr = r0 + (R - r0) * prog;
      drawChartSprite(ctx, cx + cos * rr, cy + sin * rr, ev.cat, base * (0.52 + 0.48 * prog), 1, diff < 0.055);
    }
    const tickNow = s.segs.length ? chartTickAtTime(s.segs, s.res, Math.max(0, now)) : 0;
    const res = s.res || 384;
    const measure = Math.floor(tickNow / res) + 1;
    const beat = ((tickNow % res) / res * 4) + 1;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff'; ctx.font = '800 30px "Microsoft YaHei", sans-serif';
    ctx.fillText('BPM: ' + (Math.round(chartBpmNumberAtTime(s, Math.max(0, now)) * 100) / 100), 24, 44);
    ctx.fillStyle = '#8c96b2'; ctx.font = '600 16px "Microsoft YaHei", sans-serif';
    ctx.fillText('小节 ' + measure + ' · 拍 ' + beat.toFixed(2) + ' [1/4]', 24, 71);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = '800 28px "Microsoft YaHei", sans-serif';
    ctx.fillText('连击: ' + num(passed) + ' / ' + num(s.events.length), W - 24, 44);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffb447'; ctx.font = '700 23px "Microsoft YaHei", sans-serif';
    ctx.fillText('BREAK: ' + num(breakPassed) + ' / ' + num(breakTotal), 24, H - 22);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffb447';
    ctx.fillText('TOUCH: ' + num(touchPassed) + ' / ' + num(touchTotal), W - 24, H - 22);
    if (!s.events.length && !s.loading) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '600 20px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('谱面暂无数据', W / 2, H / 2);
    }
  }
  function chartPlayerFrame(ts) {
    const s = cpState;
    if (!s || !s.playing) return;
    const dt = Math.min(0.12, Math.max(0, (ts - s.lastTs) / 1000));
    s.lastTs = ts;
    if (s.audio && !s.audio.paused && s.audio.readyState >= 2) {
      s.time = s.audio.currentTime + s.offset;
    } else {
      s.time += dt * s.speed;
    }
    if (s.time < 0) s.time = 0;
    cpFpsFrames++;
    if (cpFpsSampleAt) {
      const elapsed = ts - cpFpsSampleAt;
      if (elapsed >= 500) {
        if (cpRenderer) cpRenderer.setFps(Math.round(cpFpsFrames * 1000 / elapsed));
        cpFpsSampleAt = ts;
        cpFpsFrames = 0;
      }
    }
    scheduleChartKeySounds(s);
    s.sfxCursor = s.time;
    if (s.time >= s.duration) {
      s.time = s.duration;
      pauseChartPlayback();
      updateChartPlayerUI(); drawChartPlayer();
      return;
    }
    updateChartPlayerUI();
    drawChartPlayer();
    s.raf = requestAnimationFrame(chartPlayerFrame);
  }
  function startChartPlayback() {
    const s = cpState;
    if (!s || s.loading || !s.events.length || s.playing) return;
    if (s.time >= s.duration - 0.02) s.time = 0;
    s.sfxCursor = s.time;
    cancelScheduledKeyVoices(s);
    resetChartKeyCursor(s, s.time);
    s.playing = true;
    if (cpRenderer) cpRenderer.setIsPlaying(true);
    cpFpsSampleAt = performance.now();
    cpFpsFrames = 0;
    s.lastTs = performance.now();
    const kctx = getKeyAudioContext();
    if (kctx && kctx.state === 'suspended') kctx.resume().catch(() => {});
    preloadKeySounds();
    if (s.audio) {
      const startAudio = () => {
        if (cpState !== s || !s.playing) return;
        const at = Math.max(0, s.time - s.offset);
        try { s.audio.currentTime = Number.isFinite(s.audio.duration) ? Math.min(s.audio.duration, at) : at; } catch (e) { /* ignore */ }
        s.audio.playbackRate = s.speed;
        const p = s.audio.play();
        if (p && p.catch) p.catch(() => {});
      };
      if (s.audio.readyState >= 1) startAudio();
      else s.audio.addEventListener('loadedmetadata', startAudio, { once: true });
    }
    updateChartPlayerUI();
    cancelAnimationFrame(s.raf);
    s.raf = requestAnimationFrame(chartPlayerFrame);
  }
  function pauseChartPlayback() {
    const s = cpState;
    if (!s) return;
    s.playing = false;
    if (cpRenderer) cpRenderer.setIsPlaying(false);
    s.sfxCursor = s.time;
    cancelScheduledKeyVoices(s);
    if (s.audio) s.audio.pause();
    if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    updateChartPlayerUI();
  }
  function toggleChartPlayback() {
    if (!cpState) return;
    if (cpState.playing) pauseChartPlayback(); else startChartPlayback();
  }
  function seekChartPlayer(t) {
    const s = cpState;
    if (!s) return;
    s.time = Math.max(0, Math.min(s.duration || 0, t));
    s.sfxCursor = s.time;
    cancelScheduledKeyVoices(s);
    resetChartKeyCursor(s, s.time);
    if (s.audio) {
      try {
        const at = Math.max(0, s.time - s.offset);
        s.audio.currentTime = Number.isFinite(s.audio.duration) ? Math.min(s.audio.duration, at) : at;
      } catch (e) { /* ignore */ }
    }
    s.lastTs = performance.now();
    updateChartPlayerUI();
    drawChartPlayer();
  }
  function releaseChartAudio() {
    const s = cpState;
    if (!s) return;
    if (s.audio) { try { s.audio.pause(); } catch (e) { /* ignore */ } s.audio = null; }
    if (s.audioObjectUrl) { try { URL.revokeObjectURL(s.audioObjectUrl); } catch (e) { /* ignore */ } s.audioObjectUrl = null; }
    s.audioName = ''; s.audioSource = '';
    const name = document.getElementById('cp-audio-name'); if (name) name.textContent = '未载入音频（可静音看谱面）';
    const clear = document.getElementById('cp-audio-clear'); if (clear) clear.hidden = true;
  }
  function attachChartAudio(url, name, source, objectUrl) {
    const s = cpState;
    if (!s) return;
    const wasPlaying = s.playing;
    pauseChartPlayback();
    releaseChartAudio();
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = url;
    audio.playbackRate = s.speed || 1;
    audio.volume = s.audioVolume == null ? 1 : s.audioVolume;
    audio.addEventListener('ended', () => {
      if (cpState !== s) return;
      cancelScheduledKeyVoices(s);
      s.playing = false; s.raf && cancelAnimationFrame(s.raf); s.raf = 0;
      updateChartPlayerUI(); drawChartPlayer();
    });
    s.audio = audio; s.audioName = name; s.audioSource = source; s.audioObjectUrl = objectUrl || null;
    const nameEl = document.getElementById('cp-audio-name');
    if (nameEl) nameEl.textContent = (source === 'majdata' ? 'MajdataNet 音源 · ' : source === 'official' ? '官方 AWB 解码 · ' : source === 'lxns' ? 'LXNS 在线音源 · ' : '本地音频 · ') + name;
    const clear = document.getElementById('cp-audio-clear'); if (clear) clear.hidden = false;
    updateChartPlayerUI();
    if (wasPlaying && cpState === s) {
      const resume = () => { if (cpState === s && s.audio === audio) startChartPlayback(); };
      if (audio.readyState >= 1) resume();
      else audio.addEventListener('loadedmetadata', resume, { once: true });
    }
  }
  function handleChartAudioFile(file) {
    if (!cpState) return;
    const old = cpState.audioObjectUrl;
    if (old) { try { URL.revokeObjectURL(old); } catch (e) { /* ignore */ } cpState.audioObjectUrl = null; }
    const url = URL.createObjectURL(file);
    attachChartAudio(url, file.name, 'local', url);
    const st = document.getElementById('cp-online-status'); if (st) st.textContent = '已载入本地音频：' + file.name;
  }
  async function cpFetchJson(url, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 15000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally { clearTimeout(timer); }
  }
  async function findMajdataNetAudio(song) {
    const escaped = String(song.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const listUrl = 'https://majdata.net/api3/api/maichart/list?search=' + encodeURIComponent(escaped);
    const list = await cpFetchJson(listUrl, 15000);
    if (!Array.isArray(list) || !list.length) return null;
    const norm = (x) => String(x || '').normalize('NFKC').toLowerCase().replace(/[\s\u3000]+/g, '');
    const wanted = norm(song.name);
    const exact = list.filter((x) => norm(x.title) === wanted);
    const candidates = (exact.length ? exact : list).slice(0, 8);
    for (const c of candidates) {
      try {
        const info = await cpFetchJson('https://majdata.net/api3/api/maichart/' + encodeURIComponent(c.id) + '/info', 12000);
        const track = info && info.resources && info.resources.track;
        if (track && track.url) return { url: track.url, title: c.title, uploader: c.uploader || '未知', id: c.id };
      } catch (e) { /* try next */ }
    }
    return null;
  }
  async function searchOnlineChartAudio() {
    if (!cpState) return;
    const btn = document.getElementById('cp-online');
    const status = document.getElementById('cp-online-status');
    const s = cpState;
    btn.disabled = true;
    if (status) status.textContent = '正在 MajdataNet 查找同名曲目…';
    pauseChartPlayback();
    try {
      const hit = await findMajdataNetAudio(s.song);
      if (!cpState || cpState !== s) return;
      if (!hit) {
        if (status) status.textContent = 'MajdataNet 上没有找到同名且带 track 音源的谱面。可以换用本地音频。';
      } else {
        attachChartAudio(hit.url, hit.uploader + ' · ' + hit.title, 'majdata');
        if (status) status.textContent = '已载入 MajdataNet 音源：' + hit.uploader;
      }
    } catch (err) {
      if (status) status.textContent = '在线查找失败：' + (err && err.message || err) + '。可改用本地音频。';
    } finally { if (btn) btn.disabled = false; }
  }

  /* ---------- extra pages: areas / courses / challenges / shop / events ---------- */
  function freshExtraView(cat) {
    if (cat === 'areas') return { query: '', page: 1, pageSize: 24 };
    if (cat === 'courses') return { query: '', mode: 'all', version: 'current', page: 1, pageSize: 12 };
    if (cat === 'challenges') return { query: '', page: 1, pageSize: 12 };
    if (cat === 'shop') return { query: '', category: 'all', scope: 'visible', page: 1, pageSize: 24 };
    if (cat === 'events') return { query: '', scope: 'described', page: 1, pageSize: 24 };
    return { query: '', page: 1, pageSize: 24 };
  }
  function extraPageHead(cat, title, count, desc) {
    return '<div class="category-head">' +
      '<div class="category-heading">' +
        '<div class="category-title-line">' +
          '<span class="category-symbol" aria-hidden="true">' + (ICONS[cat] || '') + '</span>' +
          '<h1>' + esc(title) + '</h1>' +
          '<span class="category-count">' + esc(count) + '</span>' +
        '</div>' +
        '<p class="category-desc">' + esc(desc) + '</p>' +
      '</div>' +
      '<a class="back-home" href="#/">← 返回首页</a>' +
    '</div>';
  }
  function extraSearchBox(placeholder, value, label) {
    return '<div class="search-box"><span class="search-box-icon">' + ICONS.search + '</span>' +
      '<input class="search-input" id="search-input" type="search" autocomplete="off" spellcheck="false" ' +
        'placeholder="' + esc(placeholder) + '" aria-label="' + esc(label) + '" value="' + esc(value) + '"></div>';
  }
  function extraPageSizeOptions(v, values) {
    return values.map((n) => '<option value="' + n + '"' + (n === v.pageSize ? ' selected' : '') + '>' + n + '</option>').join('');
  }
  function extraEmpty(text) {
    return '<div class="empty-state"><div class="empty-icon">' + ICONS.empty + '</div><h3>没有找到匹配的内容</h3><p>' + esc(text) + '</p></div>';
  }
  function extraMeta(total, unit, v, totalPages, active) {
    return '<span>共 <b>' + num(total) + '</b> ' + unit + (active ? ' <span class="results-filter-note">· 已筛选</span>' : '') + '</span>' +
      '<span>' + (total ? '第 <b>' + v.page + '</b> / <b>' + totalPages + '</b> 页 · 每页 <b>' + v.pageSize + '</b> ' + unit : '暂无结果') + '</span>';
  }

  /* ----- areas ----- */
  function areaCardHtml(a) {
    const counts = {};
    a.rewards.forEach((r) => { counts[r.type] = (counts[r.type] || 0) + 1; });
    const typeSummary = Object.entries(counts).sort((x, y) => y[1] - x[1]).slice(0, 4)
      .map(([k, n]) => '<span class="area-type-chip">' + esc(AREA_TYPE_LABELS[k] || k) + ' ' + n + '</span>').join('');
    return '<article class="area-card" data-area-id="' + a.id + '" tabindex="0" role="button" aria-label="查看区域 ' + esc(a.name) + '">' +
      '<div class="area-card-head"><span class="area-code">MAP ' + esc(pad6(a.id)) + '</span><span class="area-island">' + esc(a.island || '—') + '</span></div>' +
      '<h3 class="area-name">' + esc(a.name) + '</h3>' +
      '<p class="area-meta">' + esc(a.color || '—') + ' · ' + esc(a.release || '—') + ' · ' + a.rewards.length + ' 个奖励节点</p>' +
      '<div class="area-type-list">' + typeSummary + '</div>' +
      '<span class="area-more">查看区域路线 →</span>' +
    '</article>';
  }
  function renderAreas() {
    const v = state.extraViews.areas;
    viewEl.innerHTML =
      '<section class="category-page area-page" data-category="areas">' +
        extraPageHead('areas', '区域地图', num(AREAS.length) + ' 个区域',
          '按区域查看旅行路线与奖励节点：' + num(AREAS.reduce((n, a) => n + a.rewards.length, 0)) + ' 个节点，包含旅行伙伴、乐曲、称号、头像、姓名框、背景与挑战。') +
        '<div class="toolbar" role="search">' + extraSearchBox('搜索区域名 / 岛屿 / 奖励名…', v.query, '搜索区域') +
          '<div class="toolbar-actions"><label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示区域数量">' +
            extraPageSizeOptions(v, [24, 48, 96]) + '</select></label>' +
            '<button class="reset-btn" type="button" data-reset="true">重置筛选</button></div></div>' +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="areas-grid" id="areas-grid"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';
    renderAreasResults();
  }
  function renderAreasResults(scrollAfter) {
    const v = state.extraViews.areas;
    const q = v.query.trim().toLowerCase();
    const arr = q ? AREAS.filter((a) => a._search.includes(q)) : AREAS;
    const total = arr.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    v.page = Math.min(Math.max(1, v.page), totalPages);
    const pageItems = arr.slice((v.page - 1) * v.pageSize, v.page * v.pageSize);
    const grid = document.getElementById('areas-grid');
    if (!grid) return;
    grid.innerHTML = pageItems.length ? pageItems.map(areaCardHtml).join('') : extraEmpty('试试换一个区域名、岛屿名或奖励名。');
    document.getElementById('results-meta').innerHTML = extraMeta(total, '个区域', v, totalPages, !!q);
    document.getElementById('pagination').innerHTML = paginationHtml(total, v.page, totalPages);
    if (scrollAfter) window.scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
  }
  function openAreaModal(id, fromRoute) {
    const a = AREA_BY_ID.get(id);
    if (!a) return;
    state.modal = { cat: 'areas', id };
    state.modalReturnFocus = document.activeElement;
    const groups = new Map();
    a.rewards.forEach((r) => {
      if (!groups.has(r.distance)) groups.set(r.distance, []);
      groups.get(r.distance).push(r);
    });
    const nodes = Array.from(groups.entries()).sort((x, y) => x[0] - y[0]).map(([d, rs]) =>
      '<li class="area-node">' +
        '<div class="area-distance"><b>' + num(d) + '</b><span>距离</span></div>' +
        '<div class="area-node-rewards">' + rs.map((r) => {
          const label = AREA_TYPE_LABELS[r.type] || r.type;
          const inner = '<span class="area-reward-type type-' + esc(r.type.toLowerCase()) + '">' + esc(label) + '</span><span class="area-reward-name">' + esc(r.name) + '</span>';
          return r.link ? '<a class="area-reward" href="#/' + r.link + '/' + r.id + '">' + inner + '<span class="area-reward-arrow" aria-hidden="true">→</span></a>'
            : '<span class="area-reward is-plain">' + inner + '</span>';
        }).join('') + '</div>' +
      '</li>'
    ).join('');
    const facts = [
      ['所属世界', a.island], ['区域颜色', a.color], ['开放标记', a.release], ['区域加成曲', a.bonus]
    ].filter(([k, x]) => x != null && x !== '' && x !== '---').map(([k, x]) => metaItem(k, x)).join('');
    els.modalRoot.innerHTML =
      '<div class="modal-backdrop">' +
        '<div class="modal area-modal" data-category="areas" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
          '<button class="modal-close" type="button" data-modal-close="true" aria-label="关闭区域详情">×</button>' +
          '<div class="modal-category">' + iconFor('areas') + '<span>区域地图</span></div>' +
          '<h2 class="modal-name area-modal-name" id="modal-title">' + esc(a.name) + '</h2>' +
          '<p class="area-modal-sub">MAP ' + esc(pad6(a.id)) + ' · ' + a.rewards.length + ' 个奖励节点 · ' + groups.size + ' 个距离节点</p>' +
          (facts ? '<dl class="meta-grid area-facts">' + facts + '</dl>' : '') +
          '<div class="area-route-head"><h3>旅行路线与奖励</h3><span>按距离排序</span></div>' +
          '<ol class="area-route-list">' + nodes + '</ol>' +
          '<p class="area-note">奖励节点的名称、类型与距离取自游戏 Map.xml 的 TreasureExDatas / MapTreasure.xml；点击可跳转的奖励可查看对应收藏品或乐曲详情。</p>' +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    const dialog = els.modalRoot.querySelector('.modal');
    if (dialog) dialog.focus({ preventScroll: true });
    if (!fromRoute) {
      try { history.replaceState(null, '', '#/areas/' + a.id); } catch (e) { /* ignore */ }
    }
  }

  /* ----- dan courses ----- */
  function courseVersionLabel(v) { return v === 'current' ? '当前版本' : 'Ver ' + v; }
  function courseCardHtml(c) {
    const preview = c.songs.map((s) => '<li>' + esc(s.title) + '</li>').join('');
    return '<article class="course-card" data-course-id="' + c.id + '" tabindex="0" role="button" aria-label="查看课程 ' + esc(c.name) + '">' +
      '<div class="course-topline"><span class="course-mode mode-' + (c.mode === '段位认定' ? 'dan' : c.mode === '真段位认定' ? 'true' : 'random') + '">' + esc(c.mode) + '</span>' +
        '<span class="course-version">' + esc(courseVersionLabel(c.version)) + '</span></div>' +
      '<h3 class="course-name">' + esc(c.name) + '</h3>' +
      '<p class="course-meta">生命 ' + c.life + ' · 回复 ' + c.recover + ' · ' + c.songs.length + ' 首曲目</p>' +
      '<ul class="course-song-preview">' + preview + '</ul>' +
      '<span class="course-more">查看课程曲目 →</span>' +
    '</article>';
  }
  function courseModeOptions(v) {
    const modes = Array.from(new Set(COURSES.map((c) => c.mode)));
    return modes.map((m) => '<option value="' + esc(m) + '"' + (m === v.mode ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
  }
  function courseVersionOptions(v) {
    const versions = Array.from(new Set(COURSES.map((c) => c.version)));
    const rest = versions.filter((x) => x !== 'current').sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
    return '<option value="all"' + (v.version === 'all' ? ' selected' : '') + '>全部版本</option>' +
      '<option value="current"' + (v.version === 'current' ? ' selected' : '') + '>当前版本</option>' +
      rest.map((x) => '<option value="' + esc(x) + '"' + (v.version === x ? ' selected' : '') + '>' + esc('Ver ' + x) + '</option>').join('');
  }
  function renderCourses() {
    const v = state.extraViews.courses;
    viewEl.innerHTML =
      '<section class="category-page course-page" data-category="courses">' +
        extraPageHead('courses', '段位课程', num(COURSES.length) + ' 套课程',
          '段位认定 / 真段位认定 / 随机段位认定课程：查看每套课程的 4 首曲目、难度、生命值、回复值与判定扣血规则。') +
        '<div class="toolbar" role="search">' + extraSearchBox('搜索段位 / 课程 / 曲名…', v.query, '搜索段位课程') +
          '<label class="filter-field"><span>模式</span><select id="filter-mode" aria-label="按段位模式筛选">' +
            '<option value="all"' + (v.mode === 'all' ? ' selected' : '') + '>全部模式</option>' + courseModeOptions(v) + '</select></label>' +
          '<label class="filter-field"><span>版本</span><select id="filter-version" aria-label="按课程版本筛选">' + courseVersionOptions(v) + '</select></label>' +
          '<div class="toolbar-actions"><label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示课程数量">' +
            extraPageSizeOptions(v, [12, 24, 48]) + ' 套</select></label>' +
            '<button class="reset-btn" type="button" data-reset="true">重置筛选</button></div></div>' +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="course-grid" id="courses-grid"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';
    renderCoursesResults();
  }
  function renderCoursesResults(scrollAfter) {
    const v = state.extraViews.courses;
    let arr = COURSES;
    if (v.version === 'current') arr = arr.filter((c) => c.version === 'current');
    else if (v.version !== 'all') arr = arr.filter((c) => c.version === v.version);
    if (v.mode !== 'all') arr = arr.filter((c) => c.mode === v.mode);
    const q = v.query.trim().toLowerCase();
    if (q) arr = arr.filter((c) => c._search.includes(q));
    const total = arr.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    v.page = Math.min(Math.max(1, v.page), totalPages);
    const pageItems = arr.slice((v.page - 1) * v.pageSize, v.page * v.pageSize);
    const grid = document.getElementById('courses-grid');
    if (!grid) return;
    grid.innerHTML = pageItems.length ? pageItems.map(courseCardHtml).join('') : extraEmpty('试试切换版本或换一个段位/曲名。');
    document.getElementById('results-meta').innerHTML = extraMeta(total, '套课程', v, totalPages, !!q || v.mode !== 'all' || v.version !== 'current');
    document.getElementById('pagination').innerHTML = paginationHtml(total, v.page, totalPages);
    if (scrollAfter) window.scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
  }
  function openCourseModal(id, fromRoute) {
    const c = COURSE_BY_ID.get(id);
    if (!c) return;
    state.modal = { cat: 'courses', id };
    state.modalReturnFocus = document.activeElement;
    const songs = c.songs.map((s, i) => {
      const dcls = s.d || 'basic';
      const level = s.level ? '<span class="course-song-level">Lv ' + esc(s.level) + '</span>' : '';
      const constv = s.constant != null ? '<span class="course-song-const">定数 ' + Number(s.constant).toFixed(1) + '</span>' : '';
      const exists = SONG_BY_ID.has(s.musicId);
      const title = exists ? '<a class="course-song-title" href="#/music/' + s.musicId + '">' + esc(s.title) + '</a>' : '<span class="course-song-title">' + esc(s.title) + '</span>';
      return '<li class="course-song-item">' +
        '<span class="course-song-no">' + (i + 1) + '</span>' +
        '<div class="course-song-main">' + title +
          '<div class="course-song-sub"><span class="diff-pill diff-' + dcls + '">' + esc(s.difficulty || '—') + '</span>' + level + constv + '</div>' +
        '</div>' +
      '</li>';
    }).join('');
    els.modalRoot.innerHTML =
      '<div class="modal-backdrop">' +
        '<div class="modal course-modal" data-category="courses" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
          '<button class="modal-close" type="button" data-modal-close="true" aria-label="关闭课程详情">×</button>' +
          '<div class="modal-category">' + iconFor('courses') + '<span>段位课程</span></div>' +
          '<h2 class="modal-name" id="modal-title">' + esc(c.name) + '</h2>' +
          '<p class="course-modal-sub">' + esc(c.mode) + ' · ' + esc(courseVersionLabel(c.version)) + ' · 段位 ' + esc(c.rank || '—') + '</p>' +
          '<dl class="meta-grid course-facts">' +
            metaItem('课程 ID', c.id) + metaItem('生命值', c.life) + metaItem('回复值', c.recover) +
            metaItem('判定扣血', 'PERFECT ' + c.damage.perfect + ' · GREAT ' + c.damage.great + ' · GOOD ' + c.damage.good + ' · MISS ' + c.damage.miss) +
            metaItem('开放标记', c.netOpen) +
          '</dl>' +
          '<div class="chart-section-title course-songs-title"><span class="chart-section-icon">' + ICONS.music + '</span>课程曲目（' + c.songs.length + ' 首）</div>' +
          '<ol class="course-song-list">' + songs + '</ol>' +
          '<p class="chart-note">段位课程的曲目、难度、生命/回复/扣血数据来自游戏 Course.xml；点击曲名可打开对应乐曲的物量详情。</p>' +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    const dialog = els.modalRoot.querySelector('.modal');
    if (dialog) dialog.focus({ preventScroll: true });
    if (!fromRoute) {
      try { history.replaceState(null, '', '#/courses/' + c.id); } catch (e) { /* ignore */ }
    }
  }

  /* ----- challenges ----- */
  function challengeDiffClass(name) {
    const n = String(name || '').toLowerCase();
    if (n === 'basic') return 'basic';
    if (n === 'advanced') return 'advanced';
    if (n === 'expert') return 'expert';
    if (n === 'master') return 'master';
    if (n.indexOf('remaster') >= 0) return 'remaster';
    return 'basic';
  }
  function challengeCardHtml(c) {
    const song = SONG_BY_ID.get(c.musicId);
    const jacket = song && song.jacket ? spriteHtml(song.jacket, c.music + ' 曲绘', 'challenge-jacket-sprite') : '<span class="challenge-jacket-fallback">' + ICONS.music + '</span>';
    const music = song ? '<a class="challenge-music" href="#/music/' + c.musicId + '">♪ ' + esc(c.music) + ' <span>ID ' + esc(pad6(c.musicId)) + ' →</span></a>'
      : '<span class="challenge-music">♪ ' + esc(c.music) + '</span>';
    const steps = c.relax.map((r) => '<div class="challenge-step">' +
      '<span class="step-day">' + (r.day === 999 ? '长期' : '第 ' + r.day + ' 天') + '</span>' +
      '<span class="step-life">生命 <b>' + r.life + '</b></span>' +
      '<span class="diff-pill diff-' + challengeDiffClass(r.difficulty) + '">' + esc(r.difficulty || '—') + '</span></div>').join('');
    return '<article class="challenge-card">' +
      '<div class="challenge-head"><div class="challenge-jacket">' + jacket + '</div>' +
        '<div class="challenge-head-copy"><div class="challenge-id">CHALLENGE ' + esc(pad6(c.id)) + '</div>' +
          '<h3 class="challenge-title">' + esc(c.name) + '</h3>' + music + '</div></div>' +
      '<p class="challenge-event">' + esc(c.event || '—') + '</p>' +
      '<div class="challenge-steps">' + steps + '</div>' +
    '</article>';
  }
  function renderChallenges() {
    const v = state.extraViews.challenges;
    viewEl.innerHTML =
      '<section class="category-page challenge-page" data-category="challenges">' +
        extraPageHead('challenges', '挑战', num(CHALLENGES.length) + ' 个挑战',
          '游戏内的乐曲挑战：查看目标乐曲、活动标记，以及不同天数下的生命值与可挑战难度。') +
        '<div class="toolbar" role="search">' + extraSearchBox('搜索挑战 / 目标乐曲 / 活动…', v.query, '搜索挑战') +
          '<div class="toolbar-actions"><label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示挑战数量">' +
            extraPageSizeOptions(v, [12, 24, 48]) + '</select></label>' +
            '<button class="reset-btn" type="button" data-reset="true">重置筛选</button></div></div>' +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="challenge-grid" id="challenges-grid"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';
    renderChallengesResults();
  }
  function renderChallengesResults(scrollAfter) {
    const v = state.extraViews.challenges;
    const q = v.query.trim().toLowerCase();
    const arr = q ? CHALLENGES.filter((c) => c._search.includes(q)) : CHALLENGES;
    const total = arr.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    v.page = Math.min(Math.max(1, v.page), totalPages);
    const pageItems = arr.slice((v.page - 1) * v.pageSize, v.page * v.pageSize);
    const grid = document.getElementById('challenges-grid');
    if (!grid) return;
    grid.innerHTML = pageItems.length ? pageItems.map(challengeCardHtml).join('') : extraEmpty('试试换一个挑战名或乐曲名。');
    document.getElementById('results-meta').innerHTML = extraMeta(total, '个挑战', v, totalPages, !!q);
    document.getElementById('pagination').innerHTML = paginationHtml(total, v.page, totalPages);
    if (scrollAfter) window.scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
  }

  /* ----- shop ----- */
  function shopCardHtml(s) {
    return '<article class="shop-card' + (s.visible ? '' : ' is-hidden') + '">' +
      '<div class="shop-topline"><span class="shop-category">' + esc(s.category || '其他') + '</span>' +
        '<span class="shop-visibility ' + (s.visible ? 'is-on' : 'is-off') + '">' + (s.visible ? '当前显示' : '未显示') + '</span></div>' +
      '<h3 class="shop-name">' + esc(s.name) + '</h3>' +
      '<div class="shop-cost"><b>' + num(s.cost) + '</b><span>点数</span></div>' +
      '<dl class="shop-facts">' +
        '<div><dt>库存</dt><dd>' + (s.stockVisible ? num(s.stock) : '—') + '</dd></div>' +
        '<div><dt>每次兑换</dt><dd>' + num(s.exchangeNum) + '</dd></div>' +
        '<div><dt>版本</dt><dd>' + esc(s.release || '—') + '</dd></div>' +
        '<div><dt>开放标记</dt><dd>' + esc(s.netOpen || '—') + '</dd></div>' +
      '</dl>' +
      '<p class="shop-event">' + esc(s.event || '—') + '</p>' +
    '</article>';
  }
  function renderShop() {
    const v = state.extraViews.shop;
    const categories = Array.from(new Set(SHOP_ITEMS.map((s) => s.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    viewEl.innerHTML =
      '<section class="category-page shop-page" data-category="shop">' +
        extraPageHead('shop', '商店', num(SHOP_ITEMS.length) + ' 个条目',
          '游戏兑换商店道具：查看所需点数、库存、每次兑换数量与版本。默认只显示当前商店可见的 ' + num(SHOP_ITEMS.filter((s) => s.visible).length) + ' 个条目。') +
        '<div class="toolbar" role="search">' + extraSearchBox('搜索商店道具 / 分类 / 版本…', v.query, '搜索商店道具') +
          '<label class="filter-field"><span>分类</span><select id="filter-category" aria-label="按商店分类筛选">' +
            '<option value="all"' + (v.category === 'all' ? ' selected' : '') + '>全部分类</option>' +
            selectOptions(categories, v.category) + '</select></label>' +
          '<label class="filter-field"><span>显示范围</span><select id="filter-shop-scope" aria-label="按显示范围筛选">' +
            '<option value="visible"' + (v.scope === 'visible' ? ' selected' : '') + '>当前显示</option>' +
            '<option value="all"' + (v.scope === 'all' ? ' selected' : '') + '>全部条目（含隐藏）</option></select></label>' +
          '<div class="toolbar-actions"><label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示商店条目数量">' +
            extraPageSizeOptions(v, [24, 48, 96]) + '</select></label>' +
            '<button class="reset-btn" type="button" data-reset="true">重置筛选</button></div></div>' +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="shop-grid" id="shop-grid"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';
    renderShopResults();
  }
  function renderShopResults(scrollAfter) {
    const v = state.extraViews.shop;
    let arr = SHOP_ITEMS;
    if (v.scope === 'visible') arr = arr.filter((s) => s.visible);
    if (v.category !== 'all') arr = arr.filter((s) => s.category === v.category);
    const q = v.query.trim().toLowerCase();
    if (q) arr = arr.filter((s) => s._search.includes(q));
    const total = arr.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    v.page = Math.min(Math.max(1, v.page), totalPages);
    const pageItems = arr.slice((v.page - 1) * v.pageSize, v.page * v.pageSize);
    const grid = document.getElementById('shop-grid');
    if (!grid) return;
    grid.innerHTML = pageItems.length ? pageItems.map(shopCardHtml).join('') : extraEmpty('试试切换显示范围或分类。');
    document.getElementById('results-meta').innerHTML = extraMeta(total, '个条目', v, totalPages, !!q || v.category !== 'all' || v.scope !== 'visible');
    document.getElementById('pagination').innerHTML = paginationHtml(total, v.page, totalPages);
    if (scrollAfter) window.scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
  }

  /* ----- events ----- */
  function eventRowHtml(e) {
    return '<div class="event-row">' +
      '<span class="event-date">' + esc(e.date || '—') + '</span>' +
      '<span class="event-name">' + esc(e.name) + '</span>' +
      (e.alwaysOpen ? '<span class="event-badge">常时开放</span>' : '') +
      '<span class="event-id">#' + esc(String(e.id).padStart(4, '0')) + '</span>' +
    '</div>';
  }
  function renderEvents() {
    const v = state.extraViews.events;
    viewEl.innerHTML =
      '<section class="category-page events-page" data-category="events">' +
        extraPageHead('events', '活动', num(EVENTS.length) + ' 条记录',
          '客户端 Event.xml 的活动 / 开放记录。可搜索活动名；默认只显示带活动说明的 ' + num(EVENTS.filter((e) => e.hasDescription).length) + ' 条。') +
        '<div class="toolbar" role="search">' + extraSearchBox('搜索活动名称 / 日期…', v.query, '搜索活动') +
          '<label class="filter-field"><span>显示范围</span><select id="filter-event-scope" aria-label="按活动说明筛选">' +
            '<option value="described"' + (v.scope === 'described' ? ' selected' : '') + '>有活动说明</option>' +
            '<option value="all"' + (v.scope === 'all' ? ' selected' : '') + '>全部记录</option></select></label>' +
          '<div class="toolbar-actions"><label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示活动数量">' +
            extraPageSizeOptions(v, [24, 48, 96]) + '</select></label>' +
            '<button class="reset-btn" type="button" data-reset="true">重置筛选</button></div></div>' +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="event-list" id="events-list"></div>' +
        '<div class="pagination" id="pagination"></div>' +
        '<p class="chart-note event-note">说明：客户端 Event.xml 只包含活动名称、开放标记等基础字段，没有活动图片或完整起止时间，因此这里以记录列表展示。</p>' +
      '</section>';
    renderEventsResults();
  }
  function renderEventsResults(scrollAfter) {
    const v = state.extraViews.events;
    let arr = EVENTS;
    if (v.scope === 'described') arr = arr.filter((e) => e.hasDescription);
    const q = v.query.trim().toLowerCase();
    if (q) arr = arr.filter((e) => e._search.includes(q));
    const total = arr.length;
    const totalPages = Math.max(1, Math.ceil(total / v.pageSize));
    v.page = Math.min(Math.max(1, v.page), totalPages);
    const pageItems = arr.slice((v.page - 1) * v.pageSize, v.page * v.pageSize);
    const list = document.getElementById('events-list');
    if (!list) return;
    list.innerHTML = pageItems.length ? pageItems.map(eventRowHtml).join('') : extraEmpty('试试换一个活动关键词，或切换显示范围。');
    document.getElementById('results-meta').innerHTML = extraMeta(total, '条记录', v, totalPages, !!q || v.scope !== 'described');
    document.getElementById('pagination').innerHTML = paginationHtml(total, v.page, totalPages);
    if (scrollAfter) window.scrollTo({ top: Math.max(0, list.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
  }

  function renderExtraPage(cat) {
    if (cat === 'areas') renderAreas();
    else if (cat === 'courses') renderCourses();
    else if (cat === 'challenges') renderChallenges();
    else if (cat === 'shop') renderShop();
    else if (cat === 'events') renderEvents();
  }
  function renderExtraResults(cat, scrollAfter) {
    if (cat === 'areas') renderAreasResults(scrollAfter);
    else if (cat === 'courses') renderCoursesResults(scrollAfter);
    else if (cat === 'challenges') renderChallengesResults(scrollAfter);
    else if (cat === 'shop') renderShopResults(scrollAfter);
    else if (cat === 'events') renderEventsResults(scrollAfter);
  }

  /* ---------- namecard builder ---------- */
  const CARD_SLOTS = [
    { key: 'title', cat: 'title', label: '称号' },
    { key: 'icon', cat: 'icon', label: '头像' },
    { key: 'plate', cat: 'plate', label: '姓名框' },
    { key: 'frame', cat: 'frame', label: '背景' },
    { key: 'chara', cat: 'chara', label: '旅行伙伴' },
    { key: 'partner', cat: 'partner', label: '搭档' }
  ];
  const CARD_IMAGE_CACHE = new Map();
  let cardDrawSeq = 0;
  function cardOptionItems(cat) {
    return ITEMS[cat].filter((x) => cat === 'title' || x.sprite).slice().sort((a, b) => a.id - b.id);
  }
  function readCardQuery() {
    const i = (location.hash || '').indexOf('?');
    if (i < 0) return false;
    const p = new URLSearchParams(location.hash.slice(i + 1));
    let changed = false;
    if (p.has('n')) { state.card.name = p.get('n').slice(0, 16); changed = true; }
    CARD_SLOTS.forEach((slot) => {
      if (!p.has(slot.key)) return;
      const id = parseInt(p.get(slot.key), 10);
      if (ITEM_BY_KEY.has(slot.cat + ':' + id)) { state.card[slot.key] = id; changed = true; }
    });
    return changed;
  }
  function syncCardURL() {
    const p = new URLSearchParams();
    p.set('n', state.card.name || '');
    CARD_SLOTS.forEach((slot) => p.set(slot.key, String(state.card[slot.key])));
    try { history.replaceState(null, '', '#/card?' + p.toString()); } catch (e) { /* ignore */ }
  }
  function renderCard() {
    readCardQuery();
    CARD_SLOTS.forEach((slot) => {
      const allowed = cardOptionItems(slot.cat);
      if (!allowed.some((x) => x.id === state.card[slot.key])) state.card[slot.key] = allowed[0].id;
    });
    const controls = CARD_SLOTS.map((slot) => {
      const options = cardOptionItems(slot.cat).map((it) => '<option value="' + it.id + '"' + (it.id === state.card[slot.key] ? ' selected' : '') + '>' +
        esc(pad6(it.id) + ' ' + it.name) + '</option>').join('');
      return '<label class="card-slot"><span>' + esc(slot.label) + '</span><select data-card-select="' + slot.key + '" aria-label="选择' + esc(slot.label) + '">' + options + '</select></label>';
    }).join('');
    viewEl.innerHTML =
      '<section class="category-page card-page" data-category="card">' +
        extraPageHead('card', '名片工坊', '在线预览', '选好你的称号、头像、姓名框、背景、旅行伙伴与搭档，生成一张「舞萌DX」风格的收藏品名片；支持保存 PNG 和复制分享链接。') +
        '<div class="namecard-layout">' +
          '<div class="namecard-stage-panel">' +
            '<canvas id="namecard-canvas" width="1200" height="680" aria-label="名片预览"></canvas>' +
            '<div class="namecard-actions">' +
              '<button class="action-btn action-btn-primary" type="button" data-card-action="random">随机搭配</button>' +
              '<button class="action-btn" type="button" data-card-action="save">保存图片</button>' +
              '<button class="action-btn" type="button" data-card-action="share">复制分享链接</button>' +
            '</div>' +
            '<p class="namecard-hint">「保存图片」会下载 1200 × 680 的 PNG；分享链接里包含你选择的收藏品 ID 与玩家名。</p>' +
          '</div>' +
          '<div class="namecard-controls">' +
            '<label class="card-name-field"><span>玩家名</span><input id="card-name" type="text" maxlength="16" autocomplete="off" value="' + esc(state.card.name) + '" aria-label="玩家名"></label>' +
            '<div class="card-slots">' + controls + '</div>' +
            '<p class="namecard-tip">「随机搭配」会从有图片的收藏品里重新抽一套；下拉框里带 6 位 ID，可直接输入 ID 或名称定位。</p>' +
          '</div>' +
        '</div>' +
      '</section>';
    drawNameCard();
  }
  function loadCardImage(url) {
    if (!CARD_IMAGE_CACHE.has(url)) {
      CARD_IMAGE_CACHE.set(url, new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image ' + url));
        img.src = url;
      }));
    }
    return CARD_IMAGE_CACHE.get(url);
  }
  function cardRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function cardSpriteDraw(ctx, img, s, x, y, w, h, radius) {
    ctx.save();
    if (radius) { cardRoundRect(ctx, x, y, w, h, radius); ctx.clip(); }
    ctx.drawImage(img, s.x, s.y, s.w, s.h, x, y, w, h);
    ctx.restore();
  }
  function cardFrameCover(ctx, img, s, W, H) {
    const scale = Math.max(W / s.w, H / s.h);
    const sw = W / scale, sh = H / scale;
    const sx = s.x + (s.w - sw) / 2, sy = s.y + (s.h - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  }
  function drawCardTitleBadge(ctx, it, x, y, w, h) {
    const pal = {
      Normal: ['#fffefb', '#f7f0ff', '#e6d8f4', '#5d4d7c'],
      Bronze: ['#fff1e4', '#eab18b', '#e2ac88', '#61351f'],
      Silver: ['#ffffff', '#bcc9da', '#c5d1e2', '#34445d'],
      Gold: ['#fffbe6', '#f2c45a', '#ebc357', '#563a08'],
      Rainbow: ['#ffd6ee', '#e9d9ff', '#ffffff', '#51416e']
    };
    const p = pal[it.rareType] || pal.Normal;
    ctx.save();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, p[0]);
    g.addColorStop(1, p[1]);
    ctx.shadowColor = 'rgba(80,50,110,0.22)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 7;
    cardRoundRect(ctx, x, y, w, h, 26);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 3;
    ctx.strokeStyle = p[2];
    ctx.stroke();
    let fs = Math.min(48, h * 0.5);
    const name = '✦ ' + it.name + ' ✦';
    ctx.font = '800 ' + fs + 'px "Microsoft YaHei", "Noto Sans SC", sans-serif';
    while (ctx.measureText(name).width > w - 64 && fs > 18) {
      fs -= 2;
      ctx.font = '800 ' + fs + 'px "Microsoft YaHei", "Noto Sans SC", sans-serif';
    }
    ctx.fillStyle = p[3];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, x + w / 2, y + h / 2 + 2, w - 56);
    ctx.restore();
  }
  async function drawNameCard() {
    const canvas = document.getElementById('namecard-canvas');
    if (!canvas) return false;
    const seq = ++cardDrawSeq;
    const items = {};
    for (const slot of CARD_SLOTS) {
      const it = ITEM_BY_KEY.get(slot.cat + ':' + state.card[slot.key]);
      if (!it) return false;
      items[slot.key] = it;
    }
    const imgs = {};
    await Promise.all(CARD_SLOTS.filter((s) => s.cat !== 'title').map(async (s) => {
      try { imgs[s.key] = await loadCardImage(items[s.key].sprite.u); } catch (e) { /* draw what is available */ }
    }));
    if (seq !== cardDrawSeq) return false;
    const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    cardRoundRect(ctx, 0, 0, W, H, 42);
    ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#ffe4f2'); bg.addColorStop(.55, '#f6e7ff'); bg.addColorStop(1, '#e2ecff');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (imgs.frame) { ctx.save(); ctx.globalAlpha = .96; ctx.imageSmoothingQuality = 'high'; cardFrameCover(ctx, imgs.frame, items.frame.sprite, W, H); ctx.restore(); }
    const veil = ctx.createLinearGradient(0, 0, 0, H);
    veil.addColorStop(0, 'rgba(255,247,252,0.36)'); veil.addColorStop(.6, 'rgba(255,249,255,0.15)'); veil.addColorStop(1, 'rgba(248,238,255,0.32)');
    ctx.fillStyle = veil; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.save(); ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,0.82)'; cardRoundRect(ctx, 10, 10, W - 20, H - 20, 34); ctx.stroke(); ctx.restore();
    // icon
    ctx.save(); ctx.shadowColor = 'rgba(89,54,112,.28)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    cardRoundRect(ctx, 64, 245, 272, 272, 38); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill(); ctx.restore();
    if (imgs.icon) cardSpriteDraw(ctx, imgs.icon, items.icon.sprite, 76, 257, 248, 248, 28);
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,180,220,.85)'; cardRoundRect(ctx, 64, 245, 272, 272, 38); ctx.stroke(); ctx.restore();
    // partner top right
    ctx.save(); ctx.shadowColor = 'rgba(89,54,112,.24)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
    cardRoundRect(ctx, 1034, 43, 118, 118, 30); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fill(); ctx.restore();
    if (imgs.partner) cardSpriteDraw(ctx, imgs.partner, items.partner.sprite, 1041, 50, 104, 104, 23);
    // chara right
    if (imgs.chara) cardSpriteDraw(ctx, imgs.chara, items.chara.sprite, 858, 220, 260, 260, 0);
    // title badge
    drawCardTitleBadge(ctx, items.title, 246, 38, 722, 94);
    // nameplate with translucency for the player name
    if (imgs.plate) { ctx.save(); ctx.globalAlpha = .98; cardSpriteDraw(ctx, imgs.plate, items.plate.sprite, 242, 512, 720, 116, 18); ctx.restore(); }
    cardRoundRect(ctx, 300, 529, 616, 72, 22); ctx.fillStyle = 'rgba(67,46,94,.58)'; ctx.fill();
    let fs = 44;
    const nm = state.card.name || '枕梦';
    ctx.font = '800 ' + fs + 'px "Microsoft YaHei", "Noto Sans SC", sans-serif';
    while (ctx.measureText(nm).width > 560 && fs > 20) { fs -= 2; ctx.font = '800 ' + fs + 'px "Microsoft YaHei", "Noto Sans SC", sans-serif'; }
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(50,30,80,.45)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 2;
    ctx.fillText(nm, 608, 566, 566);
    ctx.shadowColor = 'transparent';
    ctx.font = '600 20px "Microsoft YaHei", sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.textAlign = 'right';
    ctx.fillText('枕梦的舞萌收藏品查询网站', 1152, 652);
    return true;
  }
  async function saveNameCardImage(btn) {
    await drawNameCard();
    const canvas = document.getElementById('namecard-canvas');
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) { toast('图片生成失败'); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '枕梦名片.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast('已保存名片图片');
    }, 'image/png');
  }
  function randomNameCard() {
    CARD_SLOTS.forEach((slot) => {
      const arr = cardOptionItems(slot.cat);
      state.card[slot.key] = arr[Math.floor(Math.random() * arr.length)].id;
    });
    syncCardURL();
    renderCard();
  }

  /* ---------- rating calculator ---------- */
  let ALL_CHARTS_CACHE = null;
  function allCharts() {
    if (!ALL_CHARTS_CACHE) {
      ALL_CHARTS_CACHE = [];
      for (const song of SONGS) {
        for (const chart of song.charts) ALL_CHARTS_CACHE.push({ song, chart });
      }
    }
    return ALL_CHARTS_CACHE;
  }
  function ratingCoef(ach) {
    if (!Number.isFinite(ach)) return 0;
    if (ach >= 100.5) return 22.4;
    if (ach >= 100) return 21.6;
    if (ach >= 99.5) return 21.1;
    if (ach >= 99) return 20.8;
    if (ach >= 98) return 20.3;
    if (ach >= 97) return 20;
    if (ach >= 94) return 16.8;
    if (ach >= 90) return 15.2;
    if (ach >= 80) return 13.6;
    if (ach >= 75) return 12.8;
    if (ach >= 70) return 12;
    if (ach >= 60) return 11.2;
    if (ach >= 50) return 10;
    return 0;
  }
  function calcSingleRating(constant, ach) {
    return Math.floor(constant * ach * ratingCoef(ach) / 100);
  }
  function ratingSong() { return SONG_BY_ID.get(state.rating.musicId) || SONGS[0]; }
  function ratingChart() {
    const s = ratingSong();
    return s.charts.find((c) => c.d === state.rating.diff) || s.charts[s.charts.length - 1];
  }
  function renderRating() {
    const s = ratingSong();
    if (!s.charts.some((c) => c.d === state.rating.diff)) state.rating.diff = (s.charts[s.charts.length - 1] || {}).d || 'master';
    const songOpts = SONGS.map((x) => '<option value="' + x.id + '"' + (x.id === state.rating.musicId ? ' selected' : '') + '>' + esc(pad6(x.id) + ' ' + x.name) + '</option>').join('');
    const diffOpts = s.charts.map((c) => '<option value="' + c.d + '"' + (c.d === state.rating.diff ? ' selected' : '') + '>' + esc(c.name + ' · ' + c.level) + '</option>').join('');
    viewEl.innerHTML =
      '<section class="category-page rating-page" data-category="rating">' +
        extraPageHead('rating', 'Rating 计算器', '单曲 + 目标规划', '按舞萌DX的定数、达成率与评级系数计算单曲 Rating；再根据目标总 Rating 粗略估算需要补足的分数。') +
        '<div class="rating-layout">' +
          '<div class="rating-panel">' +
            '<h2 class="rating-h">单曲 Rating</h2>' +
            '<label class="rating-field"><span>乐曲</span><select id="rating-song">' + songOpts + '</select></label>' +
            '<div class="rating-row">' +
              '<label class="rating-field"><span>难度</span><select id="rating-diff">' + diffOpts + '</select></label>' +
              '<label class="rating-field"><span>达成率 (%)</span><input id="rating-ach" type="number" step="0.0001" min="0" max="101" value="' + esc(state.rating.ach) + '"></label>' +
            '</div>' +
            '<div class="rating-result"><span>单曲 Rating</span><b id="rating-value">—</b></div>' +
            '<p class="rating-detail" id="rating-detail"></p>' +
          '</div>' +
          '<div class="rating-panel">' +
            '<h2 class="rating-h">目标 Rating 规划</h2>' +
            '<div class="rating-row">' +
              '<label class="rating-field"><span>当前 Rating</span><input id="rating-current" type="number" min="0" step="1" placeholder="例如 15000" value="' + esc(state.rating.current) + '"></label>' +
              '<label class="rating-field"><span>目标 Rating</span><input id="rating-target" type="number" min="0" step="1" placeholder="例如 16000" value="' + esc(state.rating.target) + '"></label>' +
            '</div>' +
            '<div class="rating-plan" id="rating-plan"></div>' +
          '</div>' +
        '</div>' +
        '<p class="chart-note">计算说明：单曲 Rating = ⌊定数 × 达成率 × 评级系数 ÷ 100⌋。评级系数随达成率变化（100.5% 以上为 22.4，100% 为 21.6，99.5% 为 21.1，99% 为 20.8，98% 为 20.3，97% 为 20.0，94% 为 16.8，90% 为 15.2，80% 为 13.6，75% 为 12.8，70% 为 12.0，60% 为 11.2，50% 为 10.0，低于 50% 为 0）。目标规划只是按最高单曲收益计算的参考，不代表玩家当前的 Best 50。</p>' +
      '</section>';
    renderRatingResults();
  }
  function renderRatingResults() {
    const c = ratingChart();
    const ach = parseFloat(state.rating.ach);
    const valEl = document.getElementById('rating-value');
    const detEl = document.getElementById('rating-detail');
    const planEl = document.getElementById('rating-plan');
    if (!valEl || !detEl || !planEl || !c) return;
    if (!Number.isFinite(ach) || ach < 0 || ach > 101) {
      valEl.textContent = '—';
      detEl.textContent = '请输入 0 到 101 之间的达成率。';
    } else {
      const coef = ratingCoef(ach);
      const r = calcSingleRating(Number(c.constant), ach);
      valEl.textContent = num(r);
      detEl.textContent = '定数 ' + Number(c.constant).toFixed(1) + ' × 达成率 ' + ach.toFixed(4) + '% × 系数 ' + coef + ' ÷ 100 = ' + r + '（向下取整）';
    }
    const cur = parseFloat(state.rating.current), target = parseFloat(state.rating.target);
    if (!Number.isFinite(cur) || !Number.isFinite(target) || cur < 0 || target < 0) {
      planEl.innerHTML = '<p class="rating-plan-empty">填入当前 Rating 与目标 Rating，即可计算差距。</p>';
      return;
    }
    if (target <= cur) {
      planEl.innerHTML = '<p class="rating-plan-ok">目标已达成：当前 ' + num(cur) + ' ≥ 目标 ' + num(target) + '。</p>';
      return;
    }
    const gap = Math.ceil(target - cur);
    const maxOne = calcSingleRating(Number(c.constant), 100.5);
    const top = allCharts().slice().sort((a, b) => b.chart.constant - a.chart.constant || b.chart.total - a.chart.total).slice(0, 5);
    planEl.innerHTML =
      '<div class="rating-plan-gap"><span>还差</span><b>' + num(gap) + '</b><span>Rating</span></div>' +
      '<p>以当前选中的「' + esc(c.name + ' ' + c.level) + '」在 100.5% 时可得 <b>' + num(maxOne) + '</b> 单曲 Rating 计算，大约需要净提升 <b>' + (maxOne > 0 ? Math.ceil(gap / maxOne) : '—') + '</b> 首同水平谱面（仅为粗略参考）。</p>' +
      '<div class="rating-top"><span>目前定数最高的谱面：</span>' +
        top.map((x) => '<a href="#/music/' + x.song.id + '">' + esc(x.song.name) + ' <i>' + esc(x.chart.name + ' ' + x.chart.level) + '</i></a>').join('') +
      '</div>';
  }

  /* ---------- dan course simulator ---------- */
  function simCourses() { return COURSES.filter((c) => c.version === 'current'); }
  function ensureSim() {
    const list = simCourses();
    if (!state.sim || !list.some((c) => c.id === state.sim.courseId)) {
      const c = list[0] || COURSES[0];
      state.sim = { courseId: c.id, inputs: c.songs.map(() => ({ great: 0, good: 0, miss: 0 })) };
    }
    return state.sim;
  }
  function simCourse() { return COURSE_BY_ID.get(ensureSim().courseId); }
  function simDamage(c, v) {
    return v.great * c.damage.great + v.good * c.damage.good + v.miss * c.damage.miss;
  }
  function renderSimulator() {
    const sim = ensureSim(); const c = simCourse();
    const opts = simCourses().map((x) => '<option value="' + x.id + '"' + (x.id === c.id ? ' selected' : '') + '>' + esc(x.mode + ' · ' + x.name) + '</option>').join('');
    const rows = c.songs.map((s, i) => {
      const v = sim.inputs[i] || { great: 0, good: 0, miss: 0 };
      const title = SONG_BY_ID.has(s.musicId) ? '<a href="#/music/' + s.musicId + '">' + esc(s.title) + '</a>' : esc(s.title);
      return '<div class="sim-song-row">' +
        '<div class="sim-song-info"><span class="course-song-no">' + (i + 1) + '</span><div><div class="sim-song-title">' + title + '</div>' +
          '<div class="course-song-sub"><span class="diff-pill diff-' + (s.d || 'basic') + '">' + esc(s.difficulty) + '</span>' + (s.level ? '<span class="course-song-level">Lv ' + esc(s.level) + '</span>' : '') + '</div></div></div>' +
        '<div class="sim-inputs">' +
          '<label><span>GREAT</span><input class="sim-input" data-sim-song="' + i + '" data-sim-field="great" type="number" min="0" step="1" value="' + v.great + '"></label>' +
          '<label><span>GOOD</span><input class="sim-input" data-sim-song="' + i + '" data-sim-field="good" type="number" min="0" step="1" value="' + v.good + '"></label>' +
          '<label><span>MISS</span><input class="sim-input" data-sim-song="' + i + '" data-sim-field="miss" type="number" min="0" step="1" value="' + v.miss + '"></label>' +
        '</div></div>';
    }).join('');
    viewEl.innerHTML =
      '<section class="category-page simulator-page" data-category="simulator">' +
        extraPageHead('simulator', '段位模拟器', c.mode + ' · ' + c.name, '选择一个当前版本的段位课程，在四首歌里填入 GREAT / GOOD / MISS 的数量。按课程的生命值、回复值和扣血规则模拟是否能通过；PERFECT 不扣血。') +
        '<div class="sim-layout">' +
          '<div class="sim-panel">' +
            '<label class="rating-field"><span>当前段位课程（Ver 1.60）</span><select id="sim-course">' + opts + '</select></label>' +
            '<div class="sim-rules">' +
              '<span>初始生命 <b>' + c.life + '</b></span><span>每首后回复 <b>' + c.recover + '</b></span>' +
              '<span>GREAT 扣 <b>' + c.damage.great + '</b></span><span>GOOD 扣 <b>' + c.damage.good + '</b></span><span>MISS 扣 <b>' + c.damage.miss + '</b></span>' +
            '</div>' +
            '<div class="sim-song-list">' + rows + '</div>' +
            '<div class="sim-actions"><button class="action-btn" type="button" data-sim-action="perfect">全部 PERFECT</button>' +
              '<button class="action-btn" type="button" data-sim-action="reset">清零</button>' +
              '<span class="sim-note">改动数字会自动重算</span></div>' +
          '</div>' +
          '<div class="sim-result" id="sim-result"></div>' +
        '</div>' +
        '<p class="chart-note">这是按 Course.xml 的 life / recover / 判定扣血字段做的简化模拟：初始生命 = life，歌曲内按判定扣血，歌曲结束后回复 recover（不超过初始生命），生命 ≤ 0 即失败。未考虑连击、特殊规则或实际音符上限，结果仅供参考。</p>' +
      '</section>';
    renderSimResult();
  }
  function renderSimResult() {
    const c = simCourse(); const sim = state.sim;
    let life = c.life, maxLife = c.life;
    const steps = [];
    let failed = false;
    c.songs.forEach((s, i) => {
      if (failed) return;
      const v = sim.inputs[i] || { great: 0, good: 0, miss: 0 };
      const damage = simDamage(c, v);
      life -= damage;
      const beforeRecover = life;
      const dead = life <= 0;
      if (dead) failed = true;
      else life = Math.min(maxLife, life + c.recover);
      steps.push({ i, damage, beforeRecover, dead, afterRecover: life });
    });
    const wrap = document.getElementById('sim-result');
    if (!wrap) return;
    wrap.innerHTML =
      '<div class="sim-status ' + (failed ? 'is-fail' : 'is-pass') + '"><span>' + (failed ? '未通过' : '通过') + '</span><b>' + (failed ? 'LIFE 归零' : 'LIFE ' + life) + '</b></div>' +
      '<p class="sim-summary">初始生命 ' + c.life + ' · 每首后回复 ' + c.recover + '（上限 ' + c.life + '）</p>' +
      '<ol class="sim-steps">' + steps.map((x) => '<li class="' + (x.dead ? 'is-dead' : '') + '">' +
        '<span class="sim-step-song">' + esc(c.songs[x.i].title) + '</span>' +
        '<span class="sim-step-change">-' + x.damage + ' → ' + (x.dead ? '失败' : '回复后 ' + x.afterRecover) + '</span>' +
      '</li>').join('') + '</ol>' +
      '<p class="chart-note">结果仅供参考，请以游戏内实际规则为准。</p>';
  }

  /* ---------- releases / version diff ---------- */
  let RELEASE_GROUPS_CACHE = null;
  function releaseGroups() {
    if (RELEASE_GROUPS_CACHE) return RELEASE_GROUPS_CACHE;
    const map = new Map();
    const ensure = (ver) => {
      if (!map.has(ver)) map.set(ver, { version: ver, counts: {}, ids: {}, items: {}, songs: [] });
      return map.get(ver);
    };
    for (const cat of NAV_KEYS) {
      for (const it of ITEMS[cat]) {
        const g = ensure(it.release || '未知版本');
        g.counts[cat] = (g.counts[cat] || 0) + 1;
        (g.ids[cat] = g.ids[cat] || new Set()).add(it.id);
        (g.items[cat] = g.items[cat] || []).push(it);
      }
    }
    for (const song of SONGS) {
      const g = ensure(song.release || '未知版本');
      g.songs.push(song);
      g.counts.music = (g.counts.music || 0) + 1;
    }
    const groups = Array.from(map.values()).filter((g) => /^Ver\d/.test(g.version || ''));
    groups.sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }));
    RELEASE_GROUPS_CACHE = groups;
    return groups;
  }
  function renderUpdates() {
    const groups = releaseGroups();
    const cur = 'Ver' + META.version + '.00';
    const curIdx = groups.findIndex((g) => g.version === cur);
    if (!state.updates) state.updates = curIdx >= 0
      ? { a: (groups[curIdx + 1] || groups[curIdx]).version, b: cur }
      : { a: (groups[1] || groups[0]).version, b: groups[0].version };
    if (!groups.some((g) => g.version === state.updates.a)) state.updates.a = groups[0].version;
    if (!groups.some((g) => g.version === state.updates.b)) state.updates.b = groups[0].version;
    const option = (sel) => groups.map((g) => '<option value="' + esc(g.version) + '"' + (g.version === sel ? ' selected' : '') + '>' + esc(g.version) + '</option>').join('');
    viewEl.innerHTML =
      '<section class="category-page updates-page" data-category="updates">' +
        extraPageHead('updates', '版本差分', groups.length + ' 个版本标签', '比较任意两个版本标签（releaseTag）之间新增与移除的收藏品和乐曲。版本标签来自游戏数据表，不代表官方发布日期。') +
        '<div class="updates-layout">' +
          '<div class="version-diff-panel"><h2 class="tool-h">版本差分对比</h2>' +
            '<div class="diff-selects"><label class="rating-field"><span>从版本 A</span><select id="diff-a">' + option(state.updates.a) + '</select></label>' +
              '<span class="diff-arrow">→</span><label class="rating-field"><span>到版本 B</span><select id="diff-b">' + option(state.updates.b) + '</select></label></div>' +
            '<div id="version-diff-result"></div>' +
          '</div>' +
        '</div>' +
      '</section>';
    renderVersionDiff();
  }
  function renderVersionDiff() {
    const wrap = document.getElementById('version-diff-result');
    if (!wrap) return;
    const groups = releaseGroups();
    const ga = groups.find((g) => g.version === state.updates.a);
    const gb = groups.find((g) => g.version === state.updates.b);
    if (!ga || !gb) return;
    if (ga.version === gb.version) {
      wrap.innerHTML = '<p class="diff-empty">请选择两个不同的版本。</p>';
      return;
    }
    const cats = [...NAV_KEYS, 'music'];
    const diffNames = (list, linkFor) => {
      if (!list.length) return '<i>无</i>';
      const inner = list.map(linkFor).join('');
      if (list.length <= 16) return inner;
      return '<details class="diff-details"><summary>共 ' + list.length + ' 项，点击展开</summary><div class="diff-names">' + inner + '</div></details>';
    };
    let any = false;
    const blocks = cats.map((cat) => {
      if (cat === 'music') {
        const oldIds = new Set(ga.songs.map((s) => s.id));
        const newIds = new Set(gb.songs.map((s) => s.id));
        const added = gb.songs.filter((s) => !oldIds.has(s.id));
        const removed = ga.songs.filter((s) => !newIds.has(s.id));
        if (!added.length && !removed.length) return '';
        any = true;
      return '<div class="diff-block"><div class="diff-title"><span>乐曲查询</span><b>+' + added.length + ' / −' + removed.length + '</b></div>' +
          '<div class="diff-lists"><div class="diff-added"><span>新增</span>' + diffNames(added, (s) => '<a href="#/music/' + s.id + '">' + esc(s.name) + '</a>') + '</div>' +
          '<div class="diff-removed"><span>移除</span>' + diffNames(removed, (s) => '<a href="#/music/' + s.id + '">' + esc(s.name) + '</a>') + '</div></div></div>';
      }
      const oldIds = ga.ids[cat] || new Set();
      const newIds = gb.ids[cat] || new Set();
      const added = (gb.items[cat] || []).filter((it) => !oldIds.has(it.id));
      const removed = (ga.items[cat] || []).filter((it) => !newIds.has(it.id));
      if (!added.length && !removed.length) return '';
      any = true;
      return '<div class="diff-block"><div class="diff-title"><span>' + esc(catLabel(cat)) + '</span><b>+' + added.length + ' / −' + removed.length + '</b></div>' +
        '<div class="diff-lists"><div class="diff-added"><span>新增</span>' + diffNames(added, (it) => '<a href="#/' + navRoute(cat) + '/' + it.id + '">' + esc(it.name) + '</a>') + '</div>' +
        '<div class="diff-removed"><span>移除</span>' + diffNames(removed, (it) => '<a href="#/' + navRoute(cat) + '/' + it.id + '">' + esc(it.name) + '</a>') + '</div></div></div>';
    }).filter(Boolean).join('');
    wrap.innerHTML = '<div class="diff-summary">' + esc(ga.version) + ' → ' + esc(gb.version) + (any ? '' : ' · 两个版本的收藏品与乐曲没有差异') + '</div>' + blocks;
  }

  /* ---------- side-by-side compare ---------- */
  function ensureCompare() {
    if (!state.compare) state.compare = { mode: 'item', cat: 'title', a: 1, b: 5101, songA: 8, songB: 10030 };
    return state.compare;
  }
  function compareItemCard(it, cat, side) {
    if (!it) return '<div class="compare-card is-empty">未选择</div>';
    let media;
    if (cat === 'title') media = '<div class="compare-media compare-media-title">' + titleBadgeHtml(it) + '</div>';
    else if (it.sprite) media = '<div class="compare-media">' + spriteHtml(it.sprite, it.name) + '</div>';
    else media = fallbackMedia(cat);
    const rows = [
      ['ID', it._id6], ['分类', it.genre], ['版本标签', it.release], ['开放标记', it.open], ['事件', it.event],
      ['稀有度', it.rareType ? (RARE_LABEL[it.rareType] || it.rareType) : ''],
      ['所属区域', it.area || '']
    ].filter(([k, v]) => v != null && v !== '');
    return '<article class="compare-card" data-side="' + side + '">' +
      '<div class="compare-side-label">' + side + '</div>' + media +
      '<h3 class="compare-name">' + esc(it.name) + '</h3>' +
      '<div class="compare-cond"><span>解锁条件</span><p>' + esc(it.condition || '—') + '</p>' +
        (it.conditionZh ? '<p class="compare-zh">中文翻译：' + esc(it.conditionZh) + '</p>' : '') + '</div>' +
      '<dl class="compare-fields">' + rows.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>' +
    '</article>';
  }
  function compareChartsTable(song) {
    const rows = song.charts.map((c) => '<tr>' +
      '<th scope="row"><span class="diff-badge diff-' + c.d + '">' + esc(c.name) + '</span></th>' +
      '<td>' + esc(c.level) + ' <span class="chart-constant">' + Number(c.constant).toFixed(1) + '</span></td>' +
      '<td class="chart-total">' + num(c.total) + '</td>' +
      '<td>' + num(c.tap) + ' / ' + num(c.hold) + ' / ' + num(c.slide) + ' / ' + num(c.touch) + ' / ' + num(c.break) + '</td>' +
    '</tr>').join('');
    return '<table class="chart-table compare-chart-table"><thead><tr><th>难度</th><th>等级 / 定数</th><th>合计</th><th>TAP / HOLD / SLIDE / TOUCH / BREAK</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function compareMusicCard(song, side) {
    if (!song) return '<div class="compare-card is-empty">未选择</div>';
    const jacket = song.jacket ? spriteHtml(song.jacket, song.name + ' 曲绘', 'compare-jacket-sprite') : '';
    return '<article class="compare-card compare-music-card" data-side="' + side + '">' +
      '<div class="compare-side-label">' + side + '</div>' +
      '<div class="compare-music-head"><div class="compare-music-jacket">' + jacket + '</div><div>' +
        '<h3 class="compare-name">' + esc(song.name) + '</h3>' +
        '<p class="compare-music-artist">' + esc(song.artist) + '</p>' +
        '<p class="compare-music-meta">ID ' + esc(song._id6) + ' · BPM ' + esc(song.bpm) + ' · ' + esc(song.genreZh) + ' · ' + esc(song.version) + '</p>' +
      '</div></div>' +
      '<div class="compare-chart-wrap">' + compareChartsTable(song) + '</div>' +
    '</article>';
  }
  function renderCompare() {
    const st = ensureCompare();
    const cats = NAV_KEYS.slice();
    if (!cats.includes(st.cat)) st.cat = 'title';
    const list = ITEMS[st.cat].slice().sort((a, b) => a.id - b.id);
    if (!list.some((x) => x.id === st.a)) st.a = list[0].id;
    if (!list.some((x) => x.id === st.b)) st.b = list[Math.min(1, list.length - 1)].id;
    if (!SONG_BY_ID.has(st.songA)) st.songA = SONGS[0].id;
    if (!SONG_BY_ID.has(st.songB)) st.songB = SONGS[Math.min(1, SONGS.length - 1)].id;
    const tabs = '<div class="compare-tabs"><button class="compare-tab' + (st.mode === 'item' ? ' active' : '') + '" type="button" data-compare-mode="item">收藏品对比</button>' +
      '<button class="compare-tab' + (st.mode === 'music' ? ' active' : '') + '" type="button" data-compare-mode="music">乐曲对比</button></div>';
    const catOptions = cats.map((cat) => '<option value="' + cat + '"' + (cat === st.cat ? ' selected' : '') + '>' + esc(catLabel(cat)) + '</option>').join('');
    const itemOptions = (sel) => list.map((it) => '<option value="' + it.id + '"' + (it.id === sel ? ' selected' : '') + '>' + esc(pad6(it.id) + ' ' + it.name) + '</option>').join('');
    const songOptions = (sel) => SONGS.map((s) => '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(pad6(s.id) + ' ' + s.name) + '</option>').join('');
    let controls, result;
    if (st.mode === 'item') {
      controls = '<div class="compare-controls">' +
        '<label class="rating-field"><span>收藏品分类</span><select id="compare-cat">' + catOptions + '</select></label>' +
        '<label class="rating-field"><span>左侧 A</span><select id="compare-a">' + itemOptions(st.a) + '</select></label>' +
        '<label class="rating-field"><span>右侧 B</span><select id="compare-b">' + itemOptions(st.b) + '</select></label></div>';
      result = '<div class="compare-grid">' + compareItemCard(ITEM_BY_KEY.get(st.cat + ':' + st.a), st.cat, 'A') + compareItemCard(ITEM_BY_KEY.get(st.cat + ':' + st.b), st.cat, 'B') + '</div>';
    } else {
      controls = '<div class="compare-controls">' +
        '<label class="rating-field"><span>左侧 A</span><select id="compare-song-a">' + songOptions(st.songA) + '</select></label>' +
        '<label class="rating-field"><span>右侧 B</span><select id="compare-song-b">' + songOptions(st.songB) + '</select></label></div>';
      result = '<div class="compare-grid">' + compareMusicCard(SONG_BY_ID.get(st.songA), 'A') + compareMusicCard(SONG_BY_ID.get(st.songB), 'B') + '</div>';
    }
    viewEl.innerHTML =
      '<section class="category-page compare-page" data-category="compare">' +
        extraPageHead('compare', '并排对比', 'A / B', '并排查看两件收藏品的图片、解锁条件与元数据，或两首乐曲的曲绘、BPM、谱面等级与物量。') +
        tabs + controls + result +
      '</section>';
  }

  /* ---------- dan / challenge calendar ---------- */
  let CALENDAR_ITEMS_CACHE = null;
  function netDate(s) {
    const m = /^Net(\d{2})(\d{2})(\d{2})$/.exec(s || '');
    if (!m) return '';
    const yy = parseInt(m[1], 10);
    if (yy === 99 || yy < 20) return '';
    return '20' + m[1] + '-' + m[2] + '-' + m[3];
  }
  function calendarItems() {
    if (CALENDAR_ITEMS_CACHE) return CALENDAR_ITEMS_CACHE;
    const out = [];
    const coursesByDay = new Map();
    COURSES.forEach((c) => {
      const d = netDate(c.netOpen);
      if (!d) return;
      const key = d + '|' + c.version;
      if (!coursesByDay.has(key)) coursesByDay.set(key, { date: d, version: c.version, n: 0 });
      coursesByDay.get(key).n++;
    });
    coursesByDay.forEach((x) => out.push({ date: x.date, type: 'course', name: '段位课程' + (x.version === 'current' ? '（当前 Ver 1.60）' : ' Ver ' + x.version) + ' · ' + x.n + ' 套', link: '#/courses' }));
    CHALLENGES.forEach((c) => { if (c.startDate) out.push({ date: c.startDate, type: 'challenge', name: c.music + ' 挑战', link: '#/challenges' }); });
    EVENTS.forEach((e) => { if (e.date && e.hasDescription) out.push({ date: e.date, type: 'event', name: e.name, link: '#/events' }); });
    out.sort((a, b) => a.date.localeCompare(b.date));
    CALENDAR_ITEMS_CACHE = out;
    return out;
  }
  function calendarMonthLabel(ym) {
    const p = ym.split('-'); return p[0] + ' 年 ' + parseInt(p[1], 10) + ' 月';
  }
  function ensureCalendar() {
    const items = calendarItems();
    if (!state.calendarMonth) {
      const now = new Date();
      const today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      let max = '';
      items.forEach((x) => { if (x.date <= today && x.date > max) max = x.date; });
      state.calendarMonth = (max || today).slice(0, 7);
    }
    if (!state.calendarDay || !state.calendarDay.startsWith(state.calendarMonth)) {
      const first = items.find((x) => x.date.startsWith(state.calendarMonth));
      state.calendarDay = first ? first.date : state.calendarMonth + '-01';
    }
  }
  function renderCalendar() {
    ensureCalendar();
    const items = calendarItems();
    const month = state.calendarMonth;
    const monthItems = items.filter((x) => x.date.startsWith(month));
    const byDay = new Map();
    monthItems.forEach((x) => { if (!byDay.has(x.date)) byDay.set(x.date, []); byDay.get(x.date).push(x); });
    const [yy, mm] = month.split('-').map(Number);
    const firstDow = (new Date(yy, mm - 1, 1).getDay() + 6) % 7; // Monday first
    const days = new Date(yy, mm, 0).getDate();
    let cells = '';
    for (let i = 0; i < firstDow; i++) cells += '<div class="cal-cell is-blank"></div>';
    for (let d = 1; d <= days; d++) {
      const date = month + '-' + String(d).padStart(2, '0');
      const list = byDay.get(date) || [];
      const c = { course: 0, challenge: 0, event: 0 };
      list.forEach((x) => { c[x.type]++; });
      const dots = ['course', 'challenge', 'event'].filter((k) => c[k]).map((k) => '<span class="cal-dot cal-' + k + '">' + (k === 'course' ? '课' : k === 'challenge' ? '挑' : '活') + ' ' + c[k] + '</span>').join('');
      cells += '<button class="cal-cell' + (date === state.calendarDay ? ' is-selected' : '') + (date === todayStr() ? ' is-today' : '') + '" type="button" data-cal-day="' + date + '">' +
        '<span class="cal-day">' + d + '</span><span class="cal-dots">' + dots + '</span></button>';
    }
    const dayItems = byDay.get(state.calendarDay) || [];
    const listHtml = dayItems.map((x) =>
      '<a class="cal-item cal-' + x.type + '" href="' + esc(x.link) + '"><span class="cal-type">' + (x.type === 'course' ? '段位课程' : x.type === 'challenge' ? '挑战' : '活动') + '</span><span>' + esc(x.name) + '</span></a>'
    ).join('');
    viewEl.innerHTML =
      '<section class="category-page calendar-page" data-category="calendar">' +
        extraPageHead('calendar', '段位 · 挑战日历', '按月查看', '按月查看段位课程开放、挑战开始日期，以及带日期前缀的活动说明。只列出有日期的记录；活动来自 Event.xml 的名称前缀。') +
        '<div class="calendar-layout">' +
          '<div class="calendar-panel">' +
            '<div class="calendar-head"><button class="cal-nav" type="button" data-cal-nav="-1" aria-label="上个月">‹</button>' +
              '<h2 class="calendar-month">' + esc(calendarMonthLabel(month)) + '</h2>' +
              '<button class="cal-nav" type="button" data-cal-nav="1" aria-label="下个月">›</button></div>' +
            '<div class="calendar-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>' +
            '<div class="calendar-grid">' + cells + '</div>' +
            '<div class="calendar-legend"><span><i class="cal-dot cal-course">课</i> 段位课程</span><span><i class="cal-dot cal-challenge">挑</i> 挑战</span><span><i class="cal-dot cal-event">活</i> 活动</span></div>' +
          '</div>' +
          '<div class="calendar-day-panel"><div class="calendar-day-head"><span>' + esc(state.calendarDay) + '</span><b>' + dayItems.length + ' 条记录</b></div>' +
            (listHtml || '<p class="cal-empty">这一天没有记录</p>') +
            '<p class="chart-note">日历只做日期索引；点击各条记录可跳转到段位课程、挑战或活动页面。早期或占位日期会被跳过。</p>' +
          '</div>' +
        '</div>' +
      '</section>';
  }
  function todayStr() {
    const n = new Date();
    return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  }

  /* ---------- print / export ---------- */
  function csvCell(v) {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvText(rows) { return '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'; }
  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('已导出 ' + filename);
  }
  function exportData(kind) {
    if (kind === 'collections-csv') {
      const rows = [['分类', 'ID', '名称', '日文/原文解锁条件', '中文翻译', '分类(genre)', '版本标签', '稀有度', '开放标记', '事件']];
      for (const cat of NAV_KEYS) for (const it of ITEMS[cat]) rows.push([catLabel(cat), it._id6, it.name, it.condition || '', it.conditionZh || '', it.genre || '', it.release || '', it.rareType || '', it.open || '', it.event || '']);
      downloadText('zhenmeng-collections.csv', csvText(rows), 'text/csv;charset=utf-8');
    } else if (kind === 'music-csv') {
      const rows = [['乐曲ID', '曲名', '曲师', '分类', '版本', 'BPM', '难度', '等级', '定数', '谱师', 'TAP', 'HOLD', 'SLIDE', 'TOUCH', 'BREAK', '合计']];
      for (const s of SONGS) for (const c of s.charts) rows.push([s._id6, s.name, s.artist, s.genreZh, s.version, s.bpm, c.name, c.level, c.constant, c.designer || '', c.tap, c.hold, c.slide, c.touch, c.break, c.total]);
      downloadText('zhenmeng-music-charts.csv', csvText(rows), 'text/csv;charset=utf-8');
    } else if (kind === 'areas-csv') {
      const rows = [['区域ID', '区域名', '岛屿', '距离', '类型', '奖励名称', '奖励ID']];
      for (const a of AREAS) for (const r of a.rewards) rows.push([a.id, a.name, a.island || '', r.distance, AREA_TYPE_LABELS[r.type] || r.type, r.name, r.id == null ? '' : r.id]);
      downloadText('zhenmeng-area-rewards.csv', csvText(rows), 'text/csv;charset=utf-8');
    } else if (kind === 'courses-csv') {
      const rows = [['课程ID', '课程', '模式', '版本', '段位', '序号', '曲名', '难度', '等级', '定数']];
      for (const c of COURSES) c.songs.forEach((s, i) => rows.push([c.id, c.name, c.mode, c.version, c.rank, i + 1, s.title, s.difficulty, s.level || '', s.constant == null ? '' : s.constant]));
      downloadText('zhenmeng-courses.csv', csvText(rows), 'text/csv;charset=utf-8');
    } else if (kind === 'all-json') {
      downloadText('zhenmeng-data.json', JSON.stringify({ exportedAt: new Date().toISOString(), collections: DATA, music: MUSIC, extras: EXTRA }), 'application/json;charset=utf-8');
    } else if (kind === 'summary-md') {
      const lines = ['# 枕梦的舞萌收藏品查询网站 · 数据摘要', '', '- 站名：' + META.siteTitle, '- 收藏品：' + DATA.meta.counts.title + ' 称号 / ' + DATA.meta.counts.icon + ' 头像 / ' + DATA.meta.counts.plate + ' 姓名框 / ' + DATA.meta.counts.frame + ' 背景 / ' + DATA.meta.counts.chara + ' 旅行伙伴 / ' + DATA.meta.counts.partner + ' 搭档', '- 乐曲：' + SONGS.length + ' 首 / ' + MUSIC.meta.chartCount + ' 个谱面', '- 区域：' + AREAS.length + ' 个 / ' + AREAS.reduce((n, a) => n + a.rewards.length, 0) + ' 个奖励节点', '- 段位课程：' + COURSES.length + ' 套', '- 挑战：' + CHALLENGES.length + ' 个', '- 商店条目：' + SHOP_ITEMS.length + ' 个', '- 活动记录：' + EVENTS.length + ' 条', '', '数据来自舞萌DX 1.60 客户端主数据与资源包；中文译文为非官方对照。'];
      downloadText('zhenmeng-summary.md', lines.join('\n') + '\n', 'text/markdown;charset=utf-8');
    }
  }
  function renderPrintCenter() {
    const groups = [
      ['collections-csv', '收藏品 CSV', '7,056 件收藏品：分类、ID、名称、原文条件、中文翻译、分类、版本、稀有度等。'],
      ['music-csv', '乐曲谱面 CSV', '5,692 个谱面：乐曲、难度、等级、定数、谱师及 TAP / HOLD / SLIDE / TOUCH / BREAK / 合计。'],
      ['areas-csv', '区域奖励 CSV', '179 个区域、2,048 个节点：距离、奖励类型、名称、奖励 ID。'],
      ['courses-csv', '段位课程 CSV', '176 套课程的每一首曲目、难度、等级与定数。'],
      ['all-json', '全站 JSON', '收藏品、乐曲、区域、课程、挑战、商店与活动的完整数据（约数 MB）。'],
      ['summary-md', '数据摘要 Markdown', '一份可以直接放进 README 或笔记的数据统计摘要。']
    ];
    viewEl.innerHTML =
      '<section class="category-page print-page" data-category="print">' +
        extraPageHead('print', '打印 / 导出', '打印 + 数据导出', '可以打印任意收藏品、乐曲、区域或段位课程的详情，也可以把整个网站的数据导出为 CSV / JSON / Markdown。') +
        '<div class="print-layout">' +
          '<div class="print-panel"><h2 class="tool-h">打印</h2>' +
            '<p>打开任意收藏品、乐曲、区域或段位课程的详情，点右上角的「打印」即可得到一张干净的详情打印页。也可以直接按 <kbd>Ctrl</kbd> + <kbd>P</kbd> 打印当前列表页。</p>' +
            '<button class="action-btn action-btn-primary" type="button" data-print-page="true">打印当前页面</button>' +
            '<p class="chart-note">打印样式会自动隐藏导航、按钮和分页，保留卡片内容。</p>' +
          '</div>' +
          '<div class="print-panel"><h2 class="tool-h">导出数据</h2><div class="export-grid">' +
            groups.map(([kind, title, desc]) => '<button class="export-card" type="button" data-export="' + kind + '"><b>' + esc(title) + '</b><span>' + esc(desc) + '</span></button>').join('') +
          '</div><p class="chart-note">CSV 带 UTF-8 BOM，可直接用 Excel 打开；JSON 包含站点的全部结构化数据。</p></div>' +
        '</div>' +
      '</section>';
  }
  function printCurrentModal() {
    const modal = els.modalRoot.querySelector('.modal');
    if (!modal) return;
    const clone = modal.cloneNode(true);
    clone.querySelectorAll('button, select, .modal-actions, .chart-scroll-hint, .sim-actions, .compare-controls').forEach((el) => el.remove());
    const w = window.open('', '_blank');
    if (!w) { toast('浏览器阻止了打印窗口，请允许弹窗后重试'); return; }
    w.document.open();
    w.document.write('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><base href="' + document.baseURI + '"><title>打印</title>' +
      '<link rel="stylesheet" href="styles.css?v=20261222-21"><style>body{background:#fff!important;padding:24px!important;display:block!important}.modal{position:static!important;width:100%!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;padding:0!important;border:0!important;background:#fff!important;display:block!important}.modal-close,.modal-print-btn,.modal-actions,.chart-scroll-hint,.chart-note{display:none!important}.print-title{font:12px sans-serif;color:#888;margin-bottom:12px}.modal *{max-width:100%}.modal .chart-table-wrap{overflow:visible!important}@media print{@page{margin:12mm}}</style></head><body><div class="print-title">枕梦的舞萌收藏品查询网站 · 详情打印</div>' +
      clone.outerHTML + '</body></html>');
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* ignore */ } }, 450);
  }
  function addModalPrintButton() {
    const modal = els.modalRoot.querySelector('.modal');
    if (!modal || modal.querySelector('.modal-print-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'modal-print-btn'; btn.dataset.modalPrint = 'true'; btn.textContent = '打印';
    modal.appendChild(btn);
  }

  /* ---------- gallery ---------- */
  let galleryTimer = 0;
  function galleryCats() {
    return ['icon', 'plate', 'frame', 'title', 'chara', 'partner', 'music'];
  }
  function galleryCatLabel(cat) { return cat === 'music' ? '乐曲曲绘' : catLabel(cat); }
  function ensureGallery() {
    if (!state.gallery) state.gallery = { cat: 'icon', page: 1, pageSize: 24, slide: 0, auto: false };
    if (!galleryCats().includes(state.gallery.cat)) state.gallery.cat = 'icon';
    return state.gallery;
  }
  function galleryList(cat) {
    if (cat === 'music') return SONGS.map((s) => ({ id: s.id, name: s.name, route: 'music', img: s.jacket }));
    return ITEMS[cat].map((it) => ({ id: it.id, name: it.name, route: navRoute(cat), it, img: it.sprite, cat }));
  }
  function galleryMedia(entry, cat, large) {
    if (cat === 'title') {
      const it = ITEM_BY_KEY.get('title:' + entry.id);
      return it ? titleBadgeHtml(it, large) : '';
    }
    return spriteHtml(entry.img, entry.name, large ? 'gallery-big-sprite' : 'gallery-tile-sprite');
  }
  function stopGalleryTimer() {
    if (galleryTimer) { clearInterval(galleryTimer); galleryTimer = 0; }
  }
  function startGalleryTimer() {
    stopGalleryTimer();
    if (state.route !== 'gallery' || !ensureGallery().auto) return;
    galleryTimer = setInterval(() => {
      if (state.route !== 'gallery') { stopGalleryTimer(); return; }
      const g = ensureGallery(); const list = galleryList(g.cat);
      if (!list.length) return;
      g.slide = (g.slide + 1) % list.length;
      renderGalleryStage();
    }, 3000);
  }
  function renderGalleryStage() {
    const wrap = document.getElementById('gallery-stage');
    if (!wrap) return;
    const g = ensureGallery(); const list = galleryList(g.cat);
    if (!list.length) { wrap.innerHTML = ''; return; }
    g.slide = ((g.slide % list.length) + list.length) % list.length;
    const entry = list[g.slide];
    wrap.innerHTML =
      '<div class="gallery-stage-media">' + galleryMedia(entry, g.cat, true) + '</div>' +
      '<div class="gallery-stage-body"><span class="gallery-counter">' + (g.slide + 1) + ' / ' + num(list.length) + '</span>' +
        '<h2>' + esc(entry.name) + '</h2>' +
        '<a class="action-btn action-btn-primary" href="#/' + entry.route + '/' + entry.id + '">查看详情 →</a>' +
        '<div class="gallery-stage-controls"><button class="cal-nav" type="button" data-gallery-nav="-1" aria-label="上一张">‹</button>' +
          '<button class="gallery-auto-btn" type="button" data-gallery-auto="true">' + (g.auto ? '暂停轮播' : '开始轮播') + '</button>' +
          '<button class="cal-nav" type="button" data-gallery-nav="1" aria-label="下一张">›</button></div>' +
      '</div>';
  }
  function renderGallery() {
    const g = ensureGallery();
    const cats = galleryCats();
    viewEl.innerHTML =
      '<section class="category-page gallery-page" data-category="gallery">' +
        extraPageHead('gallery', '图鉴画廊', '大图 · 轮播', '按类别浏览头像、姓名框、背景、称号、旅行伙伴、搭档与乐曲曲绘。上方大字预览支持上一张 / 下一张和 3 秒自动轮播，下方缩略图可翻页。') +
        '<div class="toolbar gallery-toolbar">' +
          '<label class="filter-field"><span>类别</span><select id="gallery-cat">' +
            cats.map((cat) => '<option value="' + cat + '"' + (cat === g.cat ? ' selected' : '') + '>' + esc(galleryCatLabel(cat)) + '</option>').join('') +
          '</select></label>' +
          '<div class="toolbar-actions"><label class="page-size-field"><span>每页</span><select class="page-size-select" id="page-size" aria-label="每页显示图片数量">' +
            extraPageSizeOptions(g, [24, 48, 96]) + '</select></label></div>' +
        '</div>' +
        '<div class="gallery-stage" id="gallery-stage" aria-live="polite"></div>' +
        '<div class="results-meta" id="results-meta"></div>' +
        '<div class="gallery-grid" id="gallery-grid"></div>' +
        '<div class="pagination" id="pagination"></div>' +
      '</section>';
    renderGalleryResults();
    renderGalleryStage();
    startGalleryTimer();
  }
  function renderGalleryResults(scrollAfter) {
    const g = ensureGallery(); const list = galleryList(g.cat);
    const total = list.length; const totalPages = Math.max(1, Math.ceil(total / g.pageSize));
    g.page = Math.min(Math.max(1, g.page), totalPages);
    const pageItems = list.slice((g.page - 1) * g.pageSize, g.page * g.pageSize);
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;
    grid.innerHTML = pageItems.map((entry) => '<a class="gallery-tile" href="#/' + entry.route + '/' + entry.id + '">' +
      '<div class="gallery-tile-media">' + galleryMedia(entry, g.cat, false) + '</div>' +
      '<span class="gallery-tile-name">' + esc(entry.name) + '</span><span class="gallery-tile-id">' + esc(pad6(entry.id)) + '</span></a>').join('');
    document.getElementById('results-meta').innerHTML = '<span>' + esc(galleryCatLabel(g.cat)) + ' · 共 <b>' + num(total) + '</b> 张</span><span>' +
      '第 <b>' + g.page + '</b> / <b>' + totalPages + '</b> 页 · 每页 <b>' + g.pageSize + '</b> 张</span>';
    document.getElementById('pagination').innerHTML = paginationHtml(total, g.page, totalPages);
    if (scrollAfter) window.scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
  }

  /* ---------- tools hub / router ---------- */
  function renderToolsHub() {
    const tools = [
      ['card', '名片工坊', '挑选称号、头像、姓名框、背景、旅行伙伴和搭档，生成并保存舞萌风格名片。'],
      ['updates', '版本差分', '比较任意两个版本标签之间新增与移除的收藏品和乐曲。'],
      ['simulator', '段位模拟器', '选择当前段位课程，输入每首歌的 GREAT / GOOD / MISS 数量，按课程规则模拟是否通过。'],
      ['compare', '并排对比', '任选两件收藏品或两首乐曲，并排比较图片、条件、等级、定数与物量。'],
      ['rating', 'Rating 计算器', '按定数与达成率计算单曲 Rating，并用目标差额做粗略的目标规划。'],
      ['calendar', '段位 · 挑战日历', '用月历查看段位课程、挑战和活动标记的日期分布。'],
      ['print', '打印 / 导出', '打印任意详情页，或导出收藏品、谱面、区域奖励等 CSV / JSON 数据。'],
      ['gallery', '图鉴画廊', '按类别浏览全部图片，带大图预览与自动轮播。']
    ];
    viewEl.innerHTML =
      '<section class="category-page tools-page" data-category="tools">' +
        extraPageHead('tools', '工具', tools.length + ' 个工具', '名片的制作、版本排查、段位模拟、Rating 规划、打印导出和图片画廊都在这里。乐曲详情里还内置了谱面密度图、节奏预览、相似乐曲与高清曲绘。') +
        '<div class="tools-grid">' + tools.map(([key, label, desc]) =>
          '<a class="tool-card" href="#/' + key + '">' +
            '<span class="tool-card-icon">' + (ICONS[key] || '') + '</span>' +
            '<div class="tool-card-copy"><h2>' + esc(label) + '</h2><p>' + esc(desc) + '</p></div>' +
            '<span class="tool-card-arrow" aria-hidden="true">→</span>' +
          '</a>'
        ).join('') + '</div>' +
      '</section>';
  }
  function renderToolPage(cat) {
    if (cat === 'card') renderCard();
    else if (cat === 'updates') renderUpdates();
    else if (cat === 'simulator') renderSimulator();
    else if (cat === 'compare') renderCompare();
    else if (cat === 'rating') renderRating();
    else if (cat === 'calendar') renderCalendar();
    else if (cat === 'print') renderPrintCenter();
    else if (cat === 'gallery') renderGallery();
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
    if (smartTokens(v.query).length) arr = arr.filter((x) => smartTextMatch(x, v.query));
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
    let closenessHtml = '';
    if (cat === 'partner') {
      const rewards = PARTNER_REWARDS.get(it.id) || [];
      closenessHtml = '<div class="closeness-section">' +
        '<div class="chart-section-title"><span class="chart-section-icon">' + ICONS.partner + '</span>亲密度奖励</div>' +
        (rewards.length
          ? '<div class="closeness-list">' + rewards.map((r) => {
              const label = PARTNER_REWARD_LABELS[r.type] || r.type;
              const inner = '<span class="closeness-value">亲密度 <b>' + r.closeness + '</b></span>' +
                '<span class="closeness-reward"><i class="closeness-type">' + esc(label) + '</i>' + esc(r.name) + '</span>';
              return r.link ? '<a class="closeness-item" href="#/' + r.link + '/' + r.id + '">' + inner + '<span class="closeness-arrow" aria-hidden="true">→</span></a>'
                : '<span class="closeness-item is-plain">' + inner + '</span>';
            }).join('') + '</div>'
          : '<p class="closeness-empty">该搭档在 1.60 主数据中未配置亲密度奖励。</p>') +
        '</div>';
    }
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
              closenessHtml +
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
    closeLxnsPreview();
    closeChartPlayer();
    stopDensityPlayback();
    const lightbox = document.getElementById('lightbox'); if (lightbox) lightbox.remove();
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
    stopGalleryTimer();
    const parsed = parseHash();
    const cat = parsed.cat;
    state.route = cat;
    updateNav(cat === 'home' ? null : (TOOL_ROUTES.includes(cat) || cat === 'tools' ? 'tools' : cat));
    document.title = cat === 'home' ? META.siteTitle : catLabel(cat) + ' · ' + META.siteTitle;
    if (cat === 'home') renderHome();
    else if (cat === 'music') renderMusic();
    else if (EXTRA_ROUTES.includes(cat)) renderExtraPage(cat);
    else if (cat === 'tools') renderToolsHub();
    else if (TOOL_ROUTES.includes(cat)) renderToolPage(cat);
    else renderCategory(cat);
    window.scrollTo(0, 0);
    viewEl.focus({ preventScroll: true });
    if (cat === 'music') {
      if (parsed.id != null) openMusicModal(parsed.id, true);
    } else if (cat === 'areas' || cat === 'courses') {
      if (parsed.id != null) {
        if (cat === 'areas') openAreaModal(parsed.id, true);
        else openCourseModal(parsed.id, true);
      }
    } else if (cat !== 'home' && parsed.id != null) {
      openModal(cat, parsed.id, true);
    }
  }

  /* ---------- events ---------- */
  viewEl.addEventListener('input', (e) => {
    if (state.route === 'card' && e.target && e.target.id === 'card-name') {
      state.card.name = e.target.value.slice(0, 16);
      syncCardURL();
      drawNameCard();
      return;
    }
    if (state.route === 'rating' && e.target) {
      if (e.target.id === 'rating-ach') state.rating.ach = e.target.value;
      else if (e.target.id === 'rating-current') state.rating.current = e.target.value;
      else if (e.target.id === 'rating-target') state.rating.target = e.target.value;
      else return;
      renderRatingResults();
      return;
    }
    if (state.route === 'simulator' && e.target && e.target.classList && e.target.classList.contains('sim-input')) {
      const i = parseInt(e.target.dataset.simSong, 10);
      const field = e.target.dataset.simField;
      const sim = ensureSim();
      if (sim.inputs[i] && field) {
        sim.inputs[i][field] = Math.max(0, parseInt(e.target.value, 10) || 0);
        renderSimResult();
      }
      return;
    }
    if (e.target && e.target.id === 'search-input') {
      const cat = state.route;
      if (cat === 'music') {
        state.musicView.query = e.target.value;
        state.musicView.page = 1;
        renderMusicResults();
        return;
      }
      if (EXTRA_ROUTES.includes(cat)) {
        const extraView = state.extraViews[cat];
        extraView.query = e.target.value;
        extraView.page = 1;
        renderExtraResults(cat);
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
    if (state.route === 'card') {
      if (t.dataset && t.dataset.cardSelect) {
        const slot = t.dataset.cardSelect;
        state.card[slot] = parseInt(t.value, 10);
        syncCardURL();
        drawNameCard();
      }
      return;
    }
    if (state.route === 'rating') {
      if (t.id === 'rating-song') {
        const id = parseInt(t.value, 10);
        if (SONG_BY_ID.has(id)) {
          state.rating.musicId = id;
          const s = ratingSong();
          state.rating.diff = s.charts[s.charts.length - 1].d;
          renderRating();
        }
      } else if (t.id === 'rating-diff') {
        state.rating.diff = t.value;
        renderRatingResults();
      }
      return;
    }
    if (state.route === 'simulator') {
      if (t.id === 'sim-course') {
        const id = parseInt(t.value, 10);
        const c = COURSE_BY_ID.get(id);
        if (c) {
          state.sim = { courseId: id, inputs: c.songs.map(() => ({ great: 0, good: 0, miss: 0 })) };
          renderSimulator();
        }
      }
      return;
    }
    if (state.route === 'updates') {
      if (t.id === 'diff-a') state.updates.a = t.value;
      else if (t.id === 'diff-b') state.updates.b = t.value;
      else return;
      renderVersionDiff();
      return;
    }
    if (state.route === 'compare') {
      const st = ensureCompare();
      if (t.id === 'compare-cat') st.cat = t.value;
      else if (t.id === 'compare-a') st.a = parseInt(t.value, 10);
      else if (t.id === 'compare-b') st.b = parseInt(t.value, 10);
      else if (t.id === 'compare-song-a') st.songA = parseInt(t.value, 10);
      else if (t.id === 'compare-song-b') st.songB = parseInt(t.value, 10);
      else return;
      renderCompare();
      return;
    }
    if (state.route === 'gallery') {
      const g = ensureGallery();
      if (t.id === 'gallery-cat') { g.cat = t.value; g.slide = 0; g.page = 1; renderGallery(); }
      else if (t.id === 'page-size') { g.pageSize = parseInt(t.value, 10) || g.pageSize; g.page = 1; renderGalleryResults(); }
      return;
    }
    if (state.route === 'music') {
      const v = state.musicView;
      if (t.id === 'filter-genre') { v.genre = t.value; v.page = 1; renderMusicResults(); }
      else if (t.id === 'filter-release') { v.release = t.value; v.page = 1; renderMusicResults(); }
      else if (t.id === 'page-size') { v.pageSize = parseInt(t.value, 10) || 24; v.page = 1; renderMusicResults(); }
      return;
    }
    if (EXTRA_ROUTES.includes(state.route)) {
      const cat = state.route;
      const v = state.extraViews[cat];
      if (t.id === 'page-size') { v.pageSize = parseInt(t.value, 10) || v.pageSize; v.page = 1; }
      else if (cat === 'courses' && t.id === 'filter-mode') { v.mode = t.value; v.page = 1; }
      else if (cat === 'courses' && t.id === 'filter-version') { v.version = t.value; v.page = 1; }
      else if (cat === 'shop' && t.id === 'filter-category') { v.category = t.value; v.page = 1; }
      else if (cat === 'shop' && t.id === 'filter-shop-scope') { v.scope = t.value; v.page = 1; }
      else if (cat === 'events' && t.id === 'filter-event-scope') { v.scope = t.value; v.page = 1; }
      else return;
      renderExtraResults(cat);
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
    if (state.route === 'card') {
      const action = t.closest('[data-card-action]');
      if (action) {
        if (action.dataset.cardAction === 'random') randomNameCard();
        else if (action.dataset.cardAction === 'save') saveNameCardImage(action);
        else if (action.dataset.cardAction === 'share') { syncCardURL(); copyText(location.href, '已复制名片分享链接'); }
        return;
      }
    }
    if (state.route === 'simulator') {
      const simBtn = t.closest('[data-sim-action]');
      if (simBtn) {
        const c = simCourse();
        state.sim.inputs = c.songs.map(() => ({ great: 0, good: 0, miss: 0 }));
        renderSimulator();
        return;
      }
    }
    if (state.route === 'updates') {
      const vbtn = t.closest('[data-version-cat]');
      if (vbtn) {
        const cat = vbtn.dataset.versionCat, ver = vbtn.dataset.version;
        if (cat === 'music') {
          state.musicView = Object.assign(freshMusicView(), { release: ver });
          location.hash = '#/music';
        } else {
          state.views[cat] = Object.assign(freshView(), { release: ver });
          location.hash = '#/' + navRoute(cat);
        }
        return;
      }
    }
    if (state.route === 'compare') {
      const bt = t.closest('[data-compare-mode]');
      if (bt) {
        ensureCompare().mode = bt.dataset.compareMode;
        renderCompare();
        return;
      }
    }
    if (state.route === 'calendar') {
      const nav = t.closest('[data-cal-nav]');
      if (nav) {
        const p = (state.calendarMonth || '2026-01').split('-').map(Number);
        const d = new Date(p[0], p[1] - 1 + parseInt(nav.dataset.calNav, 10), 1);
        state.calendarMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        state.calendarDay = null;
        renderCalendar();
        return;
      }
      const cell = t.closest('[data-cal-day]');
      if (cell) {
        state.calendarDay = cell.dataset.calDay;
        renderCalendar();
        return;
      }
    }
    if (state.route === 'gallery') {
      const nav = t.closest('[data-gallery-nav]');
      if (nav) {
        const g = ensureGallery(); const list = galleryList(g.cat);
        g.slide = ((g.slide + parseInt(nav.dataset.galleryNav, 10)) % list.length + list.length) % list.length;
        renderGalleryStage();
        return;
      }
      const auto = t.closest('[data-gallery-auto]');
      if (auto) { ensureGallery().auto = !ensureGallery().auto; renderGalleryStage(); startGalleryTimer(); return; }
    }
    if (t.closest('[data-reset]')) {
      const cat = state.route;
      if (cat === 'music') {
        state.musicView = freshMusicView();
        renderMusic();
        return;
      }
      if (EXTRA_ROUTES.includes(cat)) {
        state.extraViews[cat] = freshExtraView(cat);
        renderExtraPage(cat);
        return;
      }
      state.views[cat] = freshView();
      renderCategory(cat);
      return;
    }
    if (t.closest('[data-export]')) {
      exportData(t.closest('[data-export]').dataset.export);
      return;
    }
    if (t.closest('[data-print-page]')) {
      window.print();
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
      if (EXTRA_ROUTES.includes(cat)) {
        state.extraViews[cat].page = page;
        renderExtraResults(cat, true);
        return;
      }
      if (cat === 'gallery') {
        state.gallery.page = page;
        renderGalleryResults(true);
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
    const areaCard = t.closest('.area-card');
    if (areaCard) {
      openAreaModal(parseInt(areaCard.dataset.areaId, 10));
      return;
    }
    const courseCard = t.closest('.course-card');
    if (courseCard) {
      openCourseModal(parseInt(courseCard.dataset.courseId, 10));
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
    if (t.classList.contains('area-card')) {
      e.preventDefault();
      openAreaModal(parseInt(t.dataset.areaId, 10));
      return;
    }
    if (t.classList.contains('course-card')) {
      e.preventDefault();
      openCourseModal(parseInt(t.dataset.courseId, 10));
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
    if (t.closest && t.closest('[data-density-play]')) { toggleDensityPlayback(); return; }
    if (t.closest && t.closest('[data-open-chart-player]')) { if (state.modal && state.modal.cat === 'music') openChartPlayer(state.modal.id, densityState.chart); return; }
    if (t.closest && t.closest('[data-open-lxns-preview]')) { if (state.modal && state.modal.cat === 'music') openLxnsPreview(state.modal.id, densityState.chart); return; }
    if (t.closest && t.closest('[data-jacket-fullscreen]')) { if (state.modal && state.modal.cat === 'music') openJacketLightbox(state.modal.id); return; }
    if (t.closest && t.closest('[data-jacket-download]')) { if (state.modal && state.modal.cat === 'music') downloadJacketImage(state.modal.id); return; }
    if (t.closest && t.closest('[data-modal-print]')) { printCurrentModal(); return; }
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
    if (e.key !== 'Escape') return;
    if (document.getElementById('lxns-preview')) { closeLxnsPreview(); return; }
    const chartPlayerEl = document.getElementById('chart-player');
    if (chartPlayerEl && !chartPlayerEl.hidden) { closeChartPlayer(); return; }
    const lightbox = document.getElementById('lightbox');
    if (lightbox) { lightbox.remove(); return; }
    if (state.modal) closeModal(false);
  });
  els.modalRoot.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'density-chart' && state.modal && state.modal.cat === 'music') {
      stopDensityPlayback();
      densityState.chart = e.target.value;
      densityState.pos = 0;
      renderDensity();
    } else if (e.target && e.target.id === 'rhythm-speed') {
      densityState.speed = parseFloat(e.target.value) || 1;
      densityState.lastTs = performance.now();
    }
  });
  els.modalRoot.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'rhythm-seek' && state.modal && state.modal.cat === 'music') {
      densityState.pos = parseFloat(e.target.value) || 0;
      densityState.lastTs = performance.now();
      const barEls = Array.from(document.querySelectorAll('#density-bars .density-bar'));
      const bi = Math.floor(densityState.pos) % Math.max(1, barEls.length);
      barEls.forEach((el, i) => el.classList.toggle('is-active', i === bi));
      drawRhythmCanvas();
    }
  });
  window.addEventListener('hashchange', renderRoute);
  new MutationObserver(addModalPrintButton).observe(els.modalRoot, { childList: true });

  /* ---------- boot ---------- */
  document.getElementById('brand-title').textContent = META.siteTitle;
  document.getElementById('footer-brand').textContent = META.siteTitle;
  document.getElementById('version-pill').textContent = 'Ver ' + META.version;
  const totalCount = NAV_KEYS.reduce((s, k) => s + ITEMS[k].length, 0);
  document.getElementById('total-pill').textContent = num(totalCount) + ' 件';
  document.getElementById('footer-meta').textContent = '数据版本 ' + META.version + ' · 收藏品 ' + num(totalCount) + ' 件 · 乐曲 ' + num(SONGS.length) + ' 首 · 生成于 ' + META.generatedAt + ' · ' + META.source;
  renderNav();
  renderRoute();

  /* ---------- PWA: offline save button ---------- */
  (() => {
    const btn = document.getElementById('offline-save-btn');
    const status = document.getElementById('offline-status');
    if (!btn || !status) return;
    if (!('serviceWorker' in navigator)) {
      status.textContent = '当前浏览器不支持离线保存。';
      btn.hidden = true;
      return;
    }
    const setDone = () => {
      localStorage.setItem('zm-offline-saved', '1');
      status.textContent = '离线资源已保存，断网也能打开收藏品、乐曲与工具。';
      btn.textContent = '重新保存离线资源';
      btn.disabled = false;
    };
    if (localStorage.getItem('zm-offline-saved') === '1') setDone();
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
    navigator.serviceWorker.addEventListener('message', (e) => {
      const m = e.data || {};
      if (m.type === 'offline-progress') {
        status.textContent = '正在保存离线资源：' + m.done + ' / ' + m.total + (m.failed ? '（失败 ' + m.failed + '）' : '') + '…';
      } else if (m.type === 'offline-done') {
        if (m.failed) {
          status.textContent = '离线资源保存完成，但有 ' + m.failed + ' 个文件失败，可重试。';
          btn.disabled = false;
        } else setDone();
        btn.textContent = '重新保存离线资源';
      } else if (m.type === 'offline-error') {
        status.textContent = '离线保存失败：' + (m.message || '未知错误');
        btn.disabled = false;
      }
    });
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      status.textContent = '正在准备离线服务，请稍候…';
      try {
        const reg = await navigator.serviceWorker.ready;
        const worker = reg.active || navigator.serviceWorker.controller;
        if (!worker) throw new Error('service worker 尚未就绪，请刷新页面重试');
        worker.postMessage({ type: 'CACHE_ALL' });
      } catch (err) {
        status.textContent = '离线保存失败：' + (err.message || err);
        btn.disabled = false;
      }
    });
  })();
})();
