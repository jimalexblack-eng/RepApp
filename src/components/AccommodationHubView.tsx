import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  CalendarClock,
  Edit3,
  Flag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  AccommodationSubTab,
  DEFAULT_SKI_REP_NAME,
  MealCell,
  MealStateType,
  MealType,
  OpsState,
  RESORT_DATES,
  SchoolGroup,
  UserRole,
} from '../types/ops';
import {
  computeMealLoadMatrix,
  formatDateCompact,
  formatDateShort,
} from '../utils/opsEngine';
import { useViewportMode } from '../hooks/useViewportMode';
import { MobileDaySwipeCarousel } from './MobileDaySwipeCarousel';
import { getDefaultDayForDates, getRelevantDatesForSchool } from '../utils/mobileLayout';

interface AccommodationHubViewProps {
  state: OpsState;
  role: UserRole;
  initialSubTab?: AccommodationSubTab;
  scopedSchoolRef?: string;
  onUpdateMealCell: (bookingRef: string, date: string, mealType: MealType, cell: MealCell) => void;
  onSubmitMealClashFlag: (req: {
    bookingRef: string;
    date: string;
    mealType: MealType;
    submittedBy: string;
    reason: string;
  }) => void;
  onUpdateArrivalDeparture: (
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
  ) => void;
  onJumpToSchool: (bookingRef: string) => void;
}

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
};

export const AccommodationHubView: React.FC<AccommodationHubViewProps> = ({
  state,
  role,
  initialSubTab = 'rooming',
  scopedSchoolRef,
  onUpdateMealCell,
  onSubmitMealClashFlag,
  onUpdateArrivalDeparture,
  onJumpToSchool,
}) => {
  const [subTab, setSubTab] = useState<AccommodationSubTab>(initialSubTab);
  const [mealViewMode, setMealViewMode] = useState<'school_by_day' | 'chronological_times'>('school_by_day');

  // Meal edit / flag modal state
  const [editingMeal, setEditingMeal] = useState<{
    bookingRef: string;
    schoolName: string;
    date: string;
    mealType: MealType;
    cell: MealCell;
  } | null>(null);
  const [editState, setEditState] = useState<MealStateType>('standard');
  const [editTime, setEditTime] = useState('07:45');
  const [editLabel, setEditLabel] = useState('');
  const [flagReason, setFlagReason] = useState('');

  // Arrivals & Departures inline editor
  const [editingArrDepRef, setEditingArrDepRef] = useState<string | null>(null);
  const [arrDepDraft, setArrDepDraft] = useState<{
    arrivalDate: string;
    arrivalTime: string;
    firstIncludedMeal: string;
    departureDate: string;
    departureTime: string;
    lastIncludedMeal: string;
    damageDepositPolicy: string;
  } | null>(null);

  const isManager = role === 'resort_manager';
  const isSkiRep = role === 'ski_rep';
  const isPartyLeader = role === 'party_leader';
  const { isPortraitMobile } = useViewportMode();

  const visibleSchools = useMemo(() => {
    if ((isPartyLeader || isSkiRep) && scopedSchoolRef) {
      return state.schools.filter((s) => s.bookingRef === scopedSchoolRef);
    }
    return state.schools;
  }, [state.schools, isPartyLeader, isSkiRep, scopedSchoolRef]);

  const scopedSchoolObj = useMemo(
    () =>
      visibleSchools.length === 1 ? visibleSchools[0] : undefined,
    [visibleSchools]
  );

  const portraitDates = useMemo(
    () => getRelevantDatesForSchool(scopedSchoolObj, RESORT_DATES),
    [scopedSchoolObj]
  );

  const [selectedDay, setSelectedDay] = useState<string>('2026-12-18');
  const effectiveDay = portraitDates.includes(selectedDay)
    ? selectedDay
    : getDefaultDayForDates(portraitDates, '2026-12-18');

  const visibleRefSet = useMemo(
    () => new Set(visibleSchools.map((s) => s.bookingRef)),
    [visibleSchools]
  );

  const mealLoad = useMemo(() => computeMealLoadMatrix(state), [state]);

  const openMealModal = (school: SchoolGroup, date: string, mealType: MealType) => {
    if (isPartyLeader) return;
    const cell = state.meals[school.bookingRef]?.[date]?.[mealType] || { state: 'not_included' };
    setEditingMeal({
      bookingRef: school.bookingRef,
      schoolName: school.name,
      date,
      mealType,
      cell,
    });
    setEditState(cell.state);
    setEditTime(
      cell.time || (mealType === 'breakfast' ? '07:45' : mealType === 'lunch' ? '12:30' : '19:00')
    );
    setEditLabel(cell.label || '');
    setFlagReason('');
  };

  const handleSaveMealEdit = () => {
    if (!editingMeal) return;
    const nextCell: MealCell =
      editState === 'not_included'
        ? { state: 'not_included' }
        : {
            state: editState,
            time: editTime.trim() || undefined,
            label: editLabel.trim() || undefined,
          };
    onUpdateMealCell(editingMeal.bookingRef, editingMeal.date, editingMeal.mealType, nextCell);
    setEditingMeal(null);
  };

  const handleSubmitFlag = () => {
    if (!editingMeal || !flagReason.trim()) return;
    onSubmitMealClashFlag({
      bookingRef: editingMeal.bookingRef,
      date: editingMeal.date,
      mealType: editingMeal.mealType,
      submittedBy: DEFAULT_SKI_REP_NAME,
      reason: flagReason.trim(),
    });
    setEditingMeal(null);
  };

  const startEditArrDep = (s: SchoolGroup) => {
    setEditingArrDepRef(s.bookingRef);
    setArrDepDraft({
      arrivalDate: s.arrivalDate,
      arrivalTime: s.arrivalTime,
      firstIncludedMeal: s.firstIncludedMeal,
      departureDate: s.departureDate,
      departureTime: s.departureTime,
      lastIncludedMeal: s.lastIncludedMeal,
      damageDepositPolicy: s.damageDepositPolicy,
    });
  };

  const saveArrDep = () => {
    if (!editingArrDepRef || !arrDepDraft) return;
    onUpdateArrivalDeparture(editingArrDepRef, arrDepDraft);
    setEditingArrDepRef(null);
    setArrDepDraft(null);
  };

  const subTabs: { id: AccommodationSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'rooming', label: 'Rooming Plans', icon: BedDouble },
    { id: 'meals', label: 'Meal Timings', icon: UtensilsCrossed },
    { id: 'arrivals_departures', label: 'Arrivals & Departures', icon: CalendarClock },
  ];

  const renderMealPill = (cell?: MealCell) => {
    if (!cell || cell.state === 'not_included') {
      return <span className="text-[#B0B9BE]">—</span>;
    }
    if (cell.state === 'standard') {
      return (
        <span className="font-ui font-bold text-[#111B19] tabular-nums">{cell.time || 'Std'}</span>
      );
    }
    if (cell.state === 'late_buffet') {
      return (
        <span className="inline-block px-1.5 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[10px] font-bold">
          Buffet {cell.time || ''}
        </span>
      );
    }
    if (cell.state === 'packed') {
      return (
        <span className="inline-block px-1.5 py-0.5 rounded-[3px] bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30 font-ui text-[10px] font-bold">
          Packed {cell.time || ''}
        </span>
      );
    }
    return (
      <span className="inline-block px-1.5 py-0.5 rounded-[3px] bg-[#ECFDF5] text-[#15803D] border border-[#16A34A]/30 font-ui text-[10px] font-bold">
        Out
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HUB 1 · HOTEL UAPPALA SESTRIERE
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            Accommodation
          </h1>
        </div>

        {/* 3 Standalone Sub-Tabs */}
        <div
          role="tablist"
          aria-label="Accommodation hub sections"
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
                onClick={() => setSubTab(t.id)}
                className={`min-h-[40px] inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-2 rounded-[5px] border font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors text-center ${
                  idx === 2 ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  active
                    ? 'bg-[#1F3C47] text-white border-[#1F3C47]'
                    : 'bg-white text-[#343739] border-[#CFE0E5] hover:bg-[#E9FFFF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: ROOMING PLANS */}
      {subTab === 'rooming' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[20px] text-[#111B19]">TRAVIS Rooming Plans</h2>
              <p className="text-xs text-[#54595F]">
                Student &amp; staff room counts at Hotel Uappala Sestriere plus off-site UK coach driver allocations
              </p>
            </div>
            {isManager && (
              <span className="px-2.5 py-1 rounded-[4px] bg-[#1F3C47] text-white font-ui text-[11px] font-bold tabular-nums">
                {visibleSchools.reduce((sum, s) => sum + s.rooming.totalRooms, 0)} Total Hotel Rooms
              </span>
            )}
          </div>

          {isPortraitMobile ? (
            <div className="divide-y divide-[#E6E6E6] text-xs">
              {visibleSchools.map((s) => (
                <div key={s.bookingRef} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onJumpToSchool(s.bookingRef)}
                        className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                      >
                        {s.bookingRef} · {s.name}
                      </button>
                      <div className="text-[11px] text-[#54595F]">
                        {formatDateShort(s.arrivalDate)} – {formatDateShort(s.departureDate)}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[10px] font-bold tabular-nums shrink-0">
                      {s.pax.master} PAX
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center">
                    {[
                      { label: 'Boys', val: s.rooming.boysRooms },
                      { label: 'Girls', val: s.rooming.girlsRooms },
                      { label: 'M.Stf', val: s.rooming.maleStaffRooms },
                      { label: 'F.Stf', val: s.rooming.femaleStaffRooms },
                      { label: 'Total', val: s.rooming.totalRooms, accent: true },
                    ].map((cell) => (
                      <div
                        key={cell.label}
                        className={`p-1.5 rounded-[4px] border ${
                          cell.accent
                            ? 'bg-[#E9FFFF] border-[#5AC5F1] text-[#1F3C47]'
                            : 'bg-[#F2FBFA] border-[#DCE6E9] text-[#111B19]'
                        }`}
                      >
                        <div className="font-ui text-[9px] font-bold uppercase text-[#54595F]">
                          {cell.label}
                        </div>
                        <div className="font-ui text-sm font-bold tabular-nums">{cell.val}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[#343739] leading-snug">{s.rooming.bedBreakdown}</div>
                  {s.rooming.driverAccommodation && (
                    <div className="px-2 py-1 rounded-[4px] bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30 text-[11px] font-semibold">
                      Off-Site Drivers: {s.rooming.driverAccommodation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs min-w-[920px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3">Booking Ref</th>
                    <th className="py-2.5 px-3">School / Group</th>
                    <th className="py-2.5 px-3">PAX</th>
                    <th className="py-2.5 px-3 text-center">Boys Rooms</th>
                    <th className="py-2.5 px-3 text-center">Girls Rooms</th>
                    <th className="py-2.5 px-3 text-center">Male Staff</th>
                    <th className="py-2.5 px-3 text-center">Female Staff</th>
                    <th className="py-2.5 px-3 text-center">Total Rooms</th>
                    <th className="py-2.5 px-3">Bed Mix &amp; Off-Site Driver Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {visibleSchools.map((s) => (
                    <tr key={s.bookingRef} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                      <td className="py-2.5 px-3 font-ui font-bold text-[#1F3C47] tabular-nums">
                        {s.bookingRef}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onJumpToSchool(s.bookingRef)}
                          className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                        >
                          {s.name}
                        </button>
                        <div className="text-[11px] text-[#54595F]">
                          {formatDateShort(s.arrivalDate)} – {formatDateShort(s.departureDate)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-ui font-bold tabular-nums">{s.pax.master}</td>
                      <td className="py-2.5 px-3 text-center font-ui font-semibold tabular-nums">
                        {s.rooming.boysRooms}
                      </td>
                      <td className="py-2.5 px-3 text-center font-ui font-semibold tabular-nums">
                        {s.rooming.girlsRooms}
                      </td>
                      <td className="py-2.5 px-3 text-center font-ui font-semibold tabular-nums">
                        {s.rooming.maleStaffRooms}
                      </td>
                      <td className="py-2.5 px-3 text-center font-ui font-semibold tabular-nums">
                        {s.rooming.femaleStaffRooms}
                      </td>
                      <td className="py-2.5 px-3 text-center font-ui font-bold text-[#1F3C47] tabular-nums">
                        {s.rooming.totalRooms}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-[#111B19]">{s.rooming.bedBreakdown}</div>
                        {s.rooming.driverAccommodation && (
                          <div className="mt-1 inline-block px-2 py-0.5 rounded-[4px] bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30 text-[11px] font-semibold">
                            Off-Site Drivers: {s.rooming.driverAccommodation}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: MEAL TIMINGS (2-WAY TOGGLE: SCHOOL-BY-DAY <-> CHRONOLOGICAL TIMES MATRIX) */}
      {subTab === 'meals' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[20px] text-[#111B19]">
                Meal Timings — Breakfast, Lunch &amp; Dinner
              </h2>
              <p className="text-xs text-[#54595F]">
                {isManager
                  ? 'Click any cell in School-by-Day Matrix to edit Breakfast, Lunch, or Dinner times — Chronological Times Matrix & PDFs update instantly.'
                  : isSkiRep
                  ? 'Click any meal cell to submit a Flag Meal Clash note to the Resort Manager.'
                  : 'Read-only Breakfast, Lunch & Dinner schedule for your school.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Meal Timings matrix orientation"
              className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex rounded-[5px] border border-[#343739] overflow-hidden shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mealViewMode === 'school_by_day'}
                onClick={() => setMealViewMode('school_by_day')}
                className={`min-h-[40px] px-2 sm:px-3.5 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer text-center leading-tight transition-colors ${
                  mealViewMode === 'school_by_day'
                    ? 'bg-[#1F3C47] text-white'
                    : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
                }`}
              >
                School-by-Day Matrix
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mealViewMode === 'chronological_times'}
                onClick={() => setMealViewMode('chronological_times')}
                className={`min-h-[40px] px-2 sm:px-3.5 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer text-center leading-tight transition-colors ${
                  mealViewMode === 'chronological_times'
                    ? 'bg-[#5AC5F1] text-white'
                    : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
                }`}
              >
                Chronological Times Matrix
              </button>
            </div>
          </div>

          {/* TOGGLE 1: SCHOOL-BY-DAY MATRIX (Swipeable Day Carousel in Portrait, Full Week Matrix in Landscape/Desktop) */}
          {mealViewMode === 'school_by_day' && isPortraitMobile && (
            <MobileDaySwipeCarousel
              dates={portraitDates}
              selectedDate={effectiveDay}
              onChangeDate={setSelectedDay}
              scopeKey={`acc-meals-sbd-${scopedSchoolRef || 'all'}`}
              ariaLabel="Meal timings days"
              testIdPrefix="meals-swipe"
              renderDay={(dayDate, dayIdx) => {
                const clickable = isManager || isSkiRep;
                return (
                  <div>
                    <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                      <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                        {formatDateShort(dayDate)} · Day {dayIdx + 1} of {portraitDates.length}
                      </span>
                      <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                        {visibleSchools.length === 1
                          ? `${visibleSchools[0].pax.mealCount} meal pax`
                          : `${visibleSchools.length} schools`}
                      </span>
                    </div>

                    <div className="divide-y divide-[#DCE6E9]">
                      {visibleSchools.map((school) => {
                        const severeCount = school.dietaryAlerts
                          .filter((d) => d.severity === 'severe')
                          .reduce((acc, d) => acc + d.count, 0);

                        return (
                          <div key={school.bookingRef} className="text-xs">
                            {visibleSchools.length > 1 && (
                              <div className="px-2.5 py-1.5 bg-[#E9FFFF]/75 border-b border-[#DCE6E9] flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onJumpToSchool(school.bookingRef)}
                                  className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left truncate"
                                >
                                  {school.bookingRef} · {school.shortName}
                                </button>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] text-[#54595F] font-ui tabular-nums">
                                    {school.pax.mealCount} pax
                                  </span>
                                  {severeCount > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-[3px] bg-[#FEF2F2] text-[#CF2E2E] border border-[#CF2E2E]/25 font-ui text-[9px] font-bold uppercase">
                                      {severeCount} Severe
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="divide-y divide-[#E6E6E6]">
                              {(['breakfast', 'lunch', 'dinner'] as MealType[]).map((mt) => {
                                const cell = state.meals[school.bookingRef]?.[dayDate]?.[mt];
                                return (
                                  <div
                                    key={mt}
                                    className="flex items-stretch gap-2.5 px-2.5 py-2 bg-white even:bg-[#F2FBFA]/55"
                                  >
                                    <div className="w-[84px] shrink-0 border-r border-[#DCE6E9] pr-2 flex flex-col justify-center">
                                      <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                                        {MEAL_TYPE_LABELS[mt]}
                                      </span>
                                    </div>
                                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                                      <div className="text-[12px]">{renderMealPill(cell)}</div>
                                      {clickable && (
                                        <button
                                          type="button"
                                          onClick={() => openMealModal(school, dayDate, mt)}
                                          aria-label={`${isManager ? 'Edit' : 'Flag'} ${school.shortName} ${MEAL_TYPE_LABELS[mt]} on ${formatDateShort(dayDate)}`}
                                          className="min-h-[32px] px-2.5 py-1 rounded-[4px] border border-[#CFE0E5] bg-white hover:bg-[#E9FFFF] font-ui text-[10px] font-bold uppercase text-[#1F3C47] cursor-pointer shrink-0"
                                        >
                                          {isManager ? 'Edit' : 'Flag'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }}
            />
          )}

          {mealViewMode === 'school_by_day' && !isPortraitMobile && (
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="overflow-x-auto ops-scroll">
                <table className="w-full text-left border-collapse text-[11px] min-w-[1200px]">
                  <thead>
                    <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.5px]">
                      <th className="py-2.5 px-3 sticky left-0 z-20 bg-[#1F3C47] min-w-[205px] border-r border-white/15">
                        School &amp; Dietary Alerts
                      </th>
                      <th className="py-2.5 px-2 w-[78px] border-r border-white/15">Meal</th>
                      {RESORT_DATES.map((d) => {
                        const { weekday, dayNum, month } = formatDateCompact(d);
                        return (
                          <th key={d} className="py-2 px-1.5 text-center min-w-[80px] border-r border-white/10">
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
                    {visibleSchools.map((school) => {
                      const severeCount = school.dietaryAlerts
                        .filter((d) => d.severity === 'severe')
                        .reduce((acc, d) => acc + d.count, 0);

                      return (['breakfast', 'lunch', 'dinner'] as MealType[]).map((mt, idx) => (
                        <tr
                          key={`${school.bookingRef}-${mt}`}
                          className={`${idx === 2 ? 'border-b-2 border-[#CFE0E5]' : ''} ${
                            idx % 2 === 1 ? 'bg-[#F2FBFA]/55' : 'bg-white'
                          }`}
                        >
                          {idx === 0 && (
                            <td
                              rowSpan={3}
                              className="py-2.5 px-3 align-top sticky left-0 z-10 bg-white border-r border-[#DCE6E9]"
                            >
                              <button
                                type="button"
                                onClick={() => onJumpToSchool(school.bookingRef)}
                                className="font-semibold text-xs text-[#111B19] hover:underline cursor-pointer text-left"
                              >
                                {school.bookingRef} · {school.shortName}
                              </button>
                              <div className="text-[10px] text-[#54595F] tabular-nums mt-0.5">
                                {school.pax.mealCount} meal pax · {school.boardBasis.split('(')[0].trim()}
                              </div>
                              {severeCount > 0 && (
                                <div className="mt-1 inline-block px-1.5 py-0.5 rounded-[3px] bg-[#FEF2F2] text-[#CF2E2E] border border-[#CF2E2E]/25 font-ui text-[9px] font-bold uppercase">
                                  {severeCount} Severe Allergy
                                </div>
                              )}
                            </td>
                          )}
                          <td className="py-1.5 px-2 font-ui text-[10px] font-bold uppercase tracking-[0.4px] text-[#1F3C47] border-r border-[#E6E6E6]">
                            {MEAL_TYPE_LABELS[mt]}
                          </td>
                          {RESORT_DATES.map((d) => {
                            const cell = state.meals[school.bookingRef]?.[d]?.[mt];
                            const clickable = isManager || isSkiRep;
                            return (
                              <td
                                key={d}
                                className="p-1 text-center border-r border-[#EEF3F4]"
                              >
                                {clickable ? (
                                  <button
                                    type="button"
                                    onClick={() => openMealModal(school, d, mt)}
                                    aria-label={`${isManager ? 'Edit' : 'Flag'} ${school.shortName} ${MEAL_TYPE_LABELS[mt]} on ${formatDateShort(d)}`}
                                    className="w-full min-h-[28px] px-1 py-0.5 rounded-[3px] hover:bg-[#E9FFFF] transition-colors cursor-pointer flex items-center justify-center"
                                  >
                                    {renderMealPill(cell)}
                                  </button>
                                ) : (
                                  <div className="min-h-[28px] flex items-center justify-center">
                                    {renderMealPill(cell)}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TOGGLE 2: CHRONOLOGICAL TIMES MATRIX (Swipeable Day Carousel in Portrait, Full 2D Matrix in Landscape/Desktop) */}
          {mealViewMode === 'chronological_times' && isPortraitMobile && (
            <MobileDaySwipeCarousel
              dates={portraitDates}
              selectedDate={effectiveDay}
              onChangeDate={setSelectedDay}
              scopeKey={`acc-meals-chrono-${scopedSchoolRef || 'all'}`}
              ariaLabel="Chronological meal days"
              testIdPrefix="meals-chrono-swipe"
              renderDay={(dayDate, dayIdx) => {
                const daySlots = mealLoad.rows
                  .map((row) => ({
                    row,
                    slot: row.byDate[dayDate],
                    matchingSchools: row.byDate[dayDate].schools.filter((sc) =>
                      visibleRefSet.has(sc.bookingRef)
                    ),
                  }))
                  .filter((item) => item.matchingSchools.length > 0);

                return (
                  <div className="text-xs">
                    <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                      <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                        {formatDateShort(dayDate)} · Day {dayIdx + 1} of {portraitDates.length}
                      </span>
                      {isManager ? (
                        <span className="font-ui text-[10px] font-semibold text-[#1F3C47] tabular-nums">
                          {mealLoad.dailyTotals[dayDate]?.totalOnSiteCovers.toLocaleString() || 0} covers
                        </span>
                      ) : (
                        <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                          {daySlots.length} {daySlots.length === 1 ? 'meal' : 'meals'}
                        </span>
                      )}
                    </div>
                    {daySlots.length === 0 ? (
                      <div className="p-4 text-center text-[#54595F]">
                        No meals scheduled on {formatDateShort(dayDate)}.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E6E6E6]">
                        {daySlots.map(({ row, slot, matchingSchools }) => {
                          const congested =
                            isManager &&
                            (row.mealGroup === 'breakfast' ||
                              row.mealGroup === 'lunch' ||
                              row.mealGroup === 'dinner') &&
                            slot.pax > 150;

                          return (
                            <div
                              key={row.slotKey}
                              className={`flex items-stretch gap-2.5 px-2.5 py-2 ${
                                congested ? 'bg-[#FFFBEB]' : 'bg-white even:bg-[#F2FBFA]/55'
                              }`}
                            >
                              <div className="w-[84px] shrink-0 border-r border-[#DCE6E9] pr-2 flex flex-col justify-center gap-1">
                                <span className="font-ui text-[11px] font-bold text-[#111B19] tabular-nums leading-none whitespace-nowrap">
                                  {row.timeLabel}
                                </span>
                                <span className="self-start inline-block px-1.5 py-0.5 rounded-[3px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[9px] font-bold uppercase tracking-[0.4px] leading-none">
                                  {row.mealLabel}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                <div className="flex items-start justify-between gap-1.5">
                                  <div className="space-y-0.5">
                                    {matchingSchools.map((sc) => (
                                      <div
                                        key={sc.bookingRef}
                                        className="text-[12px] font-semibold text-[#111B19] leading-tight tabular-nums"
                                      >
                                        {sc.shortName} ({sc.pax} pax)
                                      </div>
                                    ))}
                                  </div>
                                  {congested && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-ui font-bold text-[#D97706] tabular-nums shrink-0">
                                      <AlertTriangle className="w-3 h-3" /> {slot.pax}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }}
            />
          )}

          {mealViewMode === 'chronological_times' && !isPortraitMobile && (
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="overflow-x-auto ops-scroll">
                <table className="w-full text-left border-collapse text-[11px] min-w-[1280px]">
                  <thead>
                    <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.5px]">
                      <th className="py-2.5 px-3 sticky left-0 z-20 bg-[#1F3C47] min-w-[110px] border-r border-white/15">
                        Meal
                      </th>
                      <th className="py-2.5 px-2.5 sticky left-[110px] z-20 bg-[#1F3C47] min-w-[96px] border-r border-white/15">
                        Time Slot
                      </th>
                      {RESORT_DATES.map((d) => {
                        const { weekday, dayNum, month } = formatDateCompact(d);
                        return (
                          <th key={d} className="py-2 px-1.5 text-left min-w-[115px] border-r border-white/10">
                            <div>{weekday}</div>
                            <div className="tabular-nums font-bold">
                              {dayNum} {month}
                            </div>
                          </th>
                        );
                      })}
                      {isManager && (
                        <th className="py-2.5 px-2.5 text-right min-w-[92px] bg-[#162C35]">
                          Peak Slot PAX
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {mealLoad.rows.map((row) => {
                      const hasVisibleData = RESORT_DATES.some((d) =>
                        row.byDate[d].schools.some((sc) => visibleRefSet.has(sc.bookingRef))
                      );
                      if (!hasVisibleData) return null;

                      return (
                        <tr key={row.slotKey} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/30">
                          <td className="py-2 px-3 sticky left-0 z-10 bg-white font-ui font-bold text-[#1F3C47] border-r border-[#DCE6E9]">
                            {row.mealLabel}
                          </td>
                          <td className="py-2 px-2.5 sticky left-[110px] z-10 bg-white font-ui font-bold text-[#111B19] tabular-nums border-r border-[#DCE6E9] whitespace-nowrap">
                            {row.timeLabel}
                          </td>
                          {RESORT_DATES.map((d) => {
                            const slot = row.byDate[d];
                            const matchingSchools = slot.schools.filter((sc) =>
                              visibleRefSet.has(sc.bookingRef)
                            );
                            const congested =
                              isManager &&
                              (row.mealGroup === 'breakfast' ||
                                row.mealGroup === 'lunch' ||
                                row.mealGroup === 'dinner') &&
                              slot.pax > 150;

                            return (
                              <td
                                key={d}
                                className={`py-1.5 px-2 align-top border-r border-[#EEF3F4] ${
                                  congested ? 'bg-[#FFFBEB]' : ''
                                }`}
                              >
                                {matchingSchools.length === 0 ? (
                                  <span className="text-[#C5CFD3]">—</span>
                                ) : (
                                  <div className="space-y-0.5">
                                    {matchingSchools.map((sc) => (
                                      <div
                                        key={sc.bookingRef}
                                        className="text-[11px] leading-snug text-[#111B19] font-medium tabular-nums"
                                      >
                                        {sc.shortName} ({sc.pax})
                                      </div>
                                    ))}
                                    {congested && (
                                      <div className="inline-flex items-center gap-0.5 text-[10px] font-ui font-bold text-[#D97706] tabular-nums pt-0.5">
                                        <AlertTriangle className="w-3 h-3" /> {slot.pax} pax
                                      </div>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          {isManager && (
                            <td className="py-2 px-2.5 text-right font-ui font-bold tabular-nums bg-[#F2FBFA]">
                              <span className={row.peakPax > 150 ? 'text-[#D97706]' : 'text-[#111B19]'}>
                                {row.peakPax}
                              </span>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>

                  {/* Resort Manager Daily Summary Footer Rows */}
                  {isManager && (
                    <tfoot className="border-t-2 border-[#1F3C47] font-ui text-[11px] tabular-nums">
                      <tr className="bg-[#F2FBFA]">
                        <td colSpan={2} className="py-2 px-3 font-bold text-[#1F3C47] sticky left-0 bg-[#F2FBFA] border-r border-[#DCE6E9]">
                          Breakfast PAX (On-Site)
                        </td>
                        {RESORT_DATES.map((d) => (
                          <td key={d} className="py-2 px-2 font-bold text-[#111B19] border-r border-[#DCE6E9]">
                            {mealLoad.dailyTotals[d].breakfastOnSite}
                          </td>
                        ))}
                        <td className="py-2 px-2.5 text-right font-bold text-[#1F3C47]">
                          {Math.max(...RESORT_DATES.map((d) => mealLoad.dailyTotals[d].breakfastOnSite))}
                        </td>
                      </tr>
                      <tr className="bg-white">
                        <td colSpan={2} className="py-2 px-3 font-bold text-[#1F3C47] sticky left-0 bg-white border-r border-[#DCE6E9]">
                          Lunch PAX (On-Site)
                        </td>
                        {RESORT_DATES.map((d) => (
                          <td key={d} className="py-2 px-2 font-bold text-[#111B19] border-r border-[#DCE6E9]">
                            {mealLoad.dailyTotals[d].lunchOnSite}
                          </td>
                        ))}
                        <td className="py-2 px-2.5 text-right font-bold text-[#1F3C47]">
                          {Math.max(...RESORT_DATES.map((d) => mealLoad.dailyTotals[d].lunchOnSite))}
                        </td>
                      </tr>
                      <tr className="bg-[#F2FBFA]">
                        <td colSpan={2} className="py-2 px-3 font-bold text-[#1F3C47] sticky left-0 bg-[#F2FBFA] border-r border-[#DCE6E9]">
                          Dinner PAX (On-Site)
                        </td>
                        {RESORT_DATES.map((d) => (
                          <td key={d} className="py-2 px-2 font-bold text-[#111B19] border-r border-[#DCE6E9]">
                            {mealLoad.dailyTotals[d].dinnerOnSite}
                          </td>
                        ))}
                        <td className="py-2 px-2.5 text-right font-bold text-[#1F3C47]">
                          {Math.max(...RESORT_DATES.map((d) => mealLoad.dailyTotals[d].dinnerOnSite))}
                        </td>
                      </tr>
                      <tr className="bg-[#1F3C47] text-white">
                        <td colSpan={2} className="py-2.5 px-3 font-bold uppercase tracking-[0.5px] sticky left-0 bg-[#1F3C47] border-r border-white/15">
                          Total On-Site Covers
                        </td>
                        {RESORT_DATES.map((d) => (
                          <td key={d} className="py-2.5 px-2 font-bold border-r border-white/10">
                            {mealLoad.dailyTotals[d].totalOnSiteCovers.toLocaleString()}
                          </td>
                        ))}
                        <td className="py-2.5 px-2.5 text-right font-bold text-[#5AC5F1]">
                          {mealLoad.peakDailyCovers.toLocaleString()}
                        </td>
                      </tr>
                      <tr className="bg-[#E9FFFF] text-[#1F3C47]">
                        <td colSpan={2} className="py-2 px-3 font-bold sticky left-0 bg-[#E9FFFF] border-r border-[#CFEAF0]">
                          Packed &amp; Off-Site PAX
                        </td>
                        {RESORT_DATES.map((d) => (
                          <td key={d} className="py-2 px-2 font-bold border-r border-[#CFEAF0]">
                            {mealLoad.dailyTotals[d].packedAndOffSite}
                          </td>
                        ))}
                        <td className="py-2 px-2.5 text-right font-bold">
                          {Math.max(...RESORT_DATES.map((d) => mealLoad.dailyTotals[d].packedAndOffSite))}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: ARRIVALS & DEPARTURES */}
      {subTab === 'arrivals_departures' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
            <h2 className="font-display text-[20px] text-[#111B19]">
              Arrivals, Departures &amp; Hotel Deposit Policy
            </h2>
            <p className="text-xs text-[#54595F]">
              First &amp; last included meals, arrival/departure timings, €20/pp cash damage deposit &amp; tourist tax details
            </p>
          </div>

          {isPortraitMobile ? (
            <div className="divide-y divide-[#E6E6E6] text-xs">
              {visibleSchools.map((s) => (
                <div key={s.bookingRef} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#111B19]">
                      {s.bookingRef} · {s.shortName}
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[10px] font-bold tabular-nums">
                      {s.pax.master} PAX
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9]">
                      <div className="font-ui text-[9px] font-bold uppercase text-[#54595F]">Arrival</div>
                      <div className="font-semibold text-[#111B19]">{formatDateShort(s.arrivalDate)}</div>
                      <div className="font-ui font-bold text-[#1F3C47] tabular-nums">{s.arrivalTime}</div>
                      <div className="text-[11px] text-[#54595F] mt-0.5">First: {s.firstIncludedMeal}</div>
                    </div>
                    <div className="p-2 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9]">
                      <div className="font-ui text-[9px] font-bold uppercase text-[#54595F]">Departure</div>
                      <div className="font-semibold text-[#111B19]">{formatDateShort(s.departureDate)}</div>
                      <div className="font-ui font-bold text-[#1F3C47] tabular-nums">{s.departureTime}</div>
                      <div className="text-[11px] text-[#54595F] mt-0.5">Last: {s.lastIncludedMeal}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#111B19] font-medium">{s.damageDepositPolicy}</div>
                  <div className="text-[11px] text-[#54595F]">{s.touristTaxPolicy}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs min-w-[1120px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3">School</th>
                    <th className="py-2.5 px-3">Arrival Date &amp; Time</th>
                    <th className="py-2.5 px-3">First Included Meal</th>
                    <th className="py-2.5 px-3">Departure Date &amp; Time</th>
                    <th className="py-2.5 px-3">Last Included Meal</th>
                    <th className="py-2.5 px-3">Damage Deposit (€20/pp cash) &amp; Tourist Tax</th>
                    {isManager && <th className="py-2.5 px-3 text-right">Edit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {visibleSchools.map((s) => {
                    const isEditing = editingArrDepRef === s.bookingRef && arrDepDraft;
                    return (
                      <tr key={s.bookingRef} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-ui font-bold text-[#1F3C47]">{s.bookingRef}</div>
                          <div className="font-semibold text-[#111B19]">{s.shortName}</div>
                          <div className="text-[10px] text-[#54595F] tabular-nums">{s.pax.master} pax</div>
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          {isEditing ? (
                            <div className="space-y-1">
                              <input
                                type="date"
                                value={arrDepDraft.arrivalDate}
                                onChange={(e) =>
                                  setArrDepDraft({ ...arrDepDraft, arrivalDate: e.target.value })
                                }
                                className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                              />
                              <input
                                type="time"
                                value={arrDepDraft.arrivalTime}
                                onChange={(e) =>
                                  setArrDepDraft({ ...arrDepDraft, arrivalTime: e.target.value })
                                }
                                className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-[#111B19]">{formatDateShort(s.arrivalDate)}</div>
                              <div className="font-ui font-bold text-[#1F3C47] tabular-nums">{s.arrivalTime}</div>
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3 align-top">
                          {isEditing ? (
                            <input
                              type="text"
                              value={arrDepDraft.firstIncludedMeal}
                              onChange={(e) =>
                                setArrDepDraft({ ...arrDepDraft, firstIncludedMeal: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                            />
                          ) : (
                            <span className="text-[#111B19] font-medium">{s.firstIncludedMeal}</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          {isEditing ? (
                            <div className="space-y-1">
                              <input
                                type="date"
                                value={arrDepDraft.departureDate}
                                onChange={(e) =>
                                  setArrDepDraft({ ...arrDepDraft, departureDate: e.target.value })
                                }
                                className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                              />
                              <input
                                type="time"
                                value={arrDepDraft.departureTime}
                                onChange={(e) =>
                                  setArrDepDraft({ ...arrDepDraft, departureTime: e.target.value })
                                }
                                className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-[#111B19]">{formatDateShort(s.departureDate)}</div>
                              <div className="font-ui font-bold text-[#1F3C47] tabular-nums">{s.departureTime}</div>
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3 align-top">
                          {isEditing ? (
                            <input
                              type="text"
                              value={arrDepDraft.lastIncludedMeal}
                              onChange={(e) =>
                                setArrDepDraft({ ...arrDepDraft, lastIncludedMeal: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                            />
                          ) : (
                            <span className="text-[#111B19] font-medium">{s.lastIncludedMeal}</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 align-top">
                          {isEditing ? (
                            <input
                              type="text"
                              value={arrDepDraft.damageDepositPolicy}
                              onChange={(e) =>
                                setArrDepDraft({ ...arrDepDraft, damageDepositPolicy: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-[#5AC5F1] rounded-[4px] text-xs"
                            />
                          ) : (
                            <div className="space-y-0.5">
                              <div className="text-[#111B19] font-medium">{s.damageDepositPolicy}</div>
                              <div className="text-[11px] text-[#54595F]">{s.touristTaxPolicy}</div>
                            </div>
                          )}
                        </td>

                        {isManager && (
                          <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                            {isEditing ? (
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={saveArrDep}
                                  className="px-2.5 py-1 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[10px] font-bold uppercase cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingArrDepRef(null)}
                                  className="px-2 py-1 rounded-[4px] border border-[#343739] font-ui text-[10px] font-bold uppercase cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startEditArrDep(s)}
                                aria-label={`Edit arrival and departure for ${s.shortName}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-white border border-[#343739] text-[#343739] hover:bg-[#1F3C47] hover:text-white font-ui text-[10px] font-bold uppercase cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                Edit
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MEAL CELL MODAL (Manager Edit OR Ski Rep Flag Meal Clash) */}
      {editingMeal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Meal Timing Action"
          className="fixed inset-0 z-50 bg-[#111B19]/65 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-[460px] rounded-[6px] border border-[#D4DFE2] overflow-hidden shadow-xl">
            <div className="bg-[#1F3C47] text-white px-4 py-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-[19px]">
                  {isManager ? 'Edit Meal Timing' : 'Flag Meal Clash'}
                </h3>
                <p className="text-xs text-white/80">
                  {editingMeal.bookingRef} {editingMeal.schoolName} · {formatDateShort(editingMeal.date)} ·{' '}
                  {MEAL_TYPE_LABELS[editingMeal.mealType]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMeal(null)}
                aria-label="Close meal modal"
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isManager ? (
              <div className="p-4 space-y-3 text-xs">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Meal State
                  </label>
                  <select
                    value={editState}
                    onChange={(e) => setEditState(e.target.value as MealStateType)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white text-sm text-[#111B19]"
                  >
                    <option value="standard">Standard Time (HH:MM)</option>
                    <option value="late_buffet">Late / Cold Buffet</option>
                    <option value="packed">Packed Meal + Time</option>
                    <option value="eating_out">Eating Out / Pizza Night</option>
                    <option value="not_included">Not Included</option>
                  </select>
                </div>

                {editState !== 'not_included' && (
                  <>
                    <div>
                      <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                        Time (HH:MM)
                      </label>
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                        Optional Label (e.g. Pizza Night — Igloo Sky Bar)
                      </label>
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        placeholder="Optional custom label"
                        className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] text-sm"
                      />
                    </div>
                  </>
                )}

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMeal(null)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-[5px] border border-[#343739] text-[#343739] font-ui text-xs font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveMealEdit}
                    className="min-h-[38px] px-4 py-1.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase cursor-pointer"
                  >
                    Save Meal Timing
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-3 text-xs">
                <p className="text-[#54595F]">
                  Submit a meal timing clash note to the Resort Manager for{' '}
                  <strong>{editingMeal.schoolName}</strong> ({MEAL_TYPE_LABELS[editingMeal.mealType]} on{' '}
                  {formatDateShort(editingMeal.date)}).
                </p>
                <textarea
                  rows={3}
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Describe the clash (e.g. Ski Torchlight finishes at 18:15, need Dinner pushed by 15 mins)..."
                  className="w-full p-2.5 rounded-[4px] border border-[#CFE0E5] text-sm"
                />
                <div className="pt-1 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMeal(null)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-[5px] border border-[#343739] text-[#343739] font-ui text-xs font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!flagReason.trim()}
                    onClick={handleSubmitFlag}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] disabled:opacity-45 font-ui text-xs font-bold uppercase cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Submit Flag to Manager
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
