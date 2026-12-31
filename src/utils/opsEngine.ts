import {
  ClashAlert,
  EveningActivity,
  MealCell,
  MealType,
  OpsState,
  RESORT_DATES,
  SchoolGroup,
  SpaceBooking,
  TransferRecord,
} from '../types/ops';

export function parseTimeToMinutes(hhmm: string): number {
  if (!hhmm || !hhmm.includes(':')) return -1;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function formatDateShort(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${weekdays[d.getUTCDay()]} ${day} ${months[d.getUTCMonth()]}`;
}

export function formatDateCompact(isoDate: string): { weekday: string; dayNum: string; month: string } {
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    weekday: weekdays[d.getUTCDay()],
    dayNum: String(day),
    month: months[d.getUTCMonth()],
  };
}

export function getNextDate(isoDate: string): string | null {
  const idx = RESORT_DATES.indexOf(isoDate);
  if (idx === -1 || idx + 1 >= RESORT_DATES.length) return null;
  return RESORT_DATES[idx + 1];
}

export function isSchoolActiveOnDate(school: SchoolGroup, date: string): boolean {
  return date >= school.arrivalDate && date <= school.departureDate;
}

export interface MealLoadRow {
  slotKey: string;
  mealLabel: string; // e.g. "Breakfast", "Lunch", "Dinner", "Late / Buffet", "Packed", "Eating Out"
  timeLabel: string; // e.g. "07:45", "Packed Early", "23:00", "Pizza Night"
  label: string;
  mealGroup:
    | 'packed_early'
    | 'breakfast'
    | 'lunch'
    | 'packed_lunch'
    | 'dinner'
    | 'late_buffet'
    | 'packed_dep'
    | 'eating_out';
  byDate: Record<string, { pax: number; schools: { bookingRef: string; shortName: string; pax: number }[] }>;
  peakPax: number;
}

export interface DailyMealTotals {
  breakfastOnSite: number;
  lunchOnSite: number;
  dinnerOnSite: number;
  totalOnSiteCovers: number;
  packedAndOffSite: number;
  eatingOutCovers: number;
  packedCovers: number;
}

export interface MealLoadMatrixResult {
  rows: MealLoadRow[];
  dailyTotals: Record<string, DailyMealTotals>;
  peakDailyCovers: number;
  peakDailyDate: string;
}

export function computeMealLoadMatrix(state: OpsState): MealLoadMatrixResult {
  const rowMap = new Map<string, MealLoadRow>();
  const dailyTotals: Record<string, DailyMealTotals> = {};

  for (const date of RESORT_DATES) {
    dailyTotals[date] = {
      breakfastOnSite: 0,
      lunchOnSite: 0,
      dinnerOnSite: 0,
      totalOnSiteCovers: 0,
      packedAndOffSite: 0,
      eatingOutCovers: 0,
      packedCovers: 0,
    };
  }

  const ensureRow = (
    slotKey: string,
    mealLabel: string,
    timeLabel: string,
    mealGroup: MealLoadRow['mealGroup']
  ): MealLoadRow => {
    let row = rowMap.get(slotKey);
    if (!row) {
      row = {
        slotKey,
        mealLabel,
        timeLabel,
        label: `${mealLabel} · ${timeLabel}`,
        mealGroup,
        byDate: {},
        peakPax: 0,
      };
      for (const d of RESORT_DATES) {
        row.byDate[d] = { pax: 0, schools: [] };
      }
      rowMap.set(slotKey, row);
    }
    return row;
  };

  for (const school of state.schools) {
    const pax = school.pax.mealCount;
    const schoolMeals = state.meals[school.bookingRef];
    if (!schoolMeals) continue;

    for (const date of RESORT_DATES) {
      const day = schoolMeals[date];
      if (!day) continue;

      (['breakfast', 'lunch', 'dinner'] as MealType[]).forEach((mealType) => {
        const cell = day[mealType];
        if (!cell || cell.state === 'not_included') return;

        if (cell.state === 'standard') {
          const time =
            cell.time ||
            (mealType === 'breakfast' ? '07:45' : mealType === 'lunch' ? '12:30' : '19:00');
          const slotKey = `${mealType}_${time}`;
          const cap = mealType.charAt(0).toUpperCase() + mealType.slice(1);
          const row = ensureRow(slotKey, cap, time, mealType);
          row.byDate[date].pax += pax;
          row.byDate[date].schools.push({
            bookingRef: school.bookingRef,
            shortName: school.shortName,
            pax,
          });
          if (mealType === 'breakfast') dailyTotals[date].breakfastOnSite += pax;
          if (mealType === 'lunch') dailyTotals[date].lunchOnSite += pax;
          if (mealType === 'dinner') dailyTotals[date].dinnerOnSite += pax;
          dailyTotals[date].totalOnSiteCovers += pax;
        } else if (cell.state === 'late_buffet') {
          const slotKey = `late_buffet_${cell.time || '22:00'}`;
          const row = ensureRow(slotKey, 'Late / Buffet', cell.time || 'Late', 'late_buffet');
          row.byDate[date].pax += pax;
          row.byDate[date].schools.push({
            bookingRef: school.bookingRef,
            shortName: school.shortName,
            pax,
          });
          dailyTotals[date].dinnerOnSite += pax;
          dailyTotals[date].totalOnSiteCovers += pax;
        } else if (cell.state === 'packed') {
          if (mealType === 'breakfast') {
            const row = ensureRow('packed_early_breakfast', 'Breakfast', 'Packed Early', 'packed_early');
            row.byDate[date].pax += pax;
            row.byDate[date].schools.push({
              bookingRef: school.bookingRef,
              shortName: school.shortName,
              pax,
            });
          } else if (mealType === 'lunch') {
            const row = ensureRow('packed_lunch', 'Lunch', 'Packed', 'packed_lunch');
            row.byDate[date].pax += pax;
            row.byDate[date].schools.push({
              bookingRef: school.bookingRef,
              shortName: school.shortName,
              pax,
            });
          } else {
            const row = ensureRow('packed_dep_dinner', 'Dinner', 'Packed Dep', 'packed_dep');
            row.byDate[date].pax += pax;
            row.byDate[date].schools.push({
              bookingRef: school.bookingRef,
              shortName: school.shortName,
              pax,
            });
          }
          dailyTotals[date].packedCovers += pax;
          dailyTotals[date].packedAndOffSite += pax;
        } else if (cell.state === 'eating_out') {
          const row = ensureRow('eating_out_dinner', 'Eating Out', 'Pizza Night', 'eating_out');
          row.byDate[date].pax += pax;
          row.byDate[date].schools.push({
            bookingRef: school.bookingRef,
            shortName: school.shortName,
            pax,
          });
          dailyTotals[date].eatingOutCovers += pax;
          dailyTotals[date].packedAndOffSite += pax;
        }
      });
    }
  }

  const groupOrder: Record<MealLoadRow['mealGroup'], number> = {
    packed_early: 0,
    breakfast: 1,
    lunch: 2,
    packed_lunch: 3,
    dinner: 4,
    late_buffet: 5,
    packed_dep: 6,
    eating_out: 7,
  };

  const rows = Array.from(rowMap.values())
    .map((r) => ({
      ...r,
      peakPax: Math.max(...RESORT_DATES.map((d) => r.byDate[d]?.pax || 0)),
    }))
    .sort((a, b) => {
      if (groupOrder[a.mealGroup] !== groupOrder[b.mealGroup]) {
        return groupOrder[a.mealGroup] - groupOrder[b.mealGroup];
      }
      return a.slotKey.localeCompare(b.slotKey);
    });

  let peakDailyCovers = 0;
  let peakDailyDate = RESORT_DATES[0];
  for (const d of RESORT_DATES) {
    if (dailyTotals[d].totalOnSiteCovers > peakDailyCovers) {
      peakDailyCovers = dailyTotals[d].totalOnSiteCovers;
      peakDailyDate = d;
    }
  }

  return { rows, dailyTotals, peakDailyCovers, peakDailyDate };
}

export function detectSpaceClashes(
  bookings: SpaceBooking[],
  schools: SchoolGroup[]
): { bookingId: string; reason: string }[] {
  const clashes: { bookingId: string; reason: string }[] = [];
  const exclusiveOwners = new Map<string, SchoolGroup>();
  for (const s of schools) {
    if (s.exclusiveSpace) {
      exclusiveOwners.set(s.exclusiveSpace, s);
    }
  }

  for (const b of bookings) {
    const owner = exclusiveOwners.get(b.space);
    if (
      owner &&
      b.bookingRef !== owner.bookingRef &&
      b.date >= owner.arrivalDate &&
      b.date <= owner.departureDate
    ) {
      clashes.push({
        bookingId: b.id,
        reason: `${b.space} is reserved exclusively for ${owner.shortName} (${owner.bookingRef}) for safeguarding during ${formatDateShort(owner.arrivalDate)}–${formatDateShort(owner.departureDate)}.`,
      });
    }
  }

  for (let i = 0; i < bookings.length; i++) {
    for (let j = i + 1; j < bookings.length; j++) {
      const a = bookings[i];
      const b = bookings[j];
      if (a.space !== b.space || a.date !== b.date) continue;
      if (a.space === 'Luggage Storage Room') continue;
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      const bStart = parseTimeToMinutes(b.startTime);
      const bEnd = parseTimeToMinutes(b.endTime);
      if (aStart < bEnd && bStart < aEnd) {
        const msg = `Double-booking in ${a.space} on ${formatDateShort(a.date)} (${a.bookingRef} ${a.startTime}–${a.endTime} overlaps ${b.bookingRef} ${b.startTime}–${b.endTime}).`;
        clashes.push({ bookingId: a.id, reason: msg });
        clashes.push({ bookingId: b.id, reason: msg });
      }
    }
  }

  return clashes;
}

export function computeClashAlerts(state: OpsState, selectedDate?: string): ClashAlert[] {
  const alerts: ClashAlert[] = [];
  const schoolMap = new Map(state.schools.map((s) => [s.bookingRef, s]));

  // 1. Tight Ski Fit Warning (< 45 mins between Hotel Arrival and Ski Fit on same day)
  for (const s of state.schools) {
    if (s.skiFitDate && s.skiFitTime && s.skiFitDate === s.arrivalDate) {
      const arrMins = parseTimeToMinutes(s.arrivalTime);
      const fitMins = parseTimeToMinutes(s.skiFitTime);
      if (arrMins >= 0 && fitMins >= 0) {
        const diff = fitMins - arrMins;
        if (diff >= 0 && diff < 45) {
          alerts.push({
            id: `clash-tight-fit-${s.bookingRef}`,
            type: 'tight_ski_fit',
            severity: 'warning',
            title: `Tight Ski Fit Window (${diff} mins) — ${s.shortName}`,
            detail: `${s.bookingRef} arrives ${formatDateShort(s.arrivalDate)} at ${s.arrivalTime} with Ski Fit at ${s.skiFitTime}. Pre-sort room keys & boot sheets.`,
            date: s.arrivalDate,
            bookingRef: s.bookingRef,
            targetTab: 'ski_shop',
            targetSubTab: 'fits_returns',
            actionLabel: 'Open Ski Shop',
          });
        }
      }
    }
  }

  // 2. Meal vs. Activity Clash
  for (const act of state.activities) {
    if (selectedDate && act.date !== selectedDate && !act.isExternalDinner) continue;
    const school = schoolMap.get(act.bookingRef);
    if (!school) continue;
    const dinnerCell = state.meals[act.bookingRef]?.[act.date]?.dinner;
    if (!dinnerCell) continue;

    if (act.isExternalDinner && (dinnerCell.state === 'standard' || dinnerCell.state === 'late_buffet')) {
      alerts.push({
        id: `clash-meal-act-${act.id}`,
        type: 'meal_activity_clash',
        severity: 'urgent',
        title: `Meal vs. Activity Clash — ${school.shortName} (${formatDateShort(act.date)})`,
        detail: `${act.bookingRef} has On-Site Hotel Dinner (${dinnerCell.time || 'Standard'}) while "${act.title}" at ${act.venue} (${act.startTime}, ${act.status}) is scheduled the same evening. Switch Dinner to Eating Out to deduct ${school.pax.mealCount} covers.`,
        date: act.date,
        bookingRef: act.bookingRef,
        targetTab: 'accommodation',
        targetSubTab: 'meals',
        actionLabel: 'Fix in Meal Timings',
      });
    } else if (dinnerCell.state === 'standard' && dinnerCell.time && act.endTime) {
      const dinStart = parseTimeToMinutes(dinnerCell.time);
      const actStart = parseTimeToMinutes(act.startTime);
      const actEnd = parseTimeToMinutes(act.endTime);
      if (dinStart >= 0 && actStart >= 0 && actEnd >= 0 && actStart < dinStart + 45 && actEnd > dinStart + 15) {
        alerts.push({
          id: `clash-overlap-${act.id}`,
          type: 'meal_activity_clash',
          severity: 'warning',
          title: `Dinner / Activity Overlap — ${school.shortName}`,
          detail: `${act.title} (${act.startTime}–${act.endTime}) overlaps ${dinnerCell.time} Dinner on ${formatDateShort(act.date)}.`,
          date: act.date,
          bookingRef: act.bookingRef,
          targetTab: 'accommodation',
          targetSubTab: 'meals',
          actionLabel: 'Adjust Dinner',
        });
      }
    }
  }

  // 3. Dining Congestion Alert (> 150 pax in any single meal time slot)
  const { rows } = computeMealLoadMatrix(state);
  for (const row of rows) {
    if (row.mealGroup !== 'breakfast' && row.mealGroup !== 'lunch' && row.mealGroup !== 'dinner') {
      continue;
    }
    const datesToCheck = selectedDate ? [selectedDate] : RESORT_DATES;
    for (const d of datesToCheck) {
      const slot = row.byDate[d];
      if (slot && slot.pax > 150) {
        const names = slot.schools.map((x) => `${x.shortName} (${x.pax})`).join(', ');
        alerts.push({
          id: `clash-congestion-${row.slotKey}-${d}`,
          type: 'dining_congestion',
          severity: 'warning',
          title: `Dining Congestion (${slot.pax} pax > 150) — ${row.label} on ${formatDateShort(d)}`,
          detail: `Schools in slot: ${names}. Stagger one school by 15 mins to relieve kitchen pass.`,
          date: d,
          targetTab: 'accommodation',
          targetSubTab: 'meals',
          actionLabel: 'Open Meal Timings',
        });
      }
    }
  }

  // 4. Ski Shop Congestion Alert (> 150 pax in any Fit or Return slot on the same day/time)
  const shopSlots = new Map<string, { kind: 'Ski Fit' | 'Ski Return'; date: string; time: string; pax: number; schools: string[] }>();
  for (const s of state.schools) {
    if (s.isNonSchoolGroup || s.pax.skiHire <= 0) continue;
    if (s.skiFitDate && s.skiFitTime) {
      const key = `fit_${s.skiFitDate}_${s.skiFitTime}`;
      const cur = shopSlots.get(key) || { kind: 'Ski Fit', date: s.skiFitDate, time: s.skiFitTime, pax: 0, schools: [] };
      cur.pax += s.pax.skiHire;
      cur.schools.push(`${s.shortName} (${s.pax.skiHire})`);
      shopSlots.set(key, cur);
    }
    if (s.skiReturnDate && s.skiReturnTime) {
      const key = `ret_${s.skiReturnDate}_${s.skiReturnTime}`;
      const cur = shopSlots.get(key) || { kind: 'Ski Return', date: s.skiReturnDate, time: s.skiReturnTime, pax: 0, schools: [] };
      cur.pax += s.pax.skiHire;
      cur.schools.push(`${s.shortName} (${s.pax.skiHire})`);
      shopSlots.set(key, cur);
    }
  }
  for (const [key, slot] of shopSlots.entries()) {
    if (slot.pax > 150) {
      alerts.push({
        id: `clash-shop-${key}`,
        type: 'shop_congestion',
        severity: 'warning',
        title: `Ski Shop Congestion (${slot.pax} pax > 150) — ${slot.kind} ${formatDateShort(slot.date)} ${slot.time}`,
        detail: `Multi-school ${slot.kind.toLowerCase()} slot: ${slot.schools.join(', ')}. Stagger rack drop-offs by 15 mins.`,
        date: slot.date,
        targetTab: 'ski_shop',
        targetSubTab: 'fits_returns',
        actionLabel: 'Open Ski Shop',
      });
    }
  }

  // 5. Pax Mismatch Alert (Master vs. Ski Hire vs. Meal Count)
  for (const s of state.schools) {
    if (s.isNonSchoolGroup) continue;
    if (s.pax.skiHire !== s.pax.master || s.pax.mealCount !== s.pax.master) {
      alerts.push({
        id: `clash-pax-${s.bookingRef}`,
        type: 'pax_mismatch',
        severity: 'urgent',
        title: `Pax Mismatch — ${s.shortName} (${s.bookingRef})`,
        detail: `Master Accommodation: ${s.pax.master} pax · Ski Hire: ${s.pax.skiHire} pax · Meals: ${s.pax.mealCount} pax. Reconcile to prevent rooming/catering discrepancies.`,
        bookingRef: s.bookingRef,
        targetTab: 'home',
        actionLabel: 'Reconcile to Master Pax',
        reconcileRef: s.bookingRef,
      });
    }
  }

  // 6. Rep Coverage Gaps (Any school group with Unassigned rep)
  for (const s of state.schools) {
    if (s.isNonSchoolGroup) continue;
    if (!s.assignedRep || s.assignedRep.trim().toLowerCase() === 'unassigned') {
      alerts.push({
        id: `clash-rep-gap-${s.bookingRef}`,
        type: 'rep_coverage_gap',
        severity: 'urgent',
        title: `Rep Coverage Gap — ${s.shortName} (${s.bookingRef})`,
        detail: `${s.bookingRef} (${s.pax.master} pax, ${formatDateShort(s.arrivalDate)}–${formatDateShort(s.departureDate)}) currently has no allocated Select Ski Rep.`,
        bookingRef: s.bookingRef,
        targetTab: 'rep_management',
        targetSubTab: 'roster',
        actionLabel: 'Allocate Rep',
      });
    }
  }

  // 7. Packed Lunch & Early Packed Breakfast Reminders
  if (selectedDate) {
    const packedToday: string[] = [];
    const earlyTomorrow: string[] = [];
    const tomorrow = getNextDate(selectedDate);

    for (const s of state.schools) {
      const dayMeals = state.meals[s.bookingRef]?.[selectedDate];
      if (dayMeals) {
        (['breakfast', 'lunch', 'dinner'] as MealType[]).forEach((mt) => {
          const cell = dayMeals[mt];
          if (cell?.state === 'packed') {
            packedToday.push(
              `${s.shortName} (${s.pax.mealCount} pax · ${cell.label || `Packed ${mt} ${cell.time || ''}`})`
            );
          }
        });
      }
      if (tomorrow) {
        const nextB = state.meals[s.bookingRef]?.[tomorrow]?.breakfast;
        if (nextB?.state === 'packed') {
          earlyTomorrow.push(
            `${s.shortName} (${s.pax.mealCount} pax · ${formatDateShort(tomorrow)} ${nextB.time || 'Early'})`
          );
        }
      }
    }

    if (packedToday.length > 0) {
      alerts.push({
        id: `clash-packed-today-${selectedDate}`,
        type: 'packed_meal_reminder',
        severity: 'info',
        title: `Packed Meals Today (${packedToday.length} group${packedToday.length > 1 ? 's' : ''})`,
        detail: packedToday.join(' · '),
        date: selectedDate,
        targetTab: 'accommodation',
        targetSubTab: 'meals',
        actionLabel: 'Open Meal Timings',
      });
    }

    if (earlyTomorrow.length > 0) {
      alerts.push({
        id: `clash-packed-next-${selectedDate}`,
        type: 'packed_meal_reminder',
        severity: 'info',
        title: `Next-Morning Early Packed Breakfast (${earlyTomorrow.length} group${earlyTomorrow.length > 1 ? 's' : ''})`,
        detail: `Overnight prep for tomorrow morning: ${earlyTomorrow.join(' · ')}`,
        date: tomorrow || selectedDate,
        targetTab: 'accommodation',
        targetSubTab: 'meals',
        actionLabel: 'Check Meal Timings',
      });
    }
  }

  // 8. Shared Space Clashes
  const spaceClashes = detectSpaceClashes(state.spaceBookings, state.schools);
  const seenSpaceReasons = new Set<string>();
  for (const sc of spaceClashes) {
    if (seenSpaceReasons.has(sc.reason)) continue;
    seenSpaceReasons.add(sc.reason);
    alerts.push({
      id: `clash-space-${sc.bookingId}`,
      type: 'space_conflict',
      severity: 'urgent',
      title: 'Shared Space Conflict Detected',
      detail: sc.reason,
      targetTab: 'evening_entertainment',
      targetSubTab: 'spaces',
      actionLabel: 'Open Shared Spaces',
    });
  }

  const sevRank: Record<ClashAlert['severity'], number> = { urgent: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);
}

export interface ResortKpis {
  totalGroups: number;
  activeGroupsOnDate: number;
  totalGuestsInResort: number;
  peakDailyCovers: number;
  peakDailyDate: string;
  breakfastOnSite: number;
  lunchOnSite: number;
  dinnerOnSite: number;
  totalOnSiteCovers: number;
  packedAndOffSite: number;
  openClashAlerts: number;
}

export function computeDailyKpis(state: OpsState, date: string): ResortKpis {
  const activeSchools = state.schools.filter((s) => isSchoolActiveOnDate(s, date));
  const totalGuestsInResort = activeSchools.reduce((sum, s) => sum + s.pax.master, 0);
  const { dailyTotals, peakDailyCovers, peakDailyDate } = computeMealLoadMatrix(state);
  const totals = dailyTotals[date] || {
    breakfastOnSite: 0,
    lunchOnSite: 0,
    dinnerOnSite: 0,
    totalOnSiteCovers: 0,
    packedAndOffSite: 0,
    eatingOutCovers: 0,
    packedCovers: 0,
  };
  const alerts = computeClashAlerts(state, date).filter((a) => a.severity !== 'info');

  return {
    totalGroups: state.schools.length,
    activeGroupsOnDate: activeSchools.length,
    totalGuestsInResort,
    peakDailyCovers,
    peakDailyDate,
    breakfastOnSite: totals.breakfastOnSite,
    lunchOnSite: totals.lunchOnSite,
    dinnerOnSite: totals.dinnerOnSite,
    totalOnSiteCovers: totals.totalOnSiteCovers,
    packedAndOffSite: totals.packedAndOffSite,
    openClashAlerts: alerts.length,
  };
}

export function reconcileSchoolPax(state: OpsState, bookingRef: string): OpsState {
  const schools = state.schools.map((s) => {
    if (s.bookingRef !== bookingRef) return s;
    return {
      ...s,
      pax: {
        ...s.pax,
        skiHire: s.pax.master,
        mealCount: s.pax.master,
      },
      specialFlags: s.specialFlags.filter((f) => !f.toLowerCase().includes('pax mismatch')),
    };
  });

  const targetSchool = schools.find((s) => s.bookingRef === bookingRef);
  const events = state.events.map((ev) => {
    if (ev.bookingRef === bookingRef && ev.id === `ev-fit-${bookingRef}` && targetSchool) {
      return {
        ...ev,
        title: `Ski & Boot Fit (${targetSchool.pax.master} pax)`,
      };
    }
    return ev;
  });

  return { ...state, schools, events };
}

export function updateMealCellInState(
  state: OpsState,
  bookingRef: string,
  date: string,
  mealType: MealType,
  cell: MealCell
): OpsState {
  const school = state.schools.find((s) => s.bookingRef === bookingRef);
  const nextMeals: OpsState['meals'] = {
    ...state.meals,
    [bookingRef]: {
      ...(state.meals[bookingRef] || {}),
      [date]: {
        ...(state.meals[bookingRef]?.[date] || {
          breakfast: { state: 'not_included' },
          lunch: { state: 'not_included' },
          dinner: { state: 'not_included' },
        }),
        [mealType]: cell,
      },
    },
  };

  const eventId = `ev-meal-${bookingRef}-${date}-${mealType}`;
  const filteredEvents = state.events.filter((e) => e.id !== eventId);

  if (cell.state !== 'not_included' && school) {
    const cap = mealType.charAt(0).toUpperCase() + mealType.slice(1);
    const title =
      cell.state === 'standard'
        ? cap
        : cell.label || `${cap} (${cell.state.replace('_', ' ')})`;
    filteredEvents.push({
      id: eventId,
      bookingRef,
      date,
      startTime:
        cell.time ||
        (mealType === 'breakfast' ? '07:45' : mealType === 'lunch' ? '12:30' : '19:00'),
      category: 'Meal',
      title,
      location: cell.state === 'eating_out' ? 'External Restaurant' : 'Hotel Uappala Restaurant',
      status: 'Confirmed',
      mealType,
    });
  }

  return {
    ...state,
    meals: nextMeals,
    events: filteredEvents,
  };
}

export function reassignSchoolRepInState(
  state: OpsState,
  bookingRef: string,
  repName: string,
  repPhone?: string
): OpsState {
  const matchedRep = state.reps.find((r) => r.name === repName);
  const phone = repPhone || matchedRep?.phone || '+44 7700 900100';

  return {
    ...state,
    schools: state.schools.map((s) =>
      s.bookingRef === bookingRef
        ? { ...s, assignedRep: repName, repPhone: phone }
        : s
    ),
  };
}

export function buildBilingualDriverWhatsApp(
  transfer: TransferRecord,
  school: SchoolGroup
): string {
  const dateLabel = formatDateShort(transfer.date);
  const dirIt =
    transfer.direction === 'Inbound'
      ? 'ARRIVO / TRASFERIMENTO IN'
      : transfer.direction === 'Outbound'
      ? 'PARTENZA / TRASFERIMENTO OUT'
      : 'ESCURSIONE GIORNALIERA';
  const dirEn =
    transfer.direction === 'Inbound'
      ? 'INBOUND ARRIVAL TRANSFER'
      : transfer.direction === 'Outbound'
      ? 'OUTBOUND DEPARTURE TRANSFER'
      : 'DAY EXCURSION SHUTTLE';

  const lines = [
    `[IT] Buongiorno ${transfer.driverName}, conferma operativa Select School Travel:`,
    `• Gruppo: ${school.bookingRef} (${school.shortName}) — ${dirIt}`,
    `• Data & Orario: ${dateLabel} · ${transfer.pickupTime}`,
    `• Tratta: ${transfer.route}`,
    transfer.flightCode
      ? `• Volo: ${transfer.flightCode}${transfer.flightTime ? ` (${transfer.flightTime})` : ''}`
      : null,
    `• Passeggeri: ${school.pax.master} pax · Bagagli: ${transfer.bagsSummary}`,
    `• Contatto Rep: ${school.assignedRep} (${school.repPhone})`,
    '',
    `[EN] Hello ${transfer.driverName}, Select School Travel transfer confirmation:`,
    `• Group: ${school.bookingRef} (${school.shortName}) — ${dirEn}`,
    `• Date & Pickup: ${dateLabel} at ${transfer.pickupTime} (${transfer.vehicleSize})`,
    `• Route: ${transfer.route}`,
    `• Guests: ${school.pax.master} pax · Luggage: ${transfer.bagsSummary}`,
    `• On-site Rep Contact: ${school.assignedRep} (${school.repPhone})`,
  ].filter((x) => x !== null);

  return lines.join('\n');
}

export function buildPartyLeaderLocationMsg(
  transfer: TransferRecord,
  school: SchoolGroup
): string {
  const dateLabel = formatDateShort(transfer.date);
  return [
    `Hi ${school.partyLeaderName}, this is ${school.assignedRep} from Select School Travel at Hotel Uappala Sestriere.`,
    `Could you please share your WhatsApp Live Location once you clear baggage reclaim for ${school.bookingRef} (${school.shortName}) on ${dateLabel}?`,
    transfer.airportWalkInstructions
      ? `Coach meeting point: ${transfer.airportWalkInstructions}`
      : `Coach operator: ${transfer.operator} (${transfer.vehicleSize}), driver ${transfer.driverName}.`,
    `Direct Rep number: ${school.repPhone}. Safe travels!`,
  ].join('\n');
}

export function buildVenueT1WhatsApp(
  activity: EveningActivity,
  school: SchoolGroup
): string {
  const pax = activity.paxOverride || school.pax.master;
  const dietaryText =
    school.dietaryAlerts.length > 0
      ? school.dietaryAlerts
          .map((d) => `${d.count}x ${d.description}${d.separatePrep ? ' (SEPARATE PREP)' : ''}`)
          .join('; ')
      : 'None reported';

  return [
    `Hello ${activity.venue} team — T-1 Day Headcount & Dietary Notice from Select School Travel:`,
    `• Group: ${school.bookingRef} ${school.shortName} (${activity.cohort})`,
    `• Activity: ${activity.title}`,
    `• Date & Time: ${formatDateShort(activity.date)} at ${activity.startTime}`,
    `• Confirmed Headcount: ${pax} pax`,
    `• Dietary / Allergies: ${dietaryText}`,
    `• Select Rep Contact: ${school.assignedRep} (${school.repPhone})`,
  ].join('\n');
}

export function buildVenueT0WhatsApp(
  activity: EveningActivity,
  school: SchoolGroup
): string {
  const pax = activity.paxOverride || school.pax.master;
  return [
    `Hi ${activity.venue} — Select School Travel (${school.bookingRef} ${school.shortName}, ${pax} pax) are leaving Hotel Uappala now for our ${activity.startTime} ${activity.title}.`,
    `ETA ~10 mins. Rep on route: ${school.assignedRep} (${school.repPhone}).`,
  ].join('\n');
}
