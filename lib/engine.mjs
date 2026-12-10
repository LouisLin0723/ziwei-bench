// 紫微斗數參考引擎。依《紫微斗數全書》卷二安星訣自行實作（條文與出處見 CONVENTIONS.md），
// 未參考任何既有排盤程式的原始碼。地支以 子=0 … 亥=11 編號，「順」＝編號遞增。

import { solarToLunar, addDays } from './calendar.mjs';
import { DEFAULT_CONVENTIONS } from './conventions.mjs';

export const STEMS = '甲乙丙丁戊己庚辛壬癸'.split('');
export const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'.split('');
export const STAR_NAMES = [
  '紫微', '天機', '太陽', '武曲', '天同', '廉貞',
  '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍',
  '左輔', '右弼', '文昌', '文曲', '天魁', '天鉞',
  '祿存', '擎羊', '陀羅', '火星', '鈴星', '地空', '地劫',
];
export const SIHUA_KEYS = ['祿', '權', '科', '忌'];
export const JU_NAMES = { 2: '水二局', 3: '木三局', 4: '金四局', 5: '土五局', 6: '火六局' };

const mod = (a, n) => ((a % n) + n) % n;

// 〈花甲納音歌〉六十甲子兩兩一組的納音五行（甲子乙丑海中金 … 壬戌癸亥大海水）
const NAYIN = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水'.split('');
if (NAYIN.length !== 30) throw new Error('納音表長度錯誤');
const JU_OF_ELEMENT = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 };

/** 天干序 s、地支序 b → 六十甲子序（甲子=0）。s、b 須同陰陽。 */
export function sexagenary(s, b) {
  if ((s - b) % 2 !== 0) throw new Error('干支陰陽不合');
  return mod(6 * s - 5 * b, 60);
}

export function nayinElement(s, b) {
  return NAYIN[Math.floor(sexagenary(s, b) / 2)];
}

/** 鐘錶時間 → 時辰地支序。23:00–00:59 子，01:00–02:59 丑 …… 21:00–22:59 亥。 */
export function hourBranchIndex(hh) {
  return Math.floor((hh + 1) / 2) % 12;
}

// 〈起五寅例〉甲己之年丙作首、乙庚戊、丙辛庚、丁壬壬、戊癸甲 → 寅宮天干
export function yinStem(yearStem) {
  return mod((yearStem % 5) * 2 + 2, 10);
}

/** 某宮（地支序 b）之宮干。寅起，子丑兩宮承接戌亥之後（與寅卯同干）。 */
export function palaceStem(yearStem, b) {
  return mod(yinStem(yearStem) + mod(b - 2, 12), 10);
}

/** 〈安紫微〉以局數與生日定紫微：取最小 q 使 q×局 ≥ 日，差 x = q×局 − 日；
 *  自寅起第 q 宮（寅＝1），x 為偶數再順進 x 宮，奇數則逆退 x 宮。（與全書〈安紫微天府圖〉五表一致，見測試） */
export function ziweiIndex(ju, day) {
  const q = Math.ceil(day / ju);
  const x = q * ju - day;
  return mod(2 + (q - 1) + (x % 2 === 0 ? x : -x), 12);
}

// 〈安祿存星訣〉甲寅 乙卯 丙戊巳 丁己午 庚申 辛酉 壬亥 癸子
const LUCUN = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];

// 〈安天魁天鉞訣〉[魁, 鉞]
const KUIYUE = {
  A: [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]],
};
KUIYUE.B = KUIYUE.A.map((v, s) => (s === 6 ? [6, 2] : v));   // 庚辛逢馬虎：庚同辛
KUIYUE.C = KUIYUE.A.map((v, s) => (s === 7 ? [2, 6] : v));   // 六辛逢虎馬：依字面次序 魁寅鉞午

// 〈安火鈴二星訣〉依年支三合定起點：寅午戌 火丑鈴卯；申子辰 火寅鈴戌；巳酉丑 火卯鈴戌；亥卯未 火酉鈴戌
function huolingA(yb, h) {
  const g = yb % 4; // 申子辰=0、巳酉丑=1、寅午戌=2、亥卯未=3
  const start = [[2, 10], [3, 10], [1, 3], [9, 10]][g];
  return [mod(start[0] + h, 12), mod(start[1] + h, 12)];
}
// iqing〈斗數安火鈴訣探討〉訂正表：寅午戌 子宮起丑(卯)時順(逆)；申子辰 子宮起寅(戌)時順(逆)；
// 巳酉丑 子宮起卯(戌)時逆(順)；亥卯未 子宮起酉(戌)時逆(順)
function huolingB(yb, h) {
  const g = yb % 4;
  if (g === 2) return [mod(h - 1, 12), mod(3 - h, 12)];
  if (g === 0) return [mod(h - 2, 12), mod(10 - h, 12)];
  if (g === 1) return [mod(3 - h, 12), mod(h - 10, 12)];
  return [mod(9 - h, 12), mod(h - 10, 12)];
}

/** 〈安祿權科忌四星變化訣〉→ [祿, 權, 科, 忌] */
export function sihuaOf(yearStem, conv = DEFAULT_CONVENTIONS) {
  switch (yearStem) {
    case 0: return ['廉貞', '破軍', '武曲', '太陽'];
    case 1: return ['天機', '天梁', '紫微', '太陰'];
    case 2: return ['天同', '天機', '文昌', '廉貞'];
    case 3: return ['太陰', '天同', '天機', '巨門'];
    case 4: return ['貪狼', '太陰', conv.sihuaWu, '天機'];
    case 5: return ['武曲', '貪狼', '天梁', '文曲'];
    case 6: {
      const tail = { 陰同: ['太陰', '天同'], 同陰: ['天同', '太陰'], 府同: ['天府', '天同'], 同相: ['天同', '天相'] }[conv.sihuaGeng];
      return ['太陽', '武曲', ...tail];
    }
    case 7: return ['巨門', '太陽', '文曲', '文昌'];
    case 8: return ['天梁', '紫微', conv.sihuaRen, '武曲'];
    case 9: return ['破軍', '巨門', '太陰', '貪狼'];
    default: throw new Error('bad stem');
  }
}

/**
 * 由排盤基準（農曆年月日、閏、時辰、性別）安星。
 * lunar: { year, month, day, leap }；hour: 時辰地支序；gender: 'male' | 'female'
 */
export function chartFromLunar(lunar, hour, gender, conv = DEFAULT_CONVENTIONS) {
  const { year, day, leap } = lunar;
  let m = lunar.month;
  if (leap) {
    if (conv.leap === 'next') m += 1;
    else if (conv.leap === 'split15') m += day <= 15 ? 0 : 1;
    else if (conv.leap !== 'same') throw new Error(`未知閏月慣例 ${conv.leap}`);
    if (m === 13) m = 1; // 閏十二月當下月（1901–2100 表內未出現）
  }
  const ys = mod(year - 4, 10);
  const yb = mod(year - 4, 12);
  const h = hour;

  // 〈安命身例〉寅起正月順數至生月，再自生月起子時逆數至生時安命、順數安身
  const ming = mod(2 + (m - 1) - h, 12);
  const shen = mod(2 + (m - 1) + h, 12);

  // 命宮干支納音 → 五行局
  const ms = palaceStem(ys, ming);
  const ju = JU_OF_ELEMENT[nayinElement(ms, ming)];

  const stars = {};
  const zw = ziweiIndex(ju, day);
  // 〈安南北斗諸星訣〉紫微天機逆行旁，隔一陽武天同當，又隔二位廉貞地，空三復見紫微郎
  stars['紫微'] = zw;
  stars['天機'] = mod(zw - 1, 12);
  stars['太陽'] = mod(zw - 3, 12);
  stars['武曲'] = mod(zw - 4, 12);
  stars['天同'] = mod(zw - 5, 12);
  stars['廉貞'] = mod(zw - 8, 12);
  // 天府與紫微以寅申為軸對稱；天府太陰與貪狼，巨門天相及天梁，七殺空三破軍位，八星順數
  const tf = mod(4 - zw, 12);
  stars['天府'] = tf;
  stars['太陰'] = mod(tf + 1, 12);
  stars['貪狼'] = mod(tf + 2, 12);
  stars['巨門'] = mod(tf + 3, 12);
  stars['天相'] = mod(tf + 4, 12);
  stars['天梁'] = mod(tf + 5, 12);
  stars['七殺'] = mod(tf + 6, 12);
  stars['破軍'] = mod(tf + 10, 12);
  // 〈安左輔右弼星訣〉左輔正月起於辰順行，右弼正月起戌逆行
  stars['左輔'] = mod(4 + (m - 1), 12);
  stars['右弼'] = mod(10 - (m - 1), 12);
  // 〈安文昌文曲星訣〉子時戌上起文昌逆到生時，文曲辰上起子順到生時
  stars['文昌'] = mod(10 - h, 12);
  stars['文曲'] = mod(4 + h, 12);
  const ky = KUIYUE[conv.kuiyue];
  if (!ky) throw new Error(`未知魁鉞慣例 ${conv.kuiyue}`);
  stars['天魁'] = ky[ys][0];
  stars['天鉞'] = ky[ys][1];
  // 〈安祿存〉〈安擎羊陀羅〉祿前擎羊後陀羅
  stars['祿存'] = LUCUN[ys];
  stars['擎羊'] = mod(LUCUN[ys] + 1, 12);
  stars['陀羅'] = mod(LUCUN[ys] - 1, 12);
  const hl = conv.huoling === 'A' ? huolingA(yb, h) : conv.huoling === 'B' ? huolingB(yb, h) : null;
  if (!hl) throw new Error(`未知火鈴慣例 ${conv.huoling}`);
  stars['火星'] = hl[0];
  stars['鈴星'] = hl[1];
  // 〈天空地劫訣〉亥上起子順安劫，逆向便是天空（即地空）
  stars['地劫'] = mod(11 + h, 12);
  stars['地空'] = mod(11 - h, 12);

  const sh = sihuaOf(ys, conv);
  const yang = ys % 2 === 0;
  const forward = (gender === 'male') === yang; // 陽男陰女順行，陰男陽女逆行

  const starOut = {};
  for (const n of STAR_NAMES) starOut[n] = BRANCHES[stars[n]];
  return {
    lunar: { year, month: lunar.month, day, leap: !!leap },
    yearGanZhi: STEMS[ys] + BRANCHES[yb],
    hourBranch: BRANCHES[h],
    mingGong: BRANCHES[ming],
    shenGong: BRANCHES[shen],
    wuxingJu: JU_NAMES[ju],
    stars: starOut,
    sihua: { 祿: sh[0], 權: sh[1], 科: sh[2], 忌: sh[3] },
    daxian: { startAge: ju, direction: forward ? '順' : '逆' },
  };
}

/** 解析題目輸入，回傳排盤基準（套用晚子時慣例後）。 */
export function chartBasis(input, conv = DEFAULT_CONVENTIONS) {
  const m = /^(\d{2}):(\d{2})$/.exec(input.time);
  if (!m) throw new Error(`時間格式須為 HH:MM: ${input.time}`);
  const hh = Number(m[1]);
  if (hh > 23 || Number(m[2]) > 59) throw new Error(`時間超出範圍: ${input.time}`);
  if (input.gender !== 'male' && input.gender !== 'female') throw new Error(`性別須為 male/female: ${input.gender}`);
  let date = input.date;
  if (hh === 23 && conv.lateZi === 'nextDay') date = addDays(date, 1);
  else if (conv.lateZi !== 'nextDay' && conv.lateZi !== 'sameDay') throw new Error(`未知晚子慣例 ${conv.lateZi}`);
  return { chartDate: date, lunar: solarToLunar(date), hour: hourBranchIndex(hh) };
}

/** 題目輸入 { date:'YYYY-MM-DD', time:'HH:MM', gender } → 統一格式命盤（不含 id）。 */
export function computeChart(input, conv = DEFAULT_CONVENTIONS) {
  const b = chartBasis(input, conv);
  return chartFromLunar(b.lunar, b.hour, input.gender, conv);
}

/** 純曆法：輸入公曆日期（不因晚子時調整）之農曆與年干支。 */
export function civilLunar(input) {
  const l = solarToLunar(input.date);
  const ys = mod(l.year - 4, 10);
  const yb = mod(l.year - 4, 12);
  return { lunar: l, yearGanZhi: STEMS[ys] + BRANCHES[yb] };
}
