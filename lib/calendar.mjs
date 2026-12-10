// 公曆 → 農曆轉換。唯一資料來源：香港天文台「公曆與農曆日期對照表」(1901–2100) 純文字檔，
// 存於 data/hko/T{年}c.txt（UTF-8 含 BOM、CRLF）。來源網址與下載日期見 data/hko/SOURCE.md。
//
// 檔案每行格式：「1901年02月19日    正月    星期二    雨水」（2011 年起為「2011年2月3日」不補零）
//   第二欄若是月名（正月…十二月，閏月前加「閏」），表示該日為該月初一；
//   否則為日名（初二…三十）。
//
// 1901 年檔開頭（1901-01-01～01-19）屬於上一農曆月，但表內沒有該月月名，
// 為避免推測，本模組不支援 1901-01-20（庚子年十二月初一）以前的日期。
// 2100-12-31 為十二月初一，之後沒有資料，故最後一個「完整月份」是 2100 年十二月之前的十一月。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const HKO_DIR = path.join(HERE, '..', 'data', 'hko');
export const FIRST_YEAR = 1901;
export const LAST_YEAR = 2100;
export const FIRST_SUPPORTED_DATE = '1901-01-20';
export const LAST_SUPPORTED_DATE = '2100-12-31';

const MONTH_NAMES = {
  '正月': 1, '二月': 2, '三月': 3, '四月': 4, '五月': 5, '六月': 6,
  '七月': 7, '八月': 8, '九月': 9, '十月': 10, '十一月': 11, '十二月': 12,
};

const DAY_NAMES = {};
['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
  .forEach((n, i) => { DAY_NAMES[n] = i + 1; });

// 1901–2010 年檔月日補零（01月01日），2011 年起不補零（1月1日），兩種都接受。
const LINE_RE = /^(\d{4})年(\d{1,2})月(\d{1,2})日\s+(\S+)/;

let TABLE = null;   // Map 'YYYY-MM-DD' -> { year, month, day, leap }
let MONTHS = null;  // [{ year, month, leap, start, length, complete }]

function parseYearFile(y) {
  const file = path.join(HKO_DIR, `T${y}c.txt`);
  const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const rows = [];
  for (const raw of text.split(/\r?\n/)) {
    const m = LINE_RE.exec(raw.trim());
    if (!m) continue;
    const [, yy, mm, dd, tok] = m;
    if (Number(yy) !== y) throw new Error(`T${y}c.txt 出現他年日期: ${raw}`);
    rows.push({ date: `${yy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`, tok });
  }
  return rows;
}

function load() {
  if (TABLE) return;
  TABLE = new Map();
  MONTHS = [];
  let cur = null;          // 目前農曆月 { year, month, leap, start, length }
  let lunarYear = null;
  let expectDay = null;
  let prevDate = null;
  for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
    for (const { date, tok } of parseYearFile(y)) {
      if (prevDate && addDays(prevDate, 1) !== date) {
        throw new Error(`HKO 表日期不連續: ${prevDate} → ${date}`);
      }
      prevDate = date;
      let monthTok = tok;
      let leap = false;
      if (monthTok.startsWith('閏')) { leap = true; monthTok = monthTok.slice(1); }
      if (MONTH_NAMES[monthTok] !== undefined) {
        const month = MONTH_NAMES[monthTok];
        if (cur) { cur.complete = true; MONTHS.push(cur); }
        if (lunarYear === null) {
          // 第一個月名：1901-01-20 十二月（庚子年）。
          if (date !== '1901-01-20' || month !== 12 || leap) {
            throw new Error(`預期 1901-01-20 為十二月初一，實得 ${date} ${tok}`);
          }
          lunarYear = 1900;
        } else if (month === 1 && !leap) {
          lunarYear += 1;
          if (Number(date.slice(0, 4)) !== lunarYear) {
            throw new Error(`正月初一 ${date} 不在公曆 ${lunarYear} 年`);
          }
        } else {
          // 月序檢查：非閏月須為上月 +1；閏月須與上月同號。
          const want = leap ? cur.month : (cur.month % 12) + 1;
          if (month !== want || (leap && cur.leap)) {
            throw new Error(`月序異常 ${date}: ${tok}（上一月 ${cur.leap ? '閏' : ''}${cur.month}）`);
          }
        }
        cur = { year: lunarYear, month, leap, start: date, length: 0, complete: false };
        expectDay = 1;
      } else if (DAY_NAMES[tok] !== undefined) {
        if (cur === null) continue; // 1901-01-01～01-19：不支援
        if (DAY_NAMES[tok] !== expectDay) {
          throw new Error(`日序異常 ${date}: ${tok}，預期第 ${expectDay} 日`);
        }
      } else {
        throw new Error(`無法辨識的農曆欄位 ${date}: ${tok}`);
      }
      cur.length = expectDay;
      TABLE.set(date, { year: cur.year, month: cur.month, day: expectDay, leap: cur.leap });
      expectDay += 1;
    }
  }
  if (cur) { cur.complete = false; MONTHS.push(cur); } // 2100-12-31 開始的十二月不完整
}

/** 公曆日期字串 'YYYY-MM-DD' → 農曆 { year, month, day, leap }。year 為農曆年（正月初一換年）。 */
export function solarToLunar(date) {
  load();
  const r = TABLE.get(date);
  if (!r) throw new RangeError(`日期不在支援範圍（${FIRST_SUPPORTED_DATE}～${LAST_SUPPORTED_DATE}）: ${date}`);
  return { ...r };
}

export function isSupportedDate(date) {
  load();
  return TABLE.has(date);
}

/** 全部農曆月（含首尾），依時間排序。complete=false 表示表內資料不完整的月份。 */
export function lunarMonths() {
  load();
  return MONTHS.map((m) => ({ ...m }));
}

/** 農曆 → 公曆（僅限表內完整月份）。 */
export function lunarToSolar(year, month, day, leap = false) {
  load();
  const m = MONTHS.find((x) => x.year === year && x.month === month && x.leap === leap);
  if (!m || day < 1 || day > m.length) throw new RangeError(`無此農曆日期 ${year}-${leap ? '閏' : ''}${month}-${day}`);
  return addDays(m.start, day - 1);
}

export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d) + n * 86400000;
  const x = new Date(t);
  const p = (v, w = 2) => String(v).padStart(w, '0');
  return `${p(x.getUTCFullYear(), 4)}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}`;
}

export function dayIndex(date) {
  const [y, m, d] = date.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}
