import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findClosestSlideIndex,
  getAdjacentDate,
  getDefaultDayForDates,
  getRelevantDatesForSchool,
  isMobileLandscapeViewport,
  isMobilePortraitViewport,
  resolveDraggedSlideIndex,
} from './mobileLayout';
import { RESORT_DATES } from '../types/ops';

test('isMobilePortraitViewport distinguishes portrait phone from landscape phone and desktop', () => {
  assert.equal(isMobilePortraitViewport(390, 844), true);
  assert.equal(isMobilePortraitViewport(375, 667), true);
  assert.equal(isMobilePortraitViewport(430, 932), true);
  // Rotated to landscape -> false (week view takes over)
  assert.equal(isMobilePortraitViewport(844, 390), false);
  assert.equal(isMobilePortraitViewport(667, 375), false);
  // Tablet & desktop -> false
  assert.equal(isMobilePortraitViewport(768, 1024), false);
  assert.equal(isMobilePortraitViewport(1440, 900), false);
});

test('isMobileLandscapeViewport detects rotated mobile phones only', () => {
  assert.equal(isMobileLandscapeViewport(844, 390), true);
  assert.equal(isMobileLandscapeViewport(667, 375), true);
  assert.equal(isMobileLandscapeViewport(390, 844), false);
  assert.equal(isMobileLandscapeViewport(1440, 900), false);
});

test('getRelevantDatesForSchool returns stay window for scoped school and full range otherwise', () => {
  const gosfieldDates = getRelevantDatesForSchool(
    { arrivalDate: '2026-12-16', departureDate: '2026-12-22' },
    RESORT_DATES
  );
  assert.equal(gosfieldDates.length, 7);
  assert.equal(gosfieldDates[0], '2026-12-16');
  assert.equal(gosfieldDates[6], '2026-12-22');

  const allDates = getRelevantDatesForSchool(undefined, RESORT_DATES);
  assert.equal(allDates.length, RESORT_DATES.length);
});

test('getDefaultDayForDates and getAdjacentDate clamp cleanly', () => {
  const dates = ['2026-12-16', '2026-12-17', '2026-12-18'];
  assert.equal(getDefaultDayForDates(dates, '2026-12-18'), '2026-12-18');
  assert.equal(getDefaultDayForDates(dates, '2026-12-12'), '2026-12-16');

  assert.equal(getAdjacentDate(dates, '2026-12-16', -1), '2026-12-16');
  assert.equal(getAdjacentDate(dates, '2026-12-16', 1), '2026-12-17');
  assert.equal(getAdjacentDate(dates, '2026-12-18', 1), '2026-12-18');
});

test('findClosestSlideIndex and resolveDraggedSlideIndex track continuous scroll and flicks', () => {
  const offsets = [0, 352, 704, 1056];
  assert.equal(findClosestSlideIndex(0, offsets), 0);
  assert.equal(findClosestSlideIndex(160, offsets), 0);
  assert.equal(findClosestSlideIndex(190, offsets), 1);
  assert.equal(findClosestSlideIndex(700, offsets), 2);
  assert.equal(findClosestSlideIndex(1200, offsets), 3);

  // Slow small drag stays on current slide
  assert.equal(
    resolveDraggedSlideIndex({ currentIndex: 2, slideCount: 4, dragDeltaX: -40, slideWidth: 340, elapsedMs: 350 }),
    2
  );
  // Dragging >22% left advances to next day
  assert.equal(
    resolveDraggedSlideIndex({ currentIndex: 2, slideCount: 4, dragDeltaX: -90, slideWidth: 340, elapsedMs: 400 }),
    3
  );
  // Quick flick right moves to previous day
  assert.equal(
    resolveDraggedSlideIndex({ currentIndex: 2, slideCount: 4, dragDeltaX: 48, slideWidth: 340, elapsedMs: 90 }),
    1
  );
  // Clamps cleanly at edges
  assert.equal(
    resolveDraggedSlideIndex({ currentIndex: 0, slideCount: 4, dragDeltaX: 140, slideWidth: 340, elapsedMs: 200 }),
    0
  );
  assert.equal(
    resolveDraggedSlideIndex({ currentIndex: 3, slideCount: 4, dragDeltaX: -140, slideWidth: 340, elapsedMs: 200 }),
    3
  );
});
