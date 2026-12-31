'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  getCityActivities,
  getMonthMarks,
  isEventOn,
  THEMES,
  TRACKS,
  type MonthView,
} from './data';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

// 跟 IG 月課表圖同一套：深咖啡標題、週末紅字
const INK = 'text-[#3a1d17]';
const WEEKEND = 'text-[#c0574a]';

/** 格子小字：預設用課卡的 calendarLabel，「・」斷成兩行 */
function cellLines(label: string | undefined, trackId: string | undefined): string[] {
  const text = label ?? TRACKS.find((t) => t.id === trackId)?.calendarLabel ?? '';
  return text ? text.split('・') : [];
}

// 品牌抬頭（BAILA'MORE / 2026 SCHEDULE）不在這裡，它固定在 MonthCarousel 上方，只有年份跟著目前那一頁的月份走（跨年時 12 月是 2026、1 月是 2027）。
// config 是已經依城市過濾過的 MonthView（見 data.ts 的 getMonthForCity），一天最多一個 highlight。
// onSelectTrack：由 ScheduleBoard 傳入，讓月曆格子改成「切到該課表 tab 再捲過去」。
// onSelectEvent：體驗課、派對、Workshop 的格子改成切到「其他活動」分頁的那張卡。
// 沒帶 onSelectTrack 時（或 JS 還沒載入）維持原本的 #anchor 連結行為。
export default function MonthOverview({
  config,
  onSelectTrack,
  onSelectEvent,
}: {
  config: MonthView;
  onSelectTrack?: (trackId: string) => void;
  onSelectEvent?: (eventId: string) => void;
}) {
  const { year, month, titleEn, titleZh, highlights, legend } = config;

  // 已經過去的日子一律灰掉，今天加外框。頁面是預先產生的靜態 HTML，
  // 跟 TrackCard 一樣掛載後才用瀏覽器當下的日期算，避免 hydration mismatch。
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const now = new Date();
    setToday(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  }, []);
  const dayTime = (day: number) => new Date(year, month - 1, day).getTime();
  const isPastDay = (day: number) => !!today && dayTime(day) < today.getTime();
  const isToday = (day: number) => !!today && dayTime(day) === today.getTime();
  const TODAY_RING = 'ring-2 ring-[#3a1d17] ring-offset-1 md:ring-offset-2';

  // 今天起的活動才有卡片可以跳；掛載前（SSR）先不連
  const activities = onSelectEvent && today ? getCityActivities(config.citySlug, today) : [];
  const marks = getMonthMarks(legend);

  const firstWeekday = new Date(year, month - 1, 1).getDay(); // 0 = 週日
  const daysInMonth = new Date(year, month, 0).getDate();

  // 前置空白 + 1..daysInMonth
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <section className="w-full">
      {/* 頁首 */}
      <h2 className={cn('flex items-end gap-2 font-poppins font-black leading-none md:gap-4', INK)}>
        {/* clamp：NOVEMBER / SEPTEMBER 用固定 60px 在 390px 寬的手機會撐出水平捲動 */}
        <span className="text-[clamp(2.25rem,11.5vw,3.75rem)] md:text-7xl">{titleEn}</span>
        <span className="pb-1 text-2xl md:text-4xl">{titleZh}</span>
      </h2>

      {/* 月曆 */}
      {/* ring-inset：這張卡在輪播裡的寬度等於捲動容器寬度，
          外擴的 ring 會被 overflow 裁掉（左右兩側的線會不見），所以畫在框內。 */}
      <div className="mt-5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-inset ring-gray-200 md:p-5">
        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={cn(
                'pb-1 text-center text-sm font-bold md:text-base',
                i === 0 || i === 6 ? WEEKEND : INK
              )}
            >
              {w}
            </div>
          ))}

          {cells.map((day, idx) => {
            if (day === null) return <div key={`b-${idx}`} />;
            const hl = highlights[day];
            const weekday = idx % 7;
            const past = isPastDay(day);
            const todayRing = isToday(day) && TODAY_RING;
            const dayInk = past ? 'text-gray-300' : weekday === 0 || weekday === 6 ? WEEKEND : INK;
            if (!hl || hl.cancelled) {
              return (
                <div
                  key={day}
                  className={cn(
                    'flex aspect-square flex-col items-center justify-center rounded-xl font-poppins text-base font-bold leading-tight md:text-xl',
                    dayInk,
                    todayRing
                  )}
                >
                  {day}
                  {hl?.cancelled && (
                    <span className="text-[10px] font-semibold text-gray-400 md:text-xs">停課</span>
                  )}
                </div>
              );
            }
            const theme = THEMES[hl.theme];
            // 已經過去的課：統一灰色，不用再看它的顏色
            const cellClass = cn(
              'flex aspect-square flex-col items-center justify-center rounded-xl',
              past ? 'bg-gray-200 text-gray-400' : cn('text-white shadow-sm', hl.cellBg ?? theme.highlightCell),
              todayRing
            );
            // 每個上課日都標教什麼（課卡的 calendarLabel）；體驗課、PARTY 用 label 蓋掉
            const lines = cellLines(hl.label, hl.trackId);
            const content = (
              <>
                <span className="font-poppins text-base font-bold leading-tight md:text-xl">
                  {day}
                </span>
                {lines.map((line) => (
                  <span
                    key={line}
                    className="text-center font-poppins text-[8px] font-bold leading-tight tracking-tight sm:text-[10px] md:text-xs"
                  >
                    {line}
                  </span>
                ))}
              </>
            );
            // 標成體驗課／PARTY 的格子（有 label 或沒有 track）先找當天的活動卡
            const event = activities.find((e) => isEventOn(e, year, month, day));
            if (event && onSelectEvent && (hl.cellBg || !hl.trackId)) {
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={`${month}/${day} ${event.title}`}
                  onClick={() => onSelectEvent(event.id)}
                  className={cn(cellClass, 'cursor-pointer transition-transform hover:scale-[1.04]')}
                >
                  {content}
                </button>
              );
            }
            // 沒有 track 也沒有活動卡的格子，就不做成連結
            if (!hl.trackId) {
              return (
                <div key={day} className={cellClass}>
                  {content}
                </div>
              );
            }
            const trackId = hl.trackId;
            return (
              <a
                key={day}
                href={`#${trackId}`}
                className={`${cellClass} transition-transform hover:scale-[1.04]`}
                onClick={
                  onSelectTrack
                    ? (e) => {
                        e.preventDefault();
                        onSelectTrack(trackId);
                      }
                    : undefined
                }
              >
                {content}
              </a>
            );
          })}
        </div>
      </div>

      {/* 小標記：只標顏色代表星期幾、上什麼。時間、費用、報名在下面的課卡與「其他活動」分頁。 */}
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {marks.map((mark) => (
          <li key={mark.theme} className="flex items-center gap-2">
            <span
              className={cn('h-3 w-3 shrink-0 rounded-full', THEMES[mark.theme].legendDot)}
              aria-hidden
            />
            <span className={cn('text-sm font-bold md:text-base', INK)}>{mark.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
