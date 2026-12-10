# ziwei-bench：紫微斗數排盤工具對照評測

> 本評測由 [FateStar](https://www.fatestar.top) 製作，FateStar 也是受測系統之一。參考引擎獨立撰寫、沒有閱讀任何受測工具的原始碼；題庫、參考答案、各家原始輸出與計分程式全部在這裡，任何人都能重跑、挑錯。結果頁：[簡體](https://www.fatestar.top/ziwei-benchmark)｜[繁體](https://www.fatestar.top/zh-TW/ziwei-benchmark)｜[English](https://www.fatestar.top/ziwei-doushu/learn/benchmark)。English summary at the end.

用固定題庫、固定參考答案和確定性計分，比較各家紫微斗數排盤工具（排盤網站、程式庫、MCP、無工具的大模型）的輸出。做法參考 Firecrawl DevDex 評測：題目與答案事先固定，計分不用模型當裁判，任何人都能重跑得到同樣數字。

- 題庫：1,200 題，種子固定，可逐位元重產（`data/tasks.json`）
- 參考答案：自寫引擎依《紫微斗數全書》安星訣計算（`lib/engine.mjs`、`data/reference.json`），曆法只用香港天文台表
- 流派分歧：7 個維度、576 種慣例組合，計分時逐一比對，找出每個系統最接近的組合（`CONVENTIONS.md`）
- 計分：`score.mjs`，純函式、無時間戳、無隨機

## 快速開始

```bash
node scripts/fetch-hko.mjs        # 第一次使用：下載香港天文台對照表並校驗（公開倉庫不附原檔）
npm test                      # 全部單元測試（曆法、引擎、題庫重產、參考答案、計分、正規化）
npm run check                 # 確認 data/tasks.json 與 data/reference.json 可由程式重產
node score.mjs results/iztro.json          # 對某系統計分，輸出 reports/iztro.json 與 reports/iztro.md
```

需要 Node.js 20 以上。參考引擎與計分程式沒有任何外部套件依賴；`node_modules` 只有轉接器用到的受測套件（目前是 iztro）。

## 目錄

| 路徑 | 用途 |
|---|---|
| `data/hko/` | `SOURCE.md`（網址與下載日期）、`SHA256SUMS`；原檔用 `node scripts/fetch-hko.mjs` 下載（著作權屬香港天文台，倉庫不附） |
| `raw/` | 各系統原始輸出（壓縮檔，一題一檔） |
| `data/tasks.json` | 題庫 |
| `data/reference.json` | 預設慣例組合下的參考答案（每題一行） |
| `lib/calendar.mjs` | 解析 HKO 表；公曆→農曆、農曆→公曆 |
| `lib/engine.mjs` | 參考引擎（安星） |
| `lib/conventions.mjs` | 慣例維度、預設組合、組合列舉 |
| `lib/fields.mjs` | 計分欄位定義（39 欄） |
| `lib/normalize.mjs` | 轉接器共用：簡繁、星名、地支、五行局、四化、方向的正規化 |
| `lib/prng.mjs` | 固定種子的偽隨機數 |
| `scripts/gen-tasks.mjs` | 產生題庫（`--check` 只比對不寫入） |
| `scripts/gen-reference.mjs` | 產生參考答案（`--check` 只比對不寫入） |
| `score.mjs` | 計分程式 |
| `adapters/` | 各系統轉接器 |
| `results/` | 各系統輸出（統一格式） |
| `reports/` | 計分報告 |
| `docs/sources/` | 《全書》條文與起紫微表的原文節錄 |
| `CONVENTIONS.md` | 安星規則、各慣例選項與出處 |
| `NOTES-iztro.md` | 與 iztro 交叉核對的逐條判斷 |

## 題庫

`data/tasks.json` 是物件，題目在 `tasks` 陣列：

```json
{ "id": "ZI-0001", "stratum": "zi",
  "input": { "date": "1968-05-15", "time": "23:40", "gender": "male" },
  "meta": { "zi": "late" } }
```

- `date`：公曆 `YYYY-MM-DD`；`time`：北京時間（UTC+8）鐘錶時間 `HH:MM`；`gender`：`male` 或 `female`。
- **不做真太陽時、不做夏令時校正。** 例如 1986–1991 年中國實施夏令時期間的題目，也直接當北京時間處理。
- `meta` 只是出題時的說明（例如閏月題的目標農曆日），不是答案。

| 分層 `stratum` | 題數 | 內容 |
|---|---|---|
| `general` | 400 | 1930–2030 隨機日期，全天時刻 |
| `leap` | 200 | 出生在閏月；閏月初一到三十輪流（每個日數 6–7 題，含十五、十六），閏月所在年份分散在 1901–2100；時刻限 00:00–22:59 |
| `zi` | 200 | 晚子 23:00–23:59 與早子 00:00–00:59 各 100，1930–2030 |
| `boundary` | 200 | 除夕 40、正月初一 40、其他月初一 60、其他月底 60，1901–2100；時刻限 00:00–22:59 |
| `far` | 200 | 1901–1929 與 2071–2100 各 100，全天時刻 |

種子 `ziwei-bench/v1`，每個分層用獨立的亂數流（`種子:分層名`）。

## 統一輸出格式

每個系統的輸出存成 `results/<系統名>.json`：一個陣列，每題一筆。

```json
{
  "id": "GEN-0001",
  "lunar": { "year": 1944, "month": 4, "day": 21, "leap": true },
  "yearGanZhi": "甲申",
  "hourBranch": "申",
  "mingGong": "戌",
  "shenGong": "寅",
  "wuxingJu": "火六局",
  "stars": { "紫微": "寅", "天機": "丑", "…": "…", "地劫": "未" },
  "sihua": { "祿": "廉貞", "權": "破軍", "科": "武曲", "忌": "太陽" },
  "daxian": { "startAge": 6, "direction": "順" }
}
```

- 地支一律用 `子丑寅卯辰巳午未申酉戌亥`；星名用繁體，27 顆：紫微 天機 太陽 武曲 天同 廉貞 天府 太陰 貪狼 巨門 天相 天梁 七殺 破軍 左輔 右弼 文昌 文曲 天魁 天鉞 祿存 擎羊 陀羅 火星 鈴星 地空 地劫。
- `lunar`：排盤所依據的農曆日期。`month` 是曆上的月份數字（閏四月填 4、`leap: true`），不是依閏月慣例調整後的月份。`year` 是農曆年（正月初一換年）的公曆年號。
- `yearGanZhi`：排盤所用的生年干支（正月初一換年）。
- `wuxingJu`：`水二局`、`木三局`、`金四局`、`土五局`、`火六局` 之一。
- `daxian.startAge`：第一大限起始虛歲；`direction`：`順`（地支序遞增）或 `逆`。
- **系統沒有提供的欄位一律填 `null`**（`stars` 裡沒提供的星也填 `null`；`lunar`、`daxian` 整個沒有就填 `null`）。
- 某題排盤失敗：填 `{ "id": "...", "error": "原因" }`，計分時算沒答。

## 轉接器介面

每個系統一個檔案 `adapters/<系統名>.mjs`，可直接執行：

```bash
node adapters/<系統名>.mjs [--tasks data/tasks.json] [--out results/<系統名>.json]
```

- 輸入：`data/tasks.json`（讀 `tasks` 陣列）。
- 輸出：`results/<系統名>.json`，陣列，每題一筆統一格式並帶 `id`，順序與題庫相同。
- 正規化請用 `lib/normalize.mjs`：`normalizeStarName`（簡→繁、去「星」字尾，火星鈴星除外）、`normalizeBranch`、`normalizeJu`、`normalizeSihuaKey`、`normalizeDirection`、`normalizeGanZhi`、`emptyChart(id)`（全部 null 的樣板）、`normalizeChart(raw)`（把整筆過一次正規化，認不得的值變 null）。
- 轉接器只負責「把系統原本的輸出忠實轉成統一格式」：不要替系統改正答案、不要用參考引擎補欄位。系統有選項（例如閏月處理）時用它的預設值，並在轉接器檔頭註明。
- 輸入時間怎麼交給系統（例如只能選時辰的系統，23 點要選「晚子」還是「子」），在轉接器檔頭寫明。

目前的轉接器：`adapters/iztro.mjs`（另有 `--fix-leap false`、`--algorithm zhongzhou` 兩個選項，只供交叉核對，正式結果用 iztro 預設值）。FateStar、ZiWeiHome、BaziChart、GetChineseAstrology 的轉換寫在 `adapters/systems.mjs`，抓取用 `scripts/run-mcp.mjs <系統>`；不接工具的大模型用 `scripts/run-llm.mjs`。原始輸出在 `raw/<系統>.tar.gz`。

## 目前結果

實跑日期 2026-12-10。「最接近慣例」是 576 種組合中整盤一致題數最多的一組；沒答的題目算錯。系統沒提供的欄位不影響判斷的維度（例如只回主星的系統看不出魁鉞版本），描述裡照列舉順序取第一個選項。

| 系統 | 比較欄位 | 有作答 | 預設慣例整盤一致 | 最接近慣例 | 最接近慣例整盤一致 | 無法以已知慣例解釋的題數 |
|---|---|---|---|---|---|---|
| FateStar（預設派別） | 39/39 | 1200/1200 | 72.3%（868/1200，95% CI 69.7–74.8%） | 閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武同陰；壬干 梁紫左武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數 | 100.0%（1200/1200，95% CI 99.7–100.0%） | 0 |
| iztro 2.6.5 | 39/39 | 1200/1200 | 81.1%（973/1200，95% CI 78.8–83.2%） | 閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫左武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數 | 100.0%（1200/1200，95% CI 99.7–100.0%） | 0 |
| ZiWeiHome（MCP） | 39/39 | 1200/1200 | 81.1%（973/1200，95% CI 78.8–83.2%） | 閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫左武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數 | 100.0%（1200/1200，95% CI 99.7–100.0%） | 0 |
| BaziChart（MCP） | 38/39 | 1200/1200 | 81.1%（973/1200，95% CI 78.8–83.2%） | 閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫左武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數 | 100.0%（1200/1200，95% CI 99.7–100.0%） | 0 |
| GetChineseAstrology（MCP） | 20/39 | 920/1200 | 69.8%（838/1200，95% CI 67.2–72.4%） | 閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫府武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數 | 76.3%（915/1200，95% CI 73.8–78.6%） | 1 |
| Qwen4-35B-A3B 不接工具（300 題抽樣） | 39/39 | 300/300 | 0.0%（0/300，95% CI 0.0–1.3%） | 閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫左武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數 | 0.0%（0/300，95% CI 0.0–1.3%） | 300 |

各系統怎麼取得輸出見 `NOTES-systems.md`；iztro 的逐條判斷見 `NOTES-iztro.md`；每個系統的完整報告在 `reports/<系統>.md`。

## 計分規則（`score.mjs`）

欄位共 39 個：`lunar`、`yearGanZhi`、`hourBranch`、`mingGong`、`shenGong`、`wuxingJu`、27 顆星、四化 4 個、`daxian.startAge`、`daxian.direction`。

1. **未提供**：值為 `null` 或缺欄位，不算錯、不進該欄位分母。報告列出每個欄位的涵蓋率（幾題有提供）。
2. **沒答**：某題沒有輸出、或帶 `error`。這題在該系統的每個比較欄位都算錯，整盤也算不一致。
3. **比較欄位**：系統至少一題有提供的欄位。報告寫明比了哪些欄位、哪些沒比。
4. **整盤完全一致**：該題所有比較欄位都有值且全部一致。
5. **慣例組合**：576 種組合各算一份參考答案。整盤一致題數最多的組合（同分再比欄位一致總數，再同分取列舉順序在前者，預設組合排第一）就是該系統「最接近的慣例組合」。報告同時給出預設組合與最接近組合下的：整盤一致率、各分層一致率、各欄位與欄位群一致率，全部附 Wilson 95% 信賴區間。
6. **不一致題目**：相對最接近組合列出每題差在哪些欄位（期望值、實得值）。每個差異欄位標為「慣例」（換某個已知組合，這欄就會一致）或「無法解釋」（576 種組合都不會得到這個值）。整題另標：有某個組合能整盤解釋＝`convention`（附該組合）；沒有＝`unexplained`；沒答＝`unanswered`。每題也附「該題最接近的組合」（一致欄位最多者）。
7. **邊際分析**：其他維度固定在最接近組合，只換一個維度，各選項的整盤一致題數。
8. **晚子時的曆法欄位**：`lunar`、`yearGanZhi` 在晚子時題同時接受「排盤所用日期（換日派為次日）」與「輸入公曆日期」兩種農曆，因為有些系統顯示的是輸入日的農曆，但用次日排盤。其他欄位不放寬。
9. 格式不合法的值（例如地支寫成「子宮」）算錯，並列在報告的 `invalidValues`。請在轉接器先正規化。

## 獨立性

- 參考引擎只依《全書》安星訣條文（原文節錄在 `docs/sources/`）與香港天文台曆表撰寫，撰寫時沒有閱讀 FateStar 引擎或 iztro 的原始碼。
- 引擎與單元測試寫完並提交（git 歷史可查）之後，才安裝 iztro 做交叉核對。核對出的差異逐條依條文判斷，記在 `NOTES-iztro.md`；參考答案不為了與任何工具一致而修改，除非能指出違反哪一句條文。

## 單元測試涵蓋的公開依據

- 《全書》〈安命身例〉例句（正月子丑寅時的命身宮；甲年命寅→丙寅爐中火→火局；火局初一紫微在酉；閏正月在二月內起命身）
- 《全書》〈安紫微天府圖〉五局×三十日起紫微表逐格比對（150 格中 147 格一致；3 格為數位化文本錯漏，見 `CONVENTIONS.md`）與表頭歌訣
- 《全書》〈起五行寅例〉、〈六十花甲子納音歌〉三十組、〈安南北斗諸星訣〉、〈安文昌文曲〉、〈安左輔右弼〉、〈天空地劫訣〉、〈安擎羊陀羅〉例句、〈安天魁天鉞〉、〈安火鈴〉、〈安祿權科忌〉、〈安大限〉
- 公開教學的計算例：方格子 Susu「民國112年四月廿二亥時，火六局，紫微在未」；紫微雲「農曆三月午時生，命宮在戌」；維基「命宮坐丙戌為土五局」
- 香港天文台表的已知日期（春節、閏月起點）與結構檢查（月長、閏月數、首尾相接）

沒有找到附完整出生資料與全部 27 顆星位置、可公開查證的完整命例，所以測試裡沒有「整張命盤」的外部對照；整盤層級的對照靠上列逐條規則與起紫微全表。

## 授權

程式碼：MIT。題庫、參考答案、統一格式結果與計分報告：CC BY 4.0（引用請附出處）。raw/ 裡的原始輸出由各服務回傳，權利屬各服務，只為了讓結果可以驗證而附上。香港天文台對照表不附，請用 scripts/fetch-hko.mjs 下載。

## English summary

ziwei-bench compares Zi Wei Dou Shu (Purple Star Astrology) chart calculators against a fixed set of 1,200 birth moments (leap months, the Zi hour, month and year boundaries, distant years 1901–2100) and reference answers from an independently written engine that follows the star-placement verses of the classic *Zi Wei Dou Shu Quan Shu* and the Hong Kong Observatory's Gregorian–lunar tables. Scoring is deterministic (no model as judge). Where schools genuinely differ (leap months, the late Zi hour, Wu/Geng/Ren-year transformations, Tian Kui/Tian Yue, Huo/Ling), all 576 combinations are scored and each system is matched to the one it follows.

| System | Answered | Full chart, default conventions | Full chart, closest conventions |
|---|---|---|---|
| FateStar | 1200/1200 | 72.3% | 100.0% |
| iztro 2.6.5 | 1200/1200 | 81.1% | 100.0% |
| ZiWeiHome | 1200/1200 | 81.1% | 100.0% |
| BaziChart | 1200/1200 | 81.1% | 100.0% |
| GetChineseAstrology | 920/1200 | 69.8% | 76.3% |
| Qwen4-35B-A3B, no tools (300 sampled tasks) | 300/300 | 0.0% | 0.0% |

Built by FateStar, which is also one of the systems tested. Code: MIT. Tasks, reference answers, normalized results and reports: CC BY 4.0. Raw outputs in raw/ were returned by each public service and are included only so the results can be verified.
