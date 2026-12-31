---
name: ig-schedule
description: 產出 Baila'more 每月課表的 IG 輪播貼文圖（台南、高雄各一組，1080×1350 PNG）。使用時機：要做／更新某個月的 IG 課表圖、課表資料改了要重出圖。資料一律從 src/components/courses/schedule/data.ts 與 src/data/venues.ts 讀。
context: fork
agent: general-purpose
---

# IG 月課表圖

每個月發一篇 IG 輪播貼文，**台南、高雄各自一組**。圖只負責好看與一眼看懂，
細節（報名連結、價格、開課說明）由貼文文字說明，**圖上不放報名連結與價格**。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `template.html` | 版型引擎（樣式、月曆、課程卡、LOGO）。改版型才動它，**不要放月份資料** |
| `data.example.js` | 2026 年 11 月的實際資料，當作填法範例 |
| `render.sh` | `render.sh <工作資料夾> <輸出資料夾>`：把 template 與字標複製進工作資料夾，用 headless Chrome 輸出全部 PNG |

字標 `public/bailamore_green.svg` 由 render.sh 從 repo 複製；B 字圓形 LOGO
（原檔 `~/丁丁老大哈/Bailamore/Bailamore LOGO/bailamore-s.svg`）已內嵌在 template 的 `SMARK`。

## 流程

1. 讀 `src/components/courses/schedule/data.ts`（`MONTHS`、`TRACKS`、`EVENTS`、`THEMES`）與 `src/data/venues.ts`，找出目標月份。
   目標月份還沒進 `MONTHS`（例如 `DECEMBER_2026` 這種另外放的常數）也可以用，但要回報給使用者。
2. 在 scratchpad 開一個工作資料夾，把 `data.example.js` 複製成 `data.js`，依下面「資料怎麼填」改寫。
3. 執行 `render.sh <工作資料夾> "$HOME/Desktop/Bailamore <中文月份>課表"`，例如 `~/Desktop/Bailamore 十二月課表/`。
   輸出結構：`台南/01-台南十二月課表.png`、`台南/02-週二-Bachata.png`…，`高雄/` 同理。舊檔先刪掉再出，避免殘留改名前的檔案。
4. **每一張都用 Read 打開看**，檢查「驗收」清單；有問題修 data.js（或必要時修 template）後重出。
5. 回報：輸出資料夾、每張內容摘要、你自己推斷或資料裡沒有的文字（要讓使用者確認）。

## 資料怎麼填（data.js）

```js
const MONTH = { year: 2026, month: 11, en: 'NOVEMBER', zh: '十一月' };
const CITIES = { tainan: {...}, kaohsiung: {...} };   // key 決定網址參數與順序
```

每個城市：

- `en` / `zh`：`'TAINAN'` / `'台南教室'`；`color`：封面城市膠囊色（台南 `#c8705f`、高雄 `#22858a`）。
- `days`：`{ 日: [theme, 格子小字, 深色?] }`，**月曆每個上課日都要標教什麼**。
  - 小字寫舞種：`'Bachata'`、`'Salsa'`、`'Body<br>Salsa'`、`'Salsa<br>Kizomba'`（兩種用 `<br>` 斷行）。
  - 體驗課：小字 `'體驗課'`，第三格填 `1` 用較深的色（theme 需有 `strong` 色）。
  - 活動（派對）：`['party', 'PARTY']`。
  - 停課：`[null, '停課']`，顯示灰字。來源是 track 的 `datesNote`（例如「11/19 停課」）。
  - 只放該城市的場次：用 `getMonthForCity()` 的邏輯（track 的據點決定城市）。
- `fixed`：封面「固定課程」欄，`[theme, '週二・Bachata', 'Lv2 / Lv1 新手班・19:30–22:30']`。
  時間寫當天第一堂開始到最後一個時段（含練習時間）結束；行太長會換行擠爆版面，太長就縮寫（例如 `14–16`）。
- `events`：封面「活動」欄（派對、體驗課），`[theme, '11/7（六）亡靈節 Party', '一行說明']`。沒有就給 `[]`，封面自動變單欄。
- `tracks`：每個上課日一張圖，順序 = 輪播順序（週二 → 週四 → 週日）。
  - `theme`、`day`（`'TUESDAY'`）、`w`（`'TUE'`，日期框上緣）、`zh`（`'週二'`）。
  - `dance`：大粗體舞種字，**這是整張圖的主角**。一種舞就寫 `'Bachata'`；兩種寫 `'Salsa & Kizomba'`、`'Body & Salsa'`。
    `size` 依字數調到不超出版面且盡量大：單字 132–150、兩個字 96–104。
  - `with`：舞種下方小字，`'Lv2・Lv1 新手班'`（前面會自動加「每週二・」）。
  - `venue`：`'丁宅・台南市中西區民族路二段 45 號 2F'` → `shortName・addressFull 去掉郵遞區號`。**地址只能從 venues.ts 抄，不要自己寫**，一律「台南市」不寫「臺南市」。
  - `slots`：`[時間, 名稱, 練習時段?, 小註]`，從 track 的 `slots` 來。練習時間寫成 `'Pratica 練習時間'`，第三格填 `1`（淡底）。
    課與課之間、最後一堂後若有練習時間也要列（使用者會補充資料沒寫的時段，照使用者說的為準）。
  - `dates`：這個月的場次 `[日期, 小註?, 'off'?]`。停課日也放進來並標 `'停課', 'off'`（灰色刪除線）。
    小註只放「體驗課」「新班」這種一兩個字的標記，**不寫開課說明、報名資訊**。

theme 顏色在 template 的 `T`，對應網站 `THEMES` 的色系。新增 track theme 時要在 `T` 補一組
`{ bg, accent, cell, deco, strong? }`：`bg` 用 `pageFrom`、`cell` 用 `highlightCell`，`accent` 用 `accentText` 或再深一點，確保白字在上面清楚。

## 版型規則（使用者確認過的，不要改）

- 尺寸 1080×1350（IG 4:5 直式）。
- 封面（01）：參考 2026/9 IG 貼文樣板。黑色 BAILA'MORE 字標＋右上角「城市膠囊・年份 SCHEDULE」、大字英文月份＋中文月份、
  白底圓角月曆（中文星期、週末日期紅字）、下方「固定課程」在上、「活動」在下，每組裡排兩欄（資料是 `legend`；網站只用它畫小標記，細節只有 IG 圖會印）。**封面不放 B 字 LOGO**。
- 課程卡（02 起）：左上城市大字＋「台南教室」，右上圓形 `TUESDAY / SESSIONS` 標誌，下面依序是舞種大字 → 時段 → 「十一月場次」日期框 → 地址。
  - **內容一律靠上對齊**（由上往下看），多出來的空白留在下方，不要垂直置中。
  - **日期框寬度固定**，不因場次少而拉寬：整個月所有 track 都 ≤4 場用 218px，有任何 5 場就整月改 172px（template 自動處理）。
  - **B 字圓形 LOGO 在右下角、與地址同一排，顏色跟著那張的 accent 色**（LOGO 沒有固定顏色）。
- 字型：Poppins（英數）＋ Noto Sans TC（中文），從 Google Fonts 載入，需要網路。

## 驗收（每張都要看）

- 沒有文字被裁掉或超出畫面；最下面的地址完整可見。
- LOGO 沒壓到日期框（時段多於 4 個時特別容易擠，必要時縮時段，不要動舞種大字的位置）。
- 城市大字沒撞到右上角圓形標誌（KAOHSIUNG 已自動縮小）。
- 月曆：每個上課日都有小字、停課日是灰字、該城市沒有的課不出現。
- 日期、時間、地址都和 data.ts／venues.ts 對得上。資料裡沒有、你自己補的文字要在回報裡列出來。
