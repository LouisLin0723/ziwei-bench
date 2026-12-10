// 慣例參數（流派分歧）。每個選項的出處見 CONVENTIONS.md。
// 預設組合以《紫微斗數全書》（維基文庫／古文島公開文本）為主；全書未明言之處另註。

export const DIMENSIONS = {
  // 閏月出生：命身宮與月系星（左輔、右弼）所用月份
  leap: ['next', 'same', 'split15'],
  // 晚子時（23:00–23:59）：排盤日期是否進到次日
  lateZi: ['nextDay', 'sameDay'],
  // 戊干化科
  sihuaWu: ['右弼', '太陽'],
  // 庚干 科、忌（祿＝太陽、權＝武曲 各版相同）
  sihuaGeng: ['陰同', '同陰', '府同', '同相'],
  // 壬干化科
  sihuaRen: ['天府', '左輔'],
  // 天魁天鉞
  kuiyue: ['A', 'B', 'C'],
  // 火星鈴星
  huoling: ['A', 'B'],
};

export const DEFAULT_CONVENTIONS = Object.freeze({
  leap: 'next',
  lateZi: 'nextDay',
  sihuaWu: '右弼',
  sihuaGeng: '陰同',
  sihuaRen: '天府',
  kuiyue: 'A',
  huoling: 'A',
});

export const DIMENSION_LABELS = {
  leap: { next: '閏月當下月', same: '閏月當本月', split15: '閏月十五日以前當本月、十六以後當下月' },
  lateZi: { nextDay: '晚子時日期加一天', sameDay: '晚子時日期不變' },
  sihuaWu: { 右弼: '戊干右弼化科', 太陽: '戊干太陽化科' },
  sihuaGeng: { 陰同: '庚干 陽武陰同', 同陰: '庚干 陽武同陰', 府同: '庚干 陽武府同', 同相: '庚干 陽武同相' },
  sihuaRen: { 天府: '壬干 梁紫府武', 左輔: '壬干 梁紫左武' },
  kuiyue: { A: '魁鉞A：甲戊庚丑未、辛午寅', B: '魁鉞B：甲戊丑未、庚辛午寅', C: '魁鉞C：辛魁寅鉞午（全書字面次序）' },
  huoling: { A: '火鈴A：依年支起子時順數', B: '火鈴B：iqing 訂正表（火鈴順逆分行）' },
};

/** 依固定順序列舉全部慣例組合；第一個必為預設組合。 */
export function enumerateConventions() {
  const keys = Object.keys(DIMENSIONS);
  const out = [];
  const rec = (i, acc) => {
    if (i === keys.length) { out.push({ ...acc }); return; }
    for (const v of DIMENSIONS[keys[i]]) rec(i + 1, { ...acc, [keys[i]]: v });
  };
  rec(0, {});
  // 預設組合排第一（各維度第一個選項即預設值，故 rec 產出的第一個就是預設）
  const k0 = conventionKey(DEFAULT_CONVENTIONS);
  if (conventionKey(out[0]) !== k0) throw new Error('預設組合必須是各維度的第一個選項');
  return out;
}

export function conventionKey(c) {
  return Object.keys(DIMENSIONS).map((k) => `${k}=${c[k]}`).join(',');
}

export function parseConventionKey(s) {
  const c = { ...DEFAULT_CONVENTIONS };
  for (const part of s.split(',')) {
    const [k, v] = part.split('=');
    if (!(k in DIMENSIONS) || !DIMENSIONS[k].includes(v)) throw new Error(`未知慣例 ${part}`);
    c[k] = v;
  }
  return c;
}

export function describeConventions(c) {
  return Object.keys(DIMENSIONS).map((k) => DIMENSION_LABELS[k][c[k]]).join('；');
}
