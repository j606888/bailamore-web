// 2026 年 11 月的實際資料，做為範例。新的月份：複製成 data.js 後改寫。
// 規則見 SKILL.md「資料怎麼填」。
const MONTH = { year: 2026, month: 11, en: 'NOVEMBER', zh: '十一月' };

const CITIES = {
  tainan: {
    en: 'TAINAN', zh: '台南教室', color: '#c8705f',
    // 日 → [theme, 格子小字, 深色(體驗課)] ；theme 為 null 表示停課
    days: {
      3: ['tainanTue', 'Bachata'], 5: ['tainanThu', 'Salsa'], 7: ['party', 'PARTY'],
      8: ['tainanSun', 'Body<br>Salsa'], 10: ['tainanTue', '體驗課', 1], 12: ['tainanThu', 'Salsa'],
      15: ['tainanSun', 'Body<br>Salsa'], 17: ['tainanTue', '體驗課', 1], 19: [null, '停課'],
      22: [null, '停課'], 24: ['tainanTue', 'Bachata'], 26: ['tainanThu', 'Salsa'],
      29: ['tainanSun', 'Body<br>Salsa'],
    },
    fixed: [
      ['tainanTue', '週二・Bachata', 'Lv2 / Lv1 新手班・19:30–22:30'],
      ['tainanThu', '週四・Salsa', 'Salsa 1-2・19:15–21:30'],
      ['tainanSun', '週日・Body / Salsa', 'Body Movement / 單人 Salsa・14–16'],
    ],
    events: [
      ['party', '11/7（六）亡靈節 Party', 'Día de Muertos'],
      ['tainanTue', '11/10・11/17（二）Bachata 體驗課', '零基礎、沒有舞伴都可以來'],
    ],
    tracks: [
      { theme: 'tainanTue', day: 'TUESDAY', w: 'TUE', zh: '週二', dance: 'Bachata', size: 132, with: 'Lv2・Lv1 新手班',
        venue: '丁宅・台南市中西區民族路二段 45 號 2F',
        slots: [['19:30–20:30', 'Bachata Lv2'], ['20:30–21:00', 'Pratica 練習時間', 1], ['21:00–22:00', 'Bachata Lv1 新手班', 0, '零基礎・沒舞伴都可以'], ['22:00–22:30', 'Pratica 練習時間', 1]],
        dates: [['11/3'], ['11/10', '體驗課'], ['11/17', '體驗課'], ['11/24', '新班']] },
      { theme: 'tainanThu', day: 'THURSDAY', w: 'THU', zh: '週四', dance: 'Salsa', size: 150, with: 'Salsa 1-2・丁丁 & Nora',
        venue: '丁宅・台南市中西區民族路二段 45 號 2F',
        slots: [['19:15–20:30', 'Salsa 1-2'], ['20:30–21:30', 'Pratica 練習時間', 1]],
        dates: [['11/5'], ['11/12'], ['11/19', '停課', 'off'], ['11/26']] },
      { theme: 'tainanSun', day: 'SUNDAY', w: 'SUN', zh: '週日', dance: 'Body & Salsa', size: 104, with: 'Body Movement・單人 Salsa',
        venue: '丁宅・台南市中西區民族路二段 45 號 2F',
        slots: [['14:00–15:00', 'Body Movement'], ['15:00–16:00', '單人 Salsa']],
        dates: [['11/8'], ['11/15'], ['11/22', '停課', 'off'], ['11/29']] },
    ],
  },
  kaohsiung: {
    en: 'KAOHSIUNG', zh: '高雄教室', color: '#22858a',
    days: {
      3: ['kaohsiungTue', 'Salsa<br>Kizomba'], 5: ['kaohsiungThu', 'Bachata'],
      10: ['kaohsiungTue', 'Salsa<br>Kizomba'], 12: ['kaohsiungThu', 'Bachata'],
      17: ['kaohsiungTue', 'Salsa<br>Kizomba'], 19: ['kaohsiungThu', 'Bachata'],
      24: ['kaohsiungTue', 'Salsa<br>Kizomba'], 26: ['kaohsiungThu', 'Bachata'],
    },
    fixed: [
      ['kaohsiungTue', '週二・Social hub', 'Salsa LV1 / Kizomba LV1・19:30–21:30'],
      ['kaohsiungThu', '週四・Social hub', 'Bachata LV1 / Bachata training / mini social・19:30–23:00'],
    ],
    events: [],
    tracks: [
      { theme: 'kaohsiungTue', day: 'TUESDAY', w: 'TUE', zh: '週二', dance: 'Salsa & Kizomba', size: 96, with: 'Salsa LV1・Kizomba LV1',
        venue: 'Social hub・高雄市三民區大昌二路 67 號 3 樓之 2',
        slots: [['19:30–20:30', 'Salsa LV1'], ['20:30–21:30', 'Kizomba LV1']],
        dates: [['11/3'], ['11/10'], ['11/17'], ['11/24']] },
      { theme: 'kaohsiungThu', day: 'THURSDAY', w: 'THU', zh: '週四', dance: 'Bachata', size: 132, with: 'Bachata LV1・training・mini social',
        venue: 'Social hub・高雄市三民區大昌二路 67 號 3 樓之 2',
        slots: [['19:30–20:30', 'Bachata LV1'], ['20:30–21:30', 'Bachata training'], ['21:30–23:00', 'mini social']],
        dates: [['11/5'], ['11/12'], ['11/19'], ['11/26']] },
    ],
  },
};
