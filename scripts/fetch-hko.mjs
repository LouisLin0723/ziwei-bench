// 下載香港天文台公曆農曆對照表（1901–2100）到 data/hko/，並用 data/hko/SHA256SUMS 逐檔校驗。
// 公開倉庫不附原檔（著作權屬香港天文台），第一次使用前先跑：node scripts/fetch-hko.mjs
// 已存在且校驗相符的檔案不會重下載。每檔之間間隔 300 毫秒。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'hko');
const sums = readFileSync(join(DIR, 'SHA256SUMS'), 'utf8').trim().split('\n').map((l) => l.trim().split(/\s+/));
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
let ok = 0, fetched = 0, bad = 0;
for (const [want, name] of sums) {
  const f = join(DIR, name);
  if (existsSync(f) && sha(readFileSync(f)) === want) { ok++; continue; }
  const url = `https://www.hko.gov.hk/tc/gts/time/calendar/text/files/${name}`;
  const r = await fetch(url, { headers: { 'User-Agent': 'ziwei-bench (+https://github.com/LouisLin0723/ziwei-bench)' } });
  const buf = Buffer.from(await r.arrayBuffer());
  if (!r.ok || sha(buf) !== want) { bad++; console.error(`校驗不符或下載失敗：${name}（HTTP ${r.status}）`); continue; }
  writeFileSync(f, buf);
  fetched++;
  await new Promise((res) => setTimeout(res, 300));
}
console.log(`香港天文台對照表：已有 ${ok}、新下載 ${fetched}、失敗 ${bad}（共 ${sums.length}）`);
if (bad) process.exit(1);
