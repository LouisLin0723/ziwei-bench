#!/usr/bin/env node
// iztro 轉接器：data/tasks.json → results/iztro.json（統一格式）
//
// 受測版本：node_modules/iztro（版本號寫進輸出檔旁的 results/iztro.meta.json）
// 呼叫方式：astro.bySolar(公曆日期, 時辰序, '男'|'女', fixLeap, 'zh-TW')
//   - 時辰序：iztro 用 0–12，0＝早子（00:00–00:59）、12＝晚子（23:00–23:59），其餘為 floor((時+1)/2)。
//     23 點的題目交給 iztro 的「晚子」選項，由 iztro 自行決定是否換日。
//   - fixLeap：用 iztro 預設值 true（README 範例亦為 true；實測不傳此參數與傳 true 結果相同）。
//   - 全域設定維持 iztro 預設（astro.getConfig()：algorithm=default、yearDivide=normal、dayDivide=forward）。
// 欄位來源：
//   lunar ← rawDates.lunarDate；yearGanZhi ← rawDates.chineseDate.yearly；hourBranch ← time（如「晚子時」→子）
//   mingGong ← earthlyBranchOfSoulPalace；shenGong ← earthlyBranchOfBodyPalace；wuxingJu ← fiveElementsClass
//   stars ← 各宮 majorStars + minorStars 的星名與該宮地支；sihua ← 上述星的 mutagen（生年四化）
//   daxian.startAge ← 各宮 decadal.range 起歲最小者；direction ← 第二大限宮相對第一大限宮的地支方向
// 轉接器不修正 iztro 的任何輸出。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { astro } from 'iztro';
import {
  emptyChart, normalizeStarName, normalizeBranch, normalizeJu, normalizeGanZhi, normalizeSihuaKey, STAR_NAMES,
} from '../lib/normalize.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

export function timeIndexOf(time) {
  const hh = Number(time.slice(0, 2));
  if (hh === 23) return 12;
  if (hh === 0) return 0;
  return Math.floor((hh + 1) / 2);
}

export function convert(task, { fixLeap = true } = {}) {
  const { date, time, gender } = task.input;
  const [y, m, d] = date.split('-').map(Number);
  const a = astro.bySolar(`${y}-${m}-${d}`, timeIndexOf(time), gender === 'male' ? '男' : '女', fixLeap, 'zh-TW');
  const c = emptyChart(task.id);

  const ld = a.rawDates?.lunarDate;
  if (ld) c.lunar = { year: ld.lunarYear, month: ld.lunarMonth, day: ld.lunarDay, leap: !!ld.isLeap };
  const yearly = a.rawDates?.chineseDate?.yearly;
  if (Array.isArray(yearly)) c.yearGanZhi = normalizeGanZhi(yearly.join(''));
  c.hourBranch = normalizeBranch(String(a.time ?? '').replace(/^[早晚]/u, '').replace(/[時时]$/u, ''));
  c.mingGong = normalizeBranch(a.earthlyBranchOfSoulPalace);
  c.shenGong = normalizeBranch(a.earthlyBranchOfBodyPalace);
  c.wuxingJu = normalizeJu(a.fiveElementsClass);

  const seen = {};
  for (const p of a.palaces) {
    const br = normalizeBranch(p.earthlyBranch);
    for (const s of [...p.majorStars, ...p.minorStars]) {
      // iztro 另有雜曜「天空」，地空另名「地空」，故不把天空當地空
      const n = normalizeStarName(s.name, { tianKongIsDiKong: false });
      if (!n) continue;
      if (seen[n] && seen[n] !== br) throw new Error(`${n} 出現在兩個宮位`);
      seen[n] = br;
      c.stars[n] = br;
      const key = normalizeSihuaKey(s.mutagen ?? '');
      if (key) {
        if (c.sihua[key] && c.sihua[key] !== n) throw new Error(`化${key} 重複`);
        c.sihua[key] = n;
      }
    }
  }

  const dec = a.palaces
    .map((p) => ({ start: p.decadal?.range?.[0], br: normalizeBranch(p.earthlyBranch) }))
    .filter((x) => Number.isInteger(x.start))
    .sort((p1, p2) => p1.start - p2.start);
  if (dec.length >= 2) {
    const B = '子丑寅卯辰巳午未申酉戌亥';
    const step = (B.indexOf(dec[1].br) - B.indexOf(dec[0].br) + 12) % 12;
    c.daxian = { startAge: dec[0].start, direction: step === 1 ? '順' : step === 11 ? '逆' : null };
  }
  return c;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k, dflt) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : dflt; };
  const tasksFile = opt('--tasks', path.join(ROOT, 'data', 'tasks.json'));
  const outFile = opt('--out', path.join(ROOT, 'results', 'iztro.json'));
  // --fix-leap false 只供交叉核對（NOTES-iztro.md）；正式結果用 iztro 預設 true
  const fixLeap = opt('--fix-leap', 'true') !== 'false';
  // --algorithm zhongzhou 同樣只供交叉核對；正式結果用 iztro 預設 algorithm=default
  const algorithm = opt('--algorithm', null);
  if (algorithm) astro.config({ algorithm });
  const { tasks } = JSON.parse(fs.readFileSync(tasksFile, 'utf8'));
  const out = [];
  let errors = 0;
  for (const t of tasks) {
    try { out.push(convert(t, { fixLeap })); } catch (e) { errors++; out.push({ id: t.id, error: String(e?.message ?? e) }); }
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, `[\n${out.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`);
  const meta = {
    system: 'iztro',
    version: require('iztro/package.json').version,
    call: `astro.bySolar(date, timeIndex, gender, ${fixLeap}, 'zh-TW')`,
    config: astro.getConfig ? astro.getConfig() : null,
    tasks: tasks.length,
    errors,
    stars: STAR_NAMES.length,
  };
  fs.writeFileSync(outFile.replace(/\.json$/, '.meta.json'), `${JSON.stringify(meta, null, 1)}\n`);
  console.log(`iztro ${meta.version}: ${tasks.length} 題，錯誤 ${errors}，寫入 ${outFile}`);
}
