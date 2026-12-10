// 對照組：大模型不用任何工具、憑記憶排盤。原始回答存 raw/<系統>/<id>.json，轉成統一格式寫 results/<系統>.json。
// 用法：node scripts/run-llm.mjs [--every 10] [--system llm-notools-qwen] [--base http://127.0.0.1:18481/v1] [--model x] [--offline]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAR_KEYS, getInput, emptyChart, toTrad, BRANCHES, juNum } from '../adapters/_common.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const SYS = opt('--system', 'llm-notools-qwen');
const BASE = opt('--base', 'http://127.0.0.1:18481/v1');
const MODEL = opt('--model', 'qwen4-35b-a3b');
const EVERY = Number(opt('--every', '10'));
const offline = argv.includes('--offline');

let tasks = JSON.parse(readFileSync(opt('--tasks', join(ROOT, 'data', 'tasks.json')), 'utf8'));
if (!Array.isArray(tasks)) tasks = tasks.tasks;
tasks = tasks.filter((_, i) => i % EVERY === 0);

const rawDir = join(ROOT, 'raw', SYS);
mkdirSync(rawDir, { recursive: true });
mkdirSync(join(ROOT, 'results'), { recursive: true });

const prompt = (i) => `請不要使用任何工具或外部資料，憑你自己的知識排一張紫微斗數本命盤（《紫微斗數全書》三合派慣例）。
出生資料：公曆 ${i.date} ${i.time}（北京時間，不做真太陽時、不做夏令時），${i.gender === 'male' ? '男' : '女'}。
只輸出一個 JSON 物件，不要其他文字。地支用「子丑寅卯辰巳午未申酉戌亥」，星名用繁體：
{"lunar":{"year":數字,"month":數字,"day":數字,"leap":true或false},"yearGanZhi":"干支","hourBranch":"地支","mingGong":"地支","shenGong":"地支","wuxingJu":2到6的數字,
"stars":{${STAR_KEYS.map((k) => `"${k}":"地支"`).join(',')}},
"sihua":{"祿":"星名","權":"星名","科":"星名","忌":"星名"},"daxian":{"startAge":數字,"direction":"順或逆"}}`;

function toCanonical(text, task) {
  const c = emptyChart(task.id);
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return { id: task.id, error: 'no_json' };
  let j;
  try { j = JSON.parse(m[0]); } catch { return { id: task.id, error: 'bad_json' }; }
  const br = (x) => (BRANCHES.includes(String(x || '').trim()) ? String(x).trim() : 'MISSING');
  c.lunar = j.lunar ? { year: Number(j.lunar.year), month: Number(j.lunar.month), day: Number(j.lunar.day), leap: !!j.lunar.leap } : null;
  c.yearGanZhi = j.yearGanZhi ?? null;
  c.hourBranch = j.hourBranch ? br(j.hourBranch) : null;
  c.mingGong = br(j.mingGong);
  c.shenGong = br(j.shenGong);
  c.wuxingJu = j.wuxingJu == null ? 'MISSING' : juNum(String(j.wuxingJu));
  for (const k of STAR_KEYS) c.stars[k] = br(j.stars?.[k] ?? j.stars?.[k.replace('機', '机')]);
  for (const k of ['祿', '權', '科', '忌']) c.sihua[k] = j.sihua?.[k] ? toTrad(j.sihua[k]) : 'MISSING';
  if (j.daxian) c.daxian = { startAge: Number(j.daxian.startAge), direction: toTrad(j.daxian.direction) };
  return c;
}

const out = [];
let n = 0;
for (const t of tasks) {
  const h = createHash('sha1').update(JSON.stringify(t.input)).digest('hex').slice(0, 8);
  const f = join(rawDir, `${t.id}-${h}.json`);
  let text = existsSync(f) ? readFileSync(f, 'utf8') : null;
  if (!text && !offline) {
    try {
      const r = await fetch(`${BASE}/chat/completions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: prompt(getInput(t)) }], max_tokens: Number(opt('--max-tokens', '12000')), temperature: 0, ...(argv.includes('--no-think') ? { chat_template_kwargs: { enable_thinking: false } } : {}) }),
        signal: AbortSignal.timeout(1800000),
      });
      const j = await r.json();
      text = j.choices?.[0]?.message?.content || '';
      // 只有真的有回答才存快取；沒回答（例如推理用完額度）記成錯誤檔，算沒答
      if (text) writeFileSync(f, text);
      else writeFileSync(join(rawDir, `${t.id}-${h}.error.txt`), 'finish_reason=' + (j.choices?.[0]?.finish_reason ?? '?') + ' usage=' + JSON.stringify(j.usage ?? {}));
    } catch (e) { writeFileSync(join(rawDir, `${t.id}-${h}.error.txt`), String(e.message)); }
  }
  out.push(text ? toCanonical(text, t) : { id: t.id, error: 'no_output' });
  if (++n % 10 === 0) console.log(`${n}/${tasks.length}`);
}
writeFileSync(join(ROOT, 'results', `${SYS}.json`), JSON.stringify(out, null, 1));
console.log(`${SYS}: ${tasks.length} 題（每 ${EVERY} 題抽 1）；寫入 results/${SYS}.json`);
