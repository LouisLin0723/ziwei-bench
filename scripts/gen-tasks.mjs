// 產生題庫 data/tasks.json。種子固定，重跑結果逐位元相同（測試會檢查）。
// 用法：node scripts/gen-tasks.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rngFromSeed } from '../lib/prng.mjs';
import { lunarMonths, addDays, dayIndex, solarToLunar, isSupportedDate } from '../lib/calendar.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SEED = 'ziwei-bench/v1';
const OUT = path.join(ROOT, 'data', 'tasks.json');

const pad = (n, w = 2) => String(n).padStart(w, '0');
const hhmm = (minute) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
const dateFromIndex = (i) => {
  const d = new Date(i * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export function generateTasks() {
  const tasks = [];
  const seen = new Set();
  const months = lunarMonths();

  function push(stratum, prefix, n, date, time, gender, meta) {
    const key = `${date}|${time}|${gender}`;
    if (seen.has(key)) return false;
    if (!isSupportedDate(date)) throw new Error(`題目日期超出曆表: ${date}`);
    // 晚子時換日派需要次日也在曆表內
    if (time.startsWith('23:') && !isSupportedDate(addDays(date, 1))) return false;
    seen.add(key);
    tasks.push({ id: `${prefix}-${pad(n, 4)}`, stratum, input: { date, time, gender }, meta });
    return true;
  }
  const gender = (rng) => (rng.next() < 0.5 ? 'male' : 'female');
  const randDate = (rng, from, to) => dateFromIndex(rng.int(dayIndex(from), dayIndex(to)));

  // 1. 一般：400 題，1930–2030，全天時刻均勻
  {
    const rng = rngFromSeed(`${SEED}:general`);
    let n = 0;
    while (n < 400) {
      const date = randDate(rng, '1930-01-01', '2030-12-31');
      if (push('general', 'GEN', n + 1, date, hhmm(rng.int(0, 1439)), gender(rng), {})) n++;
    }
  }

  // 2. 閏月出生：200 題，閏月初一到三十輪流（每個日數 6～7 題，含十五、十六），閏月年份 1901–2100 分散
  //    時刻限 00:00–22:59，避免晚子時換日把日期推出閏月而混淆。
  {
    const rng = rngFromSeed(`${SEED}:leap`);
    const leapMonths = rng.shuffle(months.filter((m) => m.leap && m.complete));
    let ptr = 0;
    let n = 0;
    let i = 0;
    while (n < 200) {
      const day = (i % 30) + 1;
      let m = null;
      for (let tries = 0; tries < leapMonths.length; tries++) {
        const cand = leapMonths[ptr % leapMonths.length];
        ptr++;
        if (cand.length >= day) { m = cand; break; }
      }
      const date = addDays(m.start, day - 1);
      if (push('leap', 'LEAP', n + 1, date, hhmm(rng.int(0, 1379)), gender(rng),
        { lunarTarget: { year: m.year, month: m.month, day, leap: true } })) { n++; i++; }
    }
  }

  // 3. 子時：200 題，晚子 23:00–23:59 與早子 00:00–00:59 各 100，日期 1930–2030
  {
    const rng = rngFromSeed(`${SEED}:zi`);
    let n = 0;
    while (n < 200) {
      const late = n % 2 === 0;
      const date = randDate(rng, '1930-01-01', '2030-12-31');
      const minute = late ? rng.int(23 * 60, 23 * 60 + 59) : rng.int(0, 59);
      if (push('zi', 'ZI', n + 1, date, hhmm(minute), gender(rng), { zi: late ? 'late' : 'early' })) n++;
    }
  }

  // 4. 月界與年界：200 題 = 除夕 40、正月初一 40、其他月初一 60、其他月底 60；年份 1901–2100
  //    時刻限 00:00–22:59（晚子時與月界的交互已由子時分層涵蓋）。
  {
    const rng = rngFromSeed(`${SEED}:boundary`);
    const complete = months.filter((m) => m.complete);
    const newYears = months.filter((m) => m.month === 1 && !m.leap).map((m) => m.start);
    const pools = [
      ['除夕', 40, newYears.map((d) => addDays(d, -1)).filter(isSupportedDate)],
      ['正月初一', 40, newYears],
      ['月初一', 60, months.filter((m) => !(m.month === 1 && !m.leap)).map((m) => m.start)],
      ['月底', 60, complete.filter((m) => !(m.month === 12 && !m.leap)).map((m) => addDays(m.start, m.length - 1))],
    ];
    let n = 0;
    for (const [kind, count, pool] of pools) {
      const order = rng.shuffle(pool);
      let k = 0;
      for (const date of order) {
        if (k >= count) break;
        if (push('boundary', 'BND', n + 1, date, hhmm(rng.int(0, 1379)), gender(rng), { kind })) { n++; k++; }
      }
      if (k < count) throw new Error(`月界分層 ${kind} 題數不足`);
    }
  }

  // 5. 遠年份：200 題 = 1901–1929 100 題、2071–2100 100 題，全天時刻均勻
  {
    const rng = rngFromSeed(`${SEED}:far`);
    let n = 0;
    for (const [from, to, tag] of [['1901-01-20', '1929-12-31', '1901-1929'], ['2071-01-01', '2100-12-31', '2071-2100']]) {
      let k = 0;
      while (k < 100) {
        const date = randDate(rng, from, to);
        if (push('far', 'FAR', n + 1, date, hhmm(rng.int(0, 1439)), gender(rng), { range: tag })) { n++; k++; }
      }
    }
  }

  // 自我檢查
  for (const t of tasks) {
    if (t.stratum === 'leap') {
      const l = solarToLunar(t.input.date);
      const g = t.meta.lunarTarget;
      if (!l.leap || l.year !== g.year || l.month !== g.month || l.day !== g.day) throw new Error(`閏月題錯誤 ${t.id}`);
    }
  }
  const counts = {};
  for (const t of tasks) counts[t.stratum] = (counts[t.stratum] ?? 0) + 1;
  return {
    name: 'ziwei-bench 紫微斗數排盤工具對照評測 題庫',
    version: 1,
    seed: SEED,
    generator: 'scripts/gen-tasks.mjs',
    timeBasis: '輸入為北京時間（UTC+8）鐘錶時間；不做真太陽時、不做夏令時（日光節約時間）校正。',
    calendarSource: '香港天文台公曆與農曆日期對照表（見 data/hko/SOURCE.md）',
    counts,
    total: tasks.length,
    tasks,
  };
}

export function serialize(obj) {
  return `${JSON.stringify(obj, null, 1)}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const text = serialize(generateTasks());
  if (process.argv.includes('--check')) {
    const old = fs.readFileSync(OUT, 'utf8');
    if (old !== text) { console.error('data/tasks.json 與重新產生的結果不同'); process.exit(1); }
    console.log('data/tasks.json 可由種子重產，內容一致');
  } else {
    fs.writeFileSync(OUT, text);
    console.log(`寫入 ${OUT}`);
  }
}
