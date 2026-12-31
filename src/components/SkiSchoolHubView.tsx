import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Edit3,
  MountainSnow,
  Users,
} from 'lucide-react';
import {
  OpsState,
  RESORT_DATES,
  SkiGroupCard,
  SkiSchoolSubTab,
  UserRole,
} from '../types/ops';
import { formatDateShort } from '../utils/opsEngine';
import {
  buildTripLessonRows,
  LESSON_ABILITY_OPTIONS,
  MAX_RECOMMENDED_GROUP_SIZE,
  normalizeAbilityLevel,
  sortSkiGroupsByAbility,
} from '../utils/skiSchool';
import { SkiGroupDetailPage } from './SkiGroupDetailPage';

interface SkiSchoolHubViewProps {
  state: OpsState;
  role: UserRole;
  initialSubTab?: SkiSchoolSubTab;
  scopedSchoolRef?: string;
  onUpdateSkiGroup: (
    groupId: string,
    patch: Partial<
      Pick<SkiGroupCard, 'instructorName' | 'instructorPhone' | 'lollipopNumber' | 'abilityLevel'>
    >
  ) => void;
  onReallocateSkiStudent: (studentId: string, targetGroupId: string) => void;
  onReallocateSkiStudents: (studentIds: string[], targetGroupId: string) => void;
}

export const SkiSchoolHubView: React.FC<SkiSchoolHubViewProps> = ({
  state,
  role,
  initialSubTab = 'lessons',
  scopedSchoolRef,
  onUpdateSkiGroup,
  onReallocateSkiStudent,
  onReallocateSkiStudents,
}) => {
  const [subTab, setSubTab] = useState<SkiSchoolSubTab>(initialSubTab);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupDraft, setGroupDraft] = useState<{
    instructorName: string;
    instructorPhone: string;
    lollipopNumber: string;
    abilityLevel: string;
  } | null>(null);

  const isSkiRep = role === 'ski_rep';
  const isPartyLeader = role === 'party_leader';
  const canSwitchSchool = !isSkiRep && !isPartyLeader;
  const canEditRoster = role === 'resort_manager' || role === 'ski_school' || role === 'ski_rep';

  const skiSchools = useMemo(
    () => state.schools.filter((s) => !s.isNonSchoolGroup),
    [state.schools]
  );

  const [managerSchoolRef, setManagerSchoolRef] = useState<string>(
    scopedSchoolRef || skiSchools[0]?.bookingRef || 'S09514'
  );

  const activeSchoolRef = canSwitchSchool
    ? managerSchoolRef
    : scopedSchoolRef || skiSchools[0]?.bookingRef || 'S09514';

  const activeSchool = useMemo(
    () => skiSchools.find((s) => s.bookingRef === activeSchoolRef) || skiSchools[0],
    [skiSchools, activeSchoolRef]
  );

  // Reset open group detail / inline editor if school changes or tab changes away from roster
  useEffect(() => {
    setSelectedGroupId(null);
    setEditingGroupId(null);
    setGroupDraft(null);
  }, [activeSchoolRef]);

  const tripLessonRows = useMemo(() => {
    if (!activeSchool) return [];
    return buildTripLessonRows(activeSchool, state.skiSessions, RESORT_DATES);
  }, [activeSchool, state.skiSessions]);

  const schoolGroups = useMemo(() => {
    if (!activeSchool) return [];
    return sortSkiGroupsByAbility(
      state.skiGroups.filter((g) => g.bookingRef === activeSchool.bookingRef)
    );
  }, [state.skiGroups, activeSchool]);

  const selectedGroup = useMemo(
    () => (selectedGroupId ? schoolGroups.find((g) => g.id === selectedGroupId) : undefined),
    [schoolGroups, selectedGroupId]
  );

  const selectedGroupStudents = useMemo(() => {
    if (!selectedGroup) return [];
    return state.skiGroupStudents.filter((st) => st.groupId === selectedGroup.id);
  }, [state.skiGroupStudents, selectedGroup]);

  const startEditGroup = (g: SkiGroupCard) => {
    setEditingGroupId(g.id);
    setGroupDraft({
      instructorName: g.instructorName,
      instructorPhone: g.instructorPhone,
      lollipopNumber: g.lollipopNumber,
      abilityLevel: normalizeAbilityLevel(g.abilityLevel),
    });
  };

  const saveGroup = () => {
    if (!editingGroupId || !groupDraft) return;
    onUpdateSkiGroup(editingGroupId, groupDraft);
    setEditingGroupId(null);
    setGroupDraft(null);
  };

  const handleSelectTab = (nextTab: SkiSchoolSubTab) => {
    setSubTab(nextTab);
    setSelectedGroupId(null);
    setEditingGroupId(null);
    setGroupDraft(null);
  };

  const subTabs: {
    id: SkiSchoolSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'lessons', label: 'Lesson Timetables', icon: CalendarDays },
    { id: 'roster', label: 'Ski Group Allocation', icon: Users },
    { id: 'lift_passes', label: 'Lift Passes', icon: CreditCard },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HUB 2 · SCUOLA SCI VIA LATTEA &amp; SESTRIERES SPA
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            Ski School
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Ski School hub sections"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto"
        >
          {subTabs.map((t, idx) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTab(t.id)}
                className={`${idx === 2 ? 'col-span-2 sm:col-span-1' : ''} min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] border font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1F3C47] text-white border-[#1F3C47]'
                    : 'bg-white text-[#343739] border-[#CFE0E5] hover:bg-[#E9FFFF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Resort Manager / Ski School Coordinator School Selector (Hidden for Ski Rep & Party Leader) */}
      {canSwitchSchool && activeSchool && (
        <div
          data-testid="manager-school-selector-bar"
          className="bg-white border border-[#DCE6E9] rounded-[6px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
        >
          <div className="flex items-center gap-2">
            <label
              htmlFor="ski-school-manager-select"
              className="font-ui text-[11px] font-bold uppercase tracking-[0.5px] text-[#54595F]"
            >
              School
            </label>
            <select
              id="ski-school-manager-select"
              data-testid="manager-school-select"
              value={activeSchool.bookingRef}
              onChange={(e) => setManagerSchoolRef(e.target.value)}
              className="min-h-[40px] px-3 rounded-[4px] border border-[#CFE0E5] bg-white text-xs font-semibold text-[#111B19]"
            >
              {skiSchools.map((s) => (
                <option key={s.bookingRef} value={s.bookingRef}>
                  {s.bookingRef} — {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="text-[11px] text-[#54595F] font-ui tabular-nums">
            {formatDateShort(activeSchool.arrivalDate)} – {formatDateShort(activeSchool.departureDate)} ·{' '}
            {activeSchool.pax.pupils} pupils
          </div>
        </div>
      )}

      {/* SUB-TAB 1: COMPACT TRIP DAYS x AM / PM LESSON TIMETABLE */}
      {subTab === 'lessons' && activeSchool && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0] flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[20px] text-[#111B19]">
              Lesson Timetables
            </h2>
            <span className="font-ui text-xs font-semibold text-[#1F3C47] tabular-nums">
              {activeSchool.shortName} · {formatDateShort(activeSchool.arrivalDate)} –{' '}
              {formatDateShort(activeSchool.departureDate)}
            </span>
          </div>

          <table
            data-testid="ski-lessons-table"
            className="w-full text-left border-collapse text-xs table-fixed"
          >
            <thead>
              <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                <th className="py-2.5 px-3 w-[38%] sm:w-[34%]">Day</th>
                <th className="py-2.5 px-2.5 sm:px-3 w-[31%] sm:w-[33%]">AM</th>
                <th className="py-2.5 px-2.5 sm:px-3 w-[31%] sm:w-[33%]">PM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E6]">
              {tripLessonRows.map((row) => (
                <tr
                  key={row.date}
                  data-testid="ski-lesson-day-row"
                  data-mode={row.mode}
                  className="even:bg-[#F2FBFA]/50"
                >
                  <td className="py-3 px-3 align-middle">
                    <div className="font-ui font-bold text-[#1F3C47] text-[12px] sm:text-[13px] leading-snug">
                      {formatDateShort(row.date)}
                    </div>
                    {row.dayTag && (
                      <div className="text-[10px] sm:text-[11px] text-[#54595F] leading-snug mt-0.5">
                        {row.dayTag}
                      </div>
                    )}
                  </td>

                  {row.mode === 'straight_through' ? (
                    <td
                      colSpan={2}
                      data-testid="straight-through-cell"
                      className="py-2 px-2 sm:px-3 align-middle border-l border-[#E6E6E6]"
                    >
                      <div
                        data-testid="all-day-lesson-tile"
                        className="w-full rounded-[5px] bg-[#E9FFFF] border border-[#5AC5F1]/65 px-2.5 sm:px-3 py-2 flex flex-wrap items-center justify-between gap-1.5"
                      >
                        <span className="font-ui font-bold text-[13px] sm:text-[14px] text-[#111B19] tabular-nums">
                          {row.continuousTime}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[9px] font-bold uppercase tracking-[0.4px]">
                          All Day · Straight through
                        </span>
                      </div>
                    </td>
                  ) : row.mode === 'split' ? (
                    <>
                      <td className="py-3 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] font-ui font-bold text-[12px] sm:text-[13px] text-[#111B19] tabular-nums">
                        {row.amTime}
                      </td>
                      <td className="py-3 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] font-ui font-bold text-[12px] sm:text-[13px] text-[#111B19] tabular-nums">
                        {row.pmTime}
                      </td>
                    </>
                  ) : row.mode === 'pm_only' ? (
                    <>
                      <td className="py-3 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] text-[#9AA4A8]">
                        —
                      </td>
                      <td className="py-3 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] font-ui font-bold text-[12px] sm:text-[13px] text-[#111B19] tabular-nums">
                        {row.pmTime}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-3 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] text-[#9AA4A8]">
                        —
                      </td>
                      <td className="py-3 px-2.5 sm:px-3 align-middle border-l border-[#E6E6E6] text-[#9AA4A8]">
                        —
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SUB-TAB 2: SKI GROUP ALLOCATION & DEDICATED GROUP DETAIL PAGE */}
      {subTab === 'roster' && activeSchool && (
        selectedGroup ? (
          <SkiGroupDetailPage
            schoolName={activeSchool.name}
            group={selectedGroup}
            allSchoolGroups={schoolGroups}
            students={selectedGroupStudents}
            canReallocate={canEditRoster}
            onBack={() => setSelectedGroupId(null)}
            onReallocateStudent={onReallocateSkiStudent}
            onReallocateStudents={onReallocateSkiStudents}
          />
        ) : (
          <div className="space-y-4">
            {/* Supplier & Ratio Summary Bar */}
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <MountainSnow className="w-5 h-5 text-[#5AC5F1] shrink-0" />
                <div>
                  <div className="font-semibold text-sm text-[#111B19]">
                    Scuola Sci Via Lattea (Sestriere)
                  </div>
                  <div className="text-[#54595F]">
                    Target ratios: <strong>1:12 Ski</strong> · <strong>1:8 Snowboard</strong>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-ui text-xs font-bold text-[#1F3C47] tabular-nums">
                <span>{activeSchool.skiInstructorCount} Ski instr.</span>
                {activeSchool.snowboardInstructorCount > 0 && (
                  <>
                    <span className="text-[#CFE0E5]">·</span>
                    <span>{activeSchool.snowboardInstructorCount} Snowboard instr.</span>
                  </>
                )}
              </div>
            </div>

            {/* Ski Group Allocation List */}
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0] flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[20px] text-[#111B19]">
                  Ski Group Allocation
                </h2>
                <span className="text-[11px] text-[#1F3C47] font-medium">
                  Tap a group to view &amp; re-allocate students
                </span>
              </div>

              {/* Canonical PDF Ability Ranking Key */}
              <div className="px-4 py-2 bg-[#F2FBFA] border-b border-[#E6E6E6] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#54595F]">
                <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                  Ability Key:
                </span>
                {LESSON_ABILITY_OPTIONS.map((opt, idx) => (
                  <span key={opt.code}>
                    <strong className="text-[#111B19]">{opt.code}</strong> {opt.name}
                    {idx < LESSON_ABILITY_OPTIONS.length - 1 ? ' ·' : ''}
                  </span>
                ))}
              </div>

              {schoolGroups.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#54595F]">
                  No ski groups configured for {activeSchool.shortName}.
                </div>
              ) : (
                <div className="divide-y divide-[#E6E6E6]">
                  {schoolGroups.map((g) => {
                    const isEditing = editingGroupId === g.id && groupDraft;
                    const isOver12 = g.studentCount > MAX_RECOMMENDED_GROUP_SIZE;

                    return (
                      <div
                        key={g.id}
                        data-testid="ski-group-item"
                        className="bg-white even:bg-[#F2FBFA]/45"
                      >
                        {isEditing ? (
                          <div className="p-4 space-y-3 bg-[#F2FBFA]/70">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-ui text-sm font-bold text-[#1F3C47]">
                                Edit {g.groupLabel} ({g.discipline})
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                              <div>
                                <label
                                  htmlFor={`ability-${g.id}`}
                                  className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1"
                                >
                                  Ability Rank
                                </label>
                                <select
                                  id={`ability-${g.id}`}
                                  value={groupDraft.abilityLevel}
                                  onChange={(e) =>
                                    setGroupDraft({ ...groupDraft, abilityLevel: e.target.value })
                                  }
                                  className="w-full min-h-[40px] px-2.5 border border-[#CFE0E5] rounded-[4px] bg-white text-xs text-[#111B19]"
                                >
                                  {LESSON_ABILITY_OPTIONS.map((opt) => (
                                    <option key={opt.code} value={opt.label}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor={`instr-${g.id}`}
                                  className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1"
                                >
                                  Instructor Name
                                </label>
                                <input
                                  id={`instr-${g.id}`}
                                  type="text"
                                  value={groupDraft.instructorName}
                                  onChange={(e) =>
                                    setGroupDraft({ ...groupDraft, instructorName: e.target.value })
                                  }
                                  className="w-full min-h-[40px] px-2.5 border border-[#CFE0E5] rounded-[4px] bg-white text-xs text-[#111B19]"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`phone-${g.id}`}
                                  className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1"
                                >
                                  Contact Phone
                                </label>
                                <input
                                  id={`phone-${g.id}`}
                                  type="text"
                                  value={groupDraft.instructorPhone}
                                  onChange={(e) =>
                                    setGroupDraft({
                                      ...groupDraft,
                                      instructorPhone: e.target.value,
                                    })
                                  }
                                  className="w-full min-h-[40px] px-2.5 border border-[#CFE0E5] rounded-[4px] bg-white text-xs text-[#111B19]"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`lollipop-${g.id}`}
                                  className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1"
                                >
                                  Meeting Lollipop
                                </label>
                                <input
                                  id={`lollipop-${g.id}`}
                                  type="text"
                                  value={groupDraft.lollipopNumber}
                                  onChange={(e) =>
                                    setGroupDraft({ ...groupDraft, lollipopNumber: e.target.value })
                                  }
                                  className="w-full min-h-[40px] px-2.5 border border-[#CFE0E5] rounded-[4px] bg-white text-xs text-[#111B19]"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={saveGroup}
                                className="min-h-[40px] px-4 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[11px] font-bold uppercase cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingGroupId(null);
                                  setGroupDraft(null);
                                }}
                                className="min-h-[40px] px-4 rounded-[4px] border border-[#CFE0E5] bg-white text-[#343739] font-ui text-[11px] font-bold uppercase cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-stretch justify-between gap-2 hover:bg-[#E9FFFF]/40 transition-colors">
                            <button
                              type="button"
                              onClick={() => setSelectedGroupId(g.id)}
                              data-testid={`open-group-${g.id}`}
                              aria-label={`Open ${g.groupLabel} ${g.abilityLevel} (${g.studentCount} pupils)`}
                              className="flex-1 min-w-0 text-left px-4 py-3.5 cursor-pointer flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="font-ui text-sm font-bold text-[#1F3C47]">
                                    {g.groupLabel}
                                  </span>
                                  <span className="text-sm font-semibold text-[#111B19]">
                                    {g.abilityLevel}
                                  </span>
                                  {g.discipline === 'Snowboard' && (
                                    <span className="font-ui text-[10px] font-bold uppercase text-[#1F3C47]">
                                      · Snowboard
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#54595F]">
                                  <span>{g.instructorName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-ui tabular-nums">{g.instructorPhone}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-ui font-semibold text-[#1F3C47]">
                                    {g.lollipopNumber}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5 shrink-0">
                                <div className="text-right">
                                  <div
                                    className={`font-ui text-sm font-bold tabular-nums ${
                                      isOver12 ? 'text-[#B45309]' : 'text-[#111B19]'
                                    }`}
                                  >
                                    {g.studentCount}{' '}
                                    <span className="text-[11px] font-normal text-[#54595F]">
                                      pupils
                                    </span>
                                  </div>
                                  {isOver12 && (
                                    <div
                                      data-testid={`over-12-badge-${g.id}`}
                                      className="inline-flex items-center gap-1 text-[10px] font-ui font-bold uppercase text-[#B45309]"
                                    >
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                      Over 12
                                    </div>
                                  )}
                                </div>
                                <ChevronRight className="w-4 h-4 text-[#54595F] shrink-0" />
                              </div>
                            </button>

                            {canEditRoster && (
                              <div className="pr-3 py-3 flex items-center shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditGroup(g)}
                                  aria-label={`Edit instructor for ${g.groupLabel}`}
                                  className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1 rounded-[4px] bg-white border border-[#CFE0E5] hover:border-[#1F3C47] text-[#343739] font-ui text-[10px] font-bold uppercase cursor-pointer transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Edit</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* SUB-TAB 3: LIFT PASSES (SCOPED TO ACTIVE SCHOOL, ZERO CHECK BUTTONS) */}
      {subTab === 'lift_passes' && activeSchool && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0] flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[20px] text-[#111B19]">
              Lift Passes — {activeSchool.liftPass.supplier}
            </h2>
            <span className="font-ui text-xs font-bold text-[#1F3C47] tabular-nums">
              {activeSchool.pax.master} passes
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-[5px] bg-[#F2FBFA] border border-[#DCE6E9]">
                <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                  Pass Type
                </div>
                <div className="font-semibold text-sm text-[#111B19] mt-0.5">
                  {activeSchool.liftPass.passType}
                </div>
              </div>
              <div className="p-3 rounded-[5px] bg-[#F2FBFA] border border-[#DCE6E9]">
                <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                  Validity Dates
                </div>
                <div className="font-ui font-bold text-sm text-[#1F3C47] tabular-nums mt-0.5">
                  {activeSchool.liftPass.validFrom
                    ? `${formatDateShort(activeSchool.liftPass.validFrom)} – ${formatDateShort(
                        activeSchool.liftPass.validTo
                      )}`
                    : '—'}
                </div>
              </div>
              <div className="p-3 rounded-[5px] bg-[#F2FBFA] border border-[#DCE6E9]">
                <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                  Total Passes
                </div>
                <div className="font-ui font-bold text-sm text-[#111B19] tabular-nums mt-0.5">
                  {activeSchool.pax.master} ({activeSchool.pax.pupils} pupils ·{' '}
                  {activeSchool.pax.adults} staff)
                </div>
              </div>
            </div>

            <div className="text-xs text-[#54595F] pt-1">
              <strong className="text-[#343739]">Lost-pass policy:</strong>{' '}
              {activeSchool.liftPass.lostPassNote}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
