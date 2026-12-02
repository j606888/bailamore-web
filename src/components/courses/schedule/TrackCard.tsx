'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { getVenue, venuePath } from '@/data/venues';
import { LINKS } from '@/constants/links';
import EventCard from '@/components/enroll/EventCard';
import BrandMark from '@/components/BrandMark';
import {
  getOpenEvent,
  getSessionStatus,
  THEMES,
  type SessionStatus,
  type Track,
} from './data';

const EPOCH = new Date(0);

export default function TrackCard({ track }: { track: Track }) {
  const theme = THEMES[track.theme];
  const venue = getVenue(track.venueSlug);
  const weekdayEn = track.sessionLabelEn.slice(0, 3);
  // 頁面是預先產生的靜態 HTML，build 當下的日期會過期；
  // 掛載後再用瀏覽器當下時間重算「已結束」狀態，避免 hydration mismatch。
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  // 拆出來的小卡（例如週二的體驗課）：辦完就不顯示，SSR 時先全部印出來
  // 已經結束（含已過的停課日）的場次不顯示，只留今天起的；SSR 時先全部印出來
  const dates = now
    ? track.dates.filter((d) => getSessionStatus(d, now) !== 'done')
    : track.dates;
  const events = (track.eventIds ?? [])
    .map((id) => getOpenEvent(id, now ?? EPOCH))
    .filter((event) => event !== null);

  return (
    <section
      id={track.id}
      className={cn(
        'relative w-full scroll-mt-20 overflow-hidden rounded-3xl p-5 shadow-sm md:p-8',
        theme.pageFrom
      )}
    >
      {/* 裝飾色塊 */}
      <span
        className={cn(
          'pointer-events-none absolute -left-16 top-10 h-48 w-48 rounded-[40%] opacity-30',
          theme.blob
        )}
        aria-hidden
      />

      {/* 標頭：城市 + 圓章 */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col leading-none">
          {/* clamp：KAOHSIUNG 在 320px 寬的手機用固定 36px 會把右邊圓章擠出卡片 */}
          <span
            className={cn(
              'font-poppins text-[clamp(1.75rem,10vw,2.25rem)] font-bold md:text-6xl',
              theme.accentText
            )}
            style={{ textShadow: '3px 3px 0 rgba(45,58,94,0.18)' }}
          >
            {track.cityEn}
          </span>
          <span className="mt-2 font-poppins text-2xl font-bold text-[#2d3a5e] md:text-3xl">
            {track.cityZh}
          </span>
        </div>
        <div
          className={cn(
            'flex aspect-square w-20 shrink-0 flex-col items-center justify-center rounded-full text-center text-white md:w-28',
            theme.accentBg
          )}
        >
          <span className="font-poppins text-xs font-bold italic leading-tight md:text-base">
            {track.sessionLabelEn}
          </span>
          <span className="font-poppins text-[10px] font-semibold italic leading-tight opacity-90 md:text-xs">
            SESSIONS
          </span>
        </div>
      </div>

      {/* 舞種大字：這張卡的主角（跟 IG 月課表圖同一套） */}
      <div className="relative mt-6 flex gap-3 md:mt-8 md:gap-4">
        <span className={cn('w-1.5 shrink-0 rounded-full md:w-2', theme.accentBg)} aria-hidden />
        <div className="min-w-0">
          <p
            className={cn(
              'font-poppins font-black uppercase leading-[0.95]',
              track.dance.includes('&')
                ? 'text-[clamp(2.25rem,10vw,4rem)]'
                : 'text-[clamp(2.5rem,13vw,5.5rem)]',
              theme.accentText
            )}
          >
            {track.dance}
          </p>
          <p className="mt-2 text-sm font-semibold text-[#4b4e66] md:text-base">
            每{track.dayZh}・{track.danceNote}
          </p>
        </div>
      </div>

      {/* NEW badge */}
      {track.badge && (
        <div className="relative mt-5 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'rounded-full px-3 py-1 text-xs font-bold text-white md:text-sm',
              theme.accentBg
            )}
          >
            {track.badge}
          </span>
          {track.badgeNote && (
            <span className="text-xs font-medium text-gray-600 md:text-sm">
              {track.badgeNote}
            </span>
          )}
        </div>
      )}

      {/* 時段 */}
      <div className="relative mt-5 flex flex-col gap-2.5 md:gap-3">
        {track.slots.map((slot) => (
          <div
            key={slot.time}
            className={cn(
              'flex items-center gap-3 rounded-2xl px-4 py-3.5 md:gap-6 md:px-6 md:py-4',
              slot.practice ? 'bg-white/55' : 'bg-white shadow-sm'
            )}
          >
            <span
              className={cn(
                'shrink-0 whitespace-nowrap font-poppins text-base font-extrabold tabular-nums md:text-xl',
                theme.accentText
              )}
            >
              {slot.time}
            </span>
            <span
              className={cn(
                'font-poppins text-base font-bold leading-tight md:text-xl',
                slot.practice ? 'text-[#555870]' : 'text-[#2b2d42]'
              )}
            >
              {slot.title}
              {slot.note && (
                <span className="mt-0.5 block text-xs font-semibold text-[#7a7c90] md:text-sm">
                  {slot.note}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>

      {/* 場次 strip */}
      <div className="relative mt-6">
        <div className="flex items-baseline gap-2">
          <p className="shrink-0 font-bold text-[#2d3a5e]">{track.datesTitle}</p>
          {track.datesNote && (
            <p className="text-xs text-gray-500 md:text-sm">{track.datesNote}</p>
          )}
        </div>
        {/* 日期框寬度固定：一排四格，場次少也不會拉寬 */}
        <div className="mt-2 grid grid-cols-4 gap-2 md:gap-3">
          {dates.map((d) => (
            <DateChip
              key={d.label}
              date={d}
              status={now ? getSessionStatus(d, now) : d.upcoming ? 'upcoming' : 'active'}
              weekdayEn={weekdayEn}
              accentBg={theme.accentBg}
            />
          ))}
        </div>
        {track.notes && track.notes.length > 0 && (
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-xs leading-relaxed text-gray-600 md:text-sm">
            {track.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
      </div>

      {events.length > 0 && (
        <div className="relative mt-6 flex flex-col gap-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              anchorId={`${track.id}-${event.id}`}
              compact
            />
          ))}
        </div>
      )}

      {/* 費用摘要 */}
      <div className="relative mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-white/70 px-4 py-3">
        <span className={cn('font-bold', theme.accentText)}>
          💲 {track.priceSummary}
        </span>
        <a
          href={`/courses?tab=pricing#${track.pricePlanId}`}
          className={cn(
            'text-sm font-medium underline-offset-2 hover:underline',
            theme.accentText
          )}
        >
          查看費用 →
        </a>
        {!track.walkIn && (
          <Link
            href={LINKS.ENROLL}
            className={cn(
              'text-sm font-medium underline-offset-2 hover:underline',
              theme.accentText
            )}
          >
            線上報名 →
          </Link>
        )}
      </div>

      {/* 課卡制、不收線上報名的課：直接告訴人怎麼來 */}
      {track.walkIn && (
        <p className="relative mt-3 text-sm leading-relaxed text-[#2d3a5e]">
          不需線上報名：直接到現場，或私訊粉專詢問（
          <a
            href={LINKS.INSTAGRAM_DM}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-700 underline underline-offset-2"
          >
            IG
          </a>
          ／
          <a
            href={LINKS.LINE}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-700 underline underline-offset-2"
          >
            LINE
          </a>
          ）。
        </p>
      )}

      {/* 地點：連到該據點頁，順便把權重導過去 */}
      <div className="relative mt-4 flex items-end justify-between gap-4">
        <div className="flex items-start gap-1.5 text-sm text-[#2d3a5e] md:text-base">
          <span aria-hidden>📍</span>
          <Link
            href={venuePath(venue)}
            className="font-medium underline-offset-2 hover:underline"
          >
            {venue.addressFull}（{venue.shortName}）
            <span className={cn('ml-1 whitespace-nowrap', theme.accentText)}>
              看地圖 →
            </span>
          </Link>
        </div>
        {/* B 字 LOGO 跟著這張卡的主色 */}
        <BrandMark
          className={cn('h-11 w-11 shrink-0 drop-shadow-sm md:h-14 md:w-14', theme.accentText)}
        />
      </div>
    </section>
  );
}

function DateChip({
  date,
  status,
  weekdayEn,
  accentBg,
}: {
  date: Track['dates'][number];
  status: SessionStatus;
  weekdayEn: string;
  accentBg: string;
}) {
  const isCancelled = !!date.cancelled;
  const isDone = status === 'done' && !isCancelled;
  const isUpcoming = status === 'upcoming';
  const bar = isDone || isUpcoming || isCancelled ? 'bg-gray-300' : accentBg;

  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-xl text-center shadow-sm',
        (isDone || isUpcoming || isCancelled) && 'opacity-70'
      )}
    >
      <div
        className={cn(
          'py-0.5 font-poppins text-[10px] font-bold tracking-widest text-white md:text-xs',
          bar
        )}
      >
        {weekdayEn}
      </div>
      <div
        className={cn(
          'flex flex-1 flex-col justify-center px-1 py-2',
          isCancelled ? 'bg-white/50' : 'bg-white'
        )}
      >
        <span
          className={cn(
            'font-poppins text-base font-extrabold leading-tight text-[#2b2d42] md:text-xl',
            (isDone || isCancelled) && 'text-gray-400 line-through decoration-2'
          )}
        >
          {date.label}
        </span>
        {(isDone || isCancelled || date.note) && (
          <span className="mt-0.5 text-[10px] font-semibold leading-tight text-gray-500 md:text-xs">
            {isCancelled ? '停課' : isDone ? '已結束' : date.note}
          </span>
        )}
      </div>
    </div>
  );
}
