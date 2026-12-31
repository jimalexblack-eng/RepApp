import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTripLessonRows,
  getAbilityRank,
  MAX_RECOMMENDED_GROUP_SIZE,
  normalizeAbilityLevel,
  parseAbilityCode,
  reallocateSkiStudentInCollections,
  reallocateSkiStudentsInCollections,
  resolveSwipeRevealOffset,
  shouldSnapSwipeOpen,
  sortSkiGroupsByAbility,
  SWIPE_MOVE_ACTION_WIDTH,
  wouldBatchExceedGroupLimit,
  wouldExceedGroupLimit,
} from './skiSchool';
import { RESORT_DATES, SchoolGroup, SkiGroupCard, SkiGroupStudent, SkiSession } from '../types/ops';

test('PDF A-D ability ranking parses canonical and legacy labels and sorts A -> B -> C -> D', () => {
  assert.equal(parseAbilityCode('A - Absolute Beginner'), 'A');
  assert.equal(parseAbilityCode('B - Lower Intermediate'), 'B');
  assert.equal(parseAbilityCode('C - Higher Intermediate'), 'C');
  assert.equal(parseAbilityCode('D - Advanced'), 'D');
  assert.equal(normalizeAbilityLevel('Beginner A'), 'A - Absolute Beginner');
  assert.equal(normalizeAbilityLevel('Intermediate Blue'), 'B - Lower Intermediate');
  assert.equal(normalizeAbilityLevel('Intermediate Red'), 'C - Higher Intermediate');
  assert.equal(normalizeAbilityLevel('Advanced Parallel'), 'D - Advanced');

  assert.ok(getAbilityRank('A - Absolute Beginner') < getAbilityRank('B - Lower Intermediate'));
  assert.ok(getAbilityRank('B - Lower Intermediate') < getAbilityRank('C - Higher Intermediate'));
  assert.ok(getAbilityRank('C - Higher Intermediate') < getAbilityRank('D - Advanced'));

  const unsorted: SkiGroupCard[] = [
    {
      id: 'g-d',
      bookingRef: 'S09514',
      groupLabel: 'Group 4',
      discipline: 'Ski',
      abilityLevel: 'D - Advanced',
      studentCount: 8,
      instructorName: 'A',
      instructorPhone: '1',
      lollipopNumber: 'L4',
    },
    {
      id: 'g-a',
      bookingRef: 'S09514',
      groupLabel: 'Group 1',
      discipline: 'Ski',
      abilityLevel: 'A - Absolute Beginner',
      studentCount: 12,
      instructorName: 'B',
      instructorPhone: '2',
      lollipopNumber: 'L1',
    },
    {
      id: 'g-c',
      bookingRef: 'S09514',
      groupLabel: 'Group 3',
      discipline: 'Ski',
      abilityLevel: 'C - Higher Intermediate',
      studentCount: 10,
      instructorName: 'C',
      instructorPhone: '3',
      lollipopNumber: 'L3',
    },
    {
      id: 'g-b',
      bookingRef: 'S09514',
      groupLabel: 'Group 2',
      discipline: 'Ski',
      abilityLevel: 'B - Lower Intermediate',
      studentCount: 10,
      instructorName: 'D',
      instructorPhone: '4',
      lollipopNumber: 'L2',
    },
  ];

  const sorted = sortSkiGroupsByAbility(unsorted);
  assert.deepEqual(
    sorted.map((g) => g.id),
    ['g-a', 'g-b', 'g-c', 'g-d']
  );
});

test('buildTripLessonRows lists all trip days with AM/PM split, straight-through span, PM-only, and rest days', () => {
  const school = {
    bookingRef: 'S09514',
    arrivalDate: '2026-12-16',
    departureDate: '2026-12-20',
  } as SchoolGroup;

  const sessions: SkiSession[] = [
    {
      id: 's1',
      bookingRef: 'S09514',
      date: '2026-12-17',
      morningStart: '13:30',
      morningEnd: '16:30',
      meetingPoint: 'Assessment',
      instructors: 4,
      studentCount: 40,
      status: 'Confirmed',
    },
    {
      id: 's2',
      bookingRef: 'S09514',
      date: '2026-12-18',
      morningStart: '09:00',
      morningEnd: '12:00',
      afternoonStart: '14:00',
      afternoonEnd: '16:30',
      meetingPoint: 'Lollipop 4',
      instructors: 4,
      studentCount: 40,
      status: 'Confirmed',
    },
    {
      id: 's3',
      bookingRef: 'S09514',
      date: '2026-12-19',
      morningStart: '09:30',
      morningEnd: '16:30',
      meetingPoint: 'Away Day',
      instructors: 4,
      studentCount: 40,
      isAwayDay: true,
      awayDestination: 'Sauze d’Oulx',
      status: 'Confirmed',
    },
  ];

  const rows = buildTripLessonRows(school, sessions, RESORT_DATES);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].mode, 'none');
  assert.equal(rows[0].dayTag, 'Arrival');
  assert.equal(rows[1].mode, 'pm_only');
  assert.equal(rows[1].pmTime, '13:30–16:30');
  assert.equal(rows[2].mode, 'split');
  assert.equal(rows[2].amTime, '09:00–12:00');
  assert.equal(rows[2].pmTime, '14:00–16:30');
  assert.equal(rows[3].mode, 'straight_through');
  assert.equal(rows[3].continuousTime, '09:30–16:30');
  assert.equal(rows[4].mode, 'none');
  assert.equal(rows[4].dayTag, 'Departure');
});

test('wouldExceedGroupLimit flags moves above 12 without preventing reallocateSkiStudentInCollections', () => {
  assert.equal(MAX_RECOMMENDED_GROUP_SIZE, 12);
  assert.equal(wouldExceedGroupLimit(11), false);
  assert.equal(wouldExceedGroupLimit(12), true);
  assert.equal(wouldExceedGroupLimit(13), true);

  const groups: SkiGroupCard[] = [
    {
      id: 'g1',
      bookingRef: 'S09514',
      groupLabel: 'Group 1',
      discipline: 'Ski',
      abilityLevel: 'A - Absolute Beginner',
      studentCount: 12,
      instructorName: 'Lorenzo',
      instructorPhone: '+39 1',
      lollipopNumber: 'Lollipop 1',
    },
    {
      id: 'g2',
      bookingRef: 'S09514',
      groupLabel: 'Group 2',
      discipline: 'Ski',
      abilityLevel: 'B - Lower Intermediate',
      studentCount: 1,
      instructorName: 'Chiara',
      instructorPhone: '+39 2',
      lollipopNumber: 'Lollipop 2',
    },
  ];

  const students: SkiGroupStudent[] = [
    ...Array.from({ length: 12 }, (_, idx) => ({
      id: `st-a-${idx}`,
      bookingRef: 'S09514',
      groupId: 'g1',
      studentName: `Student A${idx + 1}`,
      abilityCode: 'A' as const,
    })),
    {
      id: 'st-b-1',
      bookingRef: 'S09514',
      groupId: 'g2',
      studentName: 'Noah Carter',
      abilityCode: 'B',
    },
  ];

  const result = reallocateSkiStudentInCollections(groups, students, 'st-b-1', 'g1');
  assert.equal(result.skiGroups.find((g) => g.id === 'g1')?.studentCount, 13);
  assert.equal(result.skiGroups.find((g) => g.id === 'g2')?.studentCount, 0);
  assert.equal(result.skiGroupStudents.find((s) => s.id === 'st-b-1')?.groupId, 'g1');
});

test('resolveSwipeRevealOffset and shouldSnapSwipeOpen handle swipe-left reveal cleanly', () => {
  assert.equal(resolveSwipeRevealOffset(0, 40), 0);
  assert.equal(resolveSwipeRevealOffset(0, -60), -60);
  assert.equal(resolveSwipeRevealOffset(0, -300), -(SWIPE_MOVE_ACTION_WIDTH + 18));

  // Quick left flick snaps open
  assert.equal(
    shouldSnapSwipeOpen({ finalOffset: -28, deltaX: -28, elapsedMs: 50 }),
    true
  );
  // Quick right flick snaps closed
  assert.equal(
    shouldSnapSwipeOpen({ finalOffset: -80, deltaX: 36, elapsedMs: 60 }),
    false
  );
  // Slow drag past 35% of action width snaps open; tiny nudge stays closed
  assert.equal(
    shouldSnapSwipeOpen({ finalOffset: -50, deltaX: -50, elapsedMs: 400 }),
    true
  );
  assert.equal(
    shouldSnapSwipeOpen({ finalOffset: -18, deltaX: -18, elapsedMs: 400 }),
    false
  );
});

test('wouldBatchExceedGroupLimit and reallocateSkiStudentsInCollections move multiple students atomically', () => {
  assert.equal(wouldBatchExceedGroupLimit(9, 3), false);
  assert.equal(wouldBatchExceedGroupLimit(10, 3), true);
  assert.equal(wouldBatchExceedGroupLimit(12, 2), true);

  const groups: SkiGroupCard[] = [
    {
      id: 'g1',
      bookingRef: 'S09514',
      groupLabel: 'Group 1',
      discipline: 'Ski',
      abilityLevel: 'A - Absolute Beginner',
      studentCount: 11,
      instructorName: 'Lorenzo',
      instructorPhone: '+39 1',
      lollipopNumber: 'Lollipop 1',
    },
    {
      id: 'g2',
      bookingRef: 'S09514',
      groupLabel: 'Group 2',
      discipline: 'Ski',
      abilityLevel: 'B - Lower Intermediate',
      studentCount: 3,
      instructorName: 'Chiara',
      instructorPhone: '+39 2',
      lollipopNumber: 'Lollipop 2',
    },
  ];

  const students: SkiGroupStudent[] = [
    ...Array.from({ length: 11 }, (_, idx) => ({
      id: `st-a-${idx}`,
      bookingRef: 'S09514',
      groupId: 'g1',
      studentName: `Student A${idx + 1}`,
      abilityCode: 'A' as const,
    })),
    { id: 'st-b-1', bookingRef: 'S09514', groupId: 'g2', studentName: 'Abigail', abilityCode: 'B' },
    { id: 'st-b-2', bookingRef: 'S09514', groupId: 'g2', studentName: 'Arthur', abilityCode: 'B' },
    { id: 'st-b-3', bookingRef: 'S09514', groupId: 'g2', studentName: 'Benjamin', abilityCode: 'B' },
  ];

  const result = reallocateSkiStudentsInCollections(groups, students, ['st-b-1', 'st-b-2'], 'g1');
  assert.equal(result.skiGroups.find((g) => g.id === 'g1')?.studentCount, 13);
  assert.equal(result.skiGroups.find((g) => g.id === 'g2')?.studentCount, 1);
  assert.equal(result.skiGroupStudents.find((s) => s.id === 'st-b-1')?.groupId, 'g1');
  assert.equal(result.skiGroupStudents.find((s) => s.id === 'st-b-2')?.groupId, 'g1');
  assert.equal(result.skiGroupStudents.find((s) => s.id === 'st-b-3')?.groupId, 'g2');
});


