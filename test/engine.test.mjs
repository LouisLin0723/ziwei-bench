// 參考引擎單元測試。依據：
//  [全書] 《紫微斗數全書》卷二，維基文庫本（docs/sources/quanshu-juan2-anxing.txt、quanshu-juan2-ziwei-tables.txt）
//  [Susu] 方格子 Susu〈【紫微斗數】排盤05.安紫微星、天府星〉https://vocus.cc/article/66d9b4b6fd8978000123280c
//  [雲]   紫微雲 排盤教學 https://ziweiyun.com/
//  [維基] 維基百科〈紫微斗數〉https://zh.wikipedia.org/wiki/紫微斗數
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chartFromLunar, computeChart, ziweiIndex, palaceStem, nayinElement, sihuaOf, hourBranchIndex,
  BRANCHES, STEMS, STAR_NAMES,
} from '../lib/engine.mjs';
import { DEFAULT_CONVENTIONS, enumerateConventions } from '../lib/conventions.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = (ch) => BRANCHES.indexOf(ch);
const S = (ch) => STEMS.indexOf(ch);
const D = DEFAULT_CONVENTIONS;
// 指定年干支：找一個 1901–2100 內該干支的農曆年
const yearOf = (gz) => { for (let y = 1924; y < 1984; y++) if (STEMS[(y - 4) % 10] + BRANCHES[(y - 4) % 12] === gz) return y; throw new Error(gz); };

test('[全書]〈安命身例〉正月：子時命身同在寅；丑時命丑身卯；寅時命子身辰', () => {
  const c0 = chartFromLunar({ year: 1984, month: 1, day: 1, leap: false }, B('子'), 'male');
  assert.equal(c0.mingGong, '寅'); assert.equal(c0.shenGong, '寅');
  const c1 = chartFromLunar({ year: 1984, month: 1, day: 1, leap: false }, B('丑'), 'male');
  assert.equal(c1.mingGong, '丑'); assert.equal(c1.shenGong, '卯');
  const c2 = chartFromLunar({ year: 1984, month: 1, day: 1, leap: false }, B('寅'), 'male');
  assert.equal(c2.mingGong, '子'); assert.equal(c2.shenGong, '辰');
});

test('[全書]〈安命身例〉甲年命寅 → 丙寅爐中火 → 火局；火局初一紫微在酉', () => {
  assert.equal(STEMS[palaceStem(S('甲'), B('寅'))], '丙');
  assert.equal(nayinElement(S('丙'), B('寅')), '火');
  // 甲子年正月子時：命寅，正月初一
  const c = chartFromLunar({ year: 1984, month: 1, day: 1, leap: false }, B('子'), 'male');
  assert.equal(c.wuxingJu, '火六局');
  assert.equal(c.stars['紫微'], '酉');
});

test('[全書]〈安命身例〉閏正月生者在二月內起安身命（預設慣例）', () => {
  const leap = chartFromLunar({ year: 1984, month: 1, day: 5, leap: true }, B('子'), 'male');
  const feb = chartFromLunar({ year: 1984, month: 2, day: 5, leap: false }, B('子'), 'male');
  assert.equal(leap.mingGong, feb.mingGong);
  assert.equal(leap.shenGong, feb.shenGong);
  assert.equal(leap.stars['左輔'], feb.stars['左輔']);
});

test('[全書]〈起五行寅例〉甲己丙寅、乙庚戊寅、丙辛庚寅、丁壬壬寅、戊癸甲寅', () => {
  const want = { 甲: '丙', 己: '丙', 乙: '戊', 庚: '戊', 丙: '庚', 辛: '庚', 丁: '壬', 壬: '壬', 戊: '甲', 癸: '甲' };
  for (const [ys, s] of Object.entries(want)) assert.equal(STEMS[palaceStem(S(ys), B('寅'))], s, ys);
});

test('[全書]〈六十花甲子納音歌〉三十組納音', () => {
  const song = '甲子乙丑海中金，丙寅丁卯爐中火，戊辰己巳大林木，庚午辛未路旁土，壬申癸酉劍峰金，甲戌乙亥山頭火，丙子丁丑澗下水，戊寅己卯城頭土，庚辰辛巳白蠟金，壬午癸未楊柳木，甲申乙酉泉中水，丙戌丁亥屋上土，戊子己丑霹靂火，庚寅辛卯松柏木，壬辰癸巳長流水，甲午乙未沙中金，丙申丁酉山下火，戊戌己亥平地木，庚子辛丑壁上土，壬寅癸卯金箔金，甲辰乙巳覆燈火，丙午丁未天河水，戊申己酉大驛土，庚戌辛亥釵釧金，壬子癸丑桑柘木，甲寅乙卯大溪水，丙辰丁巳沙中土，戊午己未天上火，庚申辛酉石榴木，壬戌癸亥大海水';
  for (const seg of song.split('，')) {
    const el = seg.slice(-1);
    assert.equal(nayinElement(S(seg[0]), B(seg[1])), el, seg);
    assert.equal(nayinElement(S(seg[2]), B(seg[3])), el, seg);
  }
});

test('[維基] 命宮坐丙戌為土五局', () => {
  assert.equal(nayinElement(S('丙'), B('戌')), '土');
});

// 解析全書五張起紫微表
function parseZiweiTables() {
  const text = fs.readFileSync(path.join(ROOT, 'docs', 'sources', 'quanshu-juan2-ziwei-tables.txt'), 'utf8');
  const NUM = {};
  ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五',
    '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
    .forEach((n, i) => { NUM[n] = i + 1; });
  const tables = {};
  const blocks = text.split('```').filter((_, i) => i % 2 === 1);
  for (const blk of blocks) {
    const ju = /([水木金土火])[二三四五六]局/.exec(blk);
    if (!ju) continue;
    const map = {};
    let pending = {}; // cellIndex -> [lines]
    for (const line of blk.split('\n')) {
      const cells = line.split('|');
      if (cells.length < 3) continue;
      const branchCells = cells.map((c) => /([子丑寅卯辰巳午未申酉戌亥])\s*$/.exec(c));
      if (branchCells.some(Boolean) && cells.every((c) => !/[初十廿三一二四五六七八九]/.test(c.trim()) || /[子丑寅卯辰巳午未申酉戌亥]/.test(c))) {
        branchCells.forEach((m, i) => {
          if (!m) return;
          const lines = pending[i] ?? [];
          const days = [];
          if (lines.length === 2) {
            const [a, b] = lines.map((s) => [...s]);
            for (let k = 0; k < a.length; k++) days.push(NUM[a[k] + b[k]]);
          }
          map[m[1]] = days;
        });
        pending = {};
        continue;
      }
      cells.forEach((c, i) => {
        const t = c.trim();
        if (t && /^[初十廿三一二四五六七八九]+$/.test(t)) (pending[i] ??= []).push(t);
      });
    }
    tables[{ 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 }[ju[1]]] = map;
  }
  return tables;
}

// 數位化文本的錯字（每一筆都可由「同表中某日重複出現、另一日缺漏」看出）
const KNOWN_TABLE_TYPOS = [
  '木三局 寅 列「初九」：初九已列於辰，初五缺漏；依局數規則初五在寅，判為「五」誤作「九」',
  '金四局 全表只列 29 日，缺三十日（無衝突）；依局數規則三十日在亥',
];

test('[全書]〈安紫微天府圖〉五局 × 三十日起紫微表與引擎一致（除已知錯字）', () => {
  const tables = parseZiweiTables();
  assert.deepEqual(Object.keys(tables).map(Number).sort(), [2, 3, 4, 5, 6]);
  const problems = [];
  for (const ju of [2, 3, 4, 5, 6]) {
    const t = tables[ju];
    assert.equal(Object.keys(t).length, 12, `${ju} 局應有 12 宮`);
    const seen = {};
    for (const [br, days] of Object.entries(t)) {
      for (const d of days) {
        assert.ok(d >= 1 && d <= 30, `${ju}局 ${br} 解析出不合理日數`);
        (seen[d] ??= []).push(br);
      }
    }
    for (let d = 1; d <= 30; d++) {
      const eng = BRANCHES[ziweiIndex(ju, d)];
      const tb = seen[d] ?? [];
      if (tb.length !== 1 || tb[0] !== eng) problems.push(`${ju}局 ${d}日：表=${tb.join('/') || '缺'} 引擎=${eng}`);
    }
  }
  // 150 格中只允許下列已知問題：木三局「初九」重複／「初五」缺漏、金四局缺三十日；其餘 147 格必須與引擎一致
  assert.deepEqual(problems, ['3局 5日：表=缺 引擎=寅', '3局 9日：表=辰/寅 引擎=辰', '4局 30日：表=缺 引擎=亥'],
    `${problems.join('\n')}\n已知錯字：${KNOWN_TABLE_TYPOS.join('；')}`);
});

test('[全書]〈安紫微天府圖〉表頭歌訣：初一、初二所在', () => {
  // 坎水宮中二歲行，初一起丑初二寅
  assert.equal(BRANCHES[ziweiIndex(2, 1)], '丑'); assert.equal(BRANCHES[ziweiIndex(2, 2)], '寅');
  // 生逢木宮三歲起，初一起龍初二牛
  assert.equal(BRANCHES[ziweiIndex(3, 1)], '辰'); assert.equal(BRANCHES[ziweiIndex(3, 2)], '丑');
  // 紫微金宮四歲花，初一尋豬初二龍
  assert.equal(BRANCHES[ziweiIndex(4, 1)], '亥'); assert.equal(BRANCHES[ziweiIndex(4, 2)], '辰');
  // 戌土五龍居其中，初一午上二亥宮
  assert.equal(BRANCHES[ziweiIndex(5, 1)], '午'); assert.equal(BRANCHES[ziweiIndex(5, 2)], '亥');
  // 離火宮中六歲奇，初二騎馬初四龍
  assert.equal(BRANCHES[ziweiIndex(6, 2)], '午'); assert.equal(BRANCHES[ziweiIndex(6, 4)], '辰');
});

test('[全書]〈安天府圖〉寅申二宮紫府同宮，紫居丑則府居卯', () => {
  const zwAt = (target) => {
    for (let d = 1; d <= 30; d++) if (BRANCHES[ziweiIndex(2, d)] === target) return d;
    return null;
  };
  for (const [z, f] of [['寅', '寅'], ['申', '申'], ['丑', '卯'], ['子', '辰'], ['午', '戌']]) {
    const d = zwAt(z);
    // 用水二局（命宮丙子：甲年子時正月以外…）直接構造：找一個水二局的盤
    const c = chartFromLunar({ year: yearOf('甲子'), month: 11, day: d, leap: false }, B('子'), 'male');
    assert.equal(c.wuxingJu, '水二局');
    assert.equal(c.stars['紫微'], z); assert.equal(c.stars['天府'], f, `紫${z}府${f}`);
  }
});

test('[全書]〈安南北斗諸星訣〉主星相對位置', () => {
  for (const conv of [D]) {
    const c = chartFromLunar({ year: 1990, month: 6, day: 17, leap: false }, B('午'), 'female', conv);
    const z = B(c.stars['紫微']); const f = B(c.stars['天府']);
    const at = (n) => B(c.stars[n]);
    const m = (x) => ((x % 12) + 12) % 12;
    assert.equal(at('天機'), m(z - 1)); assert.equal(at('太陽'), m(z - 3)); assert.equal(at('武曲'), m(z - 4));
    assert.equal(at('天同'), m(z - 5)); assert.equal(at('廉貞'), m(z - 8));
    assert.equal(at('太陰'), m(f + 1)); assert.equal(at('貪狼'), m(f + 2)); assert.equal(at('巨門'), m(f + 3));
    assert.equal(at('天相'), m(f + 4)); assert.equal(at('天梁'), m(f + 5)); assert.equal(at('七殺'), m(f + 6));
    assert.equal(at('破軍'), m(f + 10));
  }
});

test('[全書] 文昌文曲、左輔右弼、地空地劫例句', () => {
  const y = { year: 1984, month: 1, day: 10, leap: false };
  const c0 = chartFromLunar(y, B('子'), 'male');
  assert.equal(c0.stars['文昌'], '戌'); assert.equal(c0.stars['文曲'], '辰');
  assert.equal(c0.stars['左輔'], '辰'); assert.equal(c0.stars['右弼'], '戌');
  assert.equal(c0.stars['地劫'], '亥'); assert.equal(c0.stars['地空'], '亥');
  const c1 = chartFromLunar({ ...y, month: 2 }, B('丑'), 'male');
  assert.equal(c1.stars['文昌'], '酉'); assert.equal(c1.stars['文曲'], '巳');
  assert.equal(c1.stars['左輔'], '巳'); assert.equal(c1.stars['右弼'], '酉');
  assert.equal(c1.stars['地劫'], '子'); assert.equal(c1.stars['地空'], '戌');
  const c6 = chartFromLunar(y, B('午'), 'male');
  assert.equal(c6.stars['地劫'], '巳'); assert.equal(c6.stars['地空'], '巳');
});

test('[全書]〈安祿存〉〈安擎羊陀羅〉癸祿在子，丑宮擎羊，亥宮陀羅', () => {
  const c = chartFromLunar({ year: yearOf('癸亥'), month: 3, day: 3, leap: false }, B('辰'), 'male');
  assert.equal(c.stars['祿存'], '子'); assert.equal(c.stars['擎羊'], '丑'); assert.equal(c.stars['陀羅'], '亥');
  const want = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
  for (const [s, br] of Object.entries(want)) {
    const yy = (() => { for (let x = 1924; x < 1934; x++) if (STEMS[(x - 4) % 10] === s) return x; })();
    assert.equal(chartFromLunar({ year: yy, month: 1, day: 1, leap: false }, 0, 'male').stars['祿存'], br, s);
  }
});

test('[全書]〈安天魁天鉞訣〉預設 A：甲戊庚牛羊、乙己鼠猴、丙丁豬雞、壬癸兔蛇、辛午寅', () => {
  const want = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'] };
  for (const [s, [k, y]] of Object.entries(want)) {
    const yy = (() => { for (let x = 1924; x < 1934; x++) if (STEMS[(x - 4) % 10] === s) return x; })();
    const c = chartFromLunar({ year: yy, month: 1, day: 1, leap: false }, 0, 'male');
    assert.equal(c.stars['天魁'], k, `${s}魁`); assert.equal(c.stars['天鉞'], y, `${s}鉞`);
  }
  const geng = { year: yearOf('庚午'), month: 1, day: 1, leap: false };
  assert.equal(chartFromLunar(geng, 0, 'male', { ...D, kuiyue: 'B' }).stars['天魁'], '午');
  const xin = { year: yearOf('辛未'), month: 1, day: 1, leap: false };
  assert.equal(chartFromLunar(xin, 0, 'male', { ...D, kuiyue: 'C' }).stars['天魁'], '寅');
});

test('[全書]〈安火鈴二星訣〉子時起點：寅午戌丑卯、申子辰寅戌、巳酉丑卯戌、亥卯未酉戌；順數生時', () => {
  const cases = { 午: ['丑', '卯'], 子: ['寅', '戌'], 酉: ['卯', '戌'], 卯: ['酉', '戌'] };
  for (const [yb, [h, l]] of Object.entries(cases)) {
    const yy = (() => { for (let x = 1924; x < 1936; x++) if (BRANCHES[(x - 4) % 12] === yb) return x; })();
    const c = chartFromLunar({ year: yy, month: 1, day: 1, leap: false }, 0, 'male');
    assert.equal(c.stars['火星'], h, `${yb}年火`); assert.equal(c.stars['鈴星'], l, `${yb}年鈴`);
    const c3 = chartFromLunar({ year: yy, month: 1, day: 1, leap: false }, 3, 'male');
    assert.equal(c3.stars['火星'], BRANCHES[(B(h) + 3) % 12]);
    assert.equal(c3.stars['鈴星'], BRANCHES[(B(l) + 3) % 12]);
  }
});

test('[全書]〈安祿權科忌四星變化訣〉預設與變體', () => {
  const D4 = (s) => sihuaOf(S(s), D).join('');
  assert.equal(D4('甲'), '廉貞破軍武曲太陽');
  assert.equal(D4('乙'), '天機天梁紫微太陰');
  assert.equal(D4('丙'), '天同天機文昌廉貞');
  assert.equal(D4('丁'), '太陰天同天機巨門');
  assert.equal(D4('戊'), '貪狼太陰右弼天機');
  assert.equal(D4('己'), '武曲貪狼天梁文曲');
  assert.equal(D4('庚'), '太陽武曲太陰天同');
  assert.equal(D4('辛'), '巨門太陽文曲文昌');
  assert.equal(D4('壬'), '天梁紫微天府武曲');
  assert.equal(D4('癸'), '破軍巨門太陰貪狼');
  assert.equal(sihuaOf(S('戊'), { ...D, sihuaWu: '太陽' })[2], '太陽');
  assert.deepEqual(sihuaOf(S('庚'), { ...D, sihuaGeng: '同陰' }).slice(2), ['天同', '太陰']);
  assert.deepEqual(sihuaOf(S('庚'), { ...D, sihuaGeng: '府同' }).slice(2), ['天府', '天同']);
  assert.deepEqual(sihuaOf(S('庚'), { ...D, sihuaGeng: '同相' }).slice(2), ['天同', '天相']);
  assert.equal(sihuaOf(S('壬'), { ...D, sihuaRen: '左輔' })[2], '左輔');
});

test('[全書]〈安大限訣〉陽男陰女順、陰男陽女逆；起運歲數＝局數（表頭歌訣 二歲、三歲、四歲、五、六歲）', () => {
  const yang = { year: yearOf('甲子'), month: 5, day: 5, leap: false };
  const yin = { year: yearOf('乙丑'), month: 5, day: 5, leap: false };
  assert.equal(chartFromLunar(yang, 4, 'male').daxian.direction, '順');
  assert.equal(chartFromLunar(yang, 4, 'female').daxian.direction, '逆');
  assert.equal(chartFromLunar(yin, 4, 'male').daxian.direction, '逆');
  assert.equal(chartFromLunar(yin, 4, 'female').daxian.direction, '順');
  for (let m = 1; m <= 12; m++) {
    const c = chartFromLunar({ ...yang, month: m }, 4, 'male');
    assert.equal(c.daxian.startAge, Number({ 水二局: 2, 木三局: 3, 金四局: 4, 土五局: 5, 火六局: 6 }[c.wuxingJu]));
  }
});

test('[全書] 五行局表：甲己年 子丑水二、寅卯火六、辰巳木三、午未土五、申酉金四、戌亥火六', () => {
  const want = { 子: '水二局', 丑: '水二局', 寅: '火六局', 卯: '火六局', 辰: '木三局', 巳: '木三局',
    午: '土五局', 未: '土五局', 申: '金四局', 酉: '金四局', 戌: '火六局', 亥: '火六局' };
  const y = yearOf('甲子');
  for (let m = 1; m <= 12; m++) {
    const c = chartFromLunar({ year: y, month: m, day: 1, leap: false }, B('子'), 'male');
    assert.equal(c.wuxingJu, want[c.mingGong], `命${c.mingGong}`);
  }
});

test('[Susu] 民國112年（癸卯）農曆四月廿二亥時：火六局，紫微在未（並驗證 HKO 換算 2023-06-09）', () => {
  const c = computeChart({ date: '2023-06-09', time: '22:30', gender: 'female' });
  assert.deepEqual(c.lunar, { year: 2023, month: 4, day: 22, leap: false });
  assert.equal(c.yearGanZhi, '癸卯');
  assert.equal(c.hourBranch, '亥');
  assert.equal(c.wuxingJu, '火六局');
  assert.equal(c.stars['紫微'], '未');
});

test('[雲] 農曆三月午時生，命宮在戌', () => {
  const c = chartFromLunar({ year: 2000, month: 3, day: 8, leap: false }, B('午'), 'male');
  assert.equal(c.mingGong, '戌');
});

test('時辰切分：23–00:59 子、01–02:59 丑 … 21–22:59 亥', () => {
  const want = ['子', '丑', '丑', '寅', '寅', '卯', '卯', '辰', '辰', '巳', '巳', '午', '午', '未', '未', '申', '申', '酉', '酉', '戌', '戌', '亥', '亥', '子'];
  for (let hh = 0; hh < 24; hh++) assert.equal(BRANCHES[hourBranchIndex(hh)], want[hh], `${hh} 點`);
});

test('慣例：閏月三選項', () => {
  const l10 = { year: 2020, month: 4, day: 10, leap: true };
  const l20 = { year: 2020, month: 4, day: 20, leap: true };
  const ming = (l, leap) => chartFromLunar(l, B('卯'), 'male', { ...D, leap }).mingGong;
  const ref = (month) => chartFromLunar({ year: 2020, month, day: 10, leap: false }, B('卯'), 'male').mingGong;
  assert.equal(ming(l10, 'next'), ref(5)); assert.equal(ming(l20, 'next'), ref(5));
  assert.equal(ming(l10, 'same'), ref(4)); assert.equal(ming(l20, 'same'), ref(4));
  assert.equal(ming(l10, 'split15'), ref(4)); assert.equal(ming(l20, 'split15'), ref(5));
  const l15 = { ...l10, day: 15 }; const l16 = { ...l10, day: 16 };
  assert.equal(ming(l15, 'split15'), ref(4)); assert.equal(ming(l16, 'split15'), ref(5));
});

test('慣例：晚子時換日與否；早子不受影響', () => {
  const late = { date: '1999-12-31', time: '23:30', gender: 'male' };
  const n = computeChart(late, { ...D, lateZi: 'nextDay' });
  const s = computeChart(late, { ...D, lateZi: 'sameDay' });
  assert.equal(n.hourBranch, '子'); assert.equal(s.hourBranch, '子');
  assert.equal(n.lunar.day, computeChart({ date: '2000-01-01', time: '00:30', gender: 'male' }).lunar.day);
  assert.equal(s.lunar.day, computeChart({ date: '1999-12-31', time: '00:30', gender: 'male' }).lunar.day);
  // 除夕晚子換日 → 年干支換年
  const eve = computeChart({ date: '2000-02-04', time: '23:10', gender: 'male' });
  assert.equal(eve.yearGanZhi, '庚辰');
  assert.equal(computeChart({ date: '2000-02-04', time: '23:10', gender: 'male' }, { ...D, lateZi: 'sameDay' }).yearGanZhi, '己卯');
});

test('全部慣例組合都產出合法命盤（抽樣）', () => {
  const combos = enumerateConventions();
  assert.equal(combos.length, 3 * 2 * 2 * 4 * 2 * 3 * 2);
  for (const conv of combos) {
    for (const input of [{ date: '1955-07-21', time: '23:45', gender: 'female' }, { date: '2020-06-10', time: '08:00', gender: 'male' }]) {
      const c = computeChart(input, conv);
      for (const n of STAR_NAMES) assert.ok(BRANCHES.includes(c.stars[n]), `${n}`);
      assert.ok(STAR_NAMES.includes(c.sihua['科']));
    }
  }
});
