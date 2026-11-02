'use client';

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

// 品牌抬頭（BAILA'MORE / 2026 SCHEDULE）不在這裡，它固定在 MonthCarousel 上方、不隨月份切換。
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
            const dayInk = weekday === 0 || weekday === 6 ? WEEKEND : INK;
            if (!hl || hl.cancelled) {
              return (
                <div
                  key={day}
                  className={cn(
                    'flex aspect-square flex-col items-center justify-center font-poppins text-base font-bold leading-tight md:text-xl',
                    dayInk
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
            const cellClass = `flex aspect-square flex-col items-center justify-center rounded-xl text-white shadow-sm ${hl.cellBg ?? theme.highlightCell}`;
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

      {/* 圖例：左欄固定課程、右欄活動（沒有活動就只有一欄） */}
      <div
        className={cn(
          'mt-6 grid gap-6',
          legend.some((item) => item.group === 'event') && 'md:grid-cols-[1.25fr_1fr]'
        )}
      >
        <LegendColumn title="固定課程" items={legend.filter((item) => item.group !== 'event')} />
        <LegendColumn title="活動" items={legend.filter((item) => item.group === 'event')} />
      </div>
    </section>
  );
}

function LegendColumn({ title, items }: { title: string; items: LegendItem[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-3 text-sm font-bold tracking-widest text-[#8a7d79]">{title}</p>
      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <div key={item.title} className="flex gap-2.5">
            <span
              className={cn('mt-1.5 h-3 w-3 shrink-0 rounded-full', THEMES[item.theme].legendDot)}
            />
            <div>
              <p className={cn('font-black leading-snug md:text-lg', INK)}>{item.title}</p>
              <p className="text-sm text-[#5f504b] md:text-base">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
