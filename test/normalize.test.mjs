import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeStarName, normalizeBranch, normalizeJu, normalizeSihuaKey, normalizeDirection, normalizeGanZhi,
  normalizeChart, emptyChart, toTraditional, STAR_NAMES,
} from '../lib/normalize.mjs';

test('簡體星名 → 繁體', () => {
  const pairs = {
    天机: '天機', 贪狼: '貪狼', 巨门: '巨門', 天梁: '天梁', 七杀: '七殺', 破军: '破軍', 廉贞: '廉貞', 太阴: '太陰',
    天同: '天同', 武曲: '武曲', 太阳: '太陽', 天相: '天相', 天府: '天府', 紫微: '紫微', 左辅: '左輔', 右弼: '右弼',
    文昌: '文昌', 文曲: '文曲', 天魁: '天魁', 天钺: '天鉞', 禄存: '祿存', 擎羊: '擎羊', 陀罗: '陀羅', 火星: '火星',
    铃星: '鈴星', 地空: '地空', 地劫: '地劫',
  };
  for (const [s, t] of Object.entries(pairs)) assert.equal(normalizeStarName(s), t, s);
  assert.equal(Object.keys(pairs).length, STAR_NAMES.length);
});

test('星名去「星」字尾，火星、鈴星保留；天空可視為地空', () => {
  assert.equal(normalizeStarName('紫微星'), '紫微');
  assert.equal(normalizeStarName('天机星'), '天機');
  assert.equal(normalizeStarName('火星'), '火星');
  assert.equal(normalizeStarName('鈴星'), '鈴星');
  assert.equal(normalizeStarName('天空'), '地空');
  assert.equal(normalizeStarName('天空', { tianKongIsDiKong: false }), null);
  assert.equal(normalizeStarName('天馬'), null);
});

test('四化鍵、地支、五行局、方向、干支', () => {
  assert.equal(normalizeSihuaKey('禄'), '祿'); assert.equal(normalizeSihuaKey('权'), '權');
  assert.equal(normalizeSihuaKey('化科'), '科'); assert.equal(normalizeSihuaKey('ji'), '忌');
  assert.equal(normalizeBranch('子宫'), '子'); assert.equal(normalizeBranch('亥宮'), '亥');
  assert.equal(normalizeBranch('chou'), '丑'); assert.equal(normalizeBranch(11), '亥'); assert.equal(normalizeBranch('甲子'), '子');
  assert.equal(normalizeBranch('X'), null);
  assert.equal(normalizeJu('水二局'), '水二局'); assert.equal(normalizeJu(6), '火六局'); assert.equal(normalizeJu('木3局'), '木三局');
  assert.equal(normalizeJu('水三局'), null);
  assert.equal(normalizeDirection('顺'), '順'); assert.equal(normalizeDirection('逆行'), '逆');
  assert.equal(normalizeGanZhi('庚辰年'), '庚辰'); assert.equal(normalizeGanZhi('甲丑'), null);
  assert.equal(toTraditional('闰月'), '閏月');
});

test('normalizeChart：認不得的值變 null，缺欄位維持 null', () => {
  const c = normalizeChart({ id: 'X', mingGong: '寅宫', stars: { 七杀: '午', 天马: '申', 紫微: '?' }, sihua: { 禄: '廉贞', 权: null } });
  assert.equal(c.mingGong, '寅'); assert.equal(c.stars['七殺'], '午'); assert.equal(c.stars['紫微'], null);
  assert.equal(c.sihua['祿'], '廉貞'); assert.equal(c.sihua['權'], null);
  assert.equal(c.daxian, null);
  assert.deepEqual(Object.keys(emptyChart('a').stars), STAR_NAMES);
});
