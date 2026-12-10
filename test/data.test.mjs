import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateTasks, serialize } from '../scripts/gen-tasks.mjs';
import { buildReference, serializeCharts } from '../scripts/gen-reference.mjs';
import { solarToLunar } from '../lib/calendar.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tasksFile = path.join(ROOT, 'data', 'tasks.json');
const data = JSON.parse(fs.readFileSync(tasksFile, 'utf8'));
const { tasks } = data;

test('題庫可由固定種子逐位元重產', () => {
  assert.equal(serialize(generateTasks()), fs.readFileSync(tasksFile, 'utf8'));
});

test('題庫分層題數與 id 唯一', () => {
  assert.deepEqual(data.counts, { general: 400, leap: 200, zi: 200, boundary: 200, far: 200 });
  assert.equal(tasks.length, 1200);
  assert.equal(new Set(tasks.map((t) => t.id)).size, 1200);
  assert.equal(new Set(tasks.map((t) => `${t.input.date}|${t.input.time}|${t.input.gender}`)).size, 1200);
});

test('一般分層：1930–2030', () => {
  for (const t of tasks.filter((x) => x.stratum === 'general')) {
    const y = Number(t.input.date.slice(0, 4));
    assert.ok(y >= 1930 && y <= 2030);
  }
});

test('閏月分層：全部落在閏月，初一到三十都有（含十五、十六），年份分散 1901–2100', () => {
  const leap = tasks.filter((x) => x.stratum === 'leap');
  const days = new Set();
  const years = new Set();
  for (const t of leap) {
    const l = solarToLunar(t.input.date);
    assert.equal(l.leap, true, t.id);
    assert.ok(!t.input.time.startsWith('23:'));
    days.add(l.day); years.add(l.year);
  }
  for (let d = 1; d <= 30; d++) assert.ok(days.has(d), `缺閏月第 ${d} 日`);
  assert.ok(years.size >= 50, `只有 ${years.size} 個閏月年`);
  assert.ok(Math.min(...years) < 1920 && Math.max(...years) > 2080);
});

test('子時分層：晚子、早子各 100', () => {
  const zi = tasks.filter((x) => x.stratum === 'zi');
  assert.equal(zi.filter((t) => t.input.time.startsWith('23:')).length, 100);
  assert.equal(zi.filter((t) => t.input.time.startsWith('00:')).length, 100);
});

test('月界分層：除夕 40、正月初一 40、月初一 60、月底 60，且日期確實在月界', () => {
  const b = tasks.filter((x) => x.stratum === 'boundary');
  const cnt = {};
  for (const t of b) {
    cnt[t.meta.kind] = (cnt[t.meta.kind] ?? 0) + 1;
    const l = solarToLunar(t.input.date);
    if (t.meta.kind === '正月初一') assert.ok(l.month === 1 && l.day === 1 && !l.leap);
    if (t.meta.kind === '月初一') assert.equal(l.day, 1);
    if (t.meta.kind === '除夕') assert.ok(l.month === 12 && (l.day === 29 || l.day === 30));
    if (t.meta.kind === '月底') assert.ok(l.day === 29 || l.day === 30);
  }
  assert.deepEqual(cnt, { 除夕: 40, 正月初一: 40, 月初一: 60, 月底: 60 });
});

test('遠年份分層：1901–1929 與 2071–2100 各 100', () => {
  const f = tasks.filter((x) => x.stratum === 'far');
  const early = f.filter((t) => Number(t.input.date.slice(0, 4)) <= 1929);
  const late = f.filter((t) => Number(t.input.date.slice(0, 4)) >= 2071);
  assert.equal(early.length, 100); assert.equal(late.length, 100);
});

test('參考答案 data/reference.json 與引擎重算一致', () => {
  assert.equal(serializeCharts(buildReference(tasks)), fs.readFileSync(path.join(ROOT, 'data', 'reference.json'), 'utf8'));
});
