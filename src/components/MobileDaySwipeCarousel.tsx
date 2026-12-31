import React, { useLayoutEffect, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { formatDateShort } from '../utils/opsEngine';
import { findClosestSlideIndex, resolveDraggedSlideIndex } from '../utils/mobileLayout';

const SWIPE_COUNT_STORAGE_KEY = 'select_ops_itinerary_swipe_count';

interface MobileDaySwipeCarouselProps {
  dates: string[];
  selectedDate: string;
  onChangeDate: (date: string) => void;
  scopeKey: string;
  ariaLabel?: string;
  testIdPrefix?: string;
  renderDay: (date: string, dayIndex: number) => React.ReactNode;
}

export const MobileDaySwipeCarousel: React.FC<MobileDaySwipeCarouselProps> = ({
  dates,
  selectedDate,
  onChangeDate,
  scopeKey,
  ariaLabel = 'Schedule days',
  testIdPrefix = 'day-swipe',
  renderDay,
}) => {
  const carouselRef = useRef<HTMLDivElement>(null);
  const lastInitKeyRef = useRef<string>('');
  const programmaticScrollUntilRef = useRef<number>(0);
  const isMouseDraggingRef = useRef(false);
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  const [activeSlideHeight, setActiveSlideHeight] = useState<number | undefined>(undefined);
  const [swipeCount, setSwipeCount] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(SWIPE_COUNT_STORAGE_KEY);
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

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

  const effectiveDay = dates.includes(selectedDate) ? selectedDate : dates[0] || selectedDate;

  const recordDaySwipe = () => {
    setSwipeCount((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem(SWIPE_COUNT_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useLayoutEffect(() => {
    const el = carouselRef.current;
    const idx = dates.indexOf(effectiveDay);
    if (!el || idx < 0) return;
    const targetSlide = el.children[idx] as HTMLElement | undefined;
    if (!targetSlide) return;
    if (lastInitKeyRef.current !== scopeKey) {
      lastInitKeyRef.current = scopeKey;
      programmaticScrollUntilRef.current = Date.now() + 250;
      el.scrollLeft = targetSlide.offsetLeft;
    }
    setActiveSlideHeight(targetSlide.offsetHeight);
  }, [scopeKey, dates, effectiveDay]);

  const handleNavigateDay = (nextDate: string) => {
    onChangeDate(nextDate);
    const el = carouselRef.current;
    const idx = dates.indexOf(nextDate);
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
    const nextDate = dates[closestIdx];
    if (nextDate && nextDate !== effectiveDay) {
      onChangeDate(nextDate);
      recordDaySwipe();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = carouselRef.current;
    if (!el) return;
    mouseDragRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      startTime: Date.now(),
      startIndex: Math.max(0, dates.indexOf(effectiveDay)),
    };
    isMouseDraggingRef.current = true;
    setIsMouseDragging(true);
    el.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = mouseDragRef.current;
    const el = carouselRef.current;
    if (!drag.active || !el) return;
    const dx = e.clientX - drag.startX;
    el.scrollLeft = drag.startScrollLeft - dx;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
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
      slideCount: dates.length,
      dragDeltaX: dx,
      slideWidth: el.clientWidth || 340,
      elapsedMs,
    });
    setIsMouseDragging(false);
    const targetDate = dates[targetIdx];
    const targetSlide = el.children[targetIdx] as HTMLElement | undefined;
    if (targetDate) {
      onChangeDate(targetDate);
      if (targetIdx !== drag.startIndex) {
        recordDaySwipe();
      }
    }
    if (targetSlide) {
      programmaticScrollUntilRef.current = Date.now() + 500;
      el.scrollTo({ left: targetSlide.offsetLeft, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        ref={carouselRef}
        data-testid={`${testIdPrefix}-area`}
        onScroll={handleCarouselScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={activeSlideHeight ? { height: `${activeSlideHeight}px` } : undefined}
        className={`relative flex items-start gap-3 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none transition-[height] duration-200 ease-out ${
          isMouseDragging ? 'cursor-grabbing' : 'snap-x snap-mandatory cursor-grab'
        }`}
      >
        {dates.map((dayDate, dayIdx) => (
          <div
            key={dayDate}
            data-testid={`${testIdPrefix}-slide-${dayDate}`}
            className="w-full shrink-0 snap-center snap-always border border-[#E6E6E6] rounded-[5px] overflow-hidden bg-white"
          >
            {renderDay(dayDate, dayIdx)}
          </div>
        ))}
      </div>

      {dates.length > 1 && (
        <div className="pt-0.5 flex flex-col items-center gap-2.5">
          <div
            role="tablist"
            aria-label={ariaLabel}
            className="flex items-center justify-center gap-1.5"
          >
            {dates.map((d) => {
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
              data-testid={`${testIdPrefix}-tooltip`}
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
      )}
    </div>
  );
};
