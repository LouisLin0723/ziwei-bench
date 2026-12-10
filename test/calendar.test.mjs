import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solarToLunar, lunarToSolar, lunarMonths, addDays, isSupportedDate } from '../lib/calendar.mjs';

const L = (year, month, day, leap = false) => ({ year, month, day, leap });

test('已知日期：春節與閏月起點（香港天文台表）', () => {
  // 每一筆都是 HKO 表中的事實；這裡用來防止解析程式出錯
  assert.deepEqual(solarToLunar('1901-01-20'), L(1900, 12, 1));
  assert.deepEqual(solarToLunar('1901-02-18'), L(1900, 12, 30));
  assert.deepEqual(solarToLunar('1901-02-19'), L(1901, 1, 1));
  assert.deepEqual(solarToLunar('1984-02-02'), L(1984, 1, 1));
  assert.deepEqual(solarToLunar('2000-02-05'), L(2000, 1, 1));
  assert.deepEqual(solarToLunar('2023-01-22'), L(2023, 1, 1));
  assert.deepEqual(solarToLunar('2020-05-23'), L(2020, 4, 1, true));   // 2020 閏四月初一
  assert.deepEqual(solarToLunar('2023-03-22'), L(2023, 2, 1, true));   // 2023 閏二月初一
  assert.deepEqual(solarToLunar('2017-07-23'), L(2017, 6, 1, true));   // 2017 閏六月初一
  assert.deepEqual(solarToLunar('2023-06-09'), L(2023, 4, 22));
  assert.deepEqual(solarToLunar('2100-12-31'), L(2100, 12, 1));
});

test('1903 閏五月、2033 閏十一月存在（HKO 表）', () => {
  const ms = lunarMonths();
  assert.ok(ms.some((m) => m.year === 1903 && m.month === 5 && m.leap));
  assert.ok(ms.some((m) => m.year === 2033 && m.month === 11 && m.leap));
});

test('不支援 1901-01-20 以前與 2100 年以後', () => {
  assert.throws(() => solarToLunar('1901-01-19'), RangeError);
  assert.throws(() => solarToLunar('2101-01-01'), RangeError);
  assert.equal(isSupportedDate('1901-01-20'), true);
});

test('曆表結構：月長 29/30、每年 12 或 13 個月、每年至多一個閏月、無閏正月以外的異常', () => {
  const ms = lunarMonths();
  const byYear = new Map();
  for (const m of ms) {
    if (m.complete) assert.ok(m.length === 29 || m.length === 30, `${m.year}-${m.month} 長度 ${m.length}`);
    if (!byYear.has(m.year)) byYear.set(m.year, []);
    byYear.get(m.year).push(m);
  }
  for (let y = 1901; y <= 2099; y++) {
    const arr = byYear.get(y);
    assert.ok(arr.length === 12 || arr.length === 13, `${y} 年 ${arr.length} 個月`);
    assert.equal(arr.filter((m) => m.leap).length, arr.length - 12, `${y} 年閏月數`);
    // 月份依序 1..12，閏月緊接同號月之後
    const seq = arr.map((m) => m.month);
    assert.deepEqual([...new Set(seq)], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  }
  // 相鄰月份首尾相接
  for (let i = 1; i < ms.length; i++) {
    assert.equal(addDays(ms[i - 1].start, ms[i - 1].length), ms[i].start);
  }
});

test('lunarToSolar 與 solarToLunar 互逆（逐月抽查首尾日）', () => {
  for (const m of lunarMonths().filter((x) => x.complete)) {
    for (const d of [1, m.length]) {
      const s = lunarToSolar(m.year, m.month, d, m.leap);
      assert.deepEqual(solarToLunar(s), L(m.year, m.month, d, m.leap));
    }
  }
});

test('addDays 跨月跨年', () => {
  assert.equal(addDays('2000-02-28', 1), '2000-02-29');
  assert.equal(addDays('1900-02-28', 1), '1900-03-01');
  assert.equal(addDays('2030-12-31', 1), '2031-01-01');
  assert.equal(addDays('2031-01-01', -1), '2030-12-31');
});
