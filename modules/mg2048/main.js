// 2048 核基地 —— 纯接口站（Vue SPA），域名池频繁更换。
//
// 数据：/api/v1/posts（列表 · 分类 · 搜索）、/api/v1/posts/{id}（详情）
// 播放：posts 里的 videoUrl 指向 CDN 上的 **加密** m3u8，直接请求一律 403；
//       必须经 {decodeBase}?path=<相对路径> 换回带 auth_key 签名的真实播放列表，
//       列表里的 #EXT-X-KEY 指向 /api/resource-pool/m3u8/enc/key（16 字节 AES key）。
// 封面：服务端只加密前 100 字节（XOR 密钥 "2020-zq3-888"），图片本身会被打乱；
//       这里不自己解二进制，改走 /api/v1/image/proxy?path=&size=original 让服务端还原。
// 域名：API 基址在首页入口 chunk 的 baseURL 里，解码基址在懒加载的
//       videoPlayback-*.js 里 —— 两者都随机、会变，只能每次现取（缓存 30 分钟）。

const SITE = 'https://2048ai1.com';
const UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const REFERER = SITE + '/';
const ENDPOINT_TTL = 30 * 60 * 1000;
const POST_TTL = 10 * 60 * 1000;

// 实测 2026-12-08：/api/v1/videos 游客可直接读（/api/v1/media 才需要登录）。
// AI 短剧走这里：categoryId=6「麻豆原创AI」、29「成人短剧」、27「每日更新」。
// 帖子仍走 /api/v1/posts；两者 id 会撞号，所以视频 sourceId 加前缀 v。
const CATEGORIES = [
  { id: 'latest', name: '最新', kind: 'post', categoryId: '' },
  { id: 'v6', name: '麻豆原创AI', kind: 'video', categoryId: '6' },
  { id: 'v29', name: '成人短剧', kind: 'video', categoryId: '29' },
  { id: 'v27', name: '每日更新', kind: 'video', categoryId: '27' },
  { id: '26', name: '每日吃瓜', kind: 'post', categoryId: '26' },
  { id: '3', name: '交友闲谈', kind: 'post', categoryId: '3' },
];

function clean(value) {
  return String(value == null ? '' : value)
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function request(path, referer, accept) {
  const url = path.indexOf('http') === 0 ? path : SITE + path;
  let response = null;
  try {
    response = host.fetch({
      method: 'GET',
      url: url,
      headers: {
        'User-Agent': UA,
        Accept: accept || '*/*',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        Referer: referer || REFERER,
        Origin: SITE,
      },
      anyStatus: true,
      followRedirects: true,
      timeoutMs: 20000,
    });
  } catch (error) {
    throw new Error('2048 连接失败：' + String((error && error.message) || error));
  }
  const status = response.status || 0;
  if (status < 200 || status >= 300) {
    throw new Error('2048 返回 HTTP ' + status + '（' + url.slice(0, 110) + '）');
  }
  return { text: response.body || '', url: response.url || url };
}

// API 基址 + 解码基址。站点换域名后旧值会失效，所以带 TTL 且失败时清缓存重取。
function endpoints(force) {
  if (!force) {
    try {
      const cached = JSON.parse(host.cacheGet('ep') || 'null');
      if (cached && cached.api && cached.exp > Date.now()) return cached;
    } catch (_) {}
  }
  const home = request(SITE + '/media/').text;
  const bundlePath = (home.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/) || [])[0];
  if (!bundlePath) throw new Error('2048 首页结构变化：找不到入口脚本');
  const bundle = request(SITE + bundlePath).text;
  const api = (bundle.match(/baseURL:"(https:\/\/[^"]+\/api\/v1)"/) || [])[1];
  if (!api) throw new Error('2048 接口地址解析失败：入口脚本里没有 baseURL');
  let decode = '';
  const chunk = (bundle.match(/"assets\/videoPlayback-[A-Za-z0-9_-]+\.js"/) || [])[0];
  if (chunk) {
    const player = request(SITE + '/' + chunk.replace(/"/g, '')).text;
    decode =
      (player.match(/(https:\/\/[^"]+\/api\/resource-pool\/m3u8\/decode\/by\/path)/) || [])[1] || '';
  }
  const found = { api: api, decode: decode, exp: Date.now() + ENDPOINT_TTL };
  host.cacheSet('ep', JSON.stringify(found));
  return found;
}

function api(path) {
  let data = null;
  try {
    data = JSON.parse(request(endpoints().api + path, REFERER, 'application/json').text);
  } catch (error) {
    // 域名池换掉时，旧基址通常直接 404/连接失败：强制重取一次再试。
    data = JSON.parse(request(endpoints(true).api + path, REFERER, 'application/json').text);
  }
  if (data && data.code && Number(data.code) !== 200) {
    throw new Error('2048 接口错误：' + (data.message || data.code));
  }
  return (data && data.data) || {};
}

function postOf(id, force) {
  const key = 'p:' + id;
  if (!force) {
    try {
      const cached = JSON.parse(host.cacheGet(key) || 'null');
      if (cached && cached.exp > Date.now()) return cached.data;
    } catch (_) {}
  }
  const data = api('/posts/' + encodeURIComponent(id));
  if (data && data.id) host.cacheSet(key, JSON.stringify({ data: data, exp: Date.now() + POST_TTL }));
  return data;
}

function videoOf(id, force) {
  const key = 'v:' + id;
  if (!force) {
    try {
      const cached = JSON.parse(host.cacheGet(key) || 'null');
      if (cached && cached.exp > Date.now()) return cached.data;
    } catch (_) {}
  }
  const data = api('/videos/' + encodeURIComponent(id));
  if (data && data.id) host.cacheSet(key, JSON.stringify({ data: data, exp: Date.now() + POST_TTL }));
  return data;
}

// 秒数转界面可读时长（铁律：字段必须叫 durationText）。
function durationOf(sec) {
  const n = Number(sec || 0);
  if (!n || n < 0) return '';
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = Math.floor(n % 60);
  const pad = function (x) { return x < 10 ? '0' + x : String(x); };
  return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
}

// 封面：https://cdn/jhimage/xx/yy.jpg → {api}/image/proxy?path=jhimage/xx/yy.jpg
function coverOf(raw) {
  const match = String(raw || '').match(/^https?:\/\/[^/]+(\/.*)$/);
  if (!match) return '';
  const relative = match[1].replace(/^\//, '');
  try {
    return endpoints().api + '/image/proxy?path=' + encodeURIComponent(relative) + '&size=original';
  } catch (_) {
    return '';
  }
}

function mediaPath(raw) {
  const match = String(raw || '').match(/^https?:\/\/[^/]+(\/.*)$/);
  return match ? match[1].replace(/^\//, '') : String(raw || '');
}

function toDrama(item, isVideo) {
  const rawId = String(item.id || '');
  const sourceId = isVideo ? 'v' + rawId : rawId;
  const title = clean(item.title || '') || '2048 视频';
  const category = clean(item.categoryName || '');
  const published = String(item.publishedAt || '');
  const author = clean(item.authorName || '');
  const text = clean(item.content || item.description || '');
  return {
    id: host.dramaId(sourceId),
    source: host.source,
    sourceId: sourceId,
    title: title,
    name: title,
    desc: text.slice(0, 140),
    intro: text,
    cover: coverOf(item.coverUrl),
    totalEpisode: 1,
    episodeCount: 1,
    remark: category,
    tags: category ? [category] : [],
    onlineDate: /^\d{4}-\d{2}-\d{2}/.test(published) ? published.slice(0, 10) : '',
    serial: sourceId,
    durationText: isVideo ? durationOf(item.durationSec) : '',
    author: author,
  };
}

function categoryOf(category) {
  for (let i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].id === String(category)) return CATEGORIES[i];
  }
  return CATEGORIES[0];
}

// 短剧标题形如「急速进化：第3集」「我把妈妈贡献给同学：第2集」。
// 站点把每集当独立视频发，列表连着排、共用一张海报 —— 这里按剧名合并成一条。
function seriesInfo(title) {
  const m = String(title || '').match(/^(.+?)\s*[：:]\s*第\s*(\d+)\s*集\s*$/);
  if (!m) return null;
  const root = clean(m[1]);
  const episode = Number(m[2]);
  if (!root || !episode) return null;
  return { root: root, episode: episode };
}

function seriesCacheKey(token) {
  return 'series:' + token;
}

function saveSeries(token, eps) {
  try { host.cacheSet(seriesCacheKey(token), JSON.stringify(eps)); } catch (_) {}
}

function readSeries(token) {
  try {
    const cached = JSON.parse(host.cacheGet(seriesCacheKey(token)) || 'null');
    if (cached && cached.length) return cached;
  } catch (_) {}
  return null;
}

// 页内合并：保持首次出现顺序，非短剧单集原样保留。
function mergeSeries(rawItems) {
  const slots = [];
  const map = {};
  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    const info = seriesInfo(item.title);
    if (!info) {
      slots.push({ drama: toDrama(item, true) });
      continue;
    }
    if (!map[info.root]) {
      const slot = { root: info.root, list: [] };
      map[info.root] = slot;
      slots.push(slot);
    }
    map[info.root].list.push({ item: item, episode: info.episode });
  }
  const items = [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.drama) { items.push(slot.drama); continue; }
    const list = slot.list.sort(function (a, b) { return a.episode - b.episode; });
    const base = list[0].item;                       // 第 1 集作封面/简介
    const rep = list[list.length - 1].item;          // 最大 id 作代表（站点 id 递增）
    const eps = list.map(function (x) {
      return { id: String(x.item.id), ep: x.episode, title: '第' + x.episode + '集' };
    });
    // 只有一集的按普通视频处理，避免详情多走一次探测。
    if (eps.length === 1) {
      items.push(toDrama(base, true));
      continue;
    }
    const token = 's' + String(rep.id);
    saveSeries(token, eps);
    const drama = toDrama(base, true);
    drama.sourceId = token;
    drama.id = host.dramaId(token);
    drama.title = slot.root;
    drama.name = slot.root;
    drama.serial = token;
    drama.remark = slot.root;
    drama.totalEpisode = eps.length;
    drama.episodeCount = eps.length;
    items.push(drama);
  }
  return items;
}

// 深链（收藏/历史）进来时缓存可能不在：按代表 id 探测相邻视频，收集同剧集。
function probeSeries(repId, root) {
  const center = Number(repId);
  const found = {};
  const collect = function (id) {
    if (!(id > 0)) return;
    try {
      const v = videoOf(String(id));
      const info = seriesInfo(v.title);
      if (info && info.root === root && info.episode) {
        found[String(id)] = { id: String(id), ep: info.episode, title: '第' + info.episode + '集' };
      }
    } catch (_) {}
  };
  collect(center);
  for (let d = 1; d <= 18; d++) collect(center - d);
  for (let d = 1; d <= 5; d++) collect(center + d);
  const eps = [];
  for (const k in found) eps.push(found[k]);
  eps.sort(function (a, b) { return a.ep - b.ep; });
  if (eps.length) saveSeries('s' + String(center), eps);
  return eps;
}

function pageOf(page, category, query) {
  const current = Math.max(1, Number(page || 1));
  const cat = categoryOf(category);
  const isVideo = cat.kind === 'video';
  const params = ['page=' + current];
  if (cat.categoryId) params.push('categoryId=' + cat.categoryId);
  if (query != null && String(query).trim() !== '') {
    params.push('q=' + encodeURIComponent(String(query).trim()));
  }
  const data = api((isVideo ? '/videos?' : '/posts?') + params.join('&'));
  const rawItems = data.items || [];
  const items = isVideo ? mergeSeries(rawItems) : rawItems.map(function (item) { return toDrama(item, false); });
  const totalPages = Number(data.totalPages || 1);
  return { items: items, hasMore: rawItems.length > 0 && current < totalPages };
}

module.exports = {
  validCategory(category) {
    return (
      !category ||
      CATEGORIES.some(function (entry) {
        return entry.id === category;
      })
    );
  },

  categories() {
    return CATEGORIES.map(function (entry) {
      return { id: entry.id, name: entry.name };
    });
  },

  catalogPage(page, category) {
    return pageOf(page, category, null);
  },

  search(page, query) {
    const keyword = clean(query || '');
    if (keyword === '') return { items: [], hasMore: false };
    try {
      return pageOf(page, null, keyword);
    } catch (error) {
      return {
        items: [],
        hasMore: false,
        warning: '搜索失败：' + String((error && error.message) || error),
      };
    }
  },

  detail(sourceId) {
    const token = String(sourceId || '').split(':').pop();
    if (/^s\d+$/.test(token)) {
      // 合并后的短剧：按剧名展开所有集
      const repId = token.slice(1);
      const data = videoOf(repId);
      const found = seriesInfo(data.title);
      const root = found ? found.root : clean(data.title);
      const eps = readSeries(token) || probeSeries(repId, root);
      const first = eps.length ? videoOf(eps[0].id) : data;
      const drama = toDrama(first, true);
      const chapters = eps.map(function (e) {
        return {
          id: host.chapterId('v' + e.id, String(e.ep)),
          source: host.source,
          title: e.title,
          currentEpisode: e.ep,
          pageUrl: SITE + '/media/posts/' + encodeURIComponent(e.id),
        };
      });
      drama.title = root;
      drama.name = root;
      drama.serial = token;
      drama.totalEpisode = chapters.length;
      drama.episodeCount = chapters.length;
      drama.sourceId = token;
      drama.id = host.dramaId(token);
      return { drama: drama, chapters: chapters };
    }
    const isVideo = /^v\d+$/.test(token);
    const id = isVideo ? token.slice(1) : token;
    if (!id) throw new Error('2048 缺少帖子编号');
    const data = isVideo ? videoOf(id) : postOf(id);
    const drama = toDrama(data, isVideo);
    return {
      drama: drama,
      chapters: [
        {
          id: host.chapterId(token, '1'),
          source: host.source,
          title: '正片',
          currentEpisode: 1,
          pageUrl: SITE + '/media/posts/' + encodeURIComponent(id),
        },
      ],
    };
  },

  resolveMedia(task) {
    const chapter = task.chapter || {};
    const raw = String(chapter.id || task.dramaId || task.sourceId || '');
    const parts = raw.split(':');
    const token = (parts.length >= 2 ? parts[1] : raw).trim();
    const isVideo = /^v\d+$/.test(token);
    const id = isVideo ? token.slice(1) : token;
    if (!id) throw new Error('2048 缺少帖子编号');
    const data = isVideo ? videoOf(id) : postOf(id);
    const video = String(data.videoUrl || '');
    if (video === '') throw new Error('这条帖子没有视频');
    const found = endpoints();
    if (!found.decode) throw new Error('2048 解码地址未找到（播放器脚本结构可能变了）');
    const url = found.decode + '?path=' + encodeURIComponent(mediaPath(video));
    // decode 返回的是标准 m3u8（含 #EXT-X-KEY 与已签名的 .ts），
    // 交给本地代理去取；分片与 key 都不需要额外 header。
    return { url: url, referer: REFERER, quality: 1080 };
  },
};
