# getchineseastrology 計分報告

- 題數 1200，有答 920，缺題 0，錯誤 280
- 比較欄位（20 個）：lunar、mingGong、shenGong、wuxingJu、stars.紫微、stars.天機、stars.太陽、stars.武曲、stars.天同、stars.廉貞、stars.天府、stars.太陰、stars.貪狼、stars.巨門、stars.天相、stars.天梁、stars.七殺、stars.破軍、sihua.祿、sihua.權
- 未提供而不比較的欄位：yearGanZhi、hourBranch、stars.左輔、stars.右弼、stars.文昌、stars.文曲、stars.天魁、stars.天鉞、stars.祿存、stars.擎羊、stars.陀羅、stars.火星、stars.鈴星、stars.地空、stars.地劫、sihua.科、sihua.忌、daxian.startAge、daxian.direction
- 嘗試的慣例組合：576 種；有任一組合能整盤解釋的題：76.6%（919/1200，95% CI 74.1–78.9%）

## 預設慣例

組合：`leap=next,lateZi=nextDay,sihuaWu=右弼,sihuaGeng=陰同,sihuaRen=天府,kuiyue=A,huoling=A`

閏月當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫府武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數

- 整盤完全一致：69.8%（838/1200，95% CI 67.2–72.4%）
- 不一致 362 題：慣例可解釋 81、無法以已知慣例解釋 1、沒答 280

| 分層 | 整盤一致 |
|---|---|
| boundary | 60.5%（121/200，95% CI 53.6–67.0%） |
| far | 47.0%（94/200，95% CI 40.2–53.9%） |
| general | 94.5%（378/400，95% CI 91.8–96.3%） |
| leap | 30.0%（60/200，95% CI 24.1–36.7%） |
| zi | 92.5%（185/200，95% CI 88.0–95.4%） |

| 欄位群 | 一致率 |
|---|---|
| 曆法 | 76.7%（920/1200，95% CI 74.2–79.0%） |
| 命身局 | 70.9%（2553/3600，95% CI 69.4–72.4%） |
| 十四主星 | 73.1%（12278/16800，95% CI 72.4–73.8%） |
| 四化 | 76.7%（1840/2400，95% CI 74.9–78.3%） |

| 欄位 | 一致率 |
|---|---|
| lunar | 76.7%（920/1200，95% CI 74.2–79.0%） |
| mingGong | 69.8%（838/1200，95% CI 67.2–72.4%） |
| shenGong | 69.8%（838/1200，95% CI 67.2–72.4%） |
| wuxingJu | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.紫微 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.天機 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.太陽 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.武曲 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.天同 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.廉貞 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.天府 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.太陰 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.貪狼 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.巨門 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.天相 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.天梁 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.七殺 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| stars.破軍 | 73.1%（877/1200，95% CI 70.5–75.5%） |
| sihua.祿 | 76.7%（920/1200，95% CI 74.2–79.0%） |
| sihua.權 | 76.7%（920/1200，95% CI 74.2–79.0%） |

## 最接近的慣例

組合：`leap=split15,lateZi=nextDay,sihuaWu=右弼,sihuaGeng=陰同,sihuaRen=天府,kuiyue=A,huoling=A`

閏月十五日以前當本月、十六以後當下月；晚子時日期加一天；戊干右弼化科；庚干 陽武陰同；壬干 梁紫府武；魁鉞A：甲戊庚丑未、辛午寅；火鈴A：依年支起子時順數

- 整盤完全一致：76.3%（915/1200，95% CI 73.8–78.6%）
- 不一致 285 題：慣例可解釋 4、無法以已知慣例解釋 1、沒答 280

| 分層 | 整盤一致 |
|---|---|
| boundary | 61.0%（122/200，95% CI 54.1–67.5%） |
| far | 47.5%（95/200，95% CI 40.7–54.4%） |
| general | 96.5%（386/400，95% CI 94.2–97.9%） |
| leap | 62.0%（124/200，95% CI 55.1–68.4%） |
| zi | 94.0%（188/200，95% CI 89.8–96.5%） |

| 欄位群 | 一致率 |
|---|---|
| 曆法 | 76.7%（920/1200，95% CI 74.2–79.0%） |
| 命身局 | 76.3%（2747/3600，95% CI 74.9–77.7%） |
| 十四主星 | 76.4%（12838/16800，95% CI 75.8–77.0%） |
| 四化 | 76.7%（1840/2400，95% CI 74.9–78.3%） |

| 欄位 | 一致率 |
|---|---|
| lunar | 76.7%（920/1200，95% CI 74.2–79.0%） |
| mingGong | 76.3%（915/1200，95% CI 73.8–78.6%） |
| shenGong | 76.3%（915/1200，95% CI 73.8–78.6%） |
| wuxingJu | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.紫微 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.天機 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.太陽 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.武曲 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.天同 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.廉貞 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.天府 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.太陰 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.貪狼 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.巨門 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.天相 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.天梁 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.七殺 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| stars.破軍 | 76.4%（917/1200，95% CI 73.9–78.7%） |
| sihua.祿 | 76.7%（920/1200，95% CI 74.2–79.0%） |
| sihua.權 | 76.7%（920/1200，95% CI 74.2–79.0%） |

## 各維度邊際分析（其他維度固定在最接近組合，整盤一致題數）

- leap：next=838，same=848，split15=915
- lateZi：nextDay=915，sameDay=815
- sihuaWu：右弼=915，太陽=915
- sihuaGeng：陰同=915，同陰=915，府同=915，同相=915
- sihuaRen：天府=915，左輔=915
- kuiyue：A=915，B=915，C=915
- huoling：A=915，B=915

## 不一致題目（相對最接近的慣例，列前 60 題；完整清單見 JSON）

| id | 分層 | 輸入 | 判定 | 差異欄位（期望→實得，類型） |
|---|---|---|---|---|
| GEN-0033 | general | 2029-04-06 19:48 女 | unanswered |  |
| GEN-0036 | general | 2027-10-05 21:01 男 | unanswered |  |
| GEN-0069 | general | 2030-11-15 12:37 男 | unanswered |  |
| GEN-0075 | general | 2028-03-15 13:28 女 | unanswered |  |
| GEN-0096 | general | 2030-07-22 12:09 男 | unanswered |  |
| GEN-0126 | general | 2027-08-27 21:41 男 | unanswered |  |
| GEN-0139 | general | 2028-11-29 00:55 男 | unanswered |  |
| GEN-0140 | general | 2029-01-16 04:23 女 | unanswered |  |
| GEN-0198 | general | 2030-06-04 03:20 男 | unanswered |  |
| GEN-0200 | general | 2030-09-17 05:40 男 | unanswered |  |
| GEN-0253 | general | 2027-06-17 22:54 男 | unanswered |  |
| GEN-0273 | general | 2029-10-12 03:01 男 | unanswered |  |
| GEN-0297 | general | 2027-12-15 20:26 女 | unanswered |  |
| GEN-0311 | general | 2030-12-28 08:45 男 | unanswered |  |
| LEAP-0004 | leap | 2077-05-25 11:26 女 | unanswered |  |
| LEAP-0008 | leap | 2052-09-30 08:53 男 | unanswered |  |
| LEAP-0011 | leap | 2044-09-02 09:21 男 | unanswered |  |
| LEAP-0012 | leap | 2031-05-03 02:57 男 | unanswered |  |
| LEAP-0016 | leap | 2093-08-07 05:00 女 | unanswered |  |
| LEAP-0017 | leap | 2071-10-10 16:38 男 | unanswered |  |
| LEAP-0018 | leap | 2088-06-07 16:51 男 | unanswered |  |
| LEAP-0020 | leap | 2055-08-12 17:07 女 | unanswered |  |
| LEAP-0024 | leap | 2080-05-13 21:40 男 | unanswered |  |
| LEAP-0028 | leap | 2085-07-19 00:05 女 | unanswered |  |
| LEAP-0029 | leap | 2047-07-21 10:11 男 | unanswered |  |
| LEAP-0032 | leap | 2042-03-23 09:45 男 | unanswered |  |
| LEAP-0034 | leap | 2028-06-26 17:18 女 | unanswered |  |
| LEAP-0039 | leap | 2036-07-31 09:08 女 | unanswered |  |
| LEAP-0040 | leap | 1903-07-04 07:52 女 | unanswered |  |
| LEAP-0041 | leap | 2066-07-03 08:56 男 | unanswered |  |
| LEAP-0042 | leap | 2082-09-04 08:01 女 | unanswered |  |
| LEAP-0044 | leap | 2034-01-04 03:26 女 | unanswered |  |
| LEAP-0049 | leap | 2061-05-08 17:56 男 | unanswered |  |
| LEAP-0054 | leap | 2069-06-13 20:02 女 | unanswered |  |
| LEAP-0057 | leap | 2058-06-17 10:05 女 | unanswered |  |
| LEAP-0058 | leap | 2050-05-18 17:56 男 | unanswered |  |
| LEAP-0061 | leap | 2074-07-24 12:45 女 | unanswered |  |
| LEAP-0062 | leap | 2039-06-23 06:36 女 | unanswered |  |
| LEAP-0063 | leap | 2096-05-24 08:14 女 | unanswered |  |
| LEAP-0069 | leap | 2077-05-30 02:05 男 | unanswered |  |
| LEAP-0073 | leap | 2052-10-05 18:12 男 | unanswered |  |
| LEAP-0076 | leap | 2044-09-07 07:52 男 | unanswered |  |
| LEAP-0077 | leap | 2031-05-08 18:06 男 | unanswered |  |
| LEAP-0081 | leap | 2093-08-12 02:41 男 | unanswered |  |
| LEAP-0082 | leap | 2071-10-15 00:48 男 | unanswered |  |
| LEAP-0083 | leap | 2088-06-12 06:09 男 | unanswered |  |
| LEAP-0085 | leap | 2055-08-17 17:39 女 | unanswered |  |
| LEAP-0089 | leap | 2080-05-18 19:38 女 | unanswered |  |
| LEAP-0092 | leap | 2085-06-23 22:48 女 | unanswered |  |
| LEAP-0093 | leap | 2047-06-25 04:48 女 | unanswered |  |
| LEAP-0094 | leap | 2063-08-27 12:46 女 | unanswered |  |
| LEAP-0095 | leap | 2090-09-28 21:28 男 | unanswered |  |
| LEAP-0098 | leap | 2042-03-29 20:38 男 | unanswered |  |
| LEAP-0100 | leap | 2028-07-02 14:11 女 | unanswered |  |
| LEAP-0105 | leap | 2036-08-06 05:58 女 | unanswered |  |
| LEAP-0106 | leap | 1903-07-10 12:17 女 | unanswered |  |
| LEAP-0107 | leap | 2066-07-09 10:40 男 | unanswered |  |
| LEAP-0108 | leap | 2082-09-10 09:22 男 | unanswered |  |
| LEAP-0110 | leap | 2034-01-10 07:44 男 | unanswered |  |
| LEAP-0115 | leap | 2061-05-14 15:05 男 | unanswered |  |
