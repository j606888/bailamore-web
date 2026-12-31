// 課表的單一資料來源。新增/編輯 track、場次、月曆 highlight 只要改這裡。
// 目前完全寫死、未接後台；樣式確定後再接回 Prisma（見 src/lib/queries.ts）。
//
// 地址不寫在這裡：據點資料集中於 src/data/venues.ts，track 只存 venueSlug。

import { getVenue, type CitySlug, type VenueSlug } from '@/data/venues';

export type ThemeKey =
  | 'tainanSun'
  | 'tainanTue'
  | 'tainanThu'
  | 'kaohsiungTue'
  | 'kaohsiungThu'
  | 'party';

export type SessionStatus = 'done' | 'active' | 'upcoming';

export interface TimeSlot {
  time: string; // "14:00–15:00"
  title: string; // "Bachata 進階"
  note?: string; // 名稱下方的小字，例如 '零基礎・沒舞伴都可以'
  practice?: boolean; // Pratica 練習時間：淡底顯示，也不算進「教哪些課」（據點頁、JSON-LD）
}

export interface SessionDate {
  label: string; // "7/5"
  note?: string; // "體驗課" / "正式 1"
  upcoming?: boolean; // 下一期（尚未開放/預告）場次，顯示為淡色
  year?: number; // 預設 MONTH.year；跨年的場次（隔年一月）一定要填，否則會被當成已經過去
  cancelled?: boolean; // 停課：照樣佔一格，灰色刪除線＋「停課」，取代以前寫在 datesNote 的「11/19 停課」
}

/**
 * '9/24' + 年份 → 這一天是否已經過去。
 * 當天仍算進行中，隔天才算過期（課表場次與報名頁活動共用同一套判斷）。
 * 無法解析的 label 一律當成「還沒過」，寧可多顯示也不要誤藏。
 */
export function isPast(label: string, year: number, now: Date): boolean {
  const [month, day] = label.split('/').map(Number);
  if (!month || !day) return false;

  const target = new Date(year, month - 1, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return target < today;
}

// 場次是否已結束由「真實日期」決定，不寫死。
// label 只有月/日，年份預設取 MONTH.year；跨年的場次自己帶 year。
export function getSessionStatus(
  date: SessionDate,
  now: Date = new Date()
): SessionStatus {
  if (date.upcoming) return 'upcoming';

  return isPast(date.label, date.year ?? MONTH.year, now) ? 'done' : 'active';
}

export interface Track {
  id: string; // 錨點 id，例如 'tainan-sun'
  theme: ThemeKey;
  cityEn: string; // 'TAINAN'
  cityZh: string; // '台南教室'
  sessionLabelEn: string; // 'SUNDAY' （圓章顯示 SUNDAY / SESSIONS）
  dayZh: string; // '週日'
  dance: string; // 卡片上的大粗體舞種字：'Bachata'、'Salsa & Bachata'（這張卡的主角）
  danceNote: string; // 舞種下方一行：'Lv2・Lv1 新手班'（前面自動加「每週二・」）
  calendarLabel: string; // 月曆格子裡的小字：'Bachata'；兩種舞用「・」隔開（'Body・Salsa'），格子裡會斷成兩行
  tabLabel: string; // 課表 tab 上的短標籤，例如 '週日・台南'（與 PRICE_PLANS 的 chip 用字一致）
  badge?: string; // 'NEW 新常態班'
  badgeNote?: string; // '每週二・正式課 7/21 起共五堂'
  slots: TimeSlot[];
  datesTitle: string; // '本期場次' / '場次'
  datesNote?: string; // '9/15 停課'（沒有補充就不顯示）
  dates: SessionDate[];
  notes?: string[]; // 場次下方的補充說明（一行一點），用在一期裡有不同安排的 track
  // 課卡裡要拆成獨立小卡的報名活動（EVENTS 的 id）：時間、價格、報名連結都從 EVENTS 讀，不重複寫。
  // 活動辦完就自動不顯示。
  eventIds?: string[];
  // 不用填表、直接來上的課（台南週日、高雄）：「線上報名 →」改成「直接到現場，或私訊粉專詢問」。
  // 台南週二 Lv1 雖然也用課卡，但要先私訊報名，不要設這個。
  walkIn?: boolean;
  venueSlug: VenueSlug; // 對應 src/data/venues.ts 的據點
  pricePlanId: string; // 對應 PRICE_PLANS 的 id
  priceSummary: string; // 課表卡上顯示的一行費用摘要（各 track 金額不同）
}

// 每個 theme 對應一組完整字面 Tailwind class（讓 v4 JIT 掃得到），集中於此方便調色。
export interface ThemeStyle {
  pageFrom: string; // track 卡背景
  accentText: string; // 時間 / 重點文字色
  accentBg: string; // 圓章 / active chip 底色
  highlightCell: string; // 月曆 highlight 方塊底色
  legendDot: string; // 圖例圓點
  blob: string; // 卡片裝飾色塊
}

export const THEMES: Record<ThemeKey, ThemeStyle> = {
  tainanSun: {
    pageFrom: 'bg-[#f5e7d8]',
    accentText: 'text-[#d4796e]',
    accentBg: 'bg-[#d4796e]',
    highlightCell: 'bg-[#d98b82]',
    legendDot: 'bg-[#d98b82]',
    blob: 'bg-[#c9bfe0]',
  },
  tainanTue: {
    pageFrom: 'bg-[#f7ead4]',
    accentText: 'text-[#d28e2a]',
    accentBg: 'bg-[#e0a23c]',
    highlightCell: 'bg-[#e0a23c]',
    legendDot: 'bg-[#e0a23c]',
    blob: 'bg-[#f0c878]',
  },
  tainanThu: {
    pageFrom: 'bg-[#dcefd9]',
    accentText: 'text-[#3f8a4f]',
    accentBg: 'bg-[#4f9d5f]',
    highlightCell: 'bg-[#5aa86a]',
    legendDot: 'bg-[#5aa86a]',
    blob: 'bg-[#f2c6a0]',
  },
  kaohsiungTue: {
    pageFrom: 'bg-[#d3eeee]',
    accentText: 'text-[#22858a]',
    accentBg: 'bg-[#2f9da2]',
    highlightCell: 'bg-[#2f9da2]',
    legendDot: 'bg-[#2f9da2]',
    blob: 'bg-[#f5b8c8]',
  },
  kaohsiungThu: {
    pageFrom: 'bg-[#cfe0f5]',
    accentText: 'text-[#4d7fc4]',
    accentBg: 'bg-[#5b8dd9]',
    highlightCell: 'bg-[#5b8dd9]',
    legendDot: 'bg-[#5b8dd9]',
    blob: 'bg-[#c7e36a]',
  },
  // 活動用（派對／體驗課），目前沒有對應的 track 卡片
  party: {
    pageFrom: 'bg-[#ece0f7]',
    accentText: 'text-[#8b5cd6]',
    accentBg: 'bg-[#8b5cd6]',
    highlightCell: 'bg-[#8b5cd6]',
    legendDot: 'bg-[#8b5cd6]',
    blob: 'bg-[#d6b8f0]',
  },
};

export interface Highlight {
  theme: ThemeKey; // 決定方塊顏色
  trackId?: string; // 有課卡的場次：格子連到它，屬於哪個城市由它的據點決定
  citySlug?: CitySlug; // 沒有 trackId 的活動（派對）屬於哪個城市；不填就兩個城市都顯示
  // 格子裡的小字。有 trackId 的預設用課卡的 calendarLabel（'Bachata'），這裡只在要蓋掉時填（'體驗課'、'PARTY'）
  label?: string;
  cellBg?: string; // 特殊場次可覆寫方塊底色，例如體驗課要比常態課深一階
  cancelled?: boolean; // 停課：格子不上色，日期下方灰字「停課」（城市由 trackId 決定）
}

// 網站月曆下方只顯示小標記（色點＋一行短字，見 getMonthMarks）；title / desc 的細節給 IG 課表圖用，
// 網站上的細節在課卡與「其他活動」分頁（EVENTS）。
export interface LegendItem {
  theme: ThemeKey;
  mark?: string; // 小標記的字：'週二・Bachata'。沒填就用 title
  title: string; // '週二・Bachata' / '11/7（六）亡靈節 Party'（城市已經選了，不用再標）
  desc: string; // 一行：固定課程寫「課名・時間」，活動寫一句說明
  // 'event' 放在右欄「活動」，其餘放左欄「固定課程」
  group?: 'event';
  citySlug?: CitySlug; // 沒有對應 track 的 theme（party）要自己標城市；有 track 的由 theme 推
}

export interface MonthConfig {
  year: number;
  month: number; // 1-12
  titleEn: string;
  titleZh: string;
  // 日 -> 當天的場次。台南、高雄同一天都有課就放兩筆；課表依城市切換後一格只會剩一筆。
  highlights: Record<number, Highlight[]>;
  legend: LegendItem[];
}

/** 某一個城市看到的月曆：一天最多一個 highlight，圖例與註腳也只剩該城市的。 */
export interface MonthView {
  citySlug: CitySlug;
  year: number;
  month: number;
  titleEn: string;
  titleZh: string;
  highlights: Record<number, Highlight>;
  legend: LegendItem[];
}

// 依時間由舊到新排。新的月份 push 到後面；過期的月份「不要刪」——
// 課表 tab 會依今天（台灣時間）自動把它們收進最下面的「過去的課表」（見 splitMonths）。
export const MONTHS: MonthConfig[] = [
  {
    year: 2026,
    month: 10,
    titleEn: 'OCTOBER',
    titleZh: '十月',
    // 台南週日十月沒有開班，十一月起恢復（見 tainan-sun track）
    // 台南週四 Salsa 1-1 上完後 1-2 沒開成，週四的 track 已拿掉，所以這個月的週四用 label + citySlug 標
    highlights: {
      1: [
        { theme: 'tainanThu', label: 'Salsa', citySlug: 'tainan' },
        { theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' },
      ],
      // 二週年派對在台南文創園區，只在台南的月曆出現
      3: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      6: [{ theme: 'tainanTue', trackId: 'tainan-tue' }],
      8: [{ theme: 'tainanThu', label: 'Salsa', citySlug: 'tainan' }],
      13: [{ theme: 'tainanTue', trackId: 'tainan-tue' }],
      15: [
        { theme: 'tainanThu', label: 'Salsa', citySlug: 'tainan' },
        { theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' },
      ],
      20: [{ theme: 'tainanTue', trackId: 'tainan-tue' }],
      // ★ 這天高雄的課改在 24steps（說明在 kaohsiung-thu 課卡的 datesNote）
      22: [
        { theme: 'tainanThu', label: 'Salsa', citySlug: 'tainan' },
        { theme: 'kaohsiungThu', trackId: 'kaohsiung-thu', label: '★' },
      ],
      27: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue' },
      ],
      // 高雄 10/29 停課（老師還在國外），Bachata LV1 延到 11/5 開課；台南週四照常
      29: [{ theme: 'tainanThu', label: 'Salsa', citySlug: 'tainan' }],
    },
    legend: [
      { theme: 'tainanTue', mark: '週二・Bachata', title: '週二', desc: 'Bachata 1-3・1-2' },
      { theme: 'tainanThu', mark: '週四・Salsa', title: '週四', desc: 'Salsa 1-1', citySlug: 'tainan' },
      { theme: 'kaohsiungTue', mark: '週二・Salsa / Kizomba', title: '週二・24steps', desc: 'Salsa LV1・Kizomba 體驗課' },
      {
        theme: 'kaohsiungThu',
        mark: '週四・Bachata',
        title: '週四・Social hub',
        desc: 'Bachata 體驗課★・Bachata training・mini social',
      },
      {
        theme: 'party',
        title: '10/3（六）',
        desc: '二週年 Workshop / Party',
        citySlug: 'tainan',
      },
    ],
  },
  {
    year: 2026,
    month: 11,
    titleEn: 'NOVEMBER',
    titleZh: '十一月',
    // 台南週四 Salsa 1-2 原訂 11/5 開課，沒開成，整期拿掉。
    // 高雄週二正式課暫定 12/1 開課；11 月只有兩場 Salsa 體驗課（11/10 24steps、11/24 改在 Social hub）
    highlights: {
      3: [{ theme: 'tainanTue', trackId: 'tainan-tue' }],
      // 11/5 高雄是 Bachata 體驗課（深一階），11/12 起才是 Bachata LV1
      5: [
        { theme: 'kaohsiungThu', trackId: 'kaohsiung-thu', label: '體驗課', cellBg: 'bg-[#3f6fb8]' },
      ],
      // 亡靈節 Party 在台南；地點、時間、報名確定後再加進 EVENTS
      7: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      8: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
      // 台南週二 11/10、11/17 是 Bachata 新手體驗課（深一階）
      10: [
        { theme: 'tainanTue', trackId: 'tainan-tue', label: '體驗課', cellBg: 'bg-[#b8741c]' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: '體驗課', cellBg: 'bg-[#1f7377]' },
      ],
      12: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      15: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
      17: [{ theme: 'tainanTue', trackId: 'tainan-tue', label: '體驗課', cellBg: 'bg-[#b8741c]' }],
      19: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      22: [{ theme: 'tainanSun', trackId: 'tainan-sun', cancelled: true }],
      // ★ 高雄這場 Salsa 體驗課在 Social hub，不在當時週二用的 24steps（說明在這個月的圖例）
      24: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: '體驗課★', cellBg: 'bg-[#1f7377]' },
      ],
      26: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      29: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
    },
    legend: [
      { theme: 'tainanTue', title: '週二・Bachata', desc: 'Lv2 / Lv1 新手班・19:30–22:30' },
      { theme: 'tainanSun', title: '週日・Body / Salsa', desc: 'Body Movement / 單人 Salsa・14:00–16:00' },
      {
        theme: 'party',
        title: '11/7（六）亡靈節 Party',
        desc: 'Día de Muertos',
        group: 'event',
        citySlug: 'tainan',
      },
      {
        theme: 'tainanTue',
        title: '11/10・11/17（二）Bachata 體驗課',
        desc: '零基礎、沒有舞伴都可以來',
        group: 'event',
      },
      {
        theme: 'kaohsiungThu',
        mark: '週四・Bachata',
        title: '週四・Social hub',
        desc: 'Bachata LV1 / Bachata training / mini social・19:30–23:00',
      },
      {
        theme: 'kaohsiungThu',
        title: '11/5（四）Bachata 體驗課',
        desc: '零基礎、沒有舞伴都可以來',
        group: 'event',
      },
      {
        theme: 'kaohsiungTue',
        mark: '週二・Salsa 體驗課',
        title: '11/10・11/24（二）Salsa 體驗課',
        desc: '11/10 在 24steps・11/24 在 Social hub★',
        group: 'event',
      },
    ],
  },
  {
    year: 2026,
    month: 12,
    titleEn: 'DECEMBER',
    titleZh: '十二月',
    // 台南週日 12 月只有 12/20 有課；台南週四 Salsa 1-2 沒開成，沒有週四課；高雄週二 12/1 開課；12/31 高雄跨年 Party
    highlights: {
      1: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue' },
      ],
      3: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      8: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue' },
      ],
      // 高雄週四 12/10 停課
      10: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu', cancelled: true }],
      // Latin Rooftop Party（tainanlatin 主辦，免費入場）在台南文創園區頂樓，只在台南的月曆出現
      12: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      15: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue' },
      ],
      17: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      // 格紋童話 Plaid Wonderland（交換禮物＋體驗課・Mini Social）在台南教室，只在台南的月曆出現
      19: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      20: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
      22: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue' },
      ],
      24: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      // Legends 拉丁之夜，只在台南的月曆出現（時間、地點尚未確定）
      26: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      // 台南週二新一期 12/29 開課（12/29–1/26 五堂）；高雄這天 20:30 是 Salsa 體驗課（深一階）
      29: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: '體驗課', cellBg: 'bg-[#1f7377]' },
      ],
      // 12/31 跨年舞會在高雄 Social hub，報名見 EVENTS 的 kaohsiung-newyear-party-1231
      31: [{ theme: 'party', label: 'PARTY', citySlug: 'kaohsiung' }],
    },
    legend: [
      { theme: 'tainanTue', title: '週二・Bachata', desc: 'Lv2 / Lv1 新手班・19:30–22:30' },
      { theme: 'tainanSun', title: '週日・Body / Salsa', desc: '只有 12/20・14:00–16:00' },
      {
        theme: 'party',
        title: '12/12（六）Latin Rooftop Party',
        desc: '頂樓異國美食市集 × 拉丁派對・15:00–21:00・台南文創園區頂樓・免費入場',
        group: 'event',
        citySlug: 'tainan',
      },
      {
        theme: 'party',
        title: '12/19（六）格紋童話 Plaid Wonderland',
        desc: '交換禮物・體驗課・Mini Social・14:00–18:15',
        group: 'event',
        citySlug: 'tainan',
      },
      {
        theme: 'tainanSun',
        title: '12/20（日）Salsa 單人體驗課',
        desc: '16:00–17:00（暫定）',
        group: 'event',
      },
      {
        theme: 'party',
        title: '12/26（六）Legends 拉丁之夜',
        desc: '台南・活動細節敬請期待',
        group: 'event',
        citySlug: 'tainan',
      },
      { theme: 'kaohsiungTue', mark: '週二・Salsa', title: '週二・Social hub', desc: 'Salsa LV1・Pratica・19:30–21:30' },
      {
        theme: 'kaohsiungTue',
        title: '12/29（二）Salsa 體驗課',
        desc: '20:30–22:00・零基礎、沒有舞伴都可以來',
        group: 'event',
      },
      {
        theme: 'kaohsiungThu',
        mark: '週四・Bachata',
        title: '週四・Social hub',
        desc: 'Bachata LV1 / Bachata Training / Mini Social・19:30–23:00',
      },
      {
        theme: 'party',
        title: '12/31（四）跨年舞會',
        desc: 'Paleta Latina 拉丁調色盤・19:00 起・Social hub',
        group: 'event',
        citySlug: 'kaohsiung',
      },
    ],
  },
  {
    year: 2027,
    month: 1,
    titleEn: 'JANUARY',
    titleZh: '一月',
    // 台南週日只有 1/10、1/17、1/31（1/3、1/24 沒排）；台南週二新一期 12/29–1/26，1/19、1/26 課後 21:00 有 Bachata 體驗課；1/21、1/28（四）21:00 有 Salsa 體驗課。
    // 高雄週二 19:30 整個月都是 Salsa LV1；1/5 21:00 是 Bachata 體驗課，1/12 起 20:30 開全新的 Bachata LV1。
    // 高雄週四 1/7 起升 Bachata LV2；20:30 那堂 1/7 還是 Bachata Training，1/14 起改成 Bachata Foundation。
    highlights: {
      // 1/5 高雄週二 21:00 是 Bachata 體驗課（深一階）
      5: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: '體驗課', cellBg: 'bg-[#1f7377]' },
      ],
      7: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      // 1/9 台南舞會、1/16 Legends 拉丁之夜（每月第三個週六），只在台南的月曆出現；細節見 EVENTS
      9: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      10: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
      12: [
        { theme: 'tainanTue', trackId: 'tainan-tue' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: 'Salsa・Bachata' },
      ],
      14: [{ theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' }],
      16: [{ theme: 'party', label: 'PARTY', citySlug: 'tainan' }],
      17: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
      // 1/19、1/26 台南 Lv2 照常，21:00 加開 Bachata 體驗課（深一階）
      19: [
        { theme: 'tainanTue', trackId: 'tainan-tue', label: '體驗課', cellBg: 'bg-[#b8741c]' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: 'Salsa・Bachata' },
      ],
      // 1/21、1/28 台南加開 Salsa 體驗課（台南週四沒有常態課、沒有 track，用 label + citySlug 標）
      21: [
        { theme: 'tainanThu', label: '體驗課', citySlug: 'tainan' },
        { theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' },
      ],
      26: [
        { theme: 'tainanTue', trackId: 'tainan-tue', label: '體驗課', cellBg: 'bg-[#b8741c]' },
        { theme: 'kaohsiungTue', trackId: 'kaohsiung-tue', label: 'Salsa・Bachata' },
      ],
      28: [
        { theme: 'tainanThu', label: '體驗課', citySlug: 'tainan' },
        { theme: 'kaohsiungThu', trackId: 'kaohsiung-thu' },
      ],
      // Dominican Bachata 專攻班（Workshop + Mini Social）在台南，報名見 EVENTS 的 tainan-dominican-bachata-0130
      // 高雄同一天是 Social hub 舞會，時間、費用還沒公布
      30: [
        { theme: 'party', label: '專攻班', citySlug: 'tainan' },
        { theme: 'party', label: 'PARTY', citySlug: 'kaohsiung' },
      ],
      31: [{ theme: 'tainanSun', trackId: 'tainan-sun' }],
    },
    legend: [
      { theme: 'tainanTue', title: '週二・Bachata', desc: 'Lv2・19:30–20:50' },
      { theme: 'tainanSun', title: '週日・Body / Salsa', desc: 'Body Movement / 單人 Salsa・14:00–16:00' },
      {
        theme: 'party',
        title: '1/9（六）舞會',
        desc: '18:30–23:00・活動細節敬請期待',
        group: 'event',
        citySlug: 'tainan',
      },
      {
        theme: 'party',
        title: '1/16（六）Legends 拉丁之夜',
        desc: '21:00–24:00・活動細節敬請期待',
        group: 'event',
        citySlug: 'tainan',
      },
      {
        theme: 'tainanTue',
        title: '1/19・1/26（二）Bachata 體驗課',
        desc: '21:00–22:00・零基礎、沒有舞伴都可以來',
        group: 'event',
      },
      {
        theme: 'tainanThu',
        mark: '週四・Salsa 體驗課',
        title: '1/21・1/28（四）Salsa 體驗課',
        desc: '21:00–22:00・零基礎、沒有舞伴都可以來',
        group: 'event',
        citySlug: 'tainan',
      },
      {
        theme: 'party',
        title: '1/30（六）Dominican Bachata 專攻班',
        desc: 'Tony・Workshop 14:00–17:00・Mini Social 17:00–18:00',
        group: 'event',
        citySlug: 'tainan',
      },
      { theme: 'kaohsiungTue', mark: '週二・Salsa / Bachata', title: '週二・Social hub', desc: 'Salsa LV1 / Bachata LV1（1/12 起）・19:30–21:30' },
      {
        theme: 'kaohsiungThu',
        mark: '週四・Bachata',
        title: '週四・Social hub',
        desc: 'Bachata LV2 / Bachata Foundation（1/14 起）/ Mini Social・19:30–23:00',
      },
      {
        theme: 'kaohsiungTue',
        title: '1/5（二）Bachata 體驗課',
        desc: '21:00–22:00・零基礎、沒有舞伴都可以來',
        group: 'event',
      },
      {
        theme: 'party',
        title: '1/30（六）Social hub 舞會',
        desc: '活動細節敬請期待',
        group: 'event',
        citySlug: 'kaohsiung',
      },
    ],
  },
];

export interface YearMonth {
  year: number;
  month: number; // 1-12
}

/** 台灣時間的「這個月」。server 端算（Vercel 跑在 UTC，月初 0–8 點會差一個月）。 */
export function taipeiYearMonth(now: Date = new Date()): YearMonth {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month') };
}

/**
 * 月曆分兩區：current = 這個月與之後（輪播，預設停在第一個 = 這個月），
 * archived = 已經過去的月份（新到舊，放進「過去的課表」）。
 * 萬一 MONTHS 全部都過期（忘了加新月份），最後一個月留在輪播，不讓課表變空白。
 */
export function splitMonths<T extends YearMonth>(
  months: T[],
  today: YearMonth
): { current: T[]; archived: T[] } {
  const key = (m: YearMonth) => m.year * 12 + m.month;
  let current = months.filter((m) => key(m) >= key(today));
  let past = months.filter((m) => key(m) < key(today));
  if (current.length === 0 && past.length > 0) {
    current = [past[past.length - 1]];
    past = past.slice(0, -1);
  }
  return { current, archived: [...past].reverse() };
}

/** 目前月份（getSessionStatus 用它補上場次 label 缺少的年份）。 */
export const MONTH: MonthConfig = MONTHS[0];

export const TRACKS: Track[] = [
  {
    id: 'tainan-sun',
    theme: 'tainanSun',
    cityEn: 'TAINAN',
    cityZh: '台南教室',
    sessionLabelEn: 'SUNDAY',
    dayZh: '週日',
    dance: 'Body & Salsa',
    danceNote: 'Body Movement・單人 Salsa',
    calendarLabel: 'Body・Salsa',
    tabLabel: '週日・台南',
    slots: [
      { time: '14:00–15:00', title: 'Body Movement' },
      { time: '15:00–16:00', title: '單人 Salsa' },
    ],
    datesTitle: '本期場次',
    dates: [
      { label: '11/8' },
      { label: '11/15' },
      { label: '11/22', cancelled: true },
      { label: '11/29' },
      { label: '12/20' },
      // 一月只有這三天有課（1/3、1/24 沒排）
      { label: '1/10', year: 2027 },
      { label: '1/17', year: 2027 },
      { label: '1/31', year: 2027 },
    ],
    notes: [
      'Body Movement 與單人 Salsa 可以分開上，只上其中一堂也可以；兩堂都能用課卡。',
      '課卡效期半年。',
    ],
    eventIds: ['tainan-salsa-trial-1220'],
    walkIn: true,
    venueSlug: 'tainan',
    pricePlanId: 'card-plan',
    priceSummary: '課卡 6 堂 $2000・單堂 $400',
  },
  {
    id: 'tainan-tue',
    theme: 'tainanTue',
    cityEn: 'TAINAN',
    cityZh: '台南教室',
    sessionLabelEn: 'TUESDAY',
    dayZh: '週二',
    badge: 'Bachata Lv2 新一期 12/29 開課',
    badgeNote: '12/29–1/26 連續五週，之後每期接著開',
    dance: 'Bachata',
    danceNote: 'Lv2',
    calendarLabel: 'Bachata',
    tabLabel: '週二・台南',
    // 時段寫 12/29 起的新一期。這一期只開 Lv2（原訂 20:50 的 1-2 沒開成）。
    slots: [
      { time: '19:30–20:30', title: 'Bachata Lv2' },
      { time: '20:30–20:50', title: 'Pratica 練習時間', practice: true },
    ],
    datesTitle: '場次',
    dates: [
      { label: '11/3', note: '舊班最後一堂' },
      { label: '11/10', note: '體驗課' },
      { label: '11/17', note: '體驗課' },
      { label: '11/24', note: '新班開課' },
      { label: '12/1' },
      { label: '12/8' },
      { label: '12/15' },
      { label: '12/22', note: '本期最後一堂' },
      { label: '12/29', note: '新一期開課' },
      { label: '1/5', year: 2027 },
      { label: '1/12', year: 2027 },
      { label: '1/19', note: '加開體驗課', year: 2027 },
      { label: '1/26', note: '加開體驗課', year: 2027 },
    ],
    // 11/10、11/17 的體驗課拆成小卡放在課卡裡。
    // 同一時段給舊生的進度班不上官網，只在學生群組公告。
    eventIds: ['tainan-bachata-trial-1110'],
    venueSlug: 'tainan',
    pricePlanId: 'tuesday-plan',
    priceSummary: '整期 5 堂 $1600・單堂 $400・也能用課卡',
  },
  {
    id: 'kaohsiung-tue',
    theme: 'kaohsiungTue',
    cityEn: 'KAOHSIUNG',
    cityZh: '高雄教室',
    sessionLabelEn: 'TUESDAY',
    dayZh: '週二',
    badge: 'Bachata LV1 全新開班 1/12 起',
    badgeNote: '週二、週四都在 Social hub 上課',
    dance: 'Salsa & Bachata',
    danceNote: 'Salsa LV1・Bachata LV1',
    // 12 月只有 Salsa；1/12 起兩種舞，月曆格子用 highlight 的 label 蓋掉
    calendarLabel: 'Salsa',
    tabLabel: '週二・高雄',
    // 時段寫 1/12 起每週二的安排；1/5 的 20:30 還沒開 Bachata LV1，21:00 是 Bachata 體驗課（見場次的註記）
    slots: [
      { time: '19:30–20:30', title: 'Salsa LV1', note: 'Sean + Matilda' },
      { time: '20:30–21:30', title: 'Bachata LV1', note: 'Sean + Serena・1/12 起新開班' },
    ],
    datesTitle: '場次',
    dates: [
      { label: '11/10', note: 'Salsa 體驗課' },
      { label: '11/24', note: 'Salsa 體驗課' },
      { label: '12/1', note: 'LV1 開課' },
      { label: '12/8' },
      { label: '12/15' },
      { label: '12/22' },
      { label: '12/29', note: '體驗課' },
      { label: '1/5', note: 'Salsa＋體驗課', year: 2027 },
      { label: '1/12', note: 'Bachata 開課', year: 2027 },
      { label: '1/19', year: 2027 },
      { label: '1/26', year: 2027 },
    ],
    walkIn: true,
    venueSlug: 'kaohsiung-social-hub',
    pricePlanId: 'card-plan',
    priceSummary: '課卡 6 堂 $2000・單堂 $400',
  },
  {
    id: 'kaohsiung-thu',
    theme: 'kaohsiungThu',
    cityEn: 'KAOHSIUNG',
    cityZh: '高雄教室',
    sessionLabelEn: 'THURSDAY',
    dayZh: '週四',
    badge: 'Bachata LV2 1/7 起',
    badgeNote: '每週四 Bachata 課，課後接 Bachata Foundation 與 Mini Social；20:30 那堂 1/7 還是 Bachata Training，1/14 起改成 Foundation',
    dance: 'Bachata',
    danceNote: 'Bachata LV2・Foundation・Mini Social',
    calendarLabel: 'Bachata',
    tabLabel: '週四・高雄',
    slots: [
      { time: '19:30–20:30', title: 'Bachata LV2', note: 'Sean + Serena' },
      { time: '20:30–21:30', title: 'Bachata Foundation', note: 'Adonis + Joyce・1/14 起' },
      { time: '21:30–23:00', title: 'Mini Social' },
    ],
    datesTitle: '場次',
    dates: [
      { label: '11/5', note: '體驗課' },
      { label: '11/12', note: 'LV1 開課' },
      { label: '11/19' },
      { label: '11/26' },
      { label: '12/3' },
      { label: '12/10', cancelled: true },
      { label: '12/17' },
      { label: '12/24' },
      { label: '1/7', note: 'LV2 開始', year: 2027 },
      { label: '1/14', note: 'Foundation 開始', year: 2027 },
      { label: '1/21', year: 2027 },
      { label: '1/28', year: 2027 },
    ],
    walkIn: true,
    venueSlug: 'kaohsiung-social-hub',
    pricePlanId: 'card-plan',
    priceSummary: '課卡 6 堂 $2000・單堂 $400',
  },
];

// ---- 籌備中的課程（預告用，還沒有日期／費用）----
// 課表頁尾的 COMING SOON 卡與首頁公告條共用同一份文字，改這裡兩邊會一起變。
// 真的開課後把內容搬進 TRACKS，並把這個陣列清空即可。

export interface UpcomingTrack {
  id: string; // 錨點 id
  theme: ThemeKey;
  cityEn: string;
  cityZh: string;
  sessionLabelEn: string;
  dayZh: string;
  courses: string[]; // 預計開的課程名稱
  note: string; // 卡片上的說明
  venueSlug: VenueSlug;
  bannerText: string; // 首頁公告條的一行字
}

// 高雄週二 12/1 起正式開課，放在 TRACKS（kaohsiung-tue）；目前沒有籌備中的課程。
export const UPCOMING_TRACKS: UpcomingTrack[] = [];

/** 取得某間教室的所有課程 track。 */
export function getTracksByVenue(slug: VenueSlug): Track[] {
  return TRACKS.filter((t) => t.venueSlug === slug);
}

/** 取得某個城市（可能有好幾間教室）的所有課程 track（據點頁用來列出該城市的課表）。 */
export function getTracksByCity(citySlug: CitySlug): Track[] {
  return TRACKS.filter((t) => getVenue(t.venueSlug).citySlug === citySlug);
}

function trackCity(trackId: string): CitySlug | undefined {
  const track = TRACKS.find((t) => t.id === trackId);
  return track ? getVenue(track.venueSlug).citySlug : undefined;
}

/** 這個 theme 有沒有課在該城市（圖例用 theme 推城市，party 這種沒 track 的要自己標）。 */
function themeInCity(theme: ThemeKey, citySlug: CitySlug): boolean {
  return TRACKS.some(
    (t) => t.theme === theme && getVenue(t.venueSlug).citySlug === citySlug
  );
}

/**
 * 把一個月的資料縮成某個城市看到的樣子：
 * 有 trackId 的場次看課卡的據點在哪個城市；沒有的看 citySlug，兩者都沒有就兩個城市都顯示。
 */
export function getMonthForCity(month: MonthConfig, citySlug: CitySlug): MonthView {
  const highlights: Record<number, Highlight> = {};
  for (const [day, items] of Object.entries(month.highlights)) {
    const hit = items.find((h) =>
      h.trackId ? trackCity(h.trackId) === citySlug : !h.citySlug || h.citySlug === citySlug
    );
    if (hit) highlights[Number(day)] = hit;
  }
  const legend = month.legend.filter((item) =>
    item.citySlug ? item.citySlug === citySlug : themeInCity(item.theme, citySlug)
  );
  return {
    citySlug,
    year: month.year,
    month: month.month,
    titleEn: month.titleEn,
    titleZh: month.titleZh,
    highlights,
    legend,
  };
}

/**
 * 月曆下方的小標記：每個顏色一個。固定課程全列；活動只補上還沒出現過的顏色
 * （例如台南週四只有體驗課），紫色（派對、Workshop）統一叫「其他活動」。
 */
export function getMonthMarks(legend: LegendItem[]): { theme: ThemeKey; text: string }[] {
  const marks: { theme: ThemeKey; text: string }[] = [];
  const sorted = [
    ...legend.filter((item) => item.group !== 'event' && item.theme !== 'party'),
    ...legend.filter((item) => item.group === 'event' && item.theme !== 'party'),
    ...legend.filter((item) => item.theme === 'party'),
  ];
  for (const item of sorted) {
    if (marks.some((m) => m.theme === item.theme)) continue;
    marks.push({
      theme: item.theme,
      text: item.theme === 'party' ? '其他活動' : (item.mark ?? item.title),
    });
  }
  return marks;
}

// ---- 報名活動（報名頁 /enroll、課表頁「其他活動」分頁）----
//
// 一場活動一筆。體驗課、新開的課程、客座 Workshop／Party 都放這裡，
// 跟課表共用同一份 THEMES 與 MONTH.year，兩邊的顏色與年份不會走鐘。
//
// 維護規則：
// - 表單還沒開放就把 enrollUrl 留成空字串 ''，那一場整張卡不會顯示（日期可以先寫進去佔位）。
// - 辦完的活動不用手動刪，程式會用今天的日期自動隱藏（跨天活動要等最後一天過完）。
// - venueSlug 不確定就不要填，卡片上就不顯示地點；亂填地址會跟據點頁的地址打架。
// - 跨年的場次一定要填 year，否則排序會把一月排到十月前面。

export type EventKind = 'trial' | 'course' | 'workshop';

/** 外借場地。不是我們自己的據點，所以刻意不進 src/data/venues.ts（那裡是 NAP 單一來源）。 */
export interface ExternalVenue {
  name: string;
  addressFull: string;
  mapLink: string;
}

export interface EnrollEvent {
  id: string; // 錨點 id 與 JSON-LD @id，例如 'tainan-salsa-trial-0924'
  kind: EventKind;
  theme: ThemeKey; // 只用來上小面積的舞種／活動色（日期章上緣與 chip）
  danceStyle: string; // 'Salsa'
  title: string;
  note?: string; // 卡片上的補充說明
  year?: number; // 預設 MONTH.year；跨年場次才要填
  dateLabel: string; // '9/24'
  endDateLabel?: string; // 跨天活動的最後一天
  separateDates?: boolean; // dateLabel、endDateLabel 是兩場各自獨立的日期（1/19、1/26），不是一段期間
  weekdayEn: string; // 'THU'（日期章上緣）
  startTime?: string; // '19:30'
  endTime?: string; // '21:00'
  citySlug?: CitySlug; // 沒填 venueSlug（外借場地、地點未定）時要自己標城市；都沒有就兩個城市都顯示
  poster?: string; // 海報（直式 4:5），放 public/events/，例如 '/events/tainan-bachata-trial-0119.jpg'；沒填就顯示日期色塊
  venueSlug?: VenueSlug; // 我們自己的據點
  externalVenue?: ExternalVenue; // 外借場地（與 venueSlug 二擇一）
  price?: number; // 有數字才輸出 JSON-LD 的 offers
  priceNote?: string; // 卡片上顯示的費用文字，例如 '單堂 $400'
  enrollUrl: string; // 空字串 = 報名未開放 → 整張卡不顯示（除非有填 enrollPending）
  // 表單還沒開但要先曝光：有填這行字，卡片照樣顯示，按鈕改成私訊粉專。不會輸出 JSON-LD。
  enrollPending?: string;
  kindLabel?: string; // 覆寫卡片上的「體驗課／新開課程」標籤，例如 '本期 11/3 結束'
  alert?: string; // 卡片上醒目的提醒（截止日之類），一句話就好
  bannerText?: string; // 有填就是「主打活動」：辦完之前首頁公告條與 Hero 會改推這一場
}

// 台南週二 Bachata 12/29 這一期的報名表（填表時選方案、付款）
const TAINAN_TUE_1229_FORM =
  'https://docs.google.com/forms/d/1N-R2i_BlhEQOOA2v1d9v8KqkLlvfv4TWJsORiJdi9aE/viewform';

const KAOHSIUNG_TRIAL_FORM =
  'https://docs.google.com/forms/d/e/1FAIpQLSegflVSfuc2llsPhdfoWaKh57dSTafoa1WwLG-PyivXiyXXQg/viewform';

// 高雄以前週二用的場地，2026/12 起不再使用（週二、週四都在 Social hub）。
// 只給已經辦完的活動留紀錄，新活動不要用。
const FORMER_24STEPS: ExternalVenue = {
  name: '24steps',
  addressFull: '800 高雄市新興區仁智街 304 之 3 號 3 樓',
  mapLink: 'https://maps.app.goo.gl/2QFtsTbWmrsPPp6D9',
};

export const EVENTS: EnrollEvent[] = [
  {
    id: 'tainan-salsa-trial-0924',
    kind: 'trial',
    theme: 'tainanSun',
    danceStyle: 'Salsa',
    title: '台南 Salsa 體驗課',
    note: '零基礎、沒有舞伴都可以來，單堂就能參加。',
    dateLabel: '9/24',
    weekdayEn: 'THU',
    venueSlug: 'tainan',
    // TODO: 上課時間與費用確定後補 startTime / endTime / priceNote
    enrollUrl: 'https://forms.gle/icAqBNGFgdR62k7X7',
  },
  {
    id: 'tainan-salsa-lv1-1001',
    kind: 'course',
    theme: 'tainanThu',
    danceStyle: 'Salsa',
    title: '台南週四 Salsa 1-1',
    note: '10/1–10/29 連續五週，19:15–20:30 上課，20:30–21:45 練習時間。',
    dateLabel: '10/1',
    endDateLabel: '10/29',
    weekdayEn: 'THU',
    startTime: '19:15',
    endTime: '21:45',
    venueSlug: 'tainan',
    price: 2000,
    priceNote: '整期 5 堂 $2000・單堂 $450',
    enrollUrl: 'https://forms.gle/Yf1afY8bg8qaAfJ28',
  },
  {
    id: 'tainan-bachata-tue-1006',
    kind: 'course',
    theme: 'tainanTue',
    danceStyle: 'Bachata',
    title: '台南週二 Bachata 1-3・1-2',
    kindLabel: '本期 11/3 結束',
    note: '19:30 Bachata 1-3・21:00 Bachata 1-2',
    dateLabel: '10/6',
    endDateLabel: '11/3',
    weekdayEn: 'TUE',
    startTime: '19:30',
    endTime: '22:30',
    venueSlug: 'tainan',
    price: 1600,
    priceNote: '整期 5 堂 $1600・單堂 $400',
    enrollUrl: 'https://forms.gle/LYF74guiYbcggBCD9',
  },
  {
    id: 'tainan-bachata-trial-1110',
    kind: 'trial',
    theme: 'tainanTue',
    danceStyle: 'Bachata',
    title: '台南 Bachata 新手體驗課',
    kindLabel: '給新朋友',
    note: '兩天擇一・先填表，當天現場繳費',
    dateLabel: '11/10',
    endDateLabel: '11/17',
    weekdayEn: 'TUE',
    startTime: '21:00',
    endTime: '22:30',
    venueSlug: 'tainan',
    price: 200,
    priceNote: '單人 $200・雙人 $300',
    enrollUrl:
      'https://docs.google.com/forms/d/11aLQeYDTDUtxv6li3hOpPSDwRsN1mmf1QQBCN2kNvHs/viewform',
    bannerText: '11/10、11/17（二）台南 Bachata 新手體驗課 $200，零基礎、沒有舞伴都可以來',
  },
  {
    id: 'tainan-bachata-lv2-1124',
    kind: 'course',
    theme: 'tainanTue',
    danceStyle: 'Bachata',
    title: '台南週二 Bachata Lv2',
    note: '19:30 上課・20:30 練習',
    dateLabel: '11/24',
    endDateLabel: '12/22',
    weekdayEn: 'TUE',
    startTime: '19:30',
    endTime: '21:00',
    venueSlug: 'tainan',
    price: 1600,
    priceNote: '整期 5 堂 $1600',
    // 不用報名表：enrollUrl 留空，卡片按鈕是私訊粉專
    enrollUrl: '',
    enrollPending: '不用填報名表，私訊我們就能報名',
  },
  {
    id: 'tainan-bachata-lv1-1124',
    kind: 'course',
    theme: 'tainanTue',
    danceStyle: 'Bachata',
    title: '台南週二 Bachata Lv1 新手班',
    note: '零基礎、沒舞伴都可以',
    dateLabel: '11/24',
    weekdayEn: 'TUE',
    startTime: '21:00',
    endTime: '22:00',
    venueSlug: 'tainan',
    // 用課卡，跟台南週日、高雄共用同一張
    price: 400,
    priceNote: '課卡 6 堂 $2000・單堂 $400',
    // 不用報名表：enrollUrl 留空，卡片按鈕是私訊粉專
    enrollUrl: '',
    enrollPending: '不用填報名表，私訊我們就能報名',
  },
  {
    id: 'tainan-bachata-lv2-1229',
    kind: 'course',
    theme: 'tainanTue',
    danceStyle: 'Bachata',
    title: '台南週二 Bachata Lv2',
    note: '12/29–1/26 連續五週・19:30 上課、20:30 練習時間・整期可以補課，也能用課卡',
    dateLabel: '12/29',
    endDateLabel: '1/26',
    weekdayEn: 'TUE',
    startTime: '19:30',
    endTime: '20:50',
    venueSlug: 'tainan',
    price: 1600,
    priceNote: '整期 5 堂 $1600・單堂 $400',
    enrollUrl: TAINAN_TUE_1229_FORM,
  },
  {
    id: 'tainan-salsa-trial-1220',
    kind: 'trial',
    theme: 'tainanSun',
    danceStyle: 'Salsa',
    title: '台南 Salsa 單人體驗課',
    note: '零基礎、沒有舞伴都可以來（暫定）。',
    dateLabel: '12/20',
    weekdayEn: 'SUN',
    startTime: '16:00',
    endTime: '17:00',
    venueSlug: 'tainan',
    // TODO: 費用與報名方式確定後補 priceNote，並填入 enrollUrl（或 enrollPending）才會顯示
    enrollUrl: '',
  },
  {
    id: 'kaohsiung-kizomba-trial-1001',
    kind: 'trial',
    theme: 'kaohsiungThu',
    danceStyle: 'Kizomba',
    title: '高雄 Kizomba 百元體驗課',
    note: '零基礎、沒有舞伴都可以來，課後接 Bachata training 與 mini social。',
    dateLabel: '10/1',
    weekdayEn: 'THU',
    startTime: '19:30',
    endTime: '20:30',
    venueSlug: 'kaohsiung-social-hub',
    price: 100,
    priceNote: '體驗價 $100',
    // 高雄體驗課共用同一張表單，填表時再選場次
    enrollUrl: KAOHSIUNG_TRIAL_FORM,
  },
  {
    id: 'kaohsiung-salsa-trial-1015',
    kind: 'trial',
    theme: 'kaohsiungThu',
    danceStyle: 'Salsa',
    title: '高雄 Salsa 百元體驗課',
    note: '零基礎、沒有舞伴都可以來，課後接 Bachata training 與 mini social。',
    dateLabel: '10/15',
    weekdayEn: 'THU',
    startTime: '19:30',
    endTime: '20:30',
    venueSlug: 'kaohsiung-social-hub',
    price: 100,
    priceNote: '體驗價 $100',
    // 三場共用同一張表單，填表時再選場次
    enrollUrl: KAOHSIUNG_TRIAL_FORM,
  },
  {
    id: 'kaohsiung-bachata-trial-1022',
    kind: 'trial',
    theme: 'kaohsiungThu',
    danceStyle: 'Bachata',
    title: '高雄 Bachata 百元體驗課',
    note: '⚠️ 這一場改在 24steps（新興區），不是 Social hub。零基礎、沒有舞伴都可以來，課後接 Bachata training；10/29 停課，11/5 起每週四 Bachata LV1 在 Social hub 開課。',
    dateLabel: '10/22',
    weekdayEn: 'THU',
    startTime: '19:30',
    endTime: '20:30',
    citySlug: 'kaohsiung',
    externalVenue: FORMER_24STEPS,
    price: 100,
    priceNote: '體驗價 $100',
    // 高雄體驗課共用同一張表單，填表時再選場次
    enrollUrl: KAOHSIUNG_TRIAL_FORM,
    bannerText: '10/22（四）高雄 Bachata 體驗課開放報名（本場改在 24steps），零基礎、沒有舞伴都可以來',
  },
  {
    id: 'kaohsiung-kizomba-trial-1027',
    kind: 'trial',
    theme: 'kaohsiungTue',
    danceStyle: 'Kizomba',
    title: '高雄 Kizomba 百元體驗課',
    note: '零基礎、沒有舞伴都可以來。同一晚 19:30 Salsa LV1 新開，可以連著上；11 月起每週二 Kizomba LV1。',
    dateLabel: '10/27',
    weekdayEn: 'TUE',
    startTime: '20:30',
    endTime: '21:30',
    citySlug: 'kaohsiung',
    externalVenue: FORMER_24STEPS,
    price: 100,
    priceNote: '體驗價 $100',
    // 高雄體驗課共用同一張表單，填表時再選場次
    enrollUrl: KAOHSIUNG_TRIAL_FORM,
    bannerText: '10/27（二）高雄 24steps Kizomba 體驗課開放報名，同晚 Salsa LV1 新開',
  },
  {
    id: 'anniversary-1003',
    kind: 'workshop',
    theme: 'party',
    danceStyle: 'Bachata',
    title: "Baila'more 二週年 Workshop / Party",
    note: 'Workshop 14:00–17:30（Body Movement／Partner Work），Party 19:30–23:00 有表演環節；10/4 專題課程另行公告。詳細票種與價格以活動頁為準。',
    dateLabel: '10/3',
    weekdayEn: 'SAT',
    startTime: '14:00',
    endTime: '23:00',
    citySlug: 'tainan',
    // 場地是外借的文創園區，不是我們的教室。全站一律寫「台南」不寫「臺南」。
    externalVenue: {
      name: '台南文化創意產業園區',
      addressFull: '701 台南市東區北門路二段 16 號 2F',
      mapLink: 'https://maps.app.goo.gl/WbUDUafaSmBdhyUo8',
    },
    price: 1500,
    priceNote: 'Workshop 單堂 $750・Full Pass $1500 起',
    enrollUrl: 'https://sd-event.vercel.app/e/c3gsydpy',
  },
  {
    id: 'tainan-plaid-wonderland-1219',
    kind: 'workshop',
    theme: 'party',
    danceStyle: 'Party',
    title: '格紋童話 Plaid Wonderland',
    note: '王子公主下班也要交換禮物。14:00–16:00 破冰遊戲 × 交換禮物，16:15–18:15 體驗課 × Mini Social，零基礎也可以來。',
    dateLabel: '12/19',
    weekdayEn: 'SAT',
    startTime: '14:00',
    endTime: '18:15',
    venueSlug: 'tainan',
    price: 300,
    priceNote: '單場 $200・兩場全票 $300',
    // TODO: 報名表開放後填入 enrollUrl，並刪掉 enrollPending
    enrollUrl: '',
    enrollPending: '報名表即將開放，想先預約可以私訊我們',
  },
  {
    id: 'kaohsiung-bachata-trial-0105',
    kind: 'trial',
    theme: 'kaohsiungTue',
    danceStyle: 'Bachata',
    title: '高雄 Bachata 體驗課',
    note: '零基礎、沒有舞伴都可以來。',
    year: 2027,
    dateLabel: '1/5',
    weekdayEn: 'TUE',
    startTime: '21:00',
    endTime: '22:00',
    venueSlug: 'kaohsiung-social-hub',
    // TODO: 費用確定後補 priceNote
    enrollUrl: '',
    enrollPending: '私訊我們就能報名',
  },
  {
    // 1/21、1/28 兩場
    id: 'tainan-salsa-trial-0121',
    kind: 'trial',
    theme: 'tainanThu',
    danceStyle: 'Salsa',
    title: '台南 Salsa 體驗課',
    note: '零基礎、沒有舞伴都可以來。兩堂內容一樣，選一天或兩天都來都可以。22:00–22:30 是練習時間，當天現場繳費。',
    year: 2027,
    dateLabel: '1/21',
    endDateLabel: '1/28',
    separateDates: true,
    weekdayEn: 'THU',
    startTime: '21:00',
    endTime: '22:00',
    venueSlug: 'tainan',
    price: 200,
    priceNote: '每堂單人 $200・雙人 $300',
    poster: '/events/tainan-salsa-trial-0121.jpg',
    enrollUrl: 'https://forms.gle/iWTBRuX3UHUtZ65s8',
  },
  {
    // 1/19、1/26 兩場
    id: 'tainan-bachata-trial-0119',
    kind: 'trial',
    theme: 'tainanTue',
    danceStyle: 'Bachata',
    title: '台南 Bachata 體驗課',
    note: '零基礎、沒有舞伴都可以來。兩堂內容一樣，選一天或兩天都來都可以。22:00–22:30 是練習時間，當天現場繳費。',
    year: 2027,
    dateLabel: '1/19',
    endDateLabel: '1/26',
    separateDates: true,
    weekdayEn: 'TUE',
    startTime: '21:00',
    endTime: '22:00',
    venueSlug: 'tainan',
    price: 200,
    priceNote: '每堂單人 $200・雙人 $300',
    poster: '/events/tainan-bachata-trial-0119.jpg',
    enrollUrl: 'https://forms.gle/GFxMYJfRp9N2v3ok6',
  },
  {
    // 地點、費用、報名都還沒公布：只出現在課表頁的「其他活動」，報名頁不顯示
    id: 'tainan-party-0109',
    kind: 'workshop',
    kindLabel: '舞會',
    theme: 'party',
    danceStyle: 'Party',
    title: '台南舞會',
    note: '活動細節敬請期待。',
    year: 2027,
    dateLabel: '1/9',
    weekdayEn: 'SAT',
    startTime: '18:30',
    endTime: '23:00',
    citySlug: 'tainan',
    enrollUrl: '',
  },
  {
    id: 'tainan-legends-0116',
    kind: 'workshop',
    kindLabel: '舞會',
    theme: 'party',
    danceStyle: 'Party',
    title: 'Legends 拉丁之夜',
    note: '活動細節敬請期待。',
    year: 2027,
    dateLabel: '1/16',
    weekdayEn: 'SAT',
    startTime: '21:00',
    endTime: '24:00',
    citySlug: 'tainan',
    enrollUrl: '',
  },
  {
    // 時間、費用、報名都還沒公布：只出現在課表頁的「其他活動」
    id: 'kaohsiung-party-0130',
    kind: 'workshop',
    kindLabel: '舞會',
    theme: 'party',
    danceStyle: 'Party',
    title: 'Social hub 舞會',
    note: '活動細節敬請期待。',
    year: 2027,
    dateLabel: '1/30',
    weekdayEn: 'SAT',
    venueSlug: 'kaohsiung-social-hub',
    enrollUrl: '',
  },
  {
    id: 'tainan-dominican-bachata-0130',
    kind: 'workshop',
    theme: 'party',
    danceStyle: 'Bachata',
    title: 'Dominican Bachata 專攻班｜Tony',
    note: '14:00–17:00 Workshop，17:00–18:00 Mini Social，兩段合併報名。Open Level，剛開始跳、已經跳很久都歡迎。雙人團報每人再折 $100。',
    year: 2027,
    dateLabel: '1/30',
    weekdayEn: 'SAT',
    startTime: '14:00',
    endTime: '18:00',
    venueSlug: 'tainan',
    price: 1200,
    priceNote: '超早鳥 $1200（到 1/16）・早鳥 $1500（到 1/27）・原價 $1800',
    enrollUrl: 'https://sd-event.vercel.app/e/i0ib687a',
  },
  {
    id: 'kaohsiung-newyear-party-1231',
    kind: 'workshop',
    theme: 'party',
    danceStyle: 'Party',
    title: "Baila'more 2027 跨年舞會：Paleta Latina 拉丁調色盤",
    note: '12/31（四）19:00 一路跳到 1/1 凌晨 02:00，今年最後一天一起在教室跳舞跨年。票種與費用以活動頁為準。',
    dateLabel: '12/31',
    weekdayEn: 'THU',
    // 跳到隔天 02:00，但不要填 endTime：JSON-LD 會把它當成 12/31 02:00，變成比開始還早
    startTime: '19:00',
    venueSlug: 'kaohsiung-social-hub',
    // TODO: 費用確定後補 priceNote
    enrollUrl: 'https://sd-event.vercel.app/e/bdyvzhn6',
  },
];

/** 活動的年份。沒特別填就跟著課表的年份走。 */
export function getEventYear(event: EnrollEvent): number {
  return event.year ?? MONTH.year;
}

/** 排序用的數字鍵：20261003。跨年場次靠 year 才不會排錯。 */
function eventSortKey(event: EnrollEvent): number {
  const [month, day] = event.dateLabel.split('/').map(Number);
  return getEventYear(event) * 10000 + (month ?? 0) * 100 + (day ?? 0);
}

/**
 * 某一類還能報名的活動，依日期排序。
 * 排除兩種：報名還沒開放（enrollUrl 空的，點不下去的卡沒有意義）、已經辦完的。
 */
export function getUpcomingEvents(
  kind: EventKind,
  now: Date = new Date(),
  citySlug?: CitySlug
): EnrollEvent[] {
  return EVENTS.filter(
    (event) =>
      event.kind === kind && isOpen(event, now) && (!citySlug || isEventInCity(event, citySlug))
  ).sort((a, b) => eventSortKey(a) - eventSortKey(b));
}

/** 活動屬於哪個城市：自己標的優先，其次看據點；都沒有就兩個城市都顯示（跟 highlight 同一套規則）。 */
export function getEventCity(event: EnrollEvent): CitySlug | undefined {
  return event.citySlug ?? (event.venueSlug && getVenue(event.venueSlug).citySlug);
}

function isEventInCity(event: EnrollEvent, citySlug: CitySlug): boolean {
  const city = getEventCity(event);
  return !city || city === citySlug;
}

/**
 * 課表頁「其他活動」分頁：某城市還沒辦完的體驗課、舞會、Workshop，依日期排序。
 * 跟報名頁不同，還沒開放報名的也列（卡片上寫「報名資訊即將公布」）。
 */
export function getCityActivities(citySlug: CitySlug, now: Date): EnrollEvent[] {
  return EVENTS.filter(
    (event) => event.kind !== 'course' && isEventInCity(event, citySlug) && !isOver(event, now)
  ).sort((a, b) => eventSortKey(a) - eventSortKey(b));
}

/** 這場活動是不是在這一天（月曆格子點了要跳到哪張活動卡）。 */
export function isEventOn(event: EnrollEvent, year: number, month: number, day: number): boolean {
  if (getEventYear(event) !== year) return false;
  const label = `${month}/${day}`;
  return event.dateLabel === label || event.endDateLabel === label;
}

/**
 * 現在要主打的活動（有填 bannerText、表單已開、還沒辦完），依日期排序。
 * 空陣列時首頁退回 UPCOMING_TRACKS 的預告。
 */
export function getFeaturedEvents(now: Date = new Date()): EnrollEvent[] {
  return EVENTS.filter(
    (event) => event.bannerText && event.enrollUrl && isOpen(event, now)
  ).sort((a, b) => eventSortKey(a) - eventSortKey(b));
}

/** 用 id 找活動（課卡裡的小卡用）；已經辦完或不存在就回 null。 */
export function getOpenEvent(id: string, now: Date = new Date()): EnrollEvent | null {
  const event = EVENTS.find((e) => e.id === id);
  return event && isOpen(event, now) ? event : null;
}

/** 卡片要不要顯示：表單已開或有填 enrollPending，而且還沒辦完（跨天活動要等最後一天過完）。 */
function isOpen(event: EnrollEvent, now: Date): boolean {
  if (!event.enrollUrl && !event.enrollPending) return false;
  return !isOver(event, now);
}

/** 辦完了沒（跨天活動、兩場的體驗課都看最後一天）。 */
function isOver(event: EnrollEvent, now: Date): boolean {
  const lastDay = event.endDateLabel ?? event.dateLabel;
  // 跨年的活動（12/29–1/26）：結束月份比開始月份小，結束日算隔年
  const startMonth = Number(event.dateLabel.split('/')[0]);
  const endMonth = Number(lastDay.split('/')[0]);
  const endYear = getEventYear(event) + (endMonth < startMonth ? 1 : 0);
  return isPast(lastDay, endYear, now);
}

/**
 * 結構化資料用的開始時間：'10/3' + 2026 + '14:00' → '2026-10-03T14:00:00+08:00'。
 * 沒有時間就只到日期。放在這裡而不是 jsonLd.ts，因為它處理的是本檔特有的 dateLabel 格式。
 */
export function eventDateIso(
  label: string,
  year: number,
  time?: string
): string | null {
  const [month, day] = label.split('/').map(Number);
  if (!month || !day) return null;

  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return time ? `${date}T${time}:00+08:00` : date;
}

// ---- 費用方案（與課表共用顏色，方便客人對應）----

export interface PriceOption {
  name: string; // '整期 5 堂' / '課卡 6 堂' / '單堂'
  price: number;
}

export interface PriceCourse {
  name: string; // 'Bachata Lv1'
  theme: ThemeKey; // 該課程所屬 track，決定 chip 顏色
}

export interface PriceTier {
  title: string; // 'Lv1 課程'
  subtitle?: string;
  courses?: PriceCourse[]; // 適用課程（chip，依 track 上色）；標題已經講清楚是哪堂課就不用放
  options: PriceOption[];
}

export interface PriceChip {
  label: string; // '週日・台南'
  theme: ThemeKey; // 決定 chip 顏色，與課表一致
}

export interface PricePlan {
  id: string; // 錨點 id，對應 Track.pricePlanId
  name: string; // '課卡方案'
  chips: PriceChip[]; // 適用的「週X・城市」
  tiers: PriceTier[];
  note?: string;
}

export const PRICE_PLANS: PricePlan[] = [
  {
    id: 'card-plan',
    name: '課卡',
    chips: [
      { label: '週二・台南', theme: 'tainanTue' },
      { label: '週日・台南', theme: 'tainanSun' },
      { label: '週二・高雄', theme: 'kaohsiungTue' },
      { label: '週四・高雄', theme: 'kaohsiungThu' },
    ],
    tiers: [
      {
        title: '一張課卡，以下都能上',
        courses: [
          { name: 'Bachata Lv2', theme: 'tainanTue' },
          { name: 'Body Movement', theme: 'tainanSun' },
          { name: '單人 Salsa', theme: 'tainanSun' },
          { name: 'Salsa LV1', theme: 'kaohsiungTue' },
          { name: 'Bachata LV1', theme: 'kaohsiungTue' },
          { name: 'Bachata LV2', theme: 'kaohsiungThu' },
          { name: 'Bachata Training・Foundation', theme: 'kaohsiungThu' },
        ],
        options: [
          { name: '課卡 6 堂', price: 2000 },
          { name: '單堂', price: 400 },
        ],
      },
    ],
    // 「直接來」只限台南週日與高雄；台南週二 Lv1 要先私訊報名
    // 換行分成兩行顯示（PricingBoard 用 whitespace-pre-line）
    note: '效期半年・台南高雄共用・可插班\n台南週二請先填表報名，其他直接來上',
  },
  {
    id: 'tuesday-plan',
    name: '週二 Bachata Lv2（台南）',
    chips: [{ label: '週二・台南', theme: 'tainanTue' }],
    tiers: [
      {
        title: 'Lv2',
        subtitle: '12/29 起・填表報名',
        options: [
          { name: '整期 5 堂', price: 1600 },
          { name: '單堂', price: 400 },
        ],
      },
    ],
    note: '整期可以補課・也能用課卡（見上方）',
  },
];
