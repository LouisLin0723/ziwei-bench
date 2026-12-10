// 把 score.mjs 的計分報告整理成 FateStar 評測頁要的 JSON（content/data/ziwei-benchmark.json）。
// 用法：node scripts/summarize-fatestar-page.mjs --reports reports --tasks data/tasks.json --meta data/page-meta.json [--run-date 2026-12-10] > ziwei-benchmark.json
// 系統順序與名稱看 page-meta.json；報告檔名 = <系統 id>.json。大模型對照組的報告要用抽樣題庫計分（tested = 它的題數）。
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const reportsDir = opt('--reports', 'reports');
const tasksDoc = JSON.parse(readFileSync(opt('--tasks', 'data/tasks.json'), 'utf8'));
const meta = JSON.parse(readFileSync(opt('--meta', 'page-meta.json'), 'utf8'));
const runDate = opt('--run-date', new Date().toISOString().slice(0, 10));
const tasks = tasksDoc.tasks;
const taskById = new Map(tasks.map((t) => [t.id, t]));

const MAJOR = ['紫微', '天機', '太陽', '武曲', '天同', '廉貞', '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍'];
const MINOR = ['左輔', '右弼', '文昌', '文曲', '天魁', '天鉞', '祿存', '擎羊', '陀羅', '火星', '鈴星', '地空', '地劫'];
// 頁面欄位 → 計分欄位
const GROUPS = {
  lunar: ['lunar'],
  yearGanZhi: ['yearGanZhi'],
  mingGong: ['mingGong'],
  shenGong: ['shenGong'],
  wuxingJu: ['wuxingJu'],
  majorStars: MAJOR.map((s) => `stars.${s}`),
  minorStars: MINOR.map((s) => `stars.${s}`),
  sihua: ['祿', '權', '科', '忌'].map((k) => `sihua.${k}`),
  daxian: ['daxian.startAge', 'daxian.direction'],
};
const FIELD_LABEL = {
  lunar: ['农历日期', 'lunar date'], yearGanZhi: ['年干支', 'year stem-branch'], hourBranch: ['时辰', 'hour branch'],
  mingGong: ['命宫', 'Life Palace'], shenGong: ['身宫', 'Body Palace'], wuxingJu: ['五行局', 'Five Elements class'],
  'daxian.startAge': ['大限起运岁数', 'decade start age'], 'daxian.direction': ['大限顺逆', 'decade direction'],
};
const label = (f) => FIELD_LABEL[f]?.[0] ?? f.replace(/^stars\./, '').replace(/^sihua\./, '化');

function wilson(k, n, z = 1.96) {
  if (!n) return { agree: k, n, lo: 0, hi: 0 };
  const p = k / n, z2 = z * z, den = 1 + z2 / n;
  const c = (p + z2 / (2 * n)) / den;
  const h = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / den;
  const r = (x) => Math.round(x * 10000) / 10000;
  return { agree: k, n, lo: r(Math.max(0, c - h)), hi: r(Math.min(1, c + h)) };
}
const rate = (w) => wilson(w.k, w.n);

/** 每題「這一組欄位全部對」：沒答、組內有差異、或組內有欄位沒提供 → 不算全對 */
function groupPerTask(ev, fields, n) {
  const bad = new Set();
  for (const m of ev.mismatches) {
    if (!m.answered) { bad.add(m.id); continue; }
    if (m.diffs.some((d) => fields.includes(d.field)) || (m.notProvided || []).some((f) => fields.includes(f))) bad.add(m.id);
  }
  return wilson(n - bad.size, n);
}

const strataCounts = tasksDoc.counts;
const years = tasks.map((t) => Number(t.input.date.slice(0, 4)));
const out = {
  version: meta.version,
  runDate,
  tasks: { total: tasks.length, seed: tasksDoc.seed, yearFrom: Math.min(...years), yearTo: Math.max(...years), strata: strataCounts },
  calendar: meta.calendar,
  repo: meta.repo ?? null,
  conventions: [],
  systems: [],
  rows: [],
  changelog: meta.changelog,
};

// 慣例清單（簡體／英文標籤＋出處；預設值 = 各維度第一個選項，與 lib/conventions.mjs 一致）
for (const [key, d] of Object.entries(meta.dimensions)) {
  const ids = Object.keys(d.options);
  out.conventions.push({ key, zh: d.zh, en: d.en, options: ids.map((id, i) => ({ id, zh: d.options[id].zh, en: d.options[id].en, source: d.options[id].source, isDefault: i === 0 })) });
}

for (const [id, sm] of Object.entries(meta.systems)) {
  const f = join(reportsDir, `${id}.json`);
  if (!existsSync(f)) { process.stderr.write(`略過 ${id}：沒有報告 ${f}\n`); continue; }
  const rep = JSON.parse(readFileSync(f, 'utf8'));
  const n = rep.tasks;
  const own = rep.closest, def = rep.default;
  const compared = new Set(rep.comparedFields);
  const provides = Object.keys(GROUPS).filter((g) => GROUPS[g].some((x) => compared.has(x)));
  const fields = {};
  for (const g of provides) {
    const use = GROUPS[g].filter((x) => compared.has(x));
    fields[g] = use.length === 1 ? rate(own.fields[use[0]]) : groupPerTask(own, use, n);
  }
  // 慣例：只有「換這一維的選項會改變整盤一致題數」才算看得出來；看不出來的記空字串（頁面顯示 —）
  const convention = {};
  const best = Object.fromEntries(own.combo.split(',').map((p) => p.split('=')));
  for (const [dim, m] of Object.entries(rep.marginalByDimension)) {
    const vals = Object.values(m);
    convention[dim] = vals.every((v) => v === vals[0]) ? '' : best[dim];
  }
  const strata = {};
  for (const [s, w] of Object.entries(own.strata)) strata[s] = rate(w);
  const sex = (g) => (g === 'male' ? '男' : '女');
  const unexplained = own.mismatches.filter((m) => m.status === 'unexplained');
  const pick = [...unexplained, ...own.mismatches.filter((m) => m.status === 'convention')].filter((m) => m.diffs.length).slice(0, 5);
  const examples = pick.map((m) => {
    const d = m.diffs[0];
    return { id: m.id, input: `${m.input.date} ${m.input.time} ${sex(m.input.gender)}`, field: label(d.field), got: d.got ?? '—', want: d.expected ?? '—' };
  });
  out.systems.push({
    id, name: sm.name, kind: sm.kind, access: sm.access, url: sm.url,
    answered: rep.answered, tested: n, provides,
    // 有作答的題目中（沒答的不算分母）的整盤一致率
    full: { own: rate(own.fullChart), def: rate(def.fullChart), ownAnswered: wilson(own.fullChart.k, rep.answered) },
    convention, fields, strata,
    unexplained: own.mismatchStatus.unexplained,
    examples,
    note: sm.note,
  });
  const ownBad = new Map(own.mismatches.map((m) => [m.id, m]));
  const defBad = new Set(def.mismatches.map((m) => m.id));
  const scoredIds = sm.sampleEvery ? tasks.filter((_, i) => i % sm.sampleEvery === 0).map((t) => t.id) : tasks.map((t) => t.id);
  if (scoredIds.length !== n) throw new Error(`${id}: 報告題數 ${n} 與抽樣 ${scoredIds.length} 不符`);
  for (const tid of scoredIds) {
    const m = ownBad.get(tid);
    const diff = m ? (m.answered ? [...new Set(m.diffs.map((d) => d.field).concat(m.notProvided || []))].join('|') : 'unanswered') : '';
    out.rows.push([id, tid, taskById.get(tid).stratum, m ? 0 : 1, defBad.has(tid) ? 0 : 1, diff]);
  }
}
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
