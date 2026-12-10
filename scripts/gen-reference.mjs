// 以預設慣例組合產生參考答案 data/reference.json（陣列，每題一筆統一格式，含 id）。
// 用法：node scripts/gen-reference.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeChart } from '../lib/engine.mjs';
import { DEFAULT_CONVENTIONS } from '../lib/conventions.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TASKS = path.join(ROOT, 'data', 'tasks.json');
const OUT = path.join(ROOT, 'data', 'reference.json');

export function buildReference(tasks) {
  return tasks.map((t) => ({ id: t.id, ...computeChart(t.input, DEFAULT_CONVENTIONS) }));
}

export function serializeCharts(arr) {
  // 每題一行，方便 diff
  return `[\n${arr.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { tasks } = JSON.parse(fs.readFileSync(TASKS, 'utf8'));
  const text = serializeCharts(buildReference(tasks));
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('data/reference.json 與引擎重算結果不同'); process.exit(1); }
    console.log('data/reference.json 與引擎重算結果一致');
  } else {
    fs.writeFileSync(OUT, text);
    console.log(`寫入 ${OUT}（${tasks.length} 題）`);
  }
}
