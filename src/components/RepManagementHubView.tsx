import React, { useMemo, useState } from 'react';
import {
  CalendarRange,
  Edit3,
  Phone,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  DEFAULT_SKI_REP_ID,
  OpsState,
  REP_DUTY_SLOTS,
  RESORT_DATES,
  RepDutySlot,
  RepSubTab,
  UserRole,
} from '../types/ops';
import { formatDateCompact, formatDateShort } from '../utils/opsEngine';
import { getDefaultDayForDates } from '../utils/mobileLayout';
import { useViewportMode } from '../hooks/useViewportMode';
import { MobileDaySwipeCarousel } from './MobileDaySwipeCarousel';

interface RepManagementHubViewProps {
  state: OpsState;
  role: UserRole;
  initialSubTab?: RepSubTab;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onReassignSchoolRep: (bookingRef: string, repName: string, repPhone?: string) => void;
  onUpdateRepDutyBlock: (repId: string, date: string, slot: RepDutySlot, assignment: string) => void;
  onJumpToSchool: (bookingRef: string) => void;
}

export const RepManagementHubView: React.FC<RepManagementHubViewProps> = ({
  state,
  role,
  initialSubTab = 'timetabling',
  selectedDate,
  onSelectDate,
  onReassignSchoolRep,
  onUpdateRepDutyBlock,
  onJumpToSchool,
}) => {
  const { isPortraitMobile } = useViewportMode();
  const [subTab, setSubTab] = useState<RepSubTab>(initialSubTab);
  const [scheduleMode, setScheduleMode] = useState<'master' | 'personal'>(
    role === 'ski_rep' ? 'personal' : 'master'
  );
  const [selectedRepId, setSelectedRepId] = useState<string>(DEFAULT_SKI_REP_ID);

  // Inline duty block editor (Resort Manager)
  const [editingBlock, setEditingBlock] = useState<{
    repId: string;
    date: string;
    slot: RepDutySlot;
    value: string;
  } | null>(null);

  const isManager = role === 'resort_manager';

  // Lookup duty text for rep + date + slot
  const getDutyText = (repId: string, date: string, slot: RepDutySlot): string => {
    const matches = state.repDutyBlocks.filter(
      (b) => b.repId === repId && b.date === date && b.slot === slot
    );
    if (matches.length === 0) return '—';
    return matches.map((m) => m.assignment).join(' · ');
  };

  // Rep assignment choices (including paired Emily Flemming + Yekta Saidi and Unassigned)
  const repOptions = useMemo(() => {
    const singles = state.reps.map((r) => ({ label: r.name, phone: r.phone }));
    return [
      { label: 'Unassigned', phone: '+44 7700 900100' },
      { label: 'Emily Flemming + Yekta Saidi', phone: '+44 7700 900101' },
      ...singles,
      { label: 'Resort Manager (Direct)', phone: '+44 7700 900100' },
    ];
  }, [state.reps]);

  const selectedRep = state.reps.find((r) => r.id === selectedRepId) || state.reps[0];

  const personalRepDates = useMemo(() => {
    if (!selectedRep) return [...RESORT_DATES];
    const filtered = RESORT_DATES.filter(
      (d) => d >= selectedRep.arrivalDate && d <= selectedRep.departureDate
    );
    return filtered.length > 0 ? filtered : [...RESORT_DATES];
  }, [selectedRep]);

  const effectivePersonalDate = personalRepDates.includes(selectedDate)
    ? selectedDate
    : getDefaultDayForDates(personalRepDates, selectedDate);

  const handleSaveDuty = () => {
    if (!editingBlock) return;
    onUpdateRepDutyBlock(
      editingBlock.repId,
      editingBlock.date,
      editingBlock.slot,
      editingBlock.value.trim() || '—'
    );
    setEditingBlock(null);
  };

  const subTabs: { id: RepSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'timetabling', label: 'Timetabling', icon: CalendarRange },
    { id: 'roster', label: 'Rep Roster & Allocation', icon: Users },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HUB 6 · SELECT RESORT REP TEAM &amp; DUTY ALLOCATION
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            Rep Management
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Rep Management hub sections"
          className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto"
        >
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(t.id)}
                className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] border font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors ${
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

      {/* SUB-TAB 1: TIMETABLING (RESORT-WIDE MASTER SCHEDULE <-> PERSONAL REP TIMETABLE) */}
      {subTab === 'timetabling' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex rounded-[5px] border border-[#343739] overflow-hidden">
              <button
                type="button"
                onClick={() => setScheduleMode('master')}
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] sm:tracking-[0.5px] leading-tight cursor-pointer text-center transition-colors ${
                  scheduleMode === 'master'
                    ? 'bg-[#1F3C47] text-white'
                    : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
                }`}
              >
                Team Master Schedule
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode('personal')}
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] sm:tracking-[0.5px] leading-tight cursor-pointer text-center transition-colors ${
                  scheduleMode === 'personal'
                    ? 'bg-[#5AC5F1] text-white'
                    : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
                }`}
              >
                Personal Rep Timetable
              </button>
            </div>

            {scheduleMode === 'master' ? (
              !isPortraitMobile && (
                <div className="flex items-center gap-2">
                  <label htmlFor="rep-master-date" className="font-ui text-[11px] font-bold uppercase text-[#1F3C47]">
                    Duty Date:
                  </label>
                  <select
                    id="rep-master-date"
                    value={selectedDate}
                    onChange={(e) => onSelectDate(e.target.value)}
                    className="h-[36px] px-2.5 rounded-[4px] bg-[#F2FBFA] border border-[#CFE0E5] text-xs font-semibold text-[#111B19]"
                  >
                    {RESORT_DATES.map((d) => (
                      <option key={d} value={d}>
                        {formatDateShort(d)}
                      </option>
                    ))}
                  </select>
                </div>
              )
            ) : (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label
                  htmlFor="personal-rep-select"
                  className="font-ui text-[11px] font-bold uppercase text-[#1F3C47] shrink-0"
                >
                  Select Rep:
                </label>
                <select
                  id="personal-rep-select"
                  value={selectedRepId}
                  onChange={(e) => setSelectedRepId(e.target.value)}
                  className="flex-1 sm:flex-initial min-w-0 w-full sm:w-auto h-[38px] px-2.5 rounded-[4px] bg-[#F2FBFA] border border-[#CFE0E5] text-xs font-semibold text-[#111B19]"
                >
                  {state.reps.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.roleTitle})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* MASTER SCHEDULE: All Reps across the 7 fixed duty blocks for selectedDate */}
          {scheduleMode === 'master' && (
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
                <h2 className="font-display text-[20px] text-[#111B19]">
                  Resort-Wide Rep Duty Matrix — {formatDateShort(selectedDate)}
                </h2>
                <p className="text-xs text-[#54595F]">
                  Fixed daily duty blocks across all active December 2026 Select Ski Reps
                </p>
              </div>

              {isPortraitMobile ? (
                <div className="p-3">
                  <MobileDaySwipeCarousel
                    dates={RESORT_DATES}
                    selectedDate={selectedDate}
                    onChangeDate={onSelectDate}
                    scopeKey="rep-master-schedule"
                    ariaLabel="Master duty dates"
                    testIdPrefix="rep-master-swipe"
                    renderDay={(dayDate, dayIdx) => (
                      <div>
                        <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                            {formatDateShort(dayDate)} · Day {dayIdx + 1} of {RESORT_DATES.length}
                          </span>
                          <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                            {state.reps.length} reps
                          </span>
                        </div>
                        <div className="divide-y divide-[#DCE6E9]">
                          {state.reps.map((rep) => (
                            <div key={rep.id} className="bg-white">
                              <div className="px-2.5 py-1.5 bg-[#1F3C47] text-white flex items-center justify-between gap-2">
                                <span className="font-semibold text-xs">{rep.name}</span>
                                <span className="text-[10px] text-white/80 font-ui">{rep.hotelRoom}</span>
                              </div>
                              <div className="divide-y divide-[#EEF3F4] text-xs">
                                {REP_DUTY_SLOTS.map((slot) => {
                                  const text = getDutyText(rep.id, dayDate, slot);
                                  const isEditing =
                                    editingBlock?.repId === rep.id &&
                                    editingBlock?.date === dayDate &&
                                    editingBlock?.slot === slot;
                                  return (
                                    <div
                                      key={slot}
                                      className="flex items-stretch gap-2.5 px-2.5 py-2 bg-white even:bg-[#F2FBFA]/55"
                                    >
                                      <div className="w-[96px] shrink-0 border-r border-[#DCE6E9] pr-2 flex items-center">
                                        <span className="font-ui text-[9px] font-bold uppercase text-[#1F3C47] leading-tight">
                                          {slot}
                                        </span>
                                      </div>
                                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                                        {isEditing ? (
                                          <div className="space-y-1.5">
                                            <input
                                              type="text"
                                              value={editingBlock.value}
                                              onChange={(e) =>
                                                setEditingBlock({ ...editingBlock, value: e.target.value })
                                              }
                                              className="w-full h-[34px] px-2 border border-[#5AC5F1] rounded-[4px] text-xs"
                                            />
                                            <div className="grid grid-cols-2 gap-1.5">
                                              <button
                                                type="button"
                                                onClick={handleSaveDuty}
                                                className="min-h-[32px] rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[10px] font-bold uppercase cursor-pointer"
                                              >
                                                Save
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setEditingBlock(null)}
                                                className="min-h-[32px] rounded-[4px] border border-[#343739] font-ui text-[10px] font-bold uppercase cursor-pointer"
                                              >
                                                Cancel
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="flex items-center justify-between gap-1.5">
                                            <span className={text === '—' ? 'text-[#B8C2C7]' : 'text-[#111B19]'}>
                                              {text}
                                            </span>
                                            {isManager && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setEditingBlock({
                                                    repId: rep.id,
                                                    date: dayDate,
                                                    slot,
                                                    value: text === '—' ? '' : text,
                                                  })
                                                }
                                                aria-label={`Edit ${rep.name} ${slot}`}
                                                className="p-1 text-[#1F3C47] hover:text-[#5AC5F1] cursor-pointer shrink-0"
                                              >
                                                <Edit3 className="w-3.5 h-3.5" />
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto ops-scroll">
                  <table className="w-full text-left border-collapse text-[11px] min-w-[1160px]">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.5px]">
                        <th className="py-2.5 px-3 sticky left-0 z-20 bg-[#1F3C47] min-w-[155px] border-r border-white/15">
                          Rep Name
                        </th>
                        {REP_DUTY_SLOTS.map((slot) => (
                          <th key={slot} className="py-2.5 px-2.5 min-w-[140px] border-r border-white/10">
                            {slot}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {state.reps.map((rep) => (
                        <tr key={rep.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/30">
                          <td className="py-2.5 px-3 sticky left-0 z-10 bg-white border-r border-[#DCE6E9] align-top">
                            <div className="font-semibold text-xs text-[#111B19]">{rep.name}</div>
                            <div className="text-[10px] text-[#54595F]">{rep.hotelRoom}</div>
                          </td>
                          {REP_DUTY_SLOTS.map((slot) => {
                            const text = getDutyText(rep.id, selectedDate, slot);
                            const isEditing =
                              editingBlock?.repId === rep.id &&
                              editingBlock?.date === selectedDate &&
                              editingBlock?.slot === slot;

                            return (
                              <td key={slot} className="py-2 px-2.5 align-top border-r border-[#EEF3F4]">
                                {isEditing ? (
                                  <div className="space-y-1">
                                    <input
                                      type="text"
                                      value={editingBlock.value}
                                      onChange={(e) =>
                                        setEditingBlock({ ...editingBlock, value: e.target.value })
                                      }
                                      className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[3px] text-[11px]"
                                    />
                                    <div className="flex gap-1">
                                      <button
                                        type="button"
                                        onClick={handleSaveDuty}
                                        className="px-2 py-0.5 rounded-[3px] bg-[#5AC5F1] text-white font-ui text-[9px] font-bold uppercase cursor-pointer"
                                      >
                                        Save
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingBlock(null)}
                                        className="px-2 py-0.5 rounded-[3px] border border-[#343739] font-ui text-[9px] font-bold uppercase cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-start justify-between gap-1 group">
                                    <span className={text === '—' ? 'text-[#B8C2C7]' : 'text-[#111B19]'}>
                                      {text}
                                    </span>
                                    {isManager && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingBlock({
                                            repId: rep.id,
                                            date: selectedDate,
                                            slot,
                                            value: text === '—' ? '' : text,
                                          })
                                        }
                                        aria-label={`Edit ${rep.name} ${slot}`}
                                        className="opacity-50 group-hover:opacity-100 p-0.5 text-[#1F3C47] hover:text-[#5AC5F1] cursor-pointer shrink-0"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* PERSONAL REP TIMETABLE: Day-by-Day Portrait -> Multi-Day Week Matrix on Landscape/Desktop */}
          {scheduleMode === 'personal' && selectedRep && (
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[20px] text-[#111B19]">
                    Personal Timetable — {selectedRep.name}
                  </h2>
                  <p className="text-xs text-[#54595F]">
                    {selectedRep.rotationNote} · {selectedRep.hotelRoom} · {selectedRep.phone}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-[4px] bg-[#1F3C47] text-white font-ui text-[11px] font-bold tabular-nums">
                  {formatDateShort(selectedRep.arrivalDate)} – {formatDateShort(selectedRep.departureDate)}
                </span>
              </div>

              {isPortraitMobile ? (
                <div className="p-3">
                  <MobileDaySwipeCarousel
                    dates={personalRepDates}
                    selectedDate={effectivePersonalDate}
                    onChangeDate={onSelectDate}
                    scopeKey={`rep-personal-${selectedRep.id}`}
                    ariaLabel="Personal rep timetable days"
                    testIdPrefix="rep-personal-swipe"
                    renderDay={(dayDate, dayIdx) => (
                      <div>
                        <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                            {formatDateShort(dayDate)} · Day {dayIdx + 1} of {personalRepDates.length}
                          </span>
                          <span className="font-ui text-[10px] font-semibold text-[#54595F]">
                            {selectedRep.name}
                          </span>
                        </div>
                        <div className="divide-y divide-[#E6E6E6] text-xs">
                          {REP_DUTY_SLOTS.map((slot) => {
                            const text = getDutyText(selectedRep.id, dayDate, slot);
                            const hasDuty = text !== '—';
                            return (
                              <div
                                key={slot}
                                className="flex items-stretch gap-2.5 px-2.5 py-2 bg-white even:bg-[#F2FBFA]/55"
                              >
                                <div className="w-[96px] shrink-0 border-r border-[#DCE6E9] pr-2 flex items-center">
                                  <span className="font-ui text-[9px] font-bold uppercase tracking-[0.4px] text-[#1F3C47] leading-tight">
                                    {slot}
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0 flex items-center">
                                  <span className={hasDuty ? 'font-semibold text-[#111B19]' : 'text-[#9BA6AB]'}>
                                    {hasDuty ? text : 'No fixed duty assigned'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto ops-scroll">
                  <table className="w-full text-left border-collapse text-[11px] min-w-[1180px]">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.5px]">
                        <th className="py-2.5 px-3 sticky left-0 z-20 bg-[#1F3C47] min-w-[165px] border-r border-white/15">
                          Duty Block
                        </th>
                        {personalRepDates.map((d) => {
                          const { weekday, dayNum, month } = formatDateCompact(d);
                          return (
                            <th key={d} className="py-2 px-2 min-w-[135px] border-r border-white/10">
                              <div>{weekday}</div>
                              <div className="tabular-nums font-bold">
                                {dayNum} {month}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {REP_DUTY_SLOTS.map((slot) => (
                        <tr key={slot} className="even:bg-[#F2FBFA]/55">
                          <td className="py-2.5 px-3 sticky left-0 z-10 bg-white font-ui font-bold text-[#1F3C47] border-r border-[#DCE6E9] align-top">
                            {slot}
                          </td>
                          {personalRepDates.map((d) => {
                            const text = getDutyText(selectedRep.id, d, slot);
                            return (
                              <td key={d} className="py-2 px-2 align-top border-r border-[#EEF3F4] text-[#111B19]">
                                {text === '—' ? <span className="text-[#C5CFD3]">—</span> : text}
                              </td>
                            );
                          })}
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

      {/* SUB-TAB 2: REP ROSTER & LIVE SCHOOL ALLOCATION */}
      {subTab === 'roster' && (
        <div className="space-y-4">
          {/* Live School-to-Rep Allocation Board */}
          <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
            <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
              <h2 className="font-display text-[20px] text-[#111B19]">
                School-to-Rep Allocation Board
              </h2>
              <p className="text-xs text-[#54595F]">
                {isManager
                  ? 'Reassigning any school immediately updates the Bookings List, School Master Profiles, and Clash Alerts.'
                  : 'Current Select Ski Rep assignments across all December 2026 school groups.'}
              </p>
            </div>

            {isPortraitMobile ? (
              <div className="divide-y divide-[#E6E6E6]">
                {state.schools.map((s) => {
                  const isUnassigned =
                    !s.isNonSchoolGroup &&
                    (!s.assignedRep || s.assignedRep.toLowerCase() === 'unassigned');

                  return (
                    <div
                      key={s.bookingRef}
                      className={`p-3.5 space-y-2 text-xs ${
                        isUnassigned ? 'bg-[#FEF2F2]/60' : 'even:bg-[#F2FBFA]/55'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-ui font-bold text-[#1F3C47]">{s.bookingRef}</div>
                          <button
                            type="button"
                            onClick={() => onJumpToSchool(s.bookingRef)}
                            className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                          >
                            {s.name}
                          </button>
                        </div>
                        <span className="px-2 py-0.5 rounded-[4px] bg-[#1F3C47] text-white font-ui text-[10px] font-bold tabular-nums shrink-0">
                          {s.pax.master} pax
                        </span>
                      </div>

                      <div className="text-[11px] font-ui tabular-nums text-[#54595F]">
                        {formatDateShort(s.arrivalDate)} – {formatDateShort(s.departureDate)}
                      </div>

                      <div className="pt-0.5 space-y-1">
                        {isManager ? (
                          <select
                            aria-label={`Allocate Rep for ${s.name}`}
                            value={s.assignedRep}
                            onChange={(e) => {
                              const chosen = repOptions.find((o) => o.label === e.target.value);
                              onReassignSchoolRep(s.bookingRef, e.target.value, chosen?.phone);
                            }}
                            className={`w-full h-[38px] px-2.5 rounded-[4px] border text-xs font-semibold cursor-pointer ${
                              isUnassigned
                                ? 'bg-[#FEF2F2] border-[#CF2E2E] text-[#CF2E2E]'
                                : 'bg-white border-[#CFE0E5] text-[#111B19]'
                            }`}
                          >
                            {repOptions.map((opt) => (
                              <option key={opt.label} value={opt.label}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : isUnassigned ? (
                          <span className="inline-flex items-center gap-1 text-[#CF2E2E] font-bold">
                            <ShieldAlert className="w-3.5 h-3.5" /> Unassigned
                          </span>
                        ) : (
                          <div className="font-semibold text-[#111B19]">Rep: {s.assignedRep}</div>
                        )}
                        <div className="font-ui tabular-nums text-[11px] text-[#54595F]">
                          {s.repPhone}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto ops-scroll">
                <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                  <thead>
                    <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                      <th className="py-2.5 px-3">Booking Ref</th>
                      <th className="py-2.5 px-3">School / Group</th>
                      <th className="py-2.5 px-3">Dates</th>
                      <th className="py-2.5 px-3">PAX</th>
                      <th className="py-2.5 px-3">Allocated Rep(s)</th>
                      <th className="py-2.5 px-3">Rep Contact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {state.schools.map((s) => {
                      const isUnassigned =
                        !s.isNonSchoolGroup &&
                        (!s.assignedRep || s.assignedRep.toLowerCase() === 'unassigned');

                      return (
                        <tr
                          key={s.bookingRef}
                          className={`${isUnassigned ? 'bg-[#FEF2F2]/60' : 'even:bg-[#F2FBFA]/55'} hover:bg-[#E9FFFF]/40`}
                        >
                          <td className="py-2.5 px-3 font-ui font-bold text-[#1F3C47]">{s.bookingRef}</td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => onJumpToSchool(s.bookingRef)}
                              className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                            >
                              {s.name}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 font-ui tabular-nums whitespace-nowrap">
                            {formatDateShort(s.arrivalDate)} – {formatDateShort(s.departureDate)}
                          </td>
                          <td className="py-2.5 px-3 font-ui font-bold tabular-nums">{s.pax.master}</td>
                          <td className="py-2.5 px-3">
                            {isManager ? (
                              <select
                                aria-label={`Allocate Rep for ${s.name}`}
                                value={s.assignedRep}
                                onChange={(e) => {
                                  const chosen = repOptions.find((o) => o.label === e.target.value);
                                  onReassignSchoolRep(s.bookingRef, e.target.value, chosen?.phone);
                                }}
                                className={`h-[34px] px-2.5 rounded-[4px] border text-xs font-semibold cursor-pointer ${
                                  isUnassigned
                                    ? 'bg-[#FEF2F2] border-[#CF2E2E] text-[#CF2E2E]'
                                    : 'bg-white border-[#CFE0E5] text-[#111B19]'
                                }`}
                              >
                                {repOptions.map((opt) => (
                                  <option key={opt.label} value={opt.label}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : isUnassigned ? (
                              <span className="inline-flex items-center gap-1 text-[#CF2E2E] font-bold">
                                <ShieldAlert className="w-3.5 h-3.5" /> Unassigned
                              </span>
                            ) : (
                              <span className="font-semibold text-[#111B19]">{s.assignedRep}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-ui tabular-nums text-[#54595F]">
                            {s.repPhone}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Rep Team Directory */}
          <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
            <div className="px-4 py-3 bg-[#1F3C47] text-white">
              <h2 className="font-display text-[19px]">
                December 2026 Select Ski Rep Directory ({state.reps.length} Reps)
              </h2>
              <p className="text-[11px] text-white/75">
                Supports paired allocations (Emily Flemming + Yekta Saidi) &amp; multi-week rotations (Darcey Beak Wk 1/Wk 2)
              </p>
            </div>

            {isPortraitMobile ? (
              <div className="divide-y divide-[#E6E6E6]">
                {state.reps.map((rep) => {
                  const assignedSchools = state.schools.filter((s) =>
                    s.assignedRep.toLowerCase().includes(rep.name.toLowerCase())
                  );
                  return (
                    <div key={rep.id} className="p-3.5 space-y-2 text-xs even:bg-[#F2FBFA]/55">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#111B19]">{rep.name}</div>
                          <div className="text-[11px] text-[#54595F]">{rep.roleTitle}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9] font-ui text-[10px] font-bold text-[#1F3C47] shrink-0">
                          {rep.hotelRoom}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-ui tabular-nums">
                        <span className="text-[#343739]">
                          {formatDateShort(rep.arrivalDate)} – {formatDateShort(rep.departureDate)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#1F3C47]">
                          <Phone className="w-3 h-3 text-[#5AC5F1]" /> {rep.phone}
                        </span>
                      </div>

                      <div>
                        {assignedSchools.length === 0 ? (
                          <span className="text-[11px] text-[#54595F]">Float / Cover</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {assignedSchools.map((s) => (
                              <span
                                key={s.bookingRef}
                                className="px-2 py-0.5 rounded-[4px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[10px] font-bold"
                              >
                                {s.bookingRef} {s.shortName}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="text-[11px] text-[#54595F]">{rep.rotationNote}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto ops-scroll">
                <table className="w-full text-left border-collapse text-xs min-w-[920px]">
                  <thead>
                    <tr className="bg-[#F2FBFA] text-[#1F3C47] font-ui text-[10px] uppercase tracking-[0.6px] border-b border-[#DCE6E9]">
                      <th className="py-2.5 px-3">Rep Name</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Resort Dates</th>
                      <th className="py-2.5 px-3">Hotel Room</th>
                      <th className="py-2.5 px-3">Allocated School(s)</th>
                      <th className="py-2.5 px-3">Rotation Notes</th>
                      <th className="py-2.5 px-3">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {state.reps.map((rep) => {
                      const assignedSchools = state.schools.filter((s) =>
                        s.assignedRep.toLowerCase().includes(rep.name.toLowerCase())
                      );
                      return (
                        <tr key={rep.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                          <td className="py-2.5 px-3 font-semibold text-[#111B19] whitespace-nowrap">
                            {rep.name}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">{rep.roleTitle}</td>
                          <td className="py-2.5 px-3 font-ui tabular-nums whitespace-nowrap">
                            {formatDateShort(rep.arrivalDate)} – {formatDateShort(rep.departureDate)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">{rep.hotelRoom}</td>
                          <td className="py-2.5 px-3">
                            {assignedSchools.length === 0 ? (
                              <span className="text-[#54595F]">Float / Cover</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {assignedSchools.map((s) => (
                                  <span
                                    key={s.bookingRef}
                                    className="px-2 py-0.5 rounded-[4px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[10px] font-bold"
                                  >
                                    {s.bookingRef} {s.shortName}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[#54595F]">{rep.rotationNote}</td>
                          <td className="py-2.5 px-3 font-ui tabular-nums whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-[#1F3C47]">
                              <Phone className="w-3 h-3 text-[#5AC5F1]" /> {rep.phone}
                            </span>
                          </td>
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
    </div>
  );
};
