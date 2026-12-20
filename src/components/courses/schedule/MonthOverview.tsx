'use client';

import { Fragment, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { THEMES, TRACKS, type LegendItem, type MonthView } from './data';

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
// 沒帶這個 prop 時（或 JS 還沒載入）維持原本的 #anchor 連結行為。
export default function MonthOverview({
  config,
  onSelectTrack,
}: {
  config: MonthView;
  onSelectTrack?: (trackId: string) => void;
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
            // 活動（派對等）沒有對應的 track 卡片，就不做成錨點連結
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

      {/* 圖例：固定課程在上、活動在下，各自全寬。
          電腦版每組裡的項目排成兩欄；不再左右分兩組，否則活動一多，
          窄窄的右欄標題一直斷行，左欄下面卻空一大塊。 */}
      <div className="mt-6 flex flex-col gap-6">
        <LegendColumn title="固定課程" items={legend.filter((item) => item.group !== 'event')} />
        <LegendColumn
          title="活動"
          items={legend.filter((item) => item.group === 'event')}
          isDone={(item) => isEventDone(item, year, today)}
        />
      </div>
    </section>
  );
}

/**
 * 活動圖例辦完了沒：從標題開頭的日期判斷（'12/12（六）…'、'11/10・11/17（二）…' 取最後一天）。
 * 標題開頭沒有日期的一律當成還沒辦完。
 */
function isEventDone(item: LegendItem, year: number, today: Date | null): boolean {
  if (!today) return false;
  const head = item.title.split('（')[0];
  const dates = [...head.matchAll(/(\d{1,2})\/(\d{1,2})/g)];
  const last = dates[dates.length - 1];
  if (!last) return false;
  return new Date(year, Number(last[1]) - 1, Number(last[2])).getTime() < today.getTime();
}

function LegendColumn({
  title,
  items,
  isDone,
}: {
  title: string;
  items: LegendItem[];
  isDone?: (item: LegendItem) => boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-3 text-sm font-bold tracking-widest text-[#8a7d79]">{title}</p>
      <div className="grid gap-3 md:grid-cols-2 md:gap-x-6 md:gap-y-4">
        {items.map((item) => (
          <div key={item.title} className={cn('flex gap-2.5', isDone?.(item) && 'opacity-40 grayscale')}>
            <span
              className={cn('mt-1.5 h-3 w-3 shrink-0 rounded-full', THEMES[item.theme].legendDot)}
            />
            <div>
              <p className={cn('font-black leading-snug', INK)}>{item.title}</p>
              {/* 以「・」為單位不斷行，時間「15:00–21:00」才不會被拆成兩行；
                  太長的段落（例如一串英文課名）照常斷行，免得窄螢幕被撐破 */}
              <p className="text-sm text-[#5f504b]">
                {item.desc.split('・').map((part, i) => (
                  <Fragment key={i}>
                    {i > 0 && '・'}
                    <span className={cn(part.length <= 14 && 'whitespace-nowrap')}>{part}</span>
                  </Fragment>
                ))}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
