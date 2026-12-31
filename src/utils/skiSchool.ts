import {
  LessonAbilityCode,
  SchoolGroup,
  SkiAbilityCode,
  SkiGroupCard,
  SkiGroupStudent,
  SkiSession,
} from '../types/ops';

export const MAX_RECOMMENDED_GROUP_SIZE = 12;

export interface SkiAbilityDefinition {
  code: SkiAbilityCode;
  name: string;
  label: string;
  rank: number;
}

/**
 * Official Select School Skiing ability key matching the Ski Information PDF.
 */
export const SKI_ABILITY_KEY: Record<SkiAbilityCode, SkiAbilityDefinition> = {
  A: { code: 'A', name: 'Absolute Beginner', label: 'A - Absolute Beginner', rank: 0 },
  B: { code: 'B', name: 'Lower Intermediate', label: 'B - Lower Intermediate', rank: 1 },
  C: { code: 'C', name: 'Higher Intermediate', label: 'C - Higher Intermediate', rank: 2 },
  D: { code: 'D', name: 'Advanced', label: 'D - Advanced', rank: 3 },
  X: { code: 'X', name: 'No Lessons', label: 'X - No Lessons', rank: 4 },
};

export const LESSON_ABILITY_OPTIONS: SkiAbilityDefinition[] = [
  SKI_ABILITY_KEY.A,
  SKI_ABILITY_KEY.B,
  SKI_ABILITY_KEY.C,
  SKI_ABILITY_KEY.D,
];

/**
 * Maps canonical PDF codes/labels or legacy ability strings onto the A-D scale.
 */
export function parseAbilityCode(raw: string): LessonAbilityCode {
  const s = (raw || '').trim();
  const upper = s.toUpperCase();
  if (upper === 'A' || upper.startsWith('A -') || upper.startsWith('A-')) return 'A';
  if (upper === 'B' || upper.startsWith('B -') || upper.startsWith('B-')) return 'B';
  if (upper === 'C' || upper.startsWith('C -') || upper.startsWith('C-')) return 'C';
  if (upper === 'D' || upper.startsWith('D -') || upper.startsWith('D-')) return 'D';

  const lower = s.toLowerCase();
  if (lower.includes('advanced')) return 'D';
  if (lower.includes('higher intermediate') || lower.includes('intermediate red')) return 'C';
  if (lower.includes('lower intermediate') || lower.includes('intermediate blue') || lower.includes('beginner b')) {
    return 'B';
  }
  return 'A';
}

export function formatAbilityLabel(code: SkiAbilityCode): string {
  return SKI_ABILITY_KEY[code].label;
}

export function normalizeAbilityLevel(raw: string): string {
  return formatAbilityLabel(parseAbilityCode(raw));
}

export function getAbilityRank(abilityLevel: string): number {
  return SKI_ABILITY_KEY[parseAbilityCode(abilityLevel)].rank;
}

/**
 * Sorts ski groups deterministically: Ski before Snowboard, then A -> B -> C -> D rank,
 * then group label.
 */
export function sortSkiGroupsByAbility(groups: readonly SkiGroupCard[]): SkiGroupCard[] {
  return [...groups].sort((a, b) => {
    if (a.discipline !== b.discipline) {
      return a.discipline === 'Ski' ? -1 : 1;
    }
    const rankDiff = getAbilityRank(a.abilityLevel) - getAbilityRank(b.abilityLevel);
    if (rankDiff !== 0) return rankDiff;
    return a.groupLabel.localeCompare(b.groupLabel, undefined, { numeric: true });
  });
}

export type TripLessonRowMode = 'split' | 'straight_through' | 'pm_only' | 'none';

export interface TripLessonRow {
  date: string;
  mode: TripLessonRowMode;
  amTime?: string;
  pmTime?: string;
  continuousTime?: string;
  dayTag?: string;
  session?: SkiSession;
}

/**
 * Builds a single-school Trip Days x AM/PM timetable covering every day of the stay,
 * automatically detecting straight-through lessons that run across midday without a break.
 */
export function buildTripLessonRows(
  school: SchoolGroup,
  sessions: readonly SkiSession[],
  allResortDates: readonly string[]
): TripLessonRow[] {
  const stayDates = allResortDates.filter(
    (d) => d >= school.arrivalDate && d <= school.departureDate
  );
  const sessionByDate = new Map(
    sessions.filter((sk) => sk.bookingRef === school.bookingRef).map((sk) => [sk.date, sk])
  );

  return stayDates.map((date) => {
    const sk = sessionByDate.get(date);
    if (!sk) {
      let dayTag: string | undefined;
      if (date === school.arrivalDate) dayTag = 'Arrival';
      else if (date === school.departureDate) dayTag = 'Departure';
      return { date, mode: 'none', dayTag };
    }

    const tags: string[] = [];
    if (sk.isAwayDay && sk.awayDestination) tags.push(`Away: ${sk.awayDestination}`);
    if (sk.hasTorchlight) tags.push('17:00 Torchlight');
    if (sk.meetingPoint.toLowerCase().includes('early finish')) tags.push('Early finish');
    const dayTag = tags.length > 0 ? tags.join(' · ') : undefined;

    if (sk.afternoonStart && sk.afternoonEnd) {
      return {
        date,
        mode: 'split',
        amTime: `${sk.morningStart}–${sk.morningEnd}`,
        pmTime: `${sk.afternoonStart}–${sk.afternoonEnd}`,
        dayTag,
        session: sk,
      };
    }

    // No separate afternoon block: check if PM-only (starts >= 12:30) or straight through across midday
    if (sk.morningStart >= '12:30') {
      return {
        date,
        mode: 'pm_only',
        pmTime: `${sk.morningStart}–${sk.morningEnd}`,
        dayTag,
        session: sk,
      };
    }

    return {
      date,
      mode: 'straight_through',
      continuousTime: `${sk.morningStart}–${sk.morningEnd}`,
      dayTag,
      session: sk,
    };
  });
}

/**
 * Returns true if adding one more student to a group will exceed the 12-pupil threshold.
 * Note: This drives a soft warning only and never blocks the re-allocation.
 */
export function wouldExceedGroupLimit(
  currentTargetCount: number,
  limit = MAX_RECOMMENDED_GROUP_SIZE
): boolean {
  return currentTargetCount + 1 > limit;
}

/**
 * Returns true if adding `incomingCount` students to a group with `currentTargetCount`
 * pupils would exceed the 12-pupil recommended limit.
 */
export function wouldBatchExceedGroupLimit(
  currentTargetCount: number,
  incomingCount: number,
  maxRecommended: number = MAX_RECOMMENDED_GROUP_SIZE
): boolean {
  return currentTargetCount + Math.max(0, incomingCount) > maxRecommended;
}

/**
 * Re-allocates one or more students to another ski group within the same school and keeps
 * live studentCount values synchronized across all groups.
 */
export function reallocateSkiStudentsInCollections(
  groups: readonly SkiGroupCard[],
  students: readonly SkiGroupStudent[],
  studentIds: readonly string[],
  targetGroupId: string
): { skiGroups: SkiGroupCard[]; skiGroupStudents: SkiGroupStudent[] } {
  const targetGroup = groups.find((g) => g.id === targetGroupId);
  const idSet = new Set(studentIds);
  if (!targetGroup || idSet.size === 0) {
    return {
      skiGroups: [...groups],
      skiGroupStudents: [...students],
    };
  }

  let changed = false;
  const nextStudents = students.map((s) => {
    if (idSet.has(s.id) && s.groupId !== targetGroupId && s.bookingRef === targetGroup.bookingRef) {
      changed = true;
      return { ...s, groupId: targetGroupId };
    }
    return s;
  });

  if (!changed) {
    return {
      skiGroups: [...groups],
      skiGroupStudents: [...students],
    };
  }

  const countByGroup = new Map<string, number>();
  for (const st of nextStudents) {
    countByGroup.set(st.groupId, (countByGroup.get(st.groupId) || 0) + 1);
  }

  const nextGroups = groups.map((g) =>
    g.bookingRef === targetGroup.bookingRef
      ? { ...g, studentCount: countByGroup.get(g.id) || 0 }
      : g
  );

  return {
    skiGroups: nextGroups,
    skiGroupStudents: nextStudents,
  };
}

/**
 * Re-allocates a single student to another ski group within the same school.
 */
export function reallocateSkiStudentInCollections(
  groups: readonly SkiGroupCard[],
  students: readonly SkiGroupStudent[],
  studentId: string,
  targetGroupId: string
): { skiGroups: SkiGroupCard[]; skiGroupStudents: SkiGroupStudent[] } {
  return reallocateSkiStudentsInCollections(groups, students, [studentId], targetGroupId);
}

export const LONG_PRESS_SELECT_MS = 380;
export const SWIPE_MOVE_ACTION_WIDTH = 116;

/**
 * Computes the clamped horizontal offset (in px, <= 0) for a swipe-left reveal row.
 */
export function resolveSwipeRevealOffset(
  baseOffset: number,
  deltaX: number,
  actionWidth: number = SWIPE_MOVE_ACTION_WIDTH
): number {
  const raw = baseOffset + deltaX;
  if (raw > 0) return 0;
  const maxNegative = -(actionWidth + 18);
  if (raw < maxNegative) return maxNegative;
  return raw;
}

/**
 * Decides whether a released swipe gesture should snap open to reveal the Move action.
 */
export function shouldSnapSwipeOpen(params: {
  finalOffset: number;
  deltaX: number;
  elapsedMs: number;
  actionWidth?: number;
}): boolean {
  const width = params.actionWidth ?? SWIPE_MOVE_ACTION_WIDTH;
  const velocityPxPerMs = params.deltaX / Math.max(1, params.elapsedMs);
  if (velocityPxPerMs < -0.35 && params.deltaX < -16) return true;
  if (velocityPxPerMs > 0.35 && params.deltaX > 16) return false;
  return params.finalOffset <= -(width * 0.35);
}

