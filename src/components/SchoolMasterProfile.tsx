import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  Bus,
  Calendar,
  FileDown,
  MountainSnow,
  MoveHorizontal,
  Phone,
  ShieldAlert,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import {
  EventCategory,
  MealType,
  OpsState,
  RESORT_DATES,
  SchoolGroup,
  UserRole,
} from '../types/ops';
import { formatDateShort } from '../utils/opsEngine';
import { resolveDamagePhotoSrc } from '../utils/demoDamagePhotos';
import { buildTripLessonRows, sortSkiGroupsByAbility } from '../utils/skiSchool';
import { useViewportMode } from '../hooks/useViewportMode';
import { MobileDaySwipeCarousel } from './MobileDaySwipeCarousel';
import {
  findClosestSlideIndex,
  getDefaultDayForDates,
  resolveDraggedSlideIndex,
} from '../utils/mobileLayout';

interface SchoolMasterProfileProps {
  state: OpsState;
  school: SchoolGroup;
  role: UserRole;
  onBack?: () => void;
  onOpenTimetablePdf: (bookingRef: string) => void;
  onReconcilePax?: (bookingRef: string) => void;
}

type ProfileTab =
  | 'overview'
  | 'accommodation'
  | 'ski_school'
  | 'ski_shop'
  | 'evening_entertainment'
  | 'travel'
  | 'rep_management';

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  Travel: 'bg-[#1F3C47] text-white',
  Logistics: 'bg-[#E9FFFF] text-[#1F3C47] border border-[#5AC5F1]/50',
  Meal: 'bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30',
  Ski: 'bg-[#5AC5F1] text-white',
  Activity: 'bg-[#ECFDF5] text-[#15803D] border border-[#16A34A]/30',
};

const ALL_CATEGORIES: EventCategory[] = ['Travel', 'Logistics', 'Meal', 'Ski', 'Activity'];

export const SchoolMasterProfile: React.FC<SchoolMasterProfileProps> = ({
  state,
  school,
  role,
  onBack,
  onOpenTimetablePdf,
  onReconcilePax,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [catFilter, setCatFilter] = useState<'ALL' | EventCategory>('ALL');
  const { isPortraitMobile } = useViewportMode();

  const isManager = role === 'resort_manager';
  const isSkiRep = role === 'ski_rep';
  const effectiveTab: ProfileTab = isManager ? activeTab : 'overview';
  const hasPaxMismatch =
    !school.isNonSchoolGroup &&
    (school.pax.skiHire !== school.pax.master || school.pax.mealCount !== school.pax.master);

  const stayDates = useMemo(
    () => RESORT_DATES.filter((d) => d >= school.arrivalDate && d <= school.departureDate),
    [school.arrivalDate, school.departureDate]
  );

  const [selectedDay, setSelectedDay] = useState<string>(() =>
    getDefaultDayForDates(stayDates, '2026-12-18')
  );
  const [swipeCount, setSwipeCount] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem('select_ops_itinerary_swipe_count');
      const parsed = saved ? Number.parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });
  const carouselRef = useRef<HTMLDivElement>(null);
  const lastCarouselInitKeyRef = useRef<string>('');
  const programmaticScrollUntilRef = useRef<number>(0);
  const isMouseDraggingRef = useRef<boolean>(false);
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  const [activeSlideHeight, setActiveSlideHeight] = useState<number | undefined>(undefined);
  const mouseDragRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    startTime: number;
    startIndex: number;
  }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    startTime: 0,
    startIndex: 0,
  });

  const effectiveDay = stayDates.includes(selectedDay)
    ? selectedDay
    : getDefaultDayForDates(stayDates, '2026-12-18');

  const recordDaySwipe = () => {
    setSwipeCount((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem('select_ops_itinerary_swipe_count', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Position horizontal day carousel on initial mount / school switch without fly-in jump
  useLayoutEffect(() => {
    if (!isPortraitMobile || effectiveTab !== 'overview') return;
    const el = carouselRef.current;
    const idx = stayDates.indexOf(effectiveDay);
    if (!el || idx < 0) return;
    const targetSlide = el.children[idx] as HTMLElement | undefined;
    if (!targetSlide) return;
    const key = `${school.bookingRef}:${isPortraitMobile ? '1' : '0'}:${effectiveTab}`;
    if (lastCarouselInitKeyRef.current !== key) {
      lastCarouselInitKeyRef.current = key;
      programmaticScrollUntilRef.current = Date.now() + 250;
      el.scrollLeft = targetSlide.offsetLeft;
    }
    setActiveSlideHeight(targetSlide.offsetHeight);
  }, [isPortraitMobile, effectiveTab, school.bookingRef, stayDates, effectiveDay, catFilter]);

  const handleNavigateDay = (nextDate: string) => {
    setSelectedDay(nextDate);
    const el = carouselRef.current;
    const idx = stayDates.indexOf(nextDate);
    if (!el || idx < 0) return;
    const targetSlide = el.children[idx] as HTMLElement | undefined;
    if (!targetSlide) return;
    programmaticScrollUntilRef.current = Date.now() + 500;
    el.scrollTo({ left: targetSlide.offsetLeft, behavior: 'smooth' });
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || isMouseDraggingRef.current) return;
    if (Date.now() < programmaticScrollUntilRef.current) return;
    const offsets = Array.from(el.children).map((c) => (c as HTMLElement).offsetLeft);
    const closestIdx = findClosestSlideIndex(el.scrollLeft, offsets);
    const nextDate = stayDates[closestIdx];
    if (nextDate && nextDate !== effectiveDay) {
      setSelectedDay(nextDate);
      recordDaySwipe();
    }
  };

  const handleCarouselPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = carouselRef.current;
    if (!el) return;
    mouseDragRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      startTime: Date.now(),
      startIndex: Math.max(0, stayDates.indexOf(effectiveDay)),
    };
    isMouseDraggingRef.current = true;
    setIsMouseDragging(true);
    el.setPointerCapture(e.pointerId);
  };

  const handleCarouselPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = mouseDragRef.current;
    const el = carouselRef.current;
    if (!drag.active || !el) return;
    const dx = e.clientX - drag.startX;
    el.scrollLeft = drag.startScrollLeft - dx;
  };

  const handleCarouselPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = mouseDragRef.current;
    const el = carouselRef.current;
    if (!drag.active || !el) return;
    drag.active = false;
    isMouseDraggingRef.current = false;
    if (el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    const dx = e.clientX - drag.startX;
    const elapsedMs = Math.max(1, Date.now() - drag.startTime);
    const targetIdx = resolveDraggedSlideIndex({
      currentIndex: drag.startIndex,
      slideCount: stayDates.length,
      dragDeltaX: dx,
      slideWidth: el.clientWidth || 340,
      elapsedMs,
    });
    setIsMouseDragging(false);
    const targetDate = stayDates[targetIdx];
    const targetSlide = el.children[targetIdx] as HTMLElement | undefined;
    if (targetDate) {
      setSelectedDay(targetDate);
      if (targetIdx !== drag.startIndex) {
        recordDaySwipe();
      }
    }
    if (targetSlide) {
      programmaticScrollUntilRef.current = Date.now() + 500;
      el.scrollTo({ left: targetSlide.offsetLeft, behavior: 'smooth' });
    }
  };

  const schoolEvents = useMemo(
    () =>
      state.events
        .filter((e) => e.bookingRef === school.bookingRef)
        .filter((e) => catFilter === 'ALL' || e.category === catFilter)
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
    [state.events, school.bookingRef, catFilter]
  );

  const schoolActivities = useMemo(
    () =>
      state.activities
        .filter((a) => a.bookingRef === school.bookingRef)
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
    [state.activities, school.bookingRef]
  );

  const schoolSpaces = useMemo(
    () =>
      state.spaceBookings
        .filter((b) => b.bookingRef === school.bookingRef)
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
    [state.spaceBookings, school.bookingRef]
  );

  const schoolSkiSessions = useMemo(
    () =>
      state.skiSessions
        .filter((s) => s.bookingRef === school.bookingRef)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.skiSessions, school.bookingRef]
  );

  const schoolSkiGroups = useMemo(
    () => state.skiGroups.filter((g) => g.bookingRef === school.bookingRef),
    [state.skiGroups, school.bookingRef]
  );

  const schoolSkiNumbers = useMemo(
    () => state.skiNumberAssignments.filter((a) => a.bookingRef === school.bookingRef),
    [state.skiNumberAssignments, school.bookingRef]
  );

  const schoolDamageLogs = useMemo(
    () => state.damageLogs.filter((d) => d.bookingRef === school.bookingRef),
    [state.damageLogs, school.bookingRef]
  );

  const schoolTransfers = useMemo(
    () =>
      state.transfers
        .filter((t) => t.bookingRef === school.bookingRef)
        .sort((a, b) => a.date.localeCompare(b.date) || a.pickupTime.localeCompare(b.pickupTime)),
    [state.transfers, school.bookingRef]
  );

  const allocatedReps = useMemo(() => {
    const names = school.assignedRep.split('+').map((n) => n.trim().toLowerCase());
    return state.reps.filter((r) => names.includes(r.name.toLowerCase()));
  }, [state.reps, school.assignedRep]);

  const profileTabs: { id: ProfileTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    role === 'party_leader'
      ? [
          { id: 'overview', label: 'Daily Schedule', icon: Calendar },
          { id: 'accommodation', label: 'Accommodation', icon: BedDouble },
          { id: 'ski_school', label: 'Ski School', icon: MountainSnow },
          { id: 'evening_entertainment', label: 'Evening Entertainment', icon: Sparkles },
          { id: 'travel', label: 'Travel', icon: Bus },
        ]
      : [
          { id: 'overview', label: 'Daily Schedule', icon: Calendar },
          { id: 'accommodation', label: 'Accommodation', icon: BedDouble },
          { id: 'ski_school', label: 'Ski School', icon: MountainSnow },
          { id: 'ski_shop', label: 'Ski Shop', icon: Wrench },
          { id: 'evening_entertainment', label: 'Evening Entertainment', icon: Sparkles },
          { id: 'travel', label: 'Travel', icon: Bus },
          { id: 'rep_management', label: 'Rep Management', icon: Users },
        ];

  return (
    <div className="space-y-4">
      {/* Top School Header Card — shown for Resort Manager & Party Leader; hidden for Ski Rep so Itinerary opens straight into timetable */}
      {role !== 'ski_rep' && (
      <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
        <div className="bg-[#E9FFFF] px-4 sm:px-5 py-4 border-b border-[#CFEAF0] flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-white border border-[#343739] text-[#343739] hover:bg-[#1F3C47] hover:text-white font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Bookings
                </button>
              )}
              <span className="px-2 py-0.5 rounded-[4px] bg-[#1F3C47] text-white font-ui text-xs font-bold tabular-nums">
                {school.bookingRef}
              </span>
              <span className="px-2 py-0.5 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-xs font-bold tabular-nums">
                {school.pax.master} PAX
              </span>
              <span className="px-2 py-0.5 rounded-[4px] bg-white border border-[#CFE0E5] text-[#1F3C47] font-ui text-[11px] font-bold uppercase">
                {school.transportMode}
              </span>
            </div>
            <h1 className="font-display text-[24px] sm:text-[28px] text-[#111B19] leading-tight">
              {school.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#54595F] tabular-nums">
              {formatDateShort(school.arrivalDate)} ({school.arrivalTime}) →{' '}
              {formatDateShort(school.departureDate)} ({school.departureTime}) ·{' '}
              {school.pax.pupils} pupils / {school.pax.adults} adults
              {school.pax.reps > 0 ? ` / ${school.pax.reps} rep${school.pax.reps > 1 ? 's' : ''}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isManager && hasPaxMismatch && onReconcilePax && (
              <button
                type="button"
                onClick={() => onReconcilePax(school.bookingRef)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[5px] bg-[#FEF2F2] border border-[#CF2E2E] text-[#CF2E2E] hover:bg-[#CF2E2E] hover:text-white font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
              >
                <AlertTriangle className="w-4 h-4" />
                Reconcile PAX ({school.pax.master}/{school.pax.skiHire}/{school.pax.mealCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenTimetablePdf(school.bookingRef)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] transition-colors font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              Ski Week Timetable PDF
            </button>
          </div>
        </div>

        {/* School Key Operational Strip */}
        <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E6E6E6] text-xs bg-white">
          <div className="p-3.5 space-y-1">
            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
              Party Leader &amp; Rep
            </div>
            <div className="font-semibold text-[#111B19]">PL: {school.partyLeaderName}</div>
            <div className="text-[#54595F] tabular-nums inline-flex items-center gap-1">
              <Phone className="w-3 h-3 text-[#5AC5F1]" /> {school.partyLeaderPhone}
            </div>
            <div className="pt-1 text-[#1F3C47] font-semibold">
              Rep: {school.assignedRep} ({school.repPhone})
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
              Board &amp; Meals Scope
            </div>
            <div className="font-semibold text-[#111B19]">{school.boardBasis}</div>
            <div className="text-[#54595F]">First: {school.firstIncludedMeal}</div>
            <div className="text-[#54595F]">Last: {school.lastIncludedMeal}</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
              Damage Deposit &amp; Tourist Tax
            </div>
            <div className="font-semibold text-[#111B19]">{school.damageDepositPolicy}</div>
            <div className="text-[#54595F]">{school.touristTaxPolicy}</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
              Dietary &amp; Allergy Alerts
            </div>
            {school.dietaryAlerts.length === 0 ? (
              <div className="text-[#16A34A] font-semibold">No dietary flags reported</div>
            ) : (
              <div className="space-y-1">
                {school.dietaryAlerts.map((d) => (
                  <div
                    key={d.id}
                    className={`px-2 py-1 rounded-[4px] font-semibold ${
                      d.severity === 'severe'
                        ? 'bg-[#FEF2F2] text-[#CF2E2E] border border-[#CF2E2E]/25'
                        : 'bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/25'
                    }`}
                  >
                    {d.count}× {d.description}
                    {d.separatePrep ? ' · SEPARATE PREP' : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* School Daily Itinerary (and Manager-only 6-Hub Audit Sub-Tabs — removed for Rep view to avoid repeating primary hub menu) */}
      <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
        {isManager ? (
          isPortraitMobile ? (
            <div className="bg-[#F2FBFA] p-3 border-b border-[#DCE6E9]">
              <label
                htmlFor="school-profile-section-select"
                className="block font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F] mb-1"
              >
                School Section
              </label>
              <select
                id="school-profile-section-select"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as ProfileTab)}
                className="w-full min-h-[42px] px-3 py-2 rounded-[5px] bg-white border border-[#5AC5F1] font-ui text-xs font-bold uppercase tracking-[0.5px] text-[#111B19] cursor-pointer"
              >
                {profileTabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {tab.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div
              role="tablist"
              aria-label="School profile hub tabs"
              className="flex items-center gap-1 overflow-x-auto ops-scroll bg-[#F2FBFA] px-3 pt-2 border-b border-[#DCE6E9]"
            >
              {profileTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.5px] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#111B19] border-[#5AC5F1] rounded-t-[4px]'
                        : 'text-[#54595F] border-transparent hover:text-[#111B19]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <div className="bg-[#F2FBFA] px-3.5 sm:px-4 py-2.5 border-b border-[#DCE6E9] flex items-center justify-between gap-2">
            <h1 className="inline-flex items-center gap-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#1F3C47] whitespace-nowrap shrink-0">
              <Calendar className="w-3.5 h-3.5 text-[#5AC5F1] shrink-0" />
              Daily Itinerary
            </h1>
            <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F] tabular-nums truncate">
              {school.bookingRef} · {school.shortName}
            </span>
          </div>
        )}

        {/* Tab 1: Overview & Day-by-Day Itinerary */}
        {effectiveTab === 'overview' && (
          <div className="p-3 sm:p-4 space-y-3">

            <div className="flex flex-wrap items-center justify-between gap-2">
              {!isPortraitMobile && (
                <div className="text-xs text-[#54595F]">
                  Complete day-by-day programme · All 5 categories kept strictly separate
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCatFilter('ALL')}
                  className={`px-2.5 py-1.5 rounded-[4px] font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer border ${
                    catFilter === 'ALL'
                      ? 'bg-[#1F3C47] text-white border-[#1F3C47]'
                      : 'bg-white text-[#343739] border-[#D4DFE2]'
                  }`}
                >
                  All (
                  {isPortraitMobile
                    ? state.events.filter((e) => e.bookingRef === school.bookingRef && e.date === effectiveDay).length
                    : state.events.filter((e) => e.bookingRef === school.bookingRef).length}
                  )
                </button>
                {ALL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(cat)}
                    className={`px-2.5 py-1.5 rounded-[4px] font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer border ${
                      catFilter === cat
                        ? 'bg-[#5AC5F1] text-white border-[#5AC5F1]'
                        : 'bg-white text-[#343739] border-[#D4DFE2] hover:bg-[#F2FBFA]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {isPortraitMobile ? (
              <>
                <div
                  ref={carouselRef}
                  data-testid="itinerary-swipe-area"
                  onScroll={handleCarouselScroll}
                  onPointerDown={handleCarouselPointerDown}
                  onPointerMove={handleCarouselPointerMove}
                  onPointerUp={handleCarouselPointerUp}
                  onPointerCancel={handleCarouselPointerUp}
                  style={activeSlideHeight ? { height: `${activeSlideHeight}px` } : undefined}
                  className={`relative flex items-start gap-3 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none transition-[height] duration-200 ease-out ${
                    isMouseDragging ? 'cursor-grabbing' : 'snap-x snap-mandatory cursor-grab'
                  }`}
                >
                  {stayDates.map((dayDate, dayIdx) => {
                    const dayEvents = schoolEvents.filter((ev) => ev.date === dayDate);
                    return (
                      <div
                        key={dayDate}
                        data-testid={`itinerary-day-slide-${dayDate}`}
                        className="w-full shrink-0 snap-center snap-always border border-[#E6E6E6] rounded-[5px] overflow-hidden bg-white"
                      >
                        <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                            {formatDateShort(dayDate)} · Day {dayIdx + 1} of {stayDates.length}
                          </span>
                          <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                            {dayEvents.length} {dayEvents.length === 1 ? 'event' : 'events'}
                          </span>
                        </div>
                        {dayEvents.length === 0 ? (
                          <div className="p-4 text-xs text-[#54595F] text-center">
                            No {catFilter === 'ALL' ? '' : `${catFilter} `}events scheduled on{' '}
                            {formatDateShort(dayDate)}.
                          </div>
                        ) : (
                          <div className="divide-y divide-[#E6E6E6]">
                            {dayEvents.map((ev) => (
                              <div
                                key={ev.id}
                                data-testid="itinerary-item-row"
                                className="flex items-stretch gap-2.5 px-2.5 py-2 bg-white even:bg-[#F2FBFA]/55"
                              >
                                <div className="w-[84px] shrink-0 border-r border-[#DCE6E9] pr-2 flex flex-col justify-center gap-1">
                                  <span className="font-ui text-[11px] font-bold text-[#111B19] tabular-nums leading-none whitespace-nowrap">
                                    {ev.startTime}
                                    {ev.endTime ? `–${ev.endTime}` : ''}
                                  </span>
                                  <span
                                    className={`self-start inline-block px-1.5 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase tracking-[0.4px] leading-none ${CATEGORY_BADGE_STYLES[ev.category]}`}
                                  >
                                    {ev.category}
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="text-[12px] font-semibold text-[#111B19] leading-tight">
                                      {ev.title}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {ev.cohort && ev.cohort !== 'ALL' && (
                                        <span className="inline-block px-1.5 py-0.5 rounded-[3px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[9px] font-bold uppercase leading-none">
                                          {ev.cohort}
                                        </span>
                                      )}
                                      {(!isSkiRep || ev.status !== 'Confirmed') && (
                                        <span
                                          className={`inline-block px-1.5 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase leading-none ${
                                            ev.status === 'TBC'
                                              ? 'bg-[#FFFBEB] text-[#D97706]'
                                              : 'bg-[#ECFDF5] text-[#16A34A]'
                                          }`}
                                        >
                                          {ev.status}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="text-[11px] text-[#54595F] leading-tight">
                                    {ev.location}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="pt-0.5 flex flex-col items-center gap-2.5">
                  <div
                    role="tablist"
                    aria-label="Itinerary days"
                    className="flex items-center justify-center gap-1.5"
                  >
                    {stayDates.map((d) => {
                      const active = d === effectiveDay;
                      return (
                        <button
                          key={d}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={formatDateShort(d)}
                          onClick={() => handleNavigateDay(d)}
                          className={`h-1.5 rounded-[2px] transition-all cursor-pointer ${
                            active
                              ? 'w-5 bg-[#5AC5F1]'
                              : 'w-1.5 bg-[#CFE0E5] hover:bg-[#5AC5F1]/60'
                          }`}
                        />
                      );
                    })}
                  </div>
                  {swipeCount < 2 && (
                    <div
                      data-testid="itinerary-swipe-tooltip"
                      role="note"
                      className="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#1F3C47]/88 text-white/95 font-ui text-[10px] font-medium tracking-[0.2px] shadow-sm"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-[3px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-[#1F3C47]/88"
                      />
                      <MoveHorizontal className="w-3 h-3 text-[#5AC5F1] shrink-0" />
                      <span>Swipe left or right to change day</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="overflow-x-auto ops-scroll border border-[#E6E6E6] rounded-[5px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                      <th className="py-2.5 px-3 w-[125px]">Date</th>
                      <th className="py-2.5 px-3 w-[105px]">Time</th>
                      <th className="py-2.5 px-3 w-[100px]">Category</th>
                      <th className="py-2.5 px-3">Event &amp; Location</th>
                      <th className="py-2.5 px-3 w-[90px] text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {schoolEvents.map((ev, idx) => {
                      const prevDate = idx > 0 ? schoolEvents[idx - 1].date : null;
                      const showDate = ev.date !== prevDate;
                      return (
                        <tr key={ev.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                          <td className="py-2 px-3 font-ui font-bold text-[#1F3C47] whitespace-nowrap">
                            {showDate ? formatDateShort(ev.date) : ''}
                          </td>
                          <td className="py-2 px-3 font-ui font-bold text-[#111B19] tabular-nums whitespace-nowrap">
                            {ev.startTime}
                            {ev.endTime ? `–${ev.endTime}` : ''}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase tracking-[0.4px] ${CATEGORY_BADGE_STYLES[ev.category]}`}
                            >
                              {ev.category}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <div className="font-semibold text-[#111B19]">{ev.title}</div>
                            <div className="text-[#54595F]">
                              {ev.location}
                              {ev.cohort && ev.cohort !== 'ALL' ? ` · ${ev.cohort}` : ''}
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right">
                            {(!isSkiRep || ev.status !== 'Confirmed') && (
                              <span
                                className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                                  ev.status === 'TBC'
                                    ? 'bg-[#FFFBEB] text-[#D97706]'
                                    : 'bg-[#ECFDF5] text-[#16A34A]'
                                }`}
                              >
                                {ev.status}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Accommodation */}
        {effectiveTab === 'accommodation' && (
          <div className="p-3 sm:p-4 space-y-5">
            <div>
              <h3 className="font-display text-[19px] text-[#111B19] mb-2">Rooming Plan</h3>
              {isPortraitMobile ? (
                <div className="border border-[#E6E6E6] rounded-[5px] p-3 space-y-2.5 bg-white text-xs">
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {[
                      { label: 'Boys', val: school.rooming.boysRooms },
                      { label: 'Girls', val: school.rooming.girlsRooms },
                      { label: 'M.Stf', val: school.rooming.maleStaffRooms },
                      { label: 'F.Stf', val: school.rooming.femaleStaffRooms },
                      { label: 'Total', val: school.rooming.totalRooms, accent: true },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`p-1.5 rounded-[4px] border ${
                          item.accent
                            ? 'bg-[#E9FFFF] border-[#5AC5F1] text-[#1F3C47]'
                            : 'bg-[#F2FBFA] border-[#DCE6E9] text-[#111B19]'
                        }`}
                      >
                        <div className="font-ui text-[9px] font-bold uppercase text-[#54595F]">
                          {item.label}
                        </div>
                        <div className="font-ui text-sm font-bold tabular-nums">{item.val}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[#343739] leading-snug">{school.rooming.bedBreakdown}</div>
                  {school.rooming.driverAccommodation && (
                    <div className="px-2 py-1 rounded-[4px] bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30 text-[11px] font-semibold">
                      Off-Site Drivers: {school.rooming.driverAccommodation}
                    </div>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#E6E6E6] rounded-[5px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                        <th className="py-2 px-3">Boys Rooms</th>
                        <th className="py-2 px-3">Girls Rooms</th>
                        <th className="py-2 px-3">Male Staff</th>
                        <th className="py-2 px-3">Female Staff</th>
                        <th className="py-2 px-3">Total Rooms</th>
                        <th className="py-2 px-3">Bed &amp; Floor Breakdown</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-white">
                        <td className="py-2.5 px-3 font-ui font-bold tabular-nums">{school.rooming.boysRooms}</td>
                        <td className="py-2.5 px-3 font-ui font-bold tabular-nums">{school.rooming.girlsRooms}</td>
                        <td className="py-2.5 px-3 font-ui font-bold tabular-nums">{school.rooming.maleStaffRooms}</td>
                        <td className="py-2.5 px-3 font-ui font-bold tabular-nums">{school.rooming.femaleStaffRooms}</td>
                        <td className="py-2.5 px-3 font-ui font-bold text-[#1F3C47] tabular-nums">
                          {school.rooming.totalRooms}
                        </td>
                        <td className="py-2.5 px-3 text-[#343739]">
                          {school.rooming.bedBreakdown}
                          {school.rooming.driverAccommodation && (
                            <div className="text-[#D97706] font-semibold mt-0.5">
                              Off-Site Drivers: {school.rooming.driverAccommodation}
                            </div>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-[19px] text-[#111B19]">
                Meal Timings (Breakfast · Lunch · Dinner)
              </h3>
              {isPortraitMobile ? (
                <MobileDaySwipeCarousel
                  dates={stayDates}
                  selectedDate={effectiveDay}
                  onChangeDate={setSelectedDay}
                  scopeKey={`profile-meals-${school.bookingRef}`}
                  ariaLabel="School meal days"
                  testIdPrefix="profile-meals-swipe"
                  renderDay={(dayDate, dayIdx) => (
                    <div>
                      <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                        <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                          {formatDateShort(dayDate)} · Day {dayIdx + 1} of {stayDates.length}
                        </span>
                        <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                          {school.pax.mealCount} meal pax
                        </span>
                      </div>
                      <div className="divide-y divide-[#E6E6E6] text-xs">
                        {(['breakfast', 'lunch', 'dinner'] as MealType[]).map((mt) => {
                          const c = state.meals[school.bookingRef]?.[dayDate]?.[mt];
                          return (
                            <div
                              key={mt}
                              className="flex items-stretch gap-2.5 px-2.5 py-2 bg-white even:bg-[#F2FBFA]/55"
                            >
                              <div className="w-[84px] shrink-0 border-r border-[#DCE6E9] pr-2 flex items-center">
                                <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                                  {mt}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0 flex items-center">
                                {!c || c.state === 'not_included' ? (
                                  <span className="text-[#9AA3A8]">Not included</span>
                                ) : c.state === 'standard' ? (
                                  <span className="font-ui font-bold text-[13px] text-[#111B19] tabular-nums">
                                    {c.time}
                                  </span>
                                ) : (
                                  <span className="inline-block px-2 py-0.5 rounded-[4px] bg-[#E9FFFF] text-[#1F3C47] font-semibold">
                                    {c.label || c.state.replace('_', ' ')} {c.time ? `(${c.time})` : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                />
              ) : (
                <div className="overflow-x-auto ops-scroll border border-[#E6E6E6] rounded-[5px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Breakfast</th>
                        <th className="py-2 px-3">Lunch</th>
                        <th className="py-2 px-3">Dinner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {stayDates.map((d) => {
                        const day = state.meals[school.bookingRef]?.[d];
                        const renderCell = (mt: MealType) => {
                          const c = day?.[mt];
                          if (!c || c.state === 'not_included') {
                            return <span className="text-[#9AA3A8]">—</span>;
                          }
                          if (c.state === 'standard') {
                            return <span className="font-ui font-bold text-[#111B19] tabular-nums">{c.time}</span>;
                          }
                          return (
                            <span className="inline-block px-2 py-0.5 rounded-[4px] bg-[#E9FFFF] text-[#1F3C47] font-semibold">
                              {c.label || c.state.replace('_', ' ')} {c.time ? `(${c.time})` : ''}
                            </span>
                          );
                        };
                        return (
                          <tr key={d} className="even:bg-[#F2FBFA]/55">
                            <td className="py-2 px-3 font-ui font-bold text-[#1F3C47]">{formatDateShort(d)}</td>
                            <td className="py-2 px-3">{renderCell('breakfast')}</td>
                            <td className="py-2 px-3">{renderCell('lunch')}</td>
                            <td className="py-2 px-3">{renderCell('dinner')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Ski School */}
        {effectiveTab === 'ski_school' && (
          <div className="p-3 sm:p-4 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-[5px] bg-[#F2FBFA] border border-[#DCE6E9]">
                <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
                  Ski School Allocation
                </div>
                <div className="font-semibold text-[#111B19] mt-1">{school.skiPlanSummary}</div>
                <div className="text-[#54595F] mt-0.5">
                  Supplier: Scuola Sci Via Lattea · {school.skiInstructorCount} Ski /{' '}
                  {school.snowboardInstructorCount} Snowboard instructors
                </div>
              </div>
              <div className="p-3.5 rounded-[5px] bg-[#F2FBFA] border border-[#DCE6E9]">
                <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
                  Lift Passes ({school.liftPass.supplier})
                </div>
                <div className="font-semibold text-[#111B19] mt-1">{school.liftPass.passType}</div>
                <div className="text-[#54595F] mt-0.5">
                  {school.liftPass.validFrom
                    ? `${formatDateShort(school.liftPass.validFrom)} – ${formatDateShort(school.liftPass.validTo)}`
                    : 'Not applicable'}{' '}
                  · {school.liftPass.lostPassNote}
                </div>
              </div>
            </div>

            {schoolSkiSessions.length > 0 && (
              <div>
                <h3 className="font-display text-[19px] text-[#111B19] mb-2">Daily Ski Lesson Timetable</h3>
                <div className="border border-[#E6E6E6] rounded-[5px] overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse table-fixed">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                        <th className="py-2 px-3 w-[38%] sm:w-[34%]">Day</th>
                        <th className="py-2 px-2.5 sm:px-3 w-[31%] sm:w-[33%]">AM</th>
                        <th className="py-2 px-2.5 sm:px-3 w-[31%] sm:w-[33%]">PM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {buildTripLessonRows(school, schoolSkiSessions, RESORT_DATES).map((row) => (
                        <tr key={row.date} className="even:bg-[#F2FBFA]/55">
                          <td className="py-2.5 px-3 align-middle">
                            <div className="font-ui font-bold text-[#1F3C47]">{formatDateShort(row.date)}</div>
                            {row.dayTag && (
                              <div className="text-[10px] text-[#54595F] mt-0.5">{row.dayTag}</div>
                            )}
                          </td>
                          {row.mode === 'straight_through' ? (
                            <td colSpan={2} className="py-2 px-2 sm:px-3 align-middle border-l border-[#E6E6E6]">
                              <div className="w-full rounded-[5px] bg-[#E9FFFF] border border-[#5AC5F1]/65 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
                                <span className="font-ui font-bold text-[#111B19] tabular-nums">
                                  {row.continuousTime}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[9px] font-bold uppercase tracking-[0.4px]">
                                  All Day · Straight through
                                </span>
                              </div>
                            </td>
                          ) : row.mode === 'split' ? (
                            <>
                              <td className="py-2.5 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] font-ui font-bold text-[#111B19] tabular-nums">
                                {row.amTime}
                              </td>
                              <td className="py-2.5 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] font-ui font-bold text-[#111B19] tabular-nums">
                                {row.pmTime}
                              </td>
                            </>
                          ) : row.mode === 'pm_only' ? (
                            <>
                              <td className="py-2.5 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] text-[#9AA4A8]">
                                —
                              </td>
                              <td className="py-2.5 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] font-ui font-bold text-[#111B19] tabular-nums">
                                {row.pmTime}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-2.5 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] text-[#9AA4A8]">
                                —
                              </td>
                              <td className="py-2.5 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] text-[#9AA4A8]">
                                —
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {schoolSkiGroups.length > 0 && (
              <div>
                <h3 className="font-display text-[19px] text-[#111B19] mb-2">Ski Group Allocation</h3>
                {isPortraitMobile ? (
                  <div className="divide-y divide-[#E6E6E6] border border-[#E6E6E6] rounded-[5px] overflow-hidden text-xs">
                    {sortSkiGroupsByAbility(schoolSkiGroups).map((g) => (
                      <div key={g.id} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111B19]">
                            {g.groupLabel} · {g.discipline}
                          </span>
                          <span className="px-2 py-0.5 rounded-[4px] bg-[#1F3C47] text-white font-ui text-[10px] font-bold">
                            {g.lollipopNumber}
                          </span>
                        </div>
                        <div className="text-[#54595F]">
                          {g.abilityLevel} · <strong className="text-[#111B19] tabular-nums">{g.studentCount} students</strong>
                        </div>
                        <div className="text-[#111B19] font-medium">
                          {g.instructorName} · <span className="font-ui tabular-nums text-[#54595F]">{g.instructorPhone}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#E6E6E6] rounded-[5px]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                          <th className="py-2 px-3">Group</th>
                          <th className="py-2 px-3">Discipline</th>
                          <th className="py-2 px-3">Level</th>
                          <th className="py-2 px-3">Students</th>
                          <th className="py-2 px-3">Instructor</th>
                          <th className="py-2 px-3">Contact</th>
                          <th className="py-2 px-3">Meeting Point</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6E6E6]">
                        {sortSkiGroupsByAbility(schoolSkiGroups).map((g) => (
                          <tr key={g.id} className="even:bg-[#F2FBFA]/55">
                            <td className="py-2 px-3 font-bold text-[#111B19]">{g.groupLabel}</td>
                            <td className="py-2 px-3">{g.discipline}</td>
                            <td className="py-2 px-3">{g.abilityLevel}</td>
                            <td className="py-2 px-3 font-ui tabular-nums">{g.studentCount}</td>
                            <td className="py-2 px-3 font-semibold text-[#111B19]">{g.instructorName}</td>
                            <td className="py-2 px-3 font-ui tabular-nums text-[#54595F]">{g.instructorPhone}</td>
                            <td className="py-2 px-3 font-ui font-bold text-[#1F3C47]">{g.lollipopNumber}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Ski Shop */}
        {effectiveTab === 'ski_shop' && (
          <div className="p-3 sm:p-4 space-y-5">
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="px-3.5 py-2 bg-[#E9FFFF] border-b border-[#CFEAF0] font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#1F3C47]">
                Rental 7 Ski Fit &amp; Ski Return
              </div>
              <div className="grid grid-cols-2 divide-x divide-[#E6E6E6] text-xs">
                <div className="p-3.5">
                  <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                    Ski Fit
                  </div>
                  <div className="font-ui text-base font-bold text-[#111B19] tabular-nums mt-0.5">
                    {school.skiFitDate && school.skiFitTime
                      ? `${formatDateShort(school.skiFitDate)} · ${school.skiFitTime}`
                      : 'No Ski Hire'}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                    Ski Return
                  </div>
                  <div className="font-ui text-base font-bold text-[#111B19] tabular-nums mt-0.5">
                    {school.skiReturnDate && school.skiReturnTime
                      ? `${formatDateShort(school.skiReturnDate)} · ${school.skiReturnTime}`
                      : 'No Ski Hire'}
                  </div>
                </div>
              </div>
            </div>

            {schoolSkiNumbers.length > 0 && (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <h3 className="font-display text-[19px] text-[#111B19]">Ski Numbers</h3>
                  <span className="font-ui text-xs font-bold text-[#1F3C47] tabular-nums">
                    #{schoolSkiNumbers[0].skiNumber}–#{schoolSkiNumbers[schoolSkiNumbers.length - 1].skiNumber} · {schoolSkiNumbers.length} students
                  </span>
                </div>
                <p className="text-xs text-[#54595F] mb-2">
                  Skis and boots share the same 3-digit number · Poles and helmets are not numbered
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-[#E6E6E6] rounded-[5px] overflow-hidden divide-y sm:divide-y-0 sm:gap-px sm:bg-[#E6E6E6] text-xs">
                  {schoolSkiNumbers.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 px-3 py-2 bg-white even:bg-[#F2FBFA]/45 sm:even:bg-white"
                    >
                      <span className="w-[42px] shrink-0 border-r border-[#DCE6E9] pr-2 font-ui font-bold text-[#1F3C47] tabular-nums">
                        {item.skiNumber}
                      </span>
                      <span className="font-semibold text-[#111B19] truncate">{item.studentName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-display text-[19px] text-[#111B19] mb-2">Pre-Hire Damage Log</h3>
              {schoolDamageLogs.length === 0 ? (
                <p className="text-xs text-[#54595F]">No pre-hire damage photos logged for this school.</p>
              ) : (
                <div className="divide-y divide-[#E6E6E6] border border-[#E6E6E6] rounded-[5px] overflow-hidden text-xs">
                  {schoolDamageLogs.map((d) => (
                    <div key={d.id} className="p-3.5 bg-white even:bg-[#F2FBFA]/55 space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="font-ui text-sm font-bold text-[#1F3C47] tabular-nums">
                            #{d.skiNumber}
                          </span>
                          <span className="font-semibold text-[#111B19]">{d.studentName}</span>
                        </div>
                        <span className="text-[11px] text-[#54595F] tabular-nums">
                          {d.photos.length} {d.photos.length === 1 ? 'photo' : 'photos'} · {d.loggedBy} · {d.timestamp}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {d.photos.map((photo, idx) => (
                          <img
                            key={photo.id}
                            src={resolveDamagePhotoSrc(photo.dataUrl)}
                            alt={`Pre-hire photo ${idx + 1} for ski #${d.skiNumber}`}
                            referrerPolicy="no-referrer"
                            className="aspect-[4/3] w-full object-cover rounded-[4px] border border-[#DCE6E9]"
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Evening Entertainment */}
        {effectiveTab === 'evening_entertainment' && (
          <div className="p-3 sm:p-4 space-y-5">
            <div>
              <h3 className="font-display text-[19px] text-[#111B19] mb-2">Evening Activities</h3>
              {schoolActivities.length === 0 ? (
                <p className="text-xs text-[#54595F]">No evening activities booked for this group.</p>
              ) : isPortraitMobile ? (
                <div className="divide-y divide-[#E6E6E6] border border-[#E6E6E6] rounded-[5px] overflow-hidden text-xs">
                  {schoolActivities.map((act) => (
                    <div key={act.id} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-ui font-bold text-[#1F3C47] tabular-nums">
                          {formatDateShort(act.date)} · {act.startTime}
                          {act.endTime ? `–${act.endTime}` : ''}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded-[3px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[10px] font-bold uppercase">
                            {act.cohort}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                              act.status === 'TBC'
                                ? 'bg-[#FFFBEB] text-[#D97706]'
                                : 'bg-[#ECFDF5] text-[#16A34A]'
                            }`}
                          >
                            {act.status}
                          </span>
                        </div>
                      </div>
                      <div className="font-semibold text-[#111B19]">{act.title}</div>
                      <div className="text-[#54595F]">
                        {act.venue} · <span className="tabular-nums">{act.venuePhone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#E6E6E6] rounded-[5px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Time</th>
                        <th className="py-2 px-3">Activity</th>
                        <th className="py-2 px-3">Venue &amp; Phone</th>
                        <th className="py-2 px-3">Cohort</th>
                        <th className="py-2 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {schoolActivities.map((act) => (
                        <tr key={act.id} className="even:bg-[#F2FBFA]/55">
                          <td className="py-2 px-3 font-ui font-bold text-[#1F3C47] whitespace-nowrap">
                            {formatDateShort(act.date)}
                          </td>
                          <td className="py-2 px-3 font-ui font-bold tabular-nums whitespace-nowrap">
                            {act.startTime}
                            {act.endTime ? `–${act.endTime}` : ''}
                          </td>
                          <td className="py-2 px-3">
                            <div className="font-semibold text-[#111B19]">{act.title}</div>
                          </td>
                          <td className="py-2 px-3">
                            <div className="font-medium text-[#111B19]">{act.venue}</div>
                            <div className="text-[11px] text-[#54595F] tabular-nums">{act.venuePhone}</div>
                          </td>
                          <td className="py-2 px-3 font-ui text-[10px] font-bold uppercase">{act.cohort}</td>
                          <td className="py-2 px-3 text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                                act.status === 'TBC'
                                  ? 'bg-[#FFFBEB] text-[#D97706]'
                                  : 'bg-[#ECFDF5] text-[#16A34A]'
                              }`}
                            >
                              {act.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h3 className="font-display text-[19px] text-[#111B19] mb-2">Shared Spaces Bookings</h3>
              {schoolSpaces.length === 0 ? (
                <p className="text-xs text-[#54595F]">No dedicated shared hotel room bookings scheduled.</p>
              ) : isPortraitMobile ? (
                <div className="divide-y divide-[#E6E6E6] border border-[#E6E6E6] rounded-[5px] overflow-hidden text-xs">
                  {schoolSpaces.map((sp) => (
                    <div key={sp.id} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-ui font-bold text-[#1F3C47] tabular-nums">
                          {formatDateShort(sp.date)} · {sp.startTime}–{sp.endTime}
                        </span>
                        <span className="font-ui text-[10px] font-bold uppercase text-[#16A34A]">{sp.status}</span>
                      </div>
                      <div className="font-semibold text-[#111B19]">{sp.space}</div>
                      <div className="text-[#54595F]">{sp.title}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#E6E6E6] rounded-[5px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Time</th>
                        <th className="py-2 px-3">Space</th>
                        <th className="py-2 px-3">Usage</th>
                        <th className="py-2 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {schoolSpaces.map((sp) => (
                        <tr key={sp.id} className="even:bg-[#F2FBFA]/55">
                          <td className="py-2 px-3 font-ui font-bold">{formatDateShort(sp.date)}</td>
                          <td className="py-2 px-3 font-ui tabular-nums">
                            {sp.startTime}–{sp.endTime}
                          </td>
                          <td className="py-2 px-3 font-semibold text-[#111B19]">{sp.space}</td>
                          <td className="py-2 px-3">{sp.title}</td>
                          <td className="py-2 px-3 text-right font-ui text-[10px] font-bold uppercase text-[#16A34A]">
                            {sp.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 6: Travel */}
        {effectiveTab === 'travel' && (
          <div className="p-3 sm:p-4 space-y-3">
            {isPortraitMobile ? (
              <div className="divide-y divide-[#E6E6E6] border border-[#E6E6E6] rounded-[5px] overflow-hidden text-xs">
                {schoolTransfers.map((tr) => (
                  <div key={tr.id} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#1F3C47] text-white font-ui text-[10px] font-bold uppercase">
                        {tr.direction}
                      </span>
                      <span className="font-ui font-bold text-[#111B19] tabular-nums">
                        {formatDateShort(tr.date)} · {tr.pickupTime}
                      </span>
                    </div>
                    <div className="font-semibold text-[#111B19]">{tr.route}</div>
                    {tr.flightCode && (
                      <div className="text-[11px] text-[#54595F] tabular-nums">
                        Flight: {tr.flightCode} {tr.flightTime ? `(${tr.flightTime})` : ''}
                      </div>
                    )}
                    {tr.travisOverrideNote && (
                      <div className="text-[11px] text-[#16A34A] font-semibold">
                        Verified Override: {tr.travisOverrideNote}
                      </div>
                    )}
                    <div className="text-[11px] text-[#343739]">
                      {tr.operator} ({tr.vehicleSize}) · {tr.driverName} ({tr.driverPhone})
                    </div>
                    <div className="text-[11px] text-[#54595F]">Bags: {tr.bagsSummary}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#E6E6E6] rounded-[5px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                      <th className="py-2 px-3">Direction</th>
                      <th className="py-2 px-3">Date &amp; Pickup</th>
                      <th className="py-2 px-3">Route &amp; Flight / Ferry</th>
                      <th className="py-2 px-3">Operator &amp; Vehicle</th>
                      <th className="py-2 px-3">Driver</th>
                      <th className="py-2 px-3">Bags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {schoolTransfers.map((tr) => (
                      <tr key={tr.id} className="even:bg-[#F2FBFA]/55">
                        <td className="py-2 px-3 font-ui text-[10px] font-bold uppercase text-[#1F3C47]">
                          {tr.direction}
                        </td>
                        <td className="py-2 px-3 font-ui font-bold tabular-nums whitespace-nowrap">
                          {formatDateShort(tr.date)} · {tr.pickupTime}
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-[#111B19]">{tr.route}</div>
                          {tr.flightCode && (
                            <div className="text-[11px] text-[#54595F]">
                              Flight: {tr.flightCode} {tr.flightTime ? `(${tr.flightTime})` : ''}
                            </div>
                          )}
                          {tr.travisOverrideNote && (
                            <div className="text-[11px] text-[#16A34A] font-semibold mt-0.5">
                              Verified Override: {tr.travisOverrideNote}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-[#111B19]">{tr.operator}</div>
                          <div className="text-[11px] text-[#54595F]">{tr.vehicleSize}</div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-[#111B19]">{tr.driverName}</div>
                          <div className="text-[11px] text-[#54595F] tabular-nums">{tr.driverPhone}</div>
                        </td>
                        <td className="py-2 px-3 text-[#54595F]">{tr.bagsSummary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 7: Rep Management */}
        {effectiveTab === 'rep_management' && (
          <div className="p-3 sm:p-4 space-y-3">
            {allocatedReps.length === 0 ? (
              <div className="p-3.5 rounded-[5px] bg-[#FEF2F2] border border-[#CF2E2E]/30 text-xs text-[#CF2E2E] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Allocated Rep: <strong>{school.assignedRep || 'Unassigned'}</strong> — allocate a Rep in the Rep Management hub.
                </span>
              </div>
            ) : isPortraitMobile ? (
              <div className="divide-y divide-[#E6E6E6] border border-[#E6E6E6] rounded-[5px] overflow-hidden text-xs">
                {allocatedReps.map((rep) => (
                  <div key={rep.id} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#111B19]">{rep.name}</span>
                      <span className="font-ui text-[10px] font-bold uppercase text-[#1F3C47]">{rep.hotelRoom}</span>
                    </div>
                    <div className="text-[#54595F]">
                      {rep.roleTitle} · <span className="font-ui tabular-nums">{rep.phone}</span>
                    </div>
                    <div className="font-ui text-[11px] tabular-nums text-[#1F3C47]">
                      {formatDateShort(rep.arrivalDate)} – {formatDateShort(rep.departureDate)}
                    </div>
                    <div className="text-[11px] text-[#54595F]">{rep.rotationNote}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#E6E6E6] rounded-[5px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                      <th className="py-2 px-3">Rep Name</th>
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 px-3">Phone</th>
                      <th className="py-2 px-3">Resort Dates</th>
                      <th className="py-2 px-3">Hotel Room</th>
                      <th className="py-2 px-3">Rotation Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {allocatedReps.map((rep) => (
                      <tr key={rep.id} className="even:bg-[#F2FBFA]/55">
                        <td className="py-2.5 px-3 font-semibold text-[#111B19]">{rep.name}</td>
                        <td className="py-2.5 px-3">{rep.roleTitle}</td>
                        <td className="py-2.5 px-3 font-ui tabular-nums">{rep.phone}</td>
                        <td className="py-2.5 px-3 font-ui tabular-nums">
                          {formatDateShort(rep.arrivalDate)} – {formatDateShort(rep.departureDate)}
                        </td>
                        <td className="py-2.5 px-3">{rep.hotelRoom}</td>
                        <td className="py-2.5 px-3 text-[#54595F]">{rep.rotationNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
