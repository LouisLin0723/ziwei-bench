// 各系統：怎麼呼叫（MCP 網址、工具、參數）＋怎麼把原始輸出轉成統一格式。
import {
  BRANCHES, STAR_KEYS, MAIN_KEYS, toTrad, getInput, parseLunarCn, juNum, directionFrom, emptyChart, placeStars,
} from './_common.mjs';

const SIHUA_EN = { lu: '祿', quan: '權', ke: '科', ji: '忌' };
const lastBranch = (gz) => { const c = String(gz || '').slice(-1); return BRANCHES.includes(c) ? c : null; };

export const SYSTEMS = {
  // ---------------- FateStar（MCP ziwei_chart；全量用同版本引擎在新加坡離線跑，抽樣打正式 MCP 驗證一致）
  fatestar: {
    label: 'FateStar',
    url: 'https://www.fatestar.top/api/mcp',
    tool: 'ziwei_chart',
    // 正式站測試規定：帶內部測試 cookie，不計入一般用量統計
    headers: { Cookie: 'fs_internal=1; fs_tester=claude' },
    args(task) { const i = getInput(task); return { year: i.y, month: i.m, day: i.d, hour: i.hh, minute: i.mm, gender: i.gender }; },
    toCanonical(text, task) {
      const j = typeof text === 'string' ? JSON.parse(text) : text;
      const b = j['基础'] || {};
      const c = emptyChart(task.id);
      c.lunar = parseLunarCn(b['农历']);
      c.yearGanZhi = b['紫微年干支'] || null;
      c.hourBranch = lastBranch(b['真实出生四柱']?.['时']);
      c.mingGong = b['命宫地支'] || null;
      c.shenGong = b['身宫地支'] || null;
      c.wuxingJu = juNum(b['五行局']);
      const found = {};
      let mingStart = null;
      const starts = {};
      for (const p of j['十二宫'] || []) {
        const br = lastBranch(p['天干地支']);
        for (const list of ['主星', '辅星', '煞星']) {
          for (const s of p[list] || []) {
            const name = toTrad(s['名称']);
            if (STAR_KEYS.includes(name)) found[name] = br;
            if (s['四化']) c.sihua[toTrad(s['四化'])] = name;
          }
        }
        const age = String(p['大限年龄'] || '').match(/^(\d+)/);
        if (age) { starts[Number(age[1])] = br; if (p['宫名'] === '命宫') mingStart = Number(age[1]); }
      }
      placeStars(c, found, STAR_KEYS);
      if (mingStart != null) c.daxian = { startAge: mingStart, direction: directionFrom(c.mingGong, starts[mingStart + 10]) };
      return c;
    },
  },

  // ---------------- ZiWeiHome
  ziweihome: {
    label: 'ZiWeiHome',
    url: 'https://ziweihome.com/api/mcp',
    tool: 'calculate_ziwei_chart',
    args(task) { const i = getInput(task); return { birthDate: i.date, calendar: 'solar', gender: i.gender, birthTime: i.time }; },
    toCanonical(text, task) {
      const j = JSON.parse(text);
      const s = j.summary || {};
      const c = emptyChart(task.id);
      c.lunar = parseLunarCn(s.lunarDate);
      c.yearGanZhi = s.chineseYearPillar || null;
      c.hourBranch = lastBranch((s.bazi || '').split(/\s+/)[3]);
      c.mingGong = s.mingPalace?.earthlyBranch || null;
      c.shenGong = s.shenPalace?.earthlyBranch || null;
      c.wuxingJu = juNum(s.fiveElementsBureau);
      const found = {};
      for (const p of j.palaces || []) {
        for (const list of ['majorStars', 'minorStars', 'adjectiveStars']) {
          for (const st of p[list] || []) { const n = toTrad(st.name); if (STAR_KEYS.includes(n)) found[n] = p.earthlyBranch; }
        }
      }
      placeStars(c, found, STAR_KEYS);
      for (const m of s.natalMutagens || []) c.sihua[toTrad(m.mutagen)] = toTrad(m.star);
      const d = j.decadalPeriods || [];
      if (d.length >= 2) c.daxian = { startAge: d[0].startAge, direction: directionFrom(d[0].earthlyBranch, d[1].earthlyBranch) };
      return c;
    },
  },

  // ---------------- BaziChart（cast_ziwei；經度給 120 = 北京時間標準經線，時區 Asia/Shanghai）
  bazichart: {
    label: 'BaziChart',
    url: 'https://mcp.bazichart.ai/mcp',
    tool: 'cast_ziwei',
    args(task) { const i = getInput(task); return { year: i.y, month: i.m, day: i.d, hour: i.hh, minute: i.mm, gender: i.gender, timezone: 'Asia/Shanghai', longitude: 120 }; },
    toCanonical(text, task) {
      const j = JSON.parse(text);
      const ch = j.chart || {};
      const c = emptyChart(task.id);
      const l = ch.input?.lunar;
      // 閏月時 month 是負數（例如 -4 = 閏四月）
      if (l) c.lunar = { year: l.year, month: Math.abs(l.month), day: l.day, leap: !!l.is_leap_month || l.month < 0 };
      if (ch.year_ganzhi) c.yearGanZhi = `${ch.year_ganzhi.stem}${ch.year_ganzhi.branch}`;
      c.mingGong = ch.ming_gong?.branch || null;
      c.shenGong = ch.shen_gong?.branch || null;
      c.wuxingJu = juNum(ch.wu_xing_ju?.ju);
      const found = {};
      for (const p of Object.values(ch.palaces || {})) {
        for (const list of ['major_stars', 'auxiliary_stars', 'malefic_stars', 'aux_stars']) {
          for (const n0 of p[list] || []) { const n = toTrad(n0); if (STAR_KEYS.includes(n)) found[n] = p.branch; }
        }
      }
      placeStars(c, found, STAR_KEYS);
      for (const [star, v] of Object.entries(ch.sihua || {})) c.sihua[toTrad(v.type)] = toTrad(star);
      if (ch.dalim) c.daxian = { startAge: ch.dalim.start_age, direction: toTrad(ch.dalim.direction) };
      return c;
    },
  },

  // ---------------- GetChineseAstrology（只回主星、命身宮、五行局、主星上的四化）
  getchineseastrology: {
    label: 'GetChineseAstrology',
    url: 'https://getchineseastrology.com/api/mcp',
    tool: 'get_zi_wei_chart',
    args(task) { const i = getInput(task); return { birthDate: i.date, time: i.time, gender: i.gender }; },
    toCanonical(text, task) {
      const j = JSON.parse(text);
      const ch = j.chart || {};
      const c = emptyChart(task.id);
      c.lunar = parseLunarCn(ch.lunarDate);
      c.mingGong = ch.lifeBranch || null;
      c.shenGong = ch.bodyBranch || null;
      c.wuxingJu = juNum(String(ch.bureau || '').replace(/[^0-9]/g, '').replace(/^(\d)$/, (m) => ['', '', '二', '三', '四', '五', '六'][Number(m)] || m));
      const found = {};
      for (const it of (j.items || []).filter((x) => x.itemType === 'palace')) {
        for (const st of it.majorStars || []) {
          const n = toTrad(st.name);
          if (STAR_KEYS.includes(n)) found[n] = it.branch;
          const t = String(st.transformation || '').split(/\s|·/)[0].toLowerCase();
          if (SIHUA_EN[t] === '祿' || SIHUA_EN[t] === '權') c.sihua[SIHUA_EN[t]] = n;
        }
      }
      placeStars(c, found, MAIN_KEYS); // 只提供主星；其餘維持 null（未提供）
      // 它只在主星上標四化。化祿、化權必定落在主星（缺了就是錯）；化科、化忌可能落在文昌文曲左輔右弼，所以不比
      for (const k of ['祿', '權']) if (!c.sihua[k]) c.sihua[k] = 'MISSING';
      return c;
    },
  },
};

// 正式站抽查：與 fatestar 同一套轉換，原始輸出另存 raw/fatestar-live
SYSTEMS['fatestar-live'] = { ...SYSTEMS.fatestar, label: 'FateStar（正式站抽查）' };
