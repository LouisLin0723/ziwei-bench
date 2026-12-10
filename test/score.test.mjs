import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreSystem, wilson } from '../score.mjs';
import { computeChart } from '../lib/engine.mjs';
import { DEFAULT_CONVENTIONS, conventionKey } from '../lib/conventions.mjs';
import { FIELDS } from '../lib/fields.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'tasks.json'), 'utf8')).tasks;
// 每層取 30 題，含庚、壬、戊年與閏月、晚子
const tasks = ['general', 'leap', 'zi', 'boundary', 'far'].flatMap((s) => all.filter((t) => t.stratum === s).slice(0, 30));
const charts = (conv) => tasks.map((t) => ({ id: t.id, ...computeChart(t.input, conv) }));

test('Wilson 95% 區間', () => {
  const w = wilson(50, 100);
  assert.equal(w.rate, 0.5); assert.equal(w.lo, 0.4038); assert.equal(w.hi, 0.5962);
  const z = wilson(0, 10);
  assert.equal(z.lo, 0); assert.ok(z.hi > 0.27 && z.hi < 0.28);
  assert.equal(wilson(0, 0).rate, null);
});

test('參考答案自評：預設慣例 100%，最接近慣例即預設', () => {
  const rep = scoreSystem({ tasks, results: charts(DEFAULT_CONVENTIONS), name: 'ref' });
  assert.equal(rep.default.fullChart.rate, 1);
  assert.equal(rep.closest.combo, conventionKey(DEFAULT_CONVENTIONS));
  assert.equal(rep.comparedFields.length, FIELDS.length);
  assert.equal(rep.default.mismatchCount, 0);
});

test('換一種慣例產出的答案：能辨認出所用組合，預設下的差異標為「慣例」', () => {
  const conv = { ...DEFAULT_CONVENTIONS, leap: 'split15', lateZi: 'sameDay', sihuaGeng: '府同', kuiyue: 'B' };
  const rep = scoreSystem({ tasks, results: charts(conv), name: 'alt' });
  assert.equal(rep.closest.fullChart.rate, 1);
  // 能被區分的維度要猜對（樣本內可能缺某些年干，故只檢查樣本內確實出現差異的維度）
  const got = Object.fromEntries(rep.closest.combo.split(',').map((x) => x.split('=')));
  assert.equal(got.lateZi, 'sameDay');
  assert.equal(got.leap, 'split15');
  assert.ok(rep.default.mismatches.every((m) => m.status === 'convention'));
});

test('null 欄位＝未提供：不進分母、報告涵蓋率；整盤只比有提供的欄位', () => {
  const res = charts(DEFAULT_CONVENTIONS).map((c) => ({ ...c, daxian: null, stars: { ...c.stars, 火星: null, 鈴星: null } }));
  const rep = scoreSystem({ tasks, results: res, name: 'partial' });
  assert.equal(rep.default.fullChart.rate, 1);
  assert.ok(!rep.comparedFields.includes('daxian.startAge'));
  assert.ok(!rep.comparedFields.includes('stars.火星'));
  assert.equal(rep.coverage['stars.火星'].provided, 0);
  assert.equal(rep.coverage['stars.紫微'].provided, tasks.length);
});

test('缺題與 error 算沒答；錯值算錯並分類為無法解釋', () => {
  const res = charts(DEFAULT_CONVENTIONS);
  res[0] = { id: res[0].id, error: 'timeout' };
  res.splice(1, 1); // 刪掉第二題
  res[2] = { ...res[2], stars: { ...res[2].stars, 紫微: res[2].stars['紫微'] === '子' ? '丑' : '子' } };
  const rep = scoreSystem({ tasks, results: res, name: 'broken' });
  assert.equal(rep.missing, 1); assert.equal(rep.errored, 1);
  assert.equal(rep.default.fullChart.k, tasks.length - 3);
  assert.equal(rep.default.fields['stars.紫微'].n, tasks.length);
  assert.equal(rep.default.fields['stars.紫微'].k, tasks.length - 3);
  const bad = rep.closest.mismatches.find((m) => m.id === tasks[3].id);
  assert.equal(bad.status, 'unexplained');
  assert.deepEqual(bad.diffs.map((d) => d.kind), ['unexplained']);
});

test('計分是確定性的：兩次結果完全相同', () => {
  const res = charts({ ...DEFAULT_CONVENTIONS, sihuaRen: '左輔' });
  const a = JSON.stringify(scoreSystem({ tasks, results: res, name: 'x' }));
  const b = JSON.stringify(scoreSystem({ tasks, results: res, name: 'x' }));
  assert.equal(a, b);
});
