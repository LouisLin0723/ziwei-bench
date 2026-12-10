// 轉接器共用：讀題目輸入、簡繁正規化、農曆字串解析、MCP 呼叫。
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const STAR_KEYS = [
  '紫微', '天機', '太陽', '武曲', '天同', '廉貞', '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍',
  '左輔', '右弼', '文昌', '文曲', '天魁', '天鉞', '祿存', '擎羊', '陀羅', '火星', '鈴星', '地空', '地劫',
];
export const MAIN_KEYS = STAR_KEYS.slice(0, 14);

const S2T = {
  天机: '天機', 太阳: '太陽', 廉贞: '廉貞', 太阴: '太陰', 贪狼: '貪狼', 巨门: '巨門', 七杀: '七殺', 破军: '破軍',
  左辅: '左輔', 天钺: '天鉞', 禄存: '祿存', 陀罗: '陀羅', 铃星: '鈴星',
  禄: '祿', 权: '權', 化禄: '祿', 化权: '權', 化科: '科', 化忌: '忌', 化祿: '祿', 化權: '權',
  顺: '順', 顺行: '順', 逆行: '逆',
};
export const toTrad = (s) => (s == null ? s : S2T[String(s).trim()] ?? String(s).trim());

/** 題目輸入：容許幾種欄位命名，回傳 {date,time,y,m,d,hh,mm,gender:'male'|'female'} */
export function getInput(task) {
  const i = task.input || task;
  const date = i.solar || i.date || i.solarDate || i.birthDate;
  const time = i.time || i.clock || i.birthTime || '00:00';
  const g = String(i.gender ?? i.sex ?? '').toLowerCase();
  const gender = /^(m|male|男)/.test(g) ? 'male' : 'female';
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return { date, time, y, m, d, hh, mm, gender };
}

const DIG = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const MONTHS = { 正: 1, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 冬: 11, 十二: 12, 腊: 12, 臘: 12 };
function dayNum(s) {
  if (s.startsWith('初')) return s === '初十' ? 10 : DIG[s[1]];
  if (s === '十') return 10;
  if (s === '二十') return 20;
  if (s === '三十') return 30;
  if (s.startsWith('十')) return 10 + DIG[s[1]];
  if (s.startsWith('廿')) return 20 + DIG[s[1]];
  if (s.startsWith('二十')) return 20 + DIG[s[2]];
  return NaN;
}
/** 「一九九〇年四月廿一」「二〇二三年闰二月初五」→ {year,month,day,leap} */
export function parseLunarCn(str) {
  if (!str) return null;
  const m = String(str).match(/^([〇零一二三四五六七八九]{4})年(闰|閏)?(正|十一|十二|冬|腊|臘|[一二三四五六七八九十])月(.+)$/);
  if (!m) return null;
  const year = Number([...m[1]].map((c) => DIG[c]).join(''));
  return { year, month: MONTHS[m[3]], day: dayNum(m[4]), leap: !!m[2] };
}

const JU_NAMES = { 2: '水二局', 3: '木三局', 4: '金四局', 5: '土五局', 6: '火六局' };
/** 五行局 → 「土五局」這種寫法（計分程式要的格式）；認不得回 'MISSING'（算錯），沒給回 null（未提供） */
export function juNum(s) {
  if (s == null || s === '') return null;
  const t = String(s);
  const n = t.match(/[二三四五六23456]/);
  const v = n ? ({ 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 }[n[0]] ?? Number(n[0])) : NaN;
  return JU_NAMES[v] ?? 'MISSING';
}

/** 由命宮地支與「第二個大限」所在地支判斷順逆 */
export function directionFrom(mingBranch, secondBranch) {
  const a = BRANCHES.indexOf(mingBranch), b = BRANCHES.indexOf(secondBranch);
  if (a < 0 || b < 0) return null;
  const diff = (b - a + 12) % 12;
  return diff === 1 ? '順' : diff === 11 ? '逆' : null;
}

export function emptyChart(id) {
  return {
    id, lunar: null, yearGanZhi: null, hourBranch: null, mingGong: null, shenGong: null, wuxingJu: null,
    stars: Object.fromEntries(STAR_KEYS.map((k) => [k, null])), sihua: { 祿: null, 權: null, 科: null, 忌: null },
    daxian: null,
  };
}

/** 把 {星名: 地支} 放進 chart.stars；provided = 這個系統會提供的星（沒出現在盤上的記 'MISSING'） */
export function placeStars(chart, found, provided) {
  for (const k of provided) chart.stars[k] = found[k] ?? 'MISSING';
}

// ---- MCP（Streamable HTTP）----
export async function mcpSession(url, extraHeaders = {}) {
  let session = null, id = 0;
  async function rpc(method, params, notify) {
    const h = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'User-Agent': 'ziwei-bench/1.0 (+https://www.fatestar.top/ziwei-bench)' };
    Object.assign(h, extraHeaders);
    if (session) h['Mcp-Session-Id'] = session;
    const body = notify ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id: ++id, method, params };
    const r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
    if (r.headers.get('mcp-session-id')) session = r.headers.get('mcp-session-id');
    if (notify) return null;
    const t = await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status} ${t.slice(0, 200)}`);
    if ((r.headers.get('content-type') || '').includes('event-stream')) {
      for (const l of t.split('\n')) if (l.startsWith('data:')) { const j = JSON.parse(l.slice(5)); if (j.id === id) return j; }
      throw new Error('SSE without result');
    }
    return JSON.parse(t);
  }
  await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ziwei-bench', version: '1.0' } });
  await rpc('notifications/initialized', {}, true);
  return {
    async call(name, args) {
      const r = await rpc('tools/call', { name, arguments: args });
      if (r.error) throw new Error('RPC ' + JSON.stringify(r.error).slice(0, 200));
      if (r.result?.isError) throw new Error('TOOL ' + (r.result.content?.[0]?.text || '').slice(0, 200));
      return r.result?.content?.[0]?.text ?? '';
    },
  };
}
