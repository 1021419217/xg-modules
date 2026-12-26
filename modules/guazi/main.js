"use strict";

const sourceName = "瓜子视频";
// 接口接受完整浏览器指纹（已逐域名实测 200），按 UA 铁律不写裸 App UA。
const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
// CDN 只认 App UA 且不能带 Referer，否则 302 到失效占位页；仅用于播放头。
const cdnUA = "Dart/3.11 (dart:io)";
const domains = ["sdapi.cfxyr5z.com", "api.bp7kprw.com", "api.yamkxn4.com"];
const pageSize = 20;
const fallback = [
  { id: "5", name: "动漫" }, { id: "62344", name: "漫剧" },
  { id: "3", name: "电影" }, { id: "4", name: "国产剧" },
  { id: "16", name: "短剧" }, { id: "6", name: "综艺" },
  { id: "23656", name: "海外剧" }, { id: "26916", name: "儿童" },
];
let preferred = 0;
let uid, token, categoryCache;

function needsLogin(result) {
  return Number(result.code) === 401 || String(result.msg).includes("请先登录");
}

function post(path, payload, auth) {
  const headers = {
    "content-type": "application/json", "app-ver": "1.0.5.0", "api-ver": "1.0.5.0",
    code: "QZ001", "User-Agent": userAgent,
  };
  if (auth) headers.token = auth;
  const body = JSON.stringify(payload);
  const failures = [];
  for (let i = 0; i < domains.length; i++) {
    const index = (preferred + i) % domains.length;
    const domain = domains[index];
    try {
      const response = host.fetchText({
        url: "https://" + domain + "/Pc" + path, method: "POST", headers, body,
        timeoutMs: 15000, direct: true, followRedirects: false,
      });
      if (response.status === 401 && auth) return { code: 401 };
      if (response.status >= 500) throw new Error("HTTP " + response.status);
      let result;
      try { result = JSON.parse(response.body); }
      catch (_) { throw new Error("响应不是 JSON"); }
      if (!result || result.code == null) throw new Error("响应缺少状态码");
      if (auth && Number(result.code) >= 500 && !needsLogin(result)) {
        throw new Error("服务异常 " + result.code);
      }
      preferred = index;
      return result;
    } catch (error) {
      if (error.status === 401 && auth) return { code: 401 };
      if (error.status === 429) throw new Error(sourceName + "请求过于频繁，请稍后重试");
      failures.push(domain + " " + error.message);
    }
  }
  throw new Error(sourceName + path + " 请求失败，" + failures.join("，"));
}

function login() {
  if (!uid) uid = host.hexEncode(host.randomBytes(8));
  const body = { phone_type: 12, uid };
  let result = post("/Authentication/Device/signIn", body);
  if (Number(result.code) !== 200 || !result.data || !result.data.token) {
    result = post("/Authentication/Device/signUp", body);
  }
  if (Number(result.code) !== 200 || !result.data || !result.data.token) {
    throw new Error(sourceName + "设备登录失败，" + (result.msg || result.code));
  }
  token = result.data.token;
}

function request(path, payload) {
  if (!token) login();
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = post(path, payload, token);
    if (needsLogin(result)) {
      token = undefined;
      if (attempt) throw new Error(sourceName + "重新登录后仍需登录");
      login();
      continue;
    }
    if (Number(result.code) !== 200 || result.data == null) {
      throw new Error(sourceName + path + " 返回异常，" + (result.msg || result.code));
    }
    return result.data;
  }
}

function validId(id) {
  return /^[1-9]\d*$/.test(String(id)) && Number.isSafeInteger(Number(id));
}

function categories() {
  if (!categoryCache) {
    try {
      const data = request("/Index/indexPid", {});
      if (Array.isArray(data)) {
        const entries = data.filter(c => c && c.type === "video" && validId(c.pid) && c.name)
          .map(c => ({ id: String(c.pid), name: cleanTitle(c.name) }));
        if (entries.length) categoryCache = entries;
      }
    } catch (_) {
      // 只有分类导航允许在接口不可用时回退。
    }
    if (!categoryCache) categoryCache = fallback;
  }
  return categoryCache;
}

function validCategory(category) {
  return category === "" || categories().some(c => c.id === category);
}

// 只剔除表情/符号/变体选择符/连接符，保留正常文字与标点。
// 用码点遍历而非 \p{...}，兼容 goja 的正则实现。
function isEmojiCodePoint(cp) {
  if (cp >= 0x1F000 && cp <= 0x1FAFF) return true;
  if (cp >= 0x2600 && cp <= 0x27BF) return true;
  if (cp >= 0x2300 && cp <= 0x23FF) return true;
  if (cp >= 0x2B00 && cp <= 0x2BFF) return true;
  if (cp >= 0x2190 && cp <= 0x21FF) return true;
  if (cp >= 0xE0020 && cp <= 0xE007F) return true;
  if (cp === 0x203C || cp === 0x2049 || cp === 0x2122 || cp === 0x2139 ||
      cp === 0x24C2 || cp === 0x3030 || cp === 0x303D || cp === 0x3297 || cp === 0x3299) return true;
  if (cp === 0xFE0F || cp === 0xFE0E || cp === 0x200D || cp === 0x20E3) return true;
  return false;
}

function cleanTitle(raw) {
  const s = String(raw == null ? "" : raw);
  let out = "";
  for (let i = 0; i < s.length; ) {
    const first = s.charCodeAt(i);
    let cp = first, size = 1;
    if (first >= 0xD800 && first <= 0xDBFF && i + 1 < s.length) {
      const second = s.charCodeAt(i + 1);
      if (second >= 0xDC00 && second <= 0xDFFF) {
        cp = 0x10000 + (first - 0xD800) * 0x400 + (second - 0xDC00);
        size = 2;
      }
    }
    if (!isEmojiCodePoint(cp)) out += s.slice(i, i + size);
    i += size;
  }
  return out.replace(/\s+/g, " ")
    .replace(/^[\s\-·•|｜:：,，、]+/, "")
    .replace(/[\s\-·•|｜:：,，、]+$/, "")
    .trim();
}

function firstText(...values) {
  for (const value of values) {
    const text = String(value == null ? "" : value).trim();
    if (text) return text;
  }
  return "";
}

function dateOnly(raw) {
  const m = String(raw || "").trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : "";
}

function durationTextOf(raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n) + "分钟" : "";
}

function coverUrl(raw) {
  const url = String(raw || "").trim().replace(/^\/\//, "https://").replace(/^http:\/\//i, "https://");
  return url.replace(/^(?:https:\/\/)?images\.jjawa\.com\/admin\//i,
    "https://img.ms39pn.com/cdn-cgi/image/quality=80,height=261/admin/")
    .replace(/^(?:https:\/\/)?images\.(?:jjawa|67c6c7a)\.com\//i, "https://img2.ms39pn.com/");
}

function tags(values) {
  if (!Array.isArray(values)) return [];
  return values.map(t => cleanTitle(typeof t === "string" ? t : t && t.name)).filter(Boolean);
}

function listedDrama(item, categoryName = "影视") {
  const sourceId = String(item && item.vod_id);
  const title = cleanTitle(item && (item.c_name || item.vod_name));
  if (!validId(sourceId) || !title) throw new Error(sourceName + "影片缺少有效 ID 或标题");
  const cover = coverUrl(item.c_pic || item.vod_pic || item.pic);
  return {
    id: host.dramaId(sourceId), source: host.source, sourceId, title, name: title,
    channelName: sourceName, categoryName, cover, coverUrl: cover,
    remark: cleanTitle(item.vod_continu || item.new_continue),
    score: firstText(item.vod_scroe, item.vod_douban_score),
    year: String(item.vod_year || item.vod_filmtime || "").slice(0, 4),
    onlineDate: dateOnly(item.vod_filmtime || item.vod_year || item.vod_addtime),
    durationText: durationTextOf(item.vod_duration),
    actors: String(item.vod_actor || ""), area: String(item.vod_area || ""),
    tags: tags(item.videoTag || item.tags),
  };
}

function checkPage(page) {
  if (!Number.isInteger(page) || page < 1 || page > 100000) throw new Error(sourceName + "页码无效");
}

function grouped(pid, categoryName) {
  const data = request("/Index/CategoryList", { pid });
  if (!Array.isArray(data.list)) throw new Error(sourceName + "缺少影片分组");
  const seen = new Set(), items = [];
  for (const group of data.list) {
    if (!group || !Array.isArray(group.list)) continue;
    for (const item of group.list) {
      if (!item || !validId(item.vod_id) || seen.has(String(item.vod_id))) continue;
      const drama = listedDrama(item, categoryName);
      seen.add(drama.sourceId);
      items.push(drama);
    }
  }
  if (!items.length && data.list.length) throw new Error(sourceName + "分组中没有有效影片");
  return items;
}

function paginated(data, page, categoryName) {
  const total = Number(data.total);
  if (!Array.isArray(data.list) || data.total == null || !Number.isSafeInteger(total) || total < 0) {
    throw new Error(sourceName + "影片分页数据无效");
  }
  return { items: data.list.map(item => listedDrama(item, categoryName)), hasMore: page * pageSize < total };
}

function catalogPage(page, category = "") {
  checkPage(page);
  if (category === "") {
    const all = grouped(1, "全部");
    const end = page * pageSize;
    return { items: all.slice(end - pageSize, end), hasMore: end < all.length };
  }
  const entry = categories().find(c => c.id === category);
  if (!entry) throw new Error(sourceName + "分类无效");
  const pid = Number(category);
  const data = request("/Category/GetChoiceList", { pid, page, pageSize });
  if (pid === 62344 && Array.isArray(data.list) && !data.list.length && !Number(data.total)) {
    return { items: page === 1 ? grouped(pid, entry.name) : [], hasMore: false };
  }
  return paginated(data, page, entry.name);
}

function search(page, query) {
  checkPage(page);
  const keywords = String(query || "").trim();
  if (!keywords || keywords.length > 256) throw new Error(sourceName + "搜索关键词无效");
  return paginated(request("/Search/GetConditionList", {
    keywords, area: "", year: "", column: "", sort: "", lang: "", class: "", page, pageSize,
  }), page);
}

function detail(sourceId) {
  sourceId = String(sourceId).trim();
  if (!validId(sourceId)) throw new Error(sourceName + "影片 ID 无效");
  const info = request("/Resource/GetVodInfo", { vod_id: sourceId }).vodInfo;
  if (!info || String(info.vod_id) !== sourceId) throw new Error(sourceName + "影片详情无效");
  const drama = listedDrama(info);
  const { urls } = request("/Resource/GetOnePlayList", { vod_id: sourceId, pageSize: 4000, page: 1 });
  if (!Array.isArray(urls) || !urls.length) throw new Error(sourceName + "暂无可用选集");
  const chapters = urls.map((ep, index) => {
    if (!ep || !validId(ep.vurl_id)) throw new Error(sourceName + "选集 ID 无效");
    return {
      id: host.chapterId(sourceId, String(ep.vurl_id)), source: host.source,
      title: cleanTitle(ep.name) || "第" + (index + 1) + "集", currentEpisode: Number(ep.sort) || index + 1,
    };
  });
  const description = String(info.vod_use_content || "");
  Object.assign(drama, {
    description, desc: description, intro: description,
    director: String(info.vod_director || ""),
    onlineDate: dateOnly(info.vod_year || info.vod_filmtime || info.vod_addtime),
    durationText: durationTextOf(info.vod_duration) || drama.durationText,
    totalEpisode: chapters.length, episodeCount: chapters.length,
  });
  return { drama, chapters };
}

function resolveMedia(task) {
  const id = String(task && task.chapter && task.chapter.id || "").split(":").pop();
  if (!validId(id)) throw new Error(sourceName + "播放 ID 无效，请刷新详情");
  const data = request("/Resource/vurlDetail", { vurl_id: Number(id) });
  if (!Array.isArray(data)) throw new Error(sourceName + "播放数据无效");
  let url = "", best = -1;
  for (const option of data) {
    if (!option || typeof option.url !== "string" || !/^https?:\/\/[^\s/]+\//i.test(option.url)) continue;
    const resolution = parseInt(option.resolution, 10) || 0;
    if (resolution > best) {
      best = resolution;
      url = option.url;
    }
  }
  if (!url) throw new Error(sourceName + "未返回可播放地址");
  // CDN 只认 App UA 且不能带 Referer，否则 302 到失效占位页（v1.0.0 实机反馈）。
  // 宿主 jsMedia 不读 headers，播放头必须经 credentials 传，并用 prepareWebMedia 包一层。
  const headers = { "User-Agent": cdnUA };
  const media = { url, referer: "", headers,
    credentials: { userAgent: cdnUA, referer: "", omitFetchMetadata: true } };
  return Object.assign({}, host.prepareWebMedia(media, sourceName), { headers });
}

module.exports = { categories, validCategory, catalogPage, search, detail, resolveMedia };
