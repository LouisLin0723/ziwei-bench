// 轉接器共用的正規化函式：簡→繁、星名、地支、五行局、四化、方向、干支。
// 無法辨識時回傳 null（計分時視為「未提供」），不丟例外，讓轉接器自行決定是否記錄錯誤。

import { STAR_NAMES, SIHUA_KEYS, BRANCHES, STEMS, JU_NAMES } from './engine.mjs';

export { STAR_NAMES, SIHUA_KEYS, BRANCHES, STEMS };

// 只收錄與本評測欄位有關的字，避免整套簡繁轉換造成誤轉。
const S2T = {
  '机': '機', '阳': '陽', '阴': '陰', '贞': '貞', '贪': '貪', '门': '門', '杀': '殺', '军': '軍',
  '辅': '輔', '钺': '鉞', '禄': '祿', '罗': '羅', '铃': '鈴', '权': '權', '宫': '宮', '顺': '順',
  '闰': '閏', '梁': '梁', '樑': '梁', '劫': '劫', '弼': '弼', '曲': '曲', '昌': '昌', '魁': '魁',
  '库': '庫', '岁': '歲', '时': '時', '马': '馬', '亲': '親',
};

export function toTraditional(s) {
  if (typeof s !== 'string') return s;
  let out = '';
  for (const ch of s) out += S2T[ch] ?? ch;
  return out;
}

const STAR_SET = new Set(STAR_NAMES);
const STAR_ALIASES = {
  '天空': '地空',   // 《全書》〈天空地劫訣〉稱亥上逆數者為「天空」
  '羊刃': '擎羊',
  '擎羊星': '擎羊',
  '陀羅星': '陀羅',
  '祿存星': '祿存',
};

/**
 * 星名正規化：簡→繁、去「星」字尾（火星、鈴星除外）、處理別名。
 * opts.tianKongIsDiKong=false 時不把「天空」當作地空（部分系統另有雜曜天空）。
 */
export function normalizeStarName(name, opts = {}) {
  if (typeof name !== 'string') return null;
  let n = toTraditional(name.trim()).replace(/\s+/g, '');
  if (STAR_SET.has(n)) return n;
  if (n === '天空' && opts.tianKongIsDiKong === false) return null;
  if (STAR_ALIASES[n]) return STAR_ALIASES[n];
  if (n.endsWith('星')) {
    const base = n.slice(0, -1);
    if (STAR_SET.has(base) && base !== '火' && base !== '鈴') return base;
    if (STAR_ALIASES[base]) return STAR_ALIASES[base];
  }
  return null;
}

const BRANCH_PINYIN = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];

/** 地支正規化：接受「子」「子宮」「子宫」、拼音（zi、chou…）、或 0–11 整數（子=0）。 */
export function normalizeBranch(x) {
  if (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 12) return BRANCHES[x];
  if (typeof x !== 'string') return null;
  let s = toTraditional(x.trim()).replace(/[宮位時]$/u, '').replace(/宮$/u, '');
  if (BRANCHES.includes(s)) return s;
  const i = BRANCH_PINYIN.indexOf(s.toLowerCase());
  if (i >= 0) return BRANCHES[i];
  // 「甲子」之類的干支 → 取地支
  if (s.length === 2 && STEMS.includes(s[0]) && BRANCHES.includes(s[1])) return s[1];
  return null;
}

/** 干支正規化：接受「甲子」「甲子年」。 */
export function normalizeGanZhi(x) {
  if (typeof x !== 'string') return null;
  const s = toTraditional(x.trim()).replace(/年$/u, '');
  if (s.length === 2 && STEMS.includes(s[0]) && BRANCHES.includes(s[1])) {
    const si = STEMS.indexOf(s[0]); const bi = BRANCHES.indexOf(s[1]);
    if ((si - bi) % 2 === 0) return s;
  }
  return null;
}

const ELEMENT_TO_JU = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 };
const EN_TO_JU = { water: 2, wood: 3, metal: 4, gold: 4, earth: 5, fire: 6 };
const CN_NUM = { 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 };

/** 五行局正規化 → '水二局' 等。接受 2–6 數字、'水二局'、'水2局'、'water2' 等。 */
export function normalizeJu(x) {
  if (typeof x === 'number') return JU_NAMES[x] ?? null;
  if (typeof x !== 'string') return null;
  const s = toTraditional(x.trim());
  let m = /^([水木金土火])([二三四五六2-6])局?$/u.exec(s);
  if (m) {
    const n = CN_NUM[m[2]] ?? Number(m[2]);
    return ELEMENT_TO_JU[m[1]] === n ? JU_NAMES[n] : null;
  }
  m = /^(water|wood|metal|gold|earth|fire)\s*(\d)?$/i.exec(s);
  if (m) return JU_NAMES[EN_TO_JU[m[1].toLowerCase()]] ?? null;
  if (/^[2-6]$/.test(s)) return JU_NAMES[Number(s)];
  return null;
}

/** 四化鍵正規化：禄/祿/化禄/lu → 祿 等。 */
export function normalizeSihuaKey(x) {
  if (typeof x !== 'string') return null;
  const s = toTraditional(x.trim()).replace(/^化/u, '');
  if (SIHUA_KEYS.includes(s)) return s;
  const en = { lu: '祿', quan: '權', ke: '科', ji: '忌' }[s.toLowerCase()];
  return en ?? null;
}

/** 大限方向正規化 → '順' | '逆'。 */
export function normalizeDirection(x) {
  if (typeof x !== 'string') return null;
  const s = toTraditional(x.trim()).toLowerCase();
  if (['順', '順行', 'forward', 'clockwise', 'shun'].includes(s)) return '順';
  if (['逆', '逆行', 'backward', 'counterclockwise', 'anticlockwise', 'ni'].includes(s)) return '逆';
  return null;
}

const SINGLE_NULL_FIELDS = ['yearGanZhi', 'hourBranch', 'mingGong', 'shenGong', 'wuxingJu'];

/** 全部欄位為 null 的統一格式樣板。 */
export function emptyChart(id) {
  const stars = {};
  for (const n of STAR_NAMES) stars[n] = null;
  const c = { id, lunar: null };
  for (const k of SINGLE_NULL_FIELDS) c[k] = null;
  c.stars = stars;
  c.sihua = { 祿: null, 權: null, 科: null, 忌: null };
  c.daxian = null;
  return c;
}

/**
 * 把轉接器初步填好的物件整理成乾淨的統一格式：所有值都過正規化，認不得的變 null。
 * 轉接器可以直接回傳 normalizeChart(raw)。
 */
export function normalizeChart(raw) {
  const c = emptyChart(raw?.id ?? null);
  if (!raw || typeof raw !== 'object') return c;
  if (raw.error) c.error = String(raw.error);
  const l = raw.lunar;
  if (l && Number.isInteger(l.year) && Number.isInteger(l.month) && Number.isInteger(l.day)) {
    c.lunar = { year: l.year, month: l.month, day: l.day, leap: !!l.leap };
  }
  c.yearGanZhi = normalizeGanZhi(raw.yearGanZhi);
  c.hourBranch = normalizeBranch(raw.hourBranch);
  c.mingGong = normalizeBranch(raw.mingGong);
  c.shenGong = normalizeBranch(raw.shenGong);
  c.wuxingJu = normalizeJu(raw.wuxingJu);
  if (raw.stars && typeof raw.stars === 'object') {
    for (const [k, v] of Object.entries(raw.stars)) {
      const n = normalizeStarName(k);
      if (n && v !== null && v !== undefined) c.stars[n] = normalizeBranch(v);
    }
  }
  if (raw.sihua && typeof raw.sihua === 'object') {
    for (const [k, v] of Object.entries(raw.sihua)) {
      const key = normalizeSihuaKey(k);
      if (key) c.sihua[key] = v === null || v === undefined ? null : normalizeStarName(v);
    }
  }
  if (raw.daxian && typeof raw.daxian === 'object') {
    const age = Number.isInteger(raw.daxian.startAge) ? raw.daxian.startAge : null;
    const dir = normalizeDirection(raw.daxian.direction);
    c.daxian = { startAge: age, direction: dir };
  }
  return c;
}
