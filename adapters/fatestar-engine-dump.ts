// FateStar 的原始輸出怎麼來的：放進 FateStar 單一倉庫的 packages/ziwei-mcp/ 後執行（需要該倉庫的原始碼，非公開）。
// 它直接呼叫與正式站同一版本的 ziwei_chart 工具（不經網路），每題一檔；正式站 MCP 抽查 60 題輸出完全相同（raw/fatestar-live）。
// 用法：npx tsx fatestar-engine-dump.ts <data/tasks.json> <輸出目錄>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { ziweiChartTool } from "./src/tools";
const [tasksPath, outDir] = process.argv.slice(2);
let tasks: any = JSON.parse(readFileSync(tasksPath, "utf8"));
if (!Array.isArray(tasks)) tasks = tasks.tasks;
mkdirSync(outDir, { recursive: true });
let ok = 0, bad = 0;
for (const t of tasks) {
  const i = t.input || t;
  const date = i.solar || i.date || i.solarDate || i.birthDate;
  const time = i.time || i.clock || i.birthTime || "00:00";
  const g = String(i.gender ?? i.sex ?? "").toLowerCase();
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  try {
    const r = ziweiChartTool.run({ year: y, month: m, day: d, hour: hh, minute: mm, gender: /^(m|male|男)/.test(g) ? "male" : "female" } as any);
    writeFileSync(`${outDir}/${t.id}.json`, JSON.stringify(r, null, 2)); ok++;
  } catch (e: any) { writeFileSync(`${outDir}/${t.id}.error.txt`, String(e?.message || e)); bad++; }
}
console.log(`ok=${ok} bad=${bad}`);
