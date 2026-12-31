'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { getVenue, getVenuesByCity, type CitySlug } from '@/data/venues';
import MonthCarousel from './MonthCarousel';
import MonthOverview from './MonthOverview';
import TrackCard from './TrackCard';
import EventCard from '@/components/enroll/EventCard';
import UpcomingTrackCard from './UpcomingTrackCard';
import {
  EVENTS,
  getCityActivities,
  getEventCity,
  getMonthForCity,
  getTracksByCity,
  MONTHS,
  splitMonths,
  THEMES,
  TRACKS,
  UPCOMING_TRACKS,
  type YearMonth,
} from './data';

const CITIES: { slug: CitySlug; label: string }[] = [
  { slug: 'tainan', label: '台南教室' },
  { slug: 'kaohsiung', label: '高雄教室' },
];

// 「其他活動」分頁的 id（跟課卡 id 放在同一個 activeByCity 裡），也是深連結 #events-tainan
const activitiesTabId = (citySlug: CitySlug) => `events-${citySlug}`;
// 同一場活動在報名頁的錨點是 event.id，課表頁加前綴區分
const activityCardId = (eventId: string) => `schedule-${eventId}`;

function isCitySlug(value: string | null): value is CitySlug {
  return CITIES.some((c) => c.slug === value);
}

// 課卡 tab 依星期排，週日放最後（跟全站文案「週二、週日」一致）
const WEEKDAY_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

function tracksInCity(citySlug: CitySlug) {
  return [...getTracksByCity(citySlug)].sort(
    (a, b) =>
      WEEKDAY_ORDER.indexOf(a.sessionLabelEn.toUpperCase()) -
      WEEKDAY_ORDER.indexOf(b.sessionLabelEn.toUpperCase())
  );
}

export default function ScheduleBoard({ today }: { today: YearMonth }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // 課表先選城市（網址 ?city=tainan|kaohsiung），月曆、圖例、課卡 tab 都只顯示該城市。
  // 兩個城市的課卡都在 HTML 裡（非 active 的只是 CSS 藏起來），爬蟲讀得到。
  const cityFromUrl = searchParams.get('city');
  const [city, setCity] = useState<CitySlug>(
    isCitySlug(cityFromUrl) ? cityFromUrl : CITIES[0].slug
  );
  const cityTracks = useMemo(() => tracksInCity(city), [city]);
  // 這個月起的月份進輪播（打開就是這個月），過去的月份收進最下面的「過去的課表」
  const { current: cityMonths, archived: archivedMonths } = useMemo(
    () => splitMonths(MONTHS.map((m) => getMonthForCity(m, city)), today),
    [city, today]
  );
  const cityVenues = getVenuesByCity(city);

  // 靜態 HTML 先列這個月起的活動，掛載後用瀏覽器當下時間把辦完的藏起來（同 TrackCard）
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const activitiesSince = now ?? new Date(today.year, today.month - 1, 1);

  // 一個城市記一個目前展開的課卡：切回來時還停在剛剛看的那一張。
  const [activeByCity, setActiveByCity] = useState<Record<CitySlug, string>>({
    tainan: tracksInCity('tainan')[0]?.id ?? '',
    kaohsiung: tracksInCity('kaohsiung')[0]?.id ?? '',
  });
  const activeTrackId = activeByCity[city];

  // 要捲過去的卡片。切 tab 的當下卡片還是 hidden，scrollIntoView 會沒作用，
  // 所以先記下來，等 React commit（下面的 effect）之後再捲。
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);

  const selectCity = useCallback(
    (next: CitySlug) => {
      setCity(next);
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', 'schedule');
      params.set('city', next);
      router.replace(`/courses?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const selectTrack = useCallback((trackId: string, scroll = false) => {
    const track = TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    const trackCity = getVenue(track.venueSlug).citySlug;
    setCity(trackCity);
    setActiveByCity((prev) => ({ ...prev, [trackCity]: trackId }));
    if (scroll) setPendingScrollId(trackId);
  }, []);

  const selectActivities = useCallback((citySlug: CitySlug, scrollToId?: string) => {
    setCity(citySlug);
    setActiveByCity((prev) => ({ ...prev, [citySlug]: activitiesTabId(citySlug) }));
    if (scrollToId) setPendingScrollId(scrollToId);
  }, []);

  useEffect(() => {
    if (!pendingScrollId) return;
    document
      .getElementById(pendingScrollId)
      ?.scrollIntoView({ behavior: 'auto', block: 'start' });
    setPendingScrollId(null);
  }, [pendingScrollId]);

  // 深連結 /courses?tab=schedule#<id>（首頁公告條、據點頁）：
  // 掛載後才讀 hash，避免 SSR/hydration 不一致；課卡在哪個城市就切到哪個城市。
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const activitiesCity = CITIES.find((c) => activitiesTabId(c.slug) === hash);
    const activity = EVENTS.find((e) => activityCardId(e.id) === hash);
    if (activitiesCity) {
      selectActivities(activitiesCity.slug, hash);
    } else if (activity) {
      selectActivities(getEventCity(activity) ?? CITIES[0].slug, hash);
    } else if (TRACKS.some((t) => t.id === hash)) {
      selectTrack(hash, true);
    } else if (UPCOMING_TRACKS.some((t) => t.id === hash)) {
      // 預告卡永遠可見，不用切 tab
      document
        .getElementById(hash)
        ?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [selectTrack, selectActivities]);

  return (
    <div className="bg-white">
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-8 md:gap-10 md:px-6 md:py-12">
        {/* 城市切換：往下滑時黏在導覽列（h-16）下面，隨時看得到現在是哪個城市。
            sticky 要放在整欄的直屬子層，包在小 div 裡的話滑過那個 div 就會跟著離開。 */}
        <div className="sticky top-16 z-40 -mx-4 -mb-5 bg-white/95 px-4 py-2 backdrop-blur md:-mx-6 md:-mb-7 md:px-6">
          <div
            role="tablist"
            aria-label="城市"
            className="grid grid-cols-2 gap-1 rounded-full bg-gray-100 p-1"
          >
            {CITIES.map((c) => {
              const isActive = c.slug === city;
              return (
                <button
                  key={c.slug}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectCity(c.slug)}
                  className={cn(
                    'h-11 cursor-pointer rounded-full text-sm font-bold transition-colors md:text-base',
                    isActive
                      ? 'bg-[#2d3a5e] text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 md:text-sm">
            <span aria-hidden>📍</span>
            <span>
              {cityVenues.map((v) => `${v.district}・${v.shortName}`).join('、')}
            </span>
            <span className="text-gray-300">·</span>
            <span>{cityTracks.map((t) => t.dayZh).join('・')}</span>
          </p>
        </div>

        <MonthCarousel
          months={cityMonths}
          onSelectTrack={(trackId) => selectTrack(trackId, true)}
          onSelectEvent={(eventId) => selectActivities(city, activityCardId(eventId))}
        />

        <div className="flex flex-col gap-4">
          {/* 課表 tab：已經選了城市，tab 只標星期；顏色沿用各 track 的主題色，跟下方卡片對得起來 */}
          <div role="tablist" aria-label="課表" className="flex flex-wrap gap-2">
            {cityTracks.map((track) => {
              const isActive = track.id === activeTrackId;
              return (
                <button
                  key={track.id}
                  type="button"
                  role="tab"
                  id={`tab-${track.id}`}
                  aria-selected={isActive}
                  aria-controls={track.id}
                  onClick={() => selectTrack(track.id)}
                  className={cn(
                    'cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition-colors md:text-base',
                    isActive
                      ? cn('text-white shadow-sm', THEMES[track.theme].accentBg)
                      : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
                  )}
                >
                  {track.dayZh}
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              id={`tab-${activitiesTabId(city)}`}
              aria-selected={activeTrackId === activitiesTabId(city)}
              aria-controls={activitiesTabId(city)}
              onClick={() => selectActivities(city)}
              className={cn(
                'cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition-colors md:text-base',
                activeTrackId === activitiesTabId(city)
                  ? cn('text-white shadow-sm', THEMES.party.accentBg)
                  : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
              )}
            >
              其他活動
            </button>
          </div>

          {TRACKS.map((track) => (
            <div
              key={track.id}
              role="tabpanel"
              aria-labelledby={`tab-${track.id}`}
              className={cn(track.id !== activeTrackId && 'hidden')}
            >
              <TrackCard track={track} />
            </div>
          ))}

          {/* 其他活動：體驗課、舞會、Workshop，一場一張卡（海報、時間、費用、報名） */}
          {CITIES.map((c) => {
            const activities = getCityActivities(c.slug, activitiesSince);
            const id = activitiesTabId(c.slug);
            return (
              <div
                key={id}
                id={id}
                role="tabpanel"
                aria-labelledby={`tab-${id}`}
                className={cn('flex scroll-mt-36 flex-col gap-3', id !== activeTrackId && 'hidden')}
              >
                {activities.map((event) => (
                  <EventCard key={event.id} event={event} anchorId={activityCardId(event.id)} />
                ))}
                {activities.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-gray-200 px-4 py-5 text-sm text-gray-500">
                    目前沒有排定其他活動，追蹤 Instagram 看最新公告。
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* 預告卡不進 tab，固定留在最下面 */}
        {UPCOMING_TRACKS.map((track) => (
          <UpcomingTrackCard key={track.id} track={track} />
        ))}

        {/* 過去的課表：預設收合，月份新到舊。內容一樣在 HTML 裡，爬蟲讀得到。 */}
        {archivedMonths.length > 0 && (
          <details className="group rounded-2xl bg-gray-50 ring-1 ring-inset ring-gray-200">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-gray-600 md:text-base [&::-webkit-details-marker]:hidden">
              <span>
                過去的課表
                <span className="ml-2 font-medium text-gray-400">
                  {archivedMonths.map((m) => m.titleZh).join('・')}
                </span>
              </span>
              <span className="text-gray-400 transition-transform group-open:rotate-180" aria-hidden>
                ▾
              </span>
            </summary>
            <div className="flex flex-col gap-10 px-4 pb-6 pt-2 md:px-5">
              {archivedMonths.map((month) => (
                <MonthOverview key={`${month.year}-${month.month}`} config={month} />
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
