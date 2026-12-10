// 跑某一系統的全部題目：原始輸出存 raw/<系統>/<id>.json（有就不重打），轉成統一格式寫 results/<系統>.json。
// 用法：node scripts/run-mcp.mjs <系統> [--limit N] [--ids a,b,c] [--interval-ms 1200] [--offline]
//   --offline：不打網路，只用 raw/ 既有檔重新轉換（例如 FateStar 由新加坡引擎離線產生的 raw）
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYSTEMS } from '../adapters/systems.mjs';
import { mcpSession } from '../adapters/_common.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const sysName = argv[0];
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const sys = SYSTEMS[sysName];
if (!sys) { console.error('未知系統，可用：' + Object.keys(SYSTEMS).join(', ')); process.exit(2); }

const tasksPath = opt('--tasks', join(ROOT, 'data', 'tasks.json'));
let tasks = JSON.parse(readFileSync(tasksPath, 'utf8'));
if (!Array.isArray(tasks)) tasks = tasks.tasks;
const ids = opt('--ids');
if (ids) { const set = new Set(ids.split(',')); tasks = tasks.filter((t) => set.has(String(t.id))); }
const limit = Number(opt('--limit', '0'));
if (limit) tasks = tasks.slice(0, limit);
const interval = Number(opt('--interval-ms', '1200'));
const offline = argv.includes('--offline');

const rawDir = join(ROOT, 'raw', sysName);
mkdirSync(rawDir, { recursive: true });
mkdirSync(join(ROOT, 'results'), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --workers N：同一系統開 N 條連線並行（每條之間仍間隔 interval），對方回應慢時用
const workers = Number(opt('--workers', '1'));
let fetched = 0, cached = 0, failed = 0;
const out = new Array(tasks.length);
let next = 0;
async function worker() {
  let client = null;
  while (next < tasks.length) {
    const i = next++;
    const t = tasks[i];
    // 快取檔名帶輸入內容的雜湊：題庫若改了同題號的輸入，不會誤用舊答案
    const h = createHash('sha1').update(JSON.stringify(t.input)).digest('hex').slice(0, 8);
    const f = join(rawDir, `${t.id}-${h}.json`);
    let text = existsSync(f) ? readFileSync(f, 'utf8') : null;
    if (text) cached++;
    if (!text && !offline) {
      for (let attempt = 1; attempt <= 3 && !text; attempt++) {
        try {
          if (!client) client = await mcpSession(sys.url, sys.headers);
          text = await sys.call?.(client, t) ?? await client.call(sys.tool, sys.args(t));
          writeFileSync(f, text);
          fetched++;
        } catch (e) {
          client = null;
          const msg = String(e.message);
          // 參數被對方拒絕（例如不支援的年份）是確定的結果，不重試
          const final = attempt === 3 || /-32602/.test(msg);
          if (final) { failed++; writeFileSync(join(rawDir, `${t.id}-${h}.error.txt`), msg); break; }
          await sleep(/HTTP 429/.test(msg) ? 20000 * attempt : interval * attempt * 2);
        }
      }
      await sleep(interval);
    }
    if (!text) { out[i] = { id: t.id, error: 'no_output' }; continue; }
    try { out[i] = sys.toCanonical(text, t); } catch (e) { out[i] = { id: t.id, error: 'parse: ' + e.message }; }
  }
}
await Promise.all(Array.from({ length: workers }, worker));
writeFileSync(join(ROOT, 'results', `${sysName}.json`), JSON.stringify(out, null, 1));
console.log(`${sysName}: ${tasks.length} 題；新抓 ${fetched}、快取 ${cached}、失敗 ${failed}；寫入 results/${sysName}.json`);
