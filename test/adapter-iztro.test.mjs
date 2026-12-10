import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { timeIndexOf, convert } from '../adapters/iztro.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tasks = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'tasks.json'), 'utf8')).tasks;
const ref = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'reference.json'), 'utf8'));

test('iztro 時辰序：00 點早子 0、23 點晚子 12', () => {
  assert.equal(timeIndexOf('00:10'), 0);
  assert.equal(timeIndexOf('01:00'), 1);
  assert.equal(timeIndexOf('12:59'), 6);
  assert.equal(timeIndexOf('22:59'), 11);
  assert.equal(timeIndexOf('23:00'), 12);
});

test('iztro 轉接器輸出統一格式且無 null（GEN-0001：甲年、閏四月廿一，與預設參考答案應相同）', () => {
  const t = tasks.find((x) => x.id === 'GEN-0001');
  const c = convert(t);
  const r = ref.find((x) => x.id === 'GEN-0001');
  assert.deepEqual(c, r);
});
