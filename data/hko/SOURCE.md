# 曆法資料來源

- 機構：香港天文台（Hong Kong Observatory）
- 名稱：公曆與農曆日期對照表（1901–2100），中文純文字版
- 網址格式：`https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T{年}c.txt`，例如 https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T1901c.txt
- 英文版：`https://www.hko.gov.hk/en/gts/time/calendar/text/files/T{年}e.txt`（未使用）
- 下載時間：2026-12-10 09:14 UTC（由 web-sg-01 以 curl 下載，200 個檔案全部 HTTP 200）
- 檔案：`T1901c.txt` … `T2100c.txt`，原檔未修改；校驗值見 `SHA256SUMS`

## 格式備註

- 編碼 UTF-8，199 個檔含 BOM（1 個不含），換行為 CRLF。
- 每行：公曆日期、農曆日期、星期、節氣。農曆欄為月名（正月…十二月；閏月前加「閏」）表示該月初一，否則為日名（初二…三十）。
- 1901–2010 年檔日期補零（`1901年02月19日`），2011 年起不補零（`2011年2月3日`）。
- 1901 年檔開頭（1901-01-01～01-19）屬於上一農曆月，表內沒有該月月名，`lib/calendar.mjs` 不支援這 19 天。
