# 各系統怎麼取得輸出

實跑日期：2026-12-10。所有系統都用同一份 `data/tasks.json`，輸入一律是公曆日期＋北京時間鐘錶時間＋性別，不做真太陽時、不做夏令時校正。

轉換成統一格式的程式在 `adapters/systems.mjs`（共用函式在 `adapters/_common.mjs`）。原則：

- 系統有提供、但這題沒出現的欄位記成字串 `MISSING`，計分程式會判為格式無效、算錯；系統根本不提供的欄位記 `null`，不計分。
- 某題對方回錯誤（參數被拒、逾時三次），該題記 `{ id, error }`，計分時算「沒答」：該系統有提供的每個欄位都算錯。
- 原始輸出壓縮在 `raw/<系統>.tar.gz`（一題一檔，檔名＝題號＋輸入內容雜湊前 8 碼）。解開後可用 `node scripts/run-mcp.mjs <系統> --offline` 只做轉換、不打網路。

| 系統 | 取得方式 | 參數 | 特別處理 |
|---|---|---|---|
| FateStar | 在 FateStar 單一倉庫內直接呼叫與正式站同版本的 `ziwei_chart` 工具（`adapters/fatestar-engine-dump.ts`，版本 d3bfb4242）；另抽 60 題打正式站 MCP `https://www.fatestar.top/api/mcp`，與離線輸出逐欄相同 | year、month、day、hour、minute、gender（預設派別） | 時辰取「真實出生四柱」的時支 |
| iztro 2.6.5 | npm 套件，見 `adapters/iztro.mjs`、`NOTES-iztro.md` | 預設設定 | — |
| ZiWeiHome | MCP `https://ziweihome.com/api/mcp`，工具 `calculate_ziwei_chart` | birthDate、calendar=solar、gender、birthTime（不給 cityId，所以不做時區與真太陽時調整） | 時辰取八字第四柱的地支 |
| BaziChart | MCP `https://mcp.bazichart.ai/mcp`，工具 `cast_ziwei` | year、month、day、hour、minute、gender、timezone=Asia/Shanghai、longitude=120（必填；120 是北京時間標準經線）；回傳的 `chart.input.solar` 逐題核對過與輸入相同，沒有做時間校正 | 閏月以負數月份表示（-4＝閏四月），已轉換；接口不回時辰欄位 |
| GetChineseAstrology | MCP `https://getchineseastrology.com/api/mcp`，工具 `get_zi_wei_chart` | birthDate、time、gender | 只回農曆、命宮、身宮、五行局、14 主星與主星上的四化，所以只比這些欄位。化祿、化權必定落在主星（缺了算錯）；化科、化忌可能落在文昌、文曲、左輔、右弼，它不顯示，所以不比。部分年份的日期對方回參數錯誤（見下），算沒答 |
| Qwen（不接工具） | 本機 llama.cpp 服務，模型 Qwen4-35B-A3B（開源權重），`scripts/run-llm.mjs` | 溫度 0、關閉推理模式（`enable_thinking: false`）、每題上限 12,000 token；提示詞要求只輸出統一格式 JSON | 開啟推理時試跑 1 題，3 萬 token 內沒有完成作答，所以關閉。題庫每 4 題抽 1 題，共 300 題 |

## 請求頻率

MCP 服務每條連線每次請求間隔 1.3–1.5 秒；ZiWeiHome、GetChineseAstrology 後段開 3 條連線並行，BaziChart 一直是單線（它會回 HTTP 429，碰到就等 20 秒以上再試）。User-Agent 為 `ziwei-bench/1.0`。

## 重跑

```bash
node scripts/fetch-hko.mjs                         # 先下載香港天文台對照表（公開倉庫不附原檔）
node scripts/run-mcp.mjs ziweihome --workers 3     # 抓取並轉換；已抓過的題目用 raw/ 快取
node score.mjs results/ziweihome.json              # 計分
node scripts/summarize-fatestar-page.mjs --reports reports --tasks data/tasks.json --meta data/page-meta.json > page.json
```

大模型對照組計分時要用抽樣後的題庫：`node score.mjs results/llm-notools-qwen.json --tasks data/tasks-llm-sample.json`。
