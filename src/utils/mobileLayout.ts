import { RESORT_DATES, SchoolGroup } from '../types/ops';

/**
 * True when the viewport is a narrow portrait phone (e.g. 390x844, 375x667).
 * Rotating the phone to landscape (e.g. 844x390, 667x375) flips this to false
 * so multi-day week matrices automatically reveal themselves.
 */
export function isMobilePortraitViewport(width: number, height: number): boolean {
  return width < 768 && height > width;
}

/**
 * True when the viewport is a phone rotated into landscape orientation.
 * Used to tighten vertical chrome so week matrices have maximum room.
 */
export function isMobileLandscapeViewport(width: number, height: number): boolean {
  return width >= height && height < 520 && width < 1024;
}

/**
 * Returns the active stay dates for a specific school (inclusive), or all
 * December 2026 resort dates when no single school is scoped.
 */
export function getRelevantDatesForSchool(
  school: Pick<SchoolGroup, 'arrivalDate' | 'departureDate'> | undefined,
  allDates: readonly string[] = RESORT_DATES
): string[] {
  if (!school) return [...allDates];
  const filtered = allDates.filter(
    (d) => d >= school.arrivalDate && d <= school.departureDate
  );
  return filtered.length > 0 ? filtered : [...allDates];
}

/**
 * Picks a sensible default day from a list of dates: uses preferredDate if
 * it falls within the list, otherwise the first date in the list.
 */
export function getDefaultDayForDates(
  dates: readonly string[],
  preferredDate: string
): string {
  if (dates.length === 0) return preferredDate;
  if (dates.includes(preferredDate)) return preferredDate;
  return dates[0];
}

/**
 * Moves to the previous (-1) or next (+1) date in an ordered date list,
 * clamping safely at the start and end.
 */
export function getAdjacentDate(
  dates: readonly string[],
  currentDate: string,
  delta: -1 | 1
): string {
  if (dates.length === 0) return currentDate;
  const idx = dates.indexOf(currentDate);
  if (idx === -1) return dates[0];
  const nextIdx = Math.max(0, Math.min(dates.length - 1, idx + delta));
  return dates[nextIdx];
}

/**
 * Given a horizontal carousel scrollLeft and each slide's offsetLeft,
 * returns the index of the slide closest to the current scroll position.
 */
export function findClosestSlideIndex(
  scrollLeft: number,
  slideOffsets: readonly number[]
): number {
  if (slideOffsets.length === 0) return 0;
  let closestIdx = 0;
  let minDist = Math.abs(scrollLeft - slideOffsets[0]);
  for (let i = 1; i < slideOffsets.length; i++) {
    const dist = Math.abs(scrollLeft - slideOffsets[i]);
    if (dist < minDist) {
      minDist = dist;
      closestIdx = i;
    }
  }
  return closestIdx;
}

/**
 * Resolves the target slide index after a pointer drag-scroll gesture,
 * supporting both distance (> 22% of slide width) and quick flicks.
 */
export function resolveDraggedSlideIndex(params: {
  currentIndex: number;
  slideCount: number;
  dragDeltaX: number;
  slideWidth: number;
  elapsedMs: number;
}): number {
  const { currentIndex, slideCount, dragDeltaX, slideWidth, elapsedMs } = params;
  if (slideCount <= 1) return 0;
  const safeWidth = Math.max(1, slideWidth);
  const velocityPxPerMs = Math.abs(dragDeltaX) / Math.max(1, elapsedMs);
  const passedDistance = Math.abs(dragDeltaX) >= safeWidth * 0.22;
  const passedFlick = Math.abs(dragDeltaX) >= 36 && velocityPxPerMs >= 0.35;

  let nextIdx = currentIndex;
  if (passedDistance || passedFlick) {
    nextIdx = dragDeltaX < 0 ? currentIndex + 1 : currentIndex - 1;
  }
  return Math.max(0, Math.min(slideCount - 1, nextIdx));
}

