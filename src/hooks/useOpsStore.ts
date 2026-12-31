import { useCallback, useEffect, useState } from 'react';
import { createSeedOpsState, MOCK_TRAVIS_DIFFS } from '../data/seedData';
import {
  ConfirmationStatus,
  DamageLogEntry,
  DamagePhoto,
  EveningActivity,
  FlaggedClashRequest,
  ItineraryEvent,
  MealCell,
  MealType,
  OpsState,
  RepDutySlot,
  SchoolGroup,
  SkiGroupCard,
  SpaceBooking,
} from '../types/ops';
import {
  reassignSchoolRepInState,
  reconcileSchoolPax,
  updateMealCellInState,
} from '../utils/opsEngine';
import {
  appendPhotosToDamageLog,
  removePhotoFromDamageLog,
  upsertDamageLogEntry,
} from '../utils/skiShop';
import {
  normalizeAbilityLevel,
  reallocateSkiStudentInCollections,
  reallocateSkiStudentsInCollections,
} from '../utils/skiSchool';

const STORAGE_KEY = 'select_resort_ops_sestriere_2026_v2';

function migrateSplitSkiLessonEvents(state: OpsState): OpsState {
  if (!Array.isArray(state.events) || !Array.isArray(state.skiSessions)) {
    return state;
  }
  const sessionByLegacyEventId = new Map(
    state.skiSessions
      .filter((sk) => !sk.isAwayDay && sk.afternoonStart && sk.afternoonEnd)
      .map((sk) => [`ev-ski-${sk.id}`, sk])
  );
  let migrated = false;
  const nextEvents: ItineraryEvent[] = [];
  for (const ev of state.events) {
    const sk = sessionByLegacyEventId.get(ev.id);
    if (sk && sk.afternoonStart && sk.afternoonEnd) {
      migrated = true;
      nextEvents.push(
        {
          ...ev,
          id: `ev-ski-${sk.id}-am`,
          startTime: sk.morningStart,
          endTime: sk.morningEnd,
          title: `Morning Ski Lessons (${sk.instructors} instr.)`,
        },
        {
          ...ev,
          id: `ev-ski-${sk.id}-pm`,
          startTime: sk.afternoonStart,
          endTime: sk.afternoonEnd,
          title: `Afternoon Ski Lessons (${sk.instructors} instr.)`,
        }
      );
    } else {
      nextEvents.push(ev);
    }
  }
  return migrated ? { ...state, events: nextEvents } : state;
}

function migrateSkiShopRecords(state: OpsState): OpsState {
  const needsAssignments =
    !Array.isArray(state.skiNumberAssignments) || state.skiNumberAssignments.length === 0;
  const needsDamageLogs =
    !Array.isArray(state.damageLogs) ||
    state.damageLogs.some((d) => !Array.isArray(d.photos) || typeof d.skiNumber !== 'string');

  if (!needsAssignments && !needsDamageLogs) {
    return state;
  }

  const fresh = createSeedOpsState();
  return {
    ...state,
    skiNumberAssignments: needsAssignments ? fresh.skiNumberAssignments : state.skiNumberAssignments,
    damageLogs: needsDamageLogs ? fresh.damageLogs : state.damageLogs,
  };
}

function migrateSkiSchoolAllocations(state: OpsState): OpsState {
  const hasLegacyAbility = state.skiGroups.some(
    (g) => normalizeAbilityLevel(g.abilityLevel) !== g.abilityLevel
  );
  const needsStudents =
    !Array.isArray(state.skiGroupStudents) || state.skiGroupStudents.length === 0;

  if (!hasLegacyAbility && !needsStudents) {
    return state;
  }

  const fresh = createSeedOpsState();
  if (needsStudents) {
    return {
      ...state,
      skiGroups: fresh.skiGroups,
      skiGroupStudents: fresh.skiGroupStudents,
    };
  }

  return {
    ...state,
    skiGroups: state.skiGroups.map((g) => ({
      ...g,
      abilityLevel: normalizeAbilityLevel(g.abilityLevel),
    })),
  };
}

function migrateSharedSpaceLabels(state: OpsState): OpsState {
  const spaceTitleReplacements: Record<string, string> = {
    'Exclusive Safeguarding Base — Ysgol David Hughes': 'Group Lounge Session — Ysgol David Hughes',
    'In-House Quiz (Exclusive Access)': 'In-House Quiz',
  };
  const needsSpaceCleanup = state.spaceBookings.some((b) => b.title in spaceTitleReplacements);
  const needsActivityCleanup = state.activities.some(
    (a) => a.title === 'In-House Quiz (Exclusive Kids Club Room)'
  );
  if (!needsSpaceCleanup && !needsActivityCleanup) {
    return state;
  }
  return {
    ...state,
    spaceBookings: state.spaceBookings.map((b) =>
      b.title in spaceTitleReplacements
        ? {
            ...b,
            title:
              b.id === 'sp-7'
                ? 'Evening Social & Games — Ysgol David Hughes'
                : spaceTitleReplacements[b.title],
          }
        : b
    ),
    activities: state.activities.map((a) =>
      a.title === 'In-House Quiz (Exclusive Kids Club Room)'
        ? { ...a, title: 'In-House Quiz' }
        : a
    ),
  };
}

function loadInitialState(): OpsState {
  if (typeof window === 'undefined') {
    return createSeedOpsState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedOpsState();
    const parsed = JSON.parse(raw) as OpsState;
    if (
      !parsed ||
      !Array.isArray(parsed.schools) ||
      parsed.schools.length === 0 ||
      !Array.isArray(parsed.reps) ||
      !Array.isArray(parsed.skiGroups)
    ) {
      return createSeedOpsState();
    }
    return migrateSharedSpaceLabels(
      migrateSkiSchoolAllocations(
        migrateSkiShopRecords(migrateSplitSkiLessonEvents(parsed))
      )
    );
  } catch {
    return createSeedOpsState();
  }
}

export function useOpsStore() {
  const [state, setState] = useState<OpsState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in private browsing
    }
  }, [state]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedOpsState();
    setState(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const updateMealCell = useCallback(
    (bookingRef: string, date: string, mealType: MealType, cell: MealCell) => {
      setState((prev) => updateMealCellInState(prev, bookingRef, date, mealType, cell));
    },
    []
  );

  const reconcilePax = useCallback((bookingRef: string) => {
    setState((prev) => reconcileSchoolPax(prev, bookingRef));
  }, []);

  const updateSchoolArrivalDeparture = useCallback(
    (
      bookingRef: string,
      patch: Partial<
        Pick<
          SchoolGroup,
          | 'arrivalDate'
          | 'arrivalTime'
          | 'firstIncludedMeal'
          | 'departureDate'
          | 'departureTime'
          | 'lastIncludedMeal'
          | 'damageDepositPolicy'
          | 'touristTaxPolicy'
        >
      >
    ) => {
      setState((prev) => ({
        ...prev,
        schools: prev.schools.map((s) =>
          s.bookingRef === bookingRef ? { ...s, ...patch } : s
        ),
        events: prev.events.map((ev) => {
          if (ev.id === `ev-arr-${bookingRef}`) {
            return {
              ...ev,
              date: patch.arrivalDate ?? ev.date,
              startTime: patch.arrivalTime ?? ev.startTime,
            };
          }
          if (ev.id === `ev-dep-${bookingRef}`) {
            return {
              ...ev,
              date: patch.departureDate ?? ev.date,
              startTime: patch.departureTime ?? ev.startTime,
            };
          }
          return ev;
        }),
      }));
    },
    []
  );

  const toggleEventStatus = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === eventId
          ? { ...e, status: e.status === 'Confirmed' ? 'TBC' : 'Confirmed' }
          : e
      ),
    }));
  }, []);

  const updateEvent = useCallback((eventId: string, patch: Partial<ItineraryEvent>) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? { ...e, ...patch } : e)),
    }));
  }, []);

  const toggleActivityStatus = useCallback((activityId: string) => {
    setState((prev) => {
      const target = prev.activities.find((a) => a.id === activityId);
      if (!target) return prev;
      const nextStatus: ConfirmationStatus =
        target.status === 'Confirmed' ? 'TBC' : 'Confirmed';
      return {
        ...prev,
        activities: prev.activities.map((a) =>
          a.id === activityId ? { ...a, status: nextStatus } : a
        ),
        events: prev.events.map((e) =>
          e.id === `ev-act-${activityId}` ? { ...e, status: nextStatus } : e
        ),
      };
    });
  }, []);

  const addActivity = useCallback((activity: Omit<EveningActivity, 'id'>) => {
    const id = `act-custom-${Date.now()}`;
    const full: EveningActivity = { ...activity, id };
    setState((prev) => ({
      ...prev,
      activities: [...prev.activities, full],
      events: [
        ...prev.events,
        {
          id: `ev-act-${id}`,
          bookingRef: full.bookingRef,
          date: full.date,
          startTime: full.startTime,
          endTime: full.endTime,
          category: 'Activity',
          title: full.title,
          location: full.venue,
          status: full.status,
          cohort: full.cohort,
          notes: full.notes,
        },
      ],
    }));
  }, []);

  const addSpaceBooking = useCallback((booking: Omit<SpaceBooking, 'id'>) => {
    const id = `sp-custom-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      spaceBookings: [...prev.spaceBookings, { ...booking, id }],
    }));
  }, []);

  const updateSpaceBooking = useCallback(
    (bookingId: string, patch: Partial<Omit<SpaceBooking, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        spaceBookings: prev.spaceBookings.map((b) =>
          b.id === bookingId ? { ...b, ...patch } : b
        ),
      }));
    },
    []
  );

  const deleteSpaceBooking = useCallback((bookingId: string) => {
    setState((prev) => ({
      ...prev,
      spaceBookings: prev.spaceBookings.filter((b) => b.id !== bookingId),
    }));
  }, []);

  const updateSkiGroup = useCallback(
    (groupId: string, patch: Partial<Pick<SkiGroupCard, 'instructorName' | 'instructorPhone' | 'lollipopNumber' | 'abilityLevel'>>) => {
      setState((prev) => ({
        ...prev,
        skiGroups: prev.skiGroups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                ...patch,
                abilityLevel: patch.abilityLevel
                  ? normalizeAbilityLevel(patch.abilityLevel)
                  : g.abilityLevel,
              }
            : g
        ),
      }));
    },
    []
  );

  const reallocateSkiStudent = useCallback((studentId: string, targetGroupId: string) => {
    setState((prev) => {
      const next = reallocateSkiStudentInCollections(
        prev.skiGroups,
        prev.skiGroupStudents,
        studentId,
        targetGroupId
      );
      return {
        ...prev,
        skiGroups: next.skiGroups,
        skiGroupStudents: next.skiGroupStudents,
      };
    });
  }, []);

  const reallocateSkiStudents = useCallback((studentIds: string[], targetGroupId: string) => {
    setState((prev) => {
      const next = reallocateSkiStudentsInCollections(
        prev.skiGroups,
        prev.skiGroupStudents,
        studentIds,
        targetGroupId
      );
      return {
        ...prev,
        skiGroups: next.skiGroups,
        skiGroupStudents: next.skiGroupStudents,
      };
    });
  }, []);

  const formatNowStamp = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
  };

  const addDamageLogEntry = useCallback((entry: Omit<DamageLogEntry, 'id' | 'timestamp'>) => {
    const stamp = formatNowStamp();
    setState((prev) => ({
      ...prev,
      damageLogs: upsertDamageLogEntry(prev.damageLogs, {
        ...entry,
        timestamp: stamp,
      }),
    }));
  }, []);

  const addPhotosToDamageLog = useCallback((entryId: string, photos: DamagePhoto[]) => {
    const stamp = formatNowStamp();
    setState((prev) => ({
      ...prev,
      damageLogs: appendPhotosToDamageLog(prev.damageLogs, entryId, photos, stamp),
    }));
  }, []);

  const removeDamageLogPhoto = useCallback((entryId: string, photoId: string) => {
    setState((prev) => ({
      ...prev,
      damageLogs: removePhotoFromDamageLog(prev.damageLogs, entryId, photoId),
    }));
  }, []);

  const reassignSchoolRep = useCallback((bookingRef: string, repName: string, repPhone?: string) => {
    setState((prev) => reassignSchoolRepInState(prev, bookingRef, repName, repPhone));
  }, []);

  const updateRepDutyBlock = useCallback(
    (repId: string, date: string, slot: RepDutySlot, assignment: string) => {
      setState((prev) => {
        const exists = prev.repDutyBlocks.find(
          (b) => b.repId === repId && b.date === date && b.slot === slot
        );
        if (exists) {
          return {
            ...prev,
            repDutyBlocks: prev.repDutyBlocks.map((b) =>
              b.id === exists.id ? { ...b, assignment } : b
            ),
          };
        }
        return {
          ...prev,
          repDutyBlocks: [
            ...prev.repDutyBlocks,
            {
              id: `duty-${repId}-${date}-${slot}-${Date.now()}`,
              repId,
              date,
              slot,
              assignment,
            },
          ],
        };
      });
    },
    []
  );

  const submitMealClashFlag = useCallback(
    (req: Omit<FlaggedClashRequest, 'id' | 'submittedAt' | 'resolved'>) => {
      const entry: FlaggedClashRequest = {
        ...req,
        id: `flag-${Date.now()}`,
        submittedAt: new Date().toISOString().slice(11, 16),
        resolved: false,
      };
      setState((prev) => ({
        ...prev,
        flaggedClashes: [entry, ...prev.flaggedClashes],
      }));
    },
    []
  );

  const resolveFlaggedClash = useCallback((flagId: string) => {
    setState((prev) => ({
      ...prev,
      flaggedClashes: prev.flaggedClashes.map((f) =>
        f.id === flagId ? { ...f, resolved: true } : f
      ),
    }));
  }, []);

  const applyTravisDiffs = useCallback((selectedIds: string[]) => {
    setState((prev) => {
      let next = { ...prev };
      for (const id of selectedIds) {
        if (next.travisAppliedIds.includes(id)) continue;
        const diff = MOCK_TRAVIS_DIFFS.find((d) => d.id === id);
        if (!diff) continue;

        if (id === 'travis-1') {
          next = {
            ...next,
            schools: next.schools.map((s) =>
              s.bookingRef === 'S09514' ? { ...s, departureTime: '08:00' } : s
            ),
            transfers: next.transfers.map((t) =>
              t.id === 'tr-9514-out'
                ? { ...t, pickupTime: '08:00', travisOverrideNote: 'Reverted to TRAVIS 08:00' }
                : t
            ),
            events: next.events.map((e) =>
              e.id === 'ev-dep-S09514' ? { ...e, startTime: '08:00' } : e
            ),
          };
        } else if (id === 'travis-2') {
          next = reconcileSchoolPax(next, 'S09514');
        } else if (id === 'travis-3') {
          next = {
            ...next,
            schools: next.schools.map((s) =>
              s.bookingRef === 'S09574' ? { ...s, arrivalTime: '16:55' } : s
            ),
            transfers: next.transfers.map((t) =>
              t.id === 'tr-9574-in'
                ? {
                    ...t,
                    flightTime: '13:25',
                    route: 'Milan Linate (LIN) → Hotel Uappala Sestriere (ETA 16:55)',
                  }
                : t
            ),
            events: next.events.map((e) =>
              e.id === 'ev-arr-S09574' ? { ...e, startTime: '16:55' } : e
            ),
          };
        } else if (id === 'travis-4') {
          next = {
            ...next,
            transfers: next.transfers.map((t) =>
              t.id === 'tr-9461-exc' ? { ...t, status: 'Confirmed' } : t
            ),
            events: next.events.map((e) =>
              e.id === 'ev-tr-tr-9461-exc' ? { ...e, status: 'Confirmed' } : e
            ),
          };
        }
        next = {
          ...next,
          travisAppliedIds: [...next.travisAppliedIds, id],
        };
      }
      return next;
    });
  }, []);

  return {
    state,
    resetDemoData,
    updateMealCell,
    reconcilePax,
    updateSchoolArrivalDeparture,
    toggleEventStatus,
    updateEvent,
    toggleActivityStatus,
    addActivity,
    addSpaceBooking,
    updateSpaceBooking,
    deleteSpaceBooking,
    updateSkiGroup,
    reallocateSkiStudent,
    reallocateSkiStudents,
    addDamageLogEntry,
    addPhotosToDamageLog,
    removeDamageLogPhoto,
    reassignSchoolRep,
    updateRepDutyBlock,
    submitMealClashFlag,
    resolveFlaggedClash,
    applyTravisDiffs,
  };
}
