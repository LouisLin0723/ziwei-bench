// 計分欄位定義：共 39 個欄位。值為 null／undefined 表示「未提供」。
import { STAR_NAMES, SIHUA_KEYS } from './engine.mjs';

export const FIELDS = [
  'lunar', 'yearGanZhi', 'hourBranch', 'mingGong', 'shenGong', 'wuxingJu',
  ...STAR_NAMES.map((n) => `stars.${n}`),
  ...SIHUA_KEYS.map((k) => `sihua.${k}`),
  'daxian.startAge', 'daxian.direction',
];

export const FIELD_GROUPS = {
  曆法: ['lunar', 'yearGanZhi', 'hourBranch'],
  命身局: ['mingGong', 'shenGong', 'wuxingJu'],
  十四主星: STAR_NAMES.slice(0, 14).map((n) => `stars.${n}`),
  輔煞: STAR_NAMES.slice(14).map((n) => `stars.${n}`),
  四化: SIHUA_KEYS.map((k) => `sihua.${k}`),
  大限: ['daxian.startAge', 'daxian.direction'],
};

/** 取欄位值並轉成可比較的字串；未提供回傳 null。 */
export function fieldValue(chart, field) {
  if (!chart) return null;
  if (field === 'lunar') {
    const l = chart.lunar;
    if (!l || l.year == null || l.month == null || l.day == null) return null;
    return `${l.year}-${l.leap ? '閏' : ''}${l.month}-${l.day}`;
  }
  const dot = field.indexOf('.');
  if (dot < 0) {
    const v = chart[field];
    return v === null || v === undefined ? null : String(v);
  }
  const obj = chart[field.slice(0, dot)];
  if (!obj) return null;
  const v = obj[field.slice(dot + 1)];
  return v === null || v === undefined ? null : String(v);
}
