#!/usr/bin/env node
// 確定性計分程式。不用模型當裁判；同樣輸入永遠得到同樣輸出（報告不含時間戳）。
//
// 用法：node score.mjs results/<系統>.json [--tasks data/tasks.json] [--name 系統名]
//                     [--out reports/<系統>.json] [--md reports/<系統>.md] [--quiet]
//
// 規則摘要（細節見 README.md「計分規則」）：
// - 欄位值為 null／缺欄位＝「未提供」：不算錯、不進該欄位分母；另報每欄涵蓋率。
// - 某題沒有答案、或答案帶 error 欄位＝「沒答」：該系統有提供的每個欄位都算錯。
// - 系統的「比較欄位」＝至少一題有提供的欄位。整盤完全一致＝比較欄位全部有值且全部一致。
// - 對全部慣例組合各算一次，取整盤一致題數最多者為該系統「最接近的慣例組合」。
// - lunar、yearGanZhi 在晚子時題同時接受「排盤所用日期」與「輸入公曆日期」兩種農曆。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { computeChart, civilLunar, BRANCHES, STAR_NAMES, JU_NAMES } from './lib/engine.mjs';
import {
  enumerateConventions, conventionKey, DEFAULT_CONVENTIONS, DIMENSIONS, describeConventions,
} from './lib/conventions.mjs';
import { FIELDS, FIELD_GROUPS, fieldValue } from './lib/fields.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const LENIENT_CIVIL = new Set(['lunar', 'yearGanZhi']);

export function wilson(k, n, z = 1.96) {
  if (n === 0) return { k, n, rate: null, lo: null, hi: null };
  const p = k / n;
  const z2 = z * z;
  const den = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / den;
  const r = (x) => Math.round(x * 10000) / 10000;
  return { k, n, rate: r(p), lo: r(Math.max(0, center - half)), hi: r(Math.min(1, center + half)) };
}

const GZ_RE = /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u;
const LUNAR_RE = /^\d{4}-(閏)?(1[0-2]|[1-9])-(30|[12]\d|[1-9])$/u;
const JU_SET = new Set(Object.values(JU_NAMES));
function isValid(field, v) {
  if (field === 'lunar') return LUNAR_RE.test(v);
  if (field === 'yearGanZhi') return GZ_RE.test(v);
  if (field === 'wuxingJu') return JU_SET.has(v);
  if (field === 'daxian.startAge') return /^\d+$/.test(v);
  if (field === 'daxian.direction') return v === '順' || v === '逆';
  if (field.startsWith('sihua.')) return STAR_NAMES.includes(v);
  return BRANCHES.includes(v);
}

export function scoreSystem({ tasks, results, name }) {
  const combos = enumerateConventions();
  const comboKeys = combos.map(conventionKey);
  const comboIndex = new Map(comboKeys.map((k, i) => [k, i]));
  const defaultIdx = comboIndex.get(conventionKey(DEFAULT_CONVENTIONS));

  // 整理答案
  const byId = new Map();
  const duplicates = [];
  const unknownIds = [];
  const taskIds = new Set(tasks.map((t) => t.id));
  for (const r of results) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string') continue;
    if (!taskIds.has(r.id)) { unknownIds.push(r.id); continue; }
    if (byId.has(r.id)) { duplicates.push(r.id); continue; }
    byId.set(r.id, r);
  }
  let missing = 0; let errored = 0;
  const answers = tasks.map((t) => {
    const r = byId.get(t.id);
    if (!r) { missing++; return null; }
    if (r.error) { errored++; return null; }
    return r;
  });

  // 比較欄位與涵蓋率
  const coverage = {};
  const invalid = {};
  for (const f of FIELDS) { coverage[f] = 0; invalid[f] = 0; }
  const ansVals = answers.map((a) => (a ? FIELDS.map((f) => fieldValue(a, f)) : null));
  ansVals.forEach((vals) => {
    if (!vals) return;
    FIELDS.forEach((f, i) => {
      if (vals[i] !== null) { coverage[f]++; if (!isValid(f, vals[i])) invalid[f]++; }
    });
  });
  const compared = FIELDS.filter((f) => coverage[f] > 0);
  const cIdx = compared.map((f) => FIELDS.indexOf(f));

  // 每題 × 每個慣例組合
  const fullCount = new Array(combos.length).fill(0);
  const fieldSum = new Array(combos.length).fill(0);
  const explainedBy = new Array(tasks.length).fill(-1);
  const closest = new Array(tasks.length).fill(0);
  const anyFieldMatch = tasks.map(() => new Set());
  const refCache = new Map(); // 'taskIndex|comboIndex' → 值陣列（只為預設與最佳組合保留）

  const refValues = (t, conv) => {
    const ch = computeChart(t.input, conv);
    return FIELDS.map((f) => fieldValue(ch, f));
  };

  tasks.forEach((t, ti) => {
    const vals = ansVals[ti];
    const civ = civilLunar(t.input);
    const civVals = { lunar: fieldValue(civ, 'lunar'), yearGanZhi: civ.yearGanZhi };
    let bestCnt = -1;
    combos.forEach((conv, ci) => {
      const ref = refValues(t, conv);
      if (ci === defaultIdx) refCache.set(`${ti}|${ci}`, ref);
      let cnt = 0;
      let full = vals !== null;
      for (const i of cIdx) {
        const v = vals ? vals[i] : null;
        if (v === null) { full = false; continue; }
        const f = FIELDS[i];
        const ok = v === ref[i] || (LENIENT_CIVIL.has(f) && v === civVals[f]);
        if (ok) { cnt++; anyFieldMatch[ti].add(f); } else full = false;
      }
      fieldSum[ci] += cnt;
      if (full) { fullCount[ci]++; if (explainedBy[ti] < 0) explainedBy[ti] = ci; }
      if (cnt > bestCnt) { bestCnt = cnt; closest[ti] = ci; }
    });
  });

  // 最接近的慣例組合：整盤一致題數最多 → 欄位一致總數最多 → 列舉順序（預設在前）
  let bestIdx = 0;
  for (let ci = 1; ci < combos.length; ci++) {
    if (fullCount[ci] > fullCount[bestIdx] || (fullCount[ci] === fullCount[bestIdx] && fieldSum[ci] > fieldSum[bestIdx])) bestIdx = ci;
  }

  function evaluate(ci) {
    const conv = combos[ci];
    const perField = {};
    for (const f of compared) perField[f] = { k: 0, n: 0 };
    const strata = {};
    let fullK = 0;
    const mism = [];
    tasks.forEach((t, ti) => {
      const vals = ansVals[ti];
      const ref = refCache.get(`${ti}|${ci}`) ?? refValues(t, conv);
      const civ = civilLunar(t.input);
      const civVals = { lunar: fieldValue(civ, 'lunar'), yearGanZhi: civ.yearGanZhi };
      let full = vals !== null;
      const diffs = [];
      for (const i of cIdx) {
        const f = FIELDS[i];
        if (!vals) { perField[f].n++; continue; } // 沒答：每個比較欄位都算錯
        const v = vals[i];
        if (v === null) { full = false; diffs.push({ field: f, expected: ref[i], got: null, kind: 'not-provided' }); continue; }
        perField[f].n++;
        const ok = v === ref[i] || (LENIENT_CIVIL.has(f) && v === civVals[f]);
        if (ok) perField[f].k++;
        else {
          full = false;
          diffs.push({ field: f, expected: ref[i], got: v, kind: anyFieldMatch[ti].has(f) ? 'convention' : 'unexplained' });
        }
      }
      strata[t.stratum] ??= { k: 0, n: 0 };
      strata[t.stratum].n++;
      if (full) { fullK++; strata[t.stratum].k++; } else {
        mism.push({
          id: t.id,
          stratum: t.stratum,
          input: t.input,
          answered: vals !== null,
          status: vals === null ? 'unanswered' : explainedBy[ti] >= 0 ? 'convention' : 'unexplained',
          explainedBy: explainedBy[ti] >= 0 ? comboKeys[explainedBy[ti]] : null,
          closestCombo: comboKeys[closest[ti]],
          diffs: diffs.filter((d) => d.kind !== 'not-provided'),
          notProvided: diffs.filter((d) => d.kind === 'not-provided').map((d) => d.field),
        });
      }
    });
    const fieldRates = {};
    for (const f of compared) fieldRates[f] = wilson(perField[f].k, perField[f].n);
    const groupRates = {};
    for (const [g, fs_] of Object.entries(FIELD_GROUPS)) {
      const use = fs_.filter((f) => compared.includes(f));
      if (!use.length) continue;
      let k = 0; let n = 0;
      for (const f of use) { k += perField[f].k; n += perField[f].n; }
      groupRates[g] = wilson(k, n);
    }
    const strataRates = {};
    for (const s of Object.keys(strata).sort()) strataRates[s] = wilson(strata[s].k, strata[s].n);
    return {
      combo: comboKeys[ci],
      description: describeConventions(conv),
      fullChart: wilson(fullK, tasks.length),
      strata: strataRates,
      fieldGroups: groupRates,
      fields: fieldRates,
      mismatchCount: mism.length,
      mismatchStatus: {
        convention: mism.filter((m) => m.status === 'convention').length,
        unexplained: mism.filter((m) => m.status === 'unexplained').length,
        unanswered: mism.filter((m) => m.status === 'unanswered').length,
      },
      mismatches: mism,
    };
  }

  // 各維度邊際分析：其他維度固定在最佳組合，只換這一維
  const marginal = {};
  for (const dim of Object.keys(DIMENSIONS)) {
    marginal[dim] = {};
    for (const v of DIMENSIONS[dim]) {
      const k = conventionKey({ ...combos[bestIdx], [dim]: v });
      marginal[dim][v] = fullCount[comboIndex.get(k)];
    }
  }

  const def = evaluate(defaultIdx);
  const best = bestIdx === defaultIdx ? def : evaluate(bestIdx);
  const coverageOut = {};
  for (const f of FIELDS) coverageOut[f] = { provided: coverage[f], of: tasks.length, rate: Math.round((coverage[f] / tasks.length) * 10000) / 10000 };
  const invalidOut = Object.fromEntries(Object.entries(invalid).filter(([, v]) => v > 0));
  const explainable = explainedBy.filter((x) => x >= 0).length;

  return {
    system: name,
    tasks: tasks.length,
    answered: tasks.length - missing - errored,
    missing,
    errored,
    duplicateIds: duplicates,
    unknownIds,
    comparedFields: compared,
    notComparedFields: FIELDS.filter((f) => !compared.includes(f)),
    coverage: coverageOut,
    invalidValues: invalidOut,
    conventionsTried: combos.length,
    fullChartExplainableByAnyConvention: wilson(explainable, tasks.length),
    marginalByDimension: marginal,
    default: def,
    closest: best,
  };
}

function pct(w) {
  if (!w || w.rate === null) return '—';
  return `${(w.rate * 100).toFixed(1)}%（${w.k}/${w.n}，95% CI ${(w.lo * 100).toFixed(1)}–${(w.hi * 100).toFixed(1)}%）`;
}

export function toMarkdown(rep, { maxList = 60 } = {}) {
  const L = [];
  L.push(`# ${rep.system} 計分報告`, '');
  L.push(`- 題數 ${rep.tasks}，有答 ${rep.answered}，缺題 ${rep.missing}，錯誤 ${rep.errored}`);
  L.push(`- 比較欄位（${rep.comparedFields.length} 個）：${rep.comparedFields.join('、')}`);
  if (rep.notComparedFields.length) L.push(`- 未提供而不比較的欄位：${rep.notComparedFields.join('、')}`);
  if (Object.keys(rep.invalidValues).length) L.push(`- 格式無效的值（算錯）：${JSON.stringify(rep.invalidValues)}`);
  L.push(`- 嘗試的慣例組合：${rep.conventionsTried} 種；有任一組合能整盤解釋的題：${pct(rep.fullChartExplainableByAnyConvention)}`, '');
  for (const [title, ev] of [['預設慣例', rep.default], ['最接近的慣例', rep.closest]]) {
    L.push(`## ${title}`, '', `組合：\`${ev.combo}\``, '', ev.description, '');
    L.push(`- 整盤完全一致：${pct(ev.fullChart)}`);
    L.push(`- 不一致 ${ev.mismatchCount} 題：慣例可解釋 ${ev.mismatchStatus.convention}、無法以已知慣例解釋 ${ev.mismatchStatus.unexplained}、沒答 ${ev.mismatchStatus.unanswered}`, '');
    L.push('| 分層 | 整盤一致 |', '|---|---|');
    for (const [s, w] of Object.entries(ev.strata)) L.push(`| ${s} | ${pct(w)} |`);
    L.push('', '| 欄位群 | 一致率 |', '|---|---|');
    for (const [g, w] of Object.entries(ev.fieldGroups)) L.push(`| ${g} | ${pct(w)} |`);
    L.push('', '| 欄位 | 一致率 |', '|---|---|');
    for (const [f, w] of Object.entries(ev.fields)) L.push(`| ${f} | ${pct(w)} |`);
    L.push('');
  }
  L.push('## 各維度邊際分析（其他維度固定在最接近組合，整盤一致題數）', '');
  for (const [dim, m] of Object.entries(rep.marginalByDimension)) {
    L.push(`- ${dim}：${Object.entries(m).map(([v, n]) => `${v}=${n}`).join('，')}`);
  }
  L.push('', `## 不一致題目（相對最接近的慣例，列前 ${maxList} 題；完整清單見 JSON）`, '');
  L.push('| id | 分層 | 輸入 | 判定 | 差異欄位（期望→實得，類型） |', '|---|---|---|---|---|');
  for (const m of rep.closest.mismatches.slice(0, maxList)) {
    const inp = `${m.input.date} ${m.input.time} ${m.input.gender === 'male' ? '男' : '女'}`;
    const d = m.diffs.map((x) => `${x.field}: ${x.expected}→${x.got ?? '∅'}（${x.kind === 'convention' ? '慣例' : x.kind === 'unexplained' ? '無法解釋' : x.kind}）`).join('；');
    L.push(`| ${m.id} | ${m.stratum} | ${inp} | ${m.status} | ${d} |`);
  }
  L.push('');
  return L.join('\n');
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const resultsFile = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));
  if (!resultsFile) {
    console.error('用法：node score.mjs results/<系統>.json [--tasks data/tasks.json] [--name 名稱] [--out x.json] [--md x.md] [--quiet]');
    process.exit(2);
  }
  const tasksFile = opt('--tasks', path.join(ROOT, 'data', 'tasks.json'));
  const name = opt('--name', path.basename(resultsFile).replace(/\.json$/, ''));
  const { tasks } = JSON.parse(fs.readFileSync(tasksFile, 'utf8'));
  const raw = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
  const results = Array.isArray(raw) ? raw : raw.results;
  if (!Array.isArray(results)) { console.error('結果檔須為陣列，或含 results 陣列的物件'); process.exit(2); }
  const rep = scoreSystem({ tasks, results, name });
  rep.inputs = { tasksSha256: sha256(tasksFile), resultsSha256: sha256(resultsFile) };
  const outJson = opt('--out', path.join(ROOT, 'reports', `${name}.json`));
  const outMd = opt('--md', path.join(ROOT, 'reports', `${name}.md`));
  fs.mkdirSync(path.dirname(outJson), { recursive: true });
  fs.mkdirSync(path.dirname(outMd), { recursive: true });
  fs.writeFileSync(outJson, `${JSON.stringify(rep, null, 1)}\n`);
  fs.writeFileSync(outMd, toMarkdown(rep));
  if (!args.includes('--quiet')) {
    console.log(`${name}: 比較 ${rep.comparedFields.length} 欄`);
    console.log(`  預設慣例 整盤一致 ${pct(rep.default.fullChart)}`);
    console.log(`  最接近慣例 ${rep.closest.combo}`);
    console.log(`  最接近慣例 整盤一致 ${pct(rep.closest.fullChart)}`);
    console.log(`  報告：${outJson}、${outMd}`);
  }
}
