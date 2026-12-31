import React, { useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Film,
  MapPin,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ConfirmationStatus,
  EveningActivity,
  EveningSubTab,
  OpsState,
  RESORT_DATES,
  SpaceBooking,
  UserRole,
} from '../types/ops';
import {
  detectSpaceClashes,
  formatDateCompact,
  formatDateShort,
} from '../utils/opsEngine';
import { getDefaultDayForDates, getRelevantDatesForSchool } from '../utils/mobileLayout';
import { useViewportMode } from '../hooks/useViewportMode';
import { MobileDaySwipeCarousel } from './MobileDaySwipeCarousel';

interface EveningEntertainmentHubViewProps {
  state: OpsState;
  role: UserRole;
  initialSubTab?: EveningSubTab;
  scopedSchoolRef?: string;
  onAddActivity: (activity: Omit<EveningActivity, 'id'>) => void;
  onAddSpaceBooking: (booking: Omit<SpaceBooking, 'id'>) => void;
  onUpdateSpaceBooking: (bookingId: string, patch: Partial<Omit<SpaceBooking, 'id'>>) => void;
  onDeleteSpaceBooking: (bookingId: string) => void;
  onJumpToSchool: (bookingRef: string) => void;
}

const MATRIX_TIME_SLOTS = [
  '16:20',
  '16:30',
  '17:00',
  '17:15',
  '17:30',
  '19:00',
  '20:00',
  '20:15',
  '20:30',
];

export const EveningEntertainmentHubView: React.FC<EveningEntertainmentHubViewProps> = ({
  state,
  role,
  initialSubTab = 'timetable',
  scopedSchoolRef,
  onAddActivity,
  onAddSpaceBooking,
  onUpdateSpaceBooking,
  onDeleteSpaceBooking,
  onJumpToSchool,
}) => {
  const { isPortraitMobile } = useViewportMode();
  const [subTab, setSubTab] = useState<EveningSubTab>(initialSubTab);
  const [portraitDay, setPortraitDay] = useState<string>(() =>
    getDefaultDayForDates(RESORT_DATES, '2026-12-18')
  );

  // Add Activity modal state (Resort Manager only)
  const [addOpen, setAddOpen] = useState(false);
  const [actRef, setActRef] = useState('S09514');
  const [actDate, setActDate] = useState('2026-12-18');
  const [actStart, setActStart] = useState('17:30');
  const [actEnd, setActEnd] = useState('18:45');
  const [actTitle, setActTitle] = useState('');
  const [actVenue, setActVenue] = useState('Igloo Sky Bar');
  const [actAddress, setActAddress] = useState('Piazzale Kandahar 2, Sestriere');
  const [actPhone, setActPhone] = useState('+39 0122 799214');
  const [actCohort, setActCohort] = useState<'ALL' | 'GRP 1' | 'GRP 2'>('ALL');
  const [actStatus, setActStatus] = useState<ConfirmationStatus>('Confirmed');

  // Shared Spaces modal / form state (Resort Manager only)
  const [spaceModalOpen, setSpaceModalOpen] = useState(false);
  const [editingSpaceId, setEditingSpaceId] = useState<string | null>(null);
  const [spSpace, setSpSpace] = useState<SpaceBooking['space']>('Theatre Area');
  const [spDate, setSpDate] = useState('2026-12-18');
  const [spStart, setSpStart] = useState('20:00');
  const [spEnd, setSpEnd] = useState('21:30');
  const [spRef, setSpRef] = useState('S09514');
  const [spTitle, setSpTitle] = useState('');
  const [spStatus, setSpStatus] = useState<ConfirmationStatus>('Confirmed');
  const [spError, setSpError] = useState('');

  const isManager = role === 'resort_manager';
  const isSkiRep = role === 'ski_rep';
  const isPartyLeader = role === 'party_leader';

  const schoolByRef = useMemo(
    () => new Map(state.schools.map((s) => [s.bookingRef, s])),
    [state.schools]
  );

  const scopedSchoolObj =
    (isPartyLeader || isSkiRep) && scopedSchoolRef
      ? schoolByRef.get(scopedSchoolRef)
      : undefined;

  const portraitDates = useMemo(
    () => getRelevantDatesForSchool(scopedSchoolObj, RESORT_DATES),
    [scopedSchoolObj]
  );

  const effectivePortraitDay = portraitDates.includes(portraitDay)
    ? portraitDay
    : getDefaultDayForDates(portraitDates, portraitDay);

  const visibleActivities = useMemo(() => {
    return state.activities
      .filter((act) => {
        if ((isPartyLeader || isSkiRep) && scopedSchoolRef) {
          return act.bookingRef === scopedSchoolRef;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [state.activities, isPartyLeader, isSkiRep, scopedSchoolRef]);

  // All 15-min slots plus any custom times present
  const timeSlots = useMemo(() => {
    const set = new Set(MATRIX_TIME_SLOTS);
    for (const act of visibleActivities) {
      set.add(act.startTime);
    }
    return Array.from(set).sort();
  }, [visibleActivities]);

  const sharedCinemaActivities = useMemo(
    () => state.activities.filter((a) => a.sharedBookingGroup === 'MON_21_CINEMA'),
    [state.activities]
  );
  const sharedCinemaPax = useMemo(
    () =>
      sharedCinemaActivities.reduce(
        (sum, a) => sum + (a.paxOverride || schoolByRef.get(a.bookingRef)?.pax.master || 0),
        0
      ),
    [sharedCinemaActivities, schoolByRef]
  );

  const filteredSpaceBookings = useMemo(() => {
    return state.spaceBookings
      .filter((b) => {
        if ((isPartyLeader || isSkiRep) && scopedSchoolRef) {
          return b.bookingRef === scopedSchoolRef;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [state.spaceBookings, isPartyLeader, isSkiRep, scopedSchoolRef]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    onAddActivity({
      bookingRef: actRef,
      date: actDate,
      startTime: actStart,
      endTime: actEnd,
      title: actTitle.trim(),
      venue: actVenue.trim() || 'Hotel Uappala Sestriere',
      venueAddress: actAddress.trim() || 'Via Monterotta 18, Sestriere',
      venuePhone: actPhone.trim() || '+39 0122 799200',
      cohort: actCohort,
      prePaid: true,
      status: actStatus,
    });
    setActTitle('');
    setAddOpen(false);
  };

  const openAddSpaceModal = () => {
    setEditingSpaceId(null);
    setSpSpace('Theatre Area');
    setSpDate('2026-12-18');
    setSpStart('17:30');
    setSpEnd('18:45');
    setSpRef('S09514');
    setSpTitle('');
    setSpStatus('Confirmed');
    setSpError('');
    setSpaceModalOpen(true);
  };

  const openEditSpaceModal = (b: SpaceBooking) => {
    setEditingSpaceId(b.id);
    setSpSpace(b.space);
    setSpDate(b.date);
    setSpStart(b.startTime);
    setSpEnd(b.endTime);
    setSpRef(b.bookingRef);
    setSpTitle(b.title);
    setSpStatus(b.status);
    setSpError('');
    setSpaceModalOpen(true);
  };

  const handleSaveSpaceBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spTitle.trim()) {
      setSpError('Please enter an event title or usage note.');
      return;
    }
    const candidate: SpaceBooking = {
      id: editingSpaceId || 'sp-candidate',
      space: spSpace,
      date: spDate,
      startTime: spStart,
      endTime: spEnd,
      bookingRef: spRef,
      title: spTitle.trim(),
      status: spStatus,
    };
    const simulated = editingSpaceId
      ? state.spaceBookings.map((b) => (b.id === editingSpaceId ? candidate : b))
      : [...state.spaceBookings, candidate];

    const clashes = detectSpaceClashes(simulated, state.schools).filter(
      (c) => c.bookingId === candidate.id
    );
    if (clashes.length > 0) {
      setSpError(clashes[0].reason);
      return;
    }

    if (editingSpaceId) {
      onUpdateSpaceBooking(editingSpaceId, {
        space: spSpace,
        date: spDate,
        startTime: spStart,
        endTime: spEnd,
        bookingRef: spRef,
        title: spTitle.trim(),
        status: spStatus,
      });
    } else {
      onAddSpaceBooking({
        space: spSpace,
        date: spDate,
        startTime: spStart,
        endTime: spEnd,
        bookingRef: spRef,
        title: spTitle.trim(),
        status: spStatus,
      });
    }
    setSpaceModalOpen(false);
  };

  const subTabs: { id: EveningSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'timetable', label: 'Activity Timetable', icon: CalendarClock },
    { id: 'spaces', label: 'Shared Spaces', icon: Building2 },
    { id: 'venues_comms', label: 'Venues', icon: MapPin },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HUB 4 · APRÈS-SKI &amp; EVENING PROGRAMME
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            Evening Entertainment
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div
            role="tablist"
            aria-label="Evening Entertainment hub sections"
            className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto"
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
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] border font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors ${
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
          {isManager && (
            <button
              type="button"
              onClick={() => (subTab === 'spaces' ? openAddSpaceModal() : setAddOpen(true))}
              className="min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              {subTab === 'spaces' ? 'Add Space Booking' : 'Add Activity'}
            </button>
          )}
        </div>
      </div>

      {/* Shared Multi-School Banner (Resort Manager only, on activity views) */}
      {isManager && subTab !== 'spaces' && (
        <div className="bg-[#E9FFFF] border border-[#5AC5F1]/50 rounded-[6px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1F3C47]">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#1F3C47] shrink-0" />
            <span>
              <strong>Shared Multi-School Booking:</strong> Mon 21 Dec 20:30 Private Cinema Viewing (Cinema Fraiteve) —{' '}
              <strong className="tabular-nums">{sharedCinemaPax} pax</strong> across{' '}
              {sharedCinemaActivities
                .map((a) => `${schoolByRef.get(a.bookingRef)?.shortName} (${a.paxOverride})`)
                .join(' + ')}
            </span>
          </div>
        </div>
      )}

      {/* SUB-TAB 1: ACTIVITY TIMETABLE (DAY-BY-DAY PORTRAIT -> 15-MINUTE SLOT MATRIX IN LANDSCAPE/DESKTOP) */}
      {subTab === 'timetable' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
            <h2 className="font-display text-[20px] text-[#111B19]">
              {isPortraitMobile
                ? `Evening Activities — ${formatDateShort(effectivePortraitDay)}`
                : 'Chronological Evening Slot Matrix (16:20 – 20:30)'}
            </h2>
            <p className="text-xs text-[#54595F]">
              Includes cohort splits (ALL, GRP 1, GRP 2) and shared multi-school bookings
            </p>
          </div>

          {isPortraitMobile ? (
            <div className="p-3">
              <MobileDaySwipeCarousel
                dates={portraitDates}
                selectedDate={effectivePortraitDay}
                onChangeDate={setPortraitDay}
                scopeKey={`evening-${scopedSchoolRef || 'all'}`}
                ariaLabel="Evening activity days"
                testIdPrefix="evening-swipe"
                renderDay={(dayDate, dayIdx) => {
                  const dayActs = visibleActivities.filter((act) => act.date === dayDate);
                  return (
                    <div>
                      <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                        <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                          {formatDateShort(dayDate)} · Day {dayIdx + 1} of {portraitDates.length}
                        </span>
                        <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                          {dayActs.length} {dayActs.length === 1 ? 'activity' : 'activities'}
                        </span>
                      </div>

                      {dayActs.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#54595F]">
                          No evening activities scheduled on {formatDateShort(dayDate)}.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#E6E6E6]">
                          {dayActs.map((act) => {
                            const school = schoolByRef.get(act.bookingRef);
                            const pax = act.paxOverride || school?.pax.master || 0;
                            return (
                              <div
                                key={act.id}
                                className={`flex items-stretch gap-2.5 px-2.5 py-2 ${
                                  act.sharedBookingGroup
                                    ? 'bg-[#E9FFFF]/60'
                                    : act.status === 'TBC'
                                    ? 'bg-[#FFFBEB]'
                                    : 'bg-white even:bg-[#F2FBFA]/55'
                                }`}
                              >
                                <div className="w-[84px] shrink-0 border-r border-[#DCE6E9] pr-2 flex flex-col justify-center gap-1">
                                  <span className="font-ui text-[11px] font-bold text-[#111B19] tabular-nums leading-none whitespace-nowrap">
                                    {act.startTime}
                                    {act.endTime ? `–${act.endTime}` : ''}
                                  </span>
                                  <span className="self-start inline-block px-1.5 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[9px] font-bold uppercase tracking-[0.4px] leading-none">
                                    {act.cohort}
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="text-[12px] font-semibold text-[#111B19] leading-tight">
                                      {act.title}
                                    </div>
                                    {(!isSkiRep || act.status !== 'Confirmed') && (
                                      <span
                                        className={`inline-block px-1.5 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase leading-none shrink-0 ${
                                          act.status === 'TBC'
                                            ? 'bg-[#FFFBEB] text-[#D97706]'
                                            : 'bg-[#ECFDF5] text-[#16A34A]'
                                        }`}
                                      >
                                        {act.status}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-[#54595F] leading-tight flex items-center gap-1">
                                    <MapPin className="w-3 h-3 shrink-0 text-[#5AC5F1]" />
                                    <span className="truncate">{act.venue}</span>
                                    <span className="font-ui tabular-nums shrink-0">· {pax} pax</span>
                                  </div>
                                  {!isSkiRep && !isPartyLeader && (
                                    <button
                                      type="button"
                                      onClick={() => onJumpToSchool(act.bookingRef)}
                                      className="self-start text-[10px] font-semibold text-[#1F3C47] hover:underline cursor-pointer"
                                    >
                                      {act.bookingRef} · {school?.shortName || act.bookingRef}
                                    </button>
                                  )}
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
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-[11px] min-w-[1260px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.5px]">
                    <th className="py-2.5 px-3 sticky left-0 z-20 bg-[#1F3C47] w-[86px] border-r border-white/15">
                      Slot
                    </th>
                    {RESORT_DATES.map((d) => {
                      const { weekday, dayNum, month } = formatDateCompact(d);
                      return (
                        <th key={d} className="py-2 px-2 min-w-[130px] border-r border-white/10">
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
                  {timeSlots.map((slot) => (
                    <tr key={slot} className="even:bg-[#F2FBFA]/55">
                      <td className="py-2 px-3 sticky left-0 z-10 bg-white font-ui font-bold text-[#111B19] tabular-nums border-r border-[#DCE6E9] align-top">
                        {slot}
                      </td>
                      {RESORT_DATES.map((d) => {
                        const items = visibleActivities.filter(
                          (a) => a.date === d && a.startTime === slot
                        );
                        return (
                          <td
                            key={d}
                            className="p-1.5 align-top border-r border-[#EEF3F4]"
                          >
                            {items.length === 0 ? (
                              <span className="text-[#C8D1D5]">—</span>
                            ) : (
                              <div className="space-y-1.5">
                                {items.map((act) => {
                                  const school = schoolByRef.get(act.bookingRef);
                                  const pax = act.paxOverride || school?.pax.master || 0;
                                  return (
                                    <div
                                      key={act.id}
                                      className={`p-1.5 rounded-[4px] border text-[11px] leading-snug ${
                                        act.sharedBookingGroup
                                          ? 'bg-[#E9FFFF] border-[#5AC5F1]'
                                          : act.status === 'TBC'
                                          ? 'bg-[#FFFBEB] border-[#D97706]/40'
                                          : 'bg-white border-[#D4DFE2]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <button
                                          type="button"
                                          onClick={() => onJumpToSchool(act.bookingRef)}
                                          className="font-bold text-[#111B19] hover:underline cursor-pointer text-left truncate"
                                        >
                                          {school?.shortName || act.bookingRef}
                                        </button>
                                        <span className="px-1 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[9px] font-bold uppercase shrink-0">
                                          {act.cohort}
                                        </span>
                                      </div>
                                      <div className="text-[#343739] font-medium mt-0.5">
                                        {act.title}
                                      </div>
                                      <div className="text-[10px] text-[#54595F] tabular-nums mt-0.5">
                                        {act.venue} · {pax} pax
                                        {act.sharedBookingGroup ? ` · Shared (${sharedCinemaPax} total)` : ''}
                                      </div>
                                    </div>
                                  );
                                })}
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

      {/* SUB-TAB 2: SHARED SPACES */}
      {subTab === 'spaces' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
            <h2 className="font-display text-[20px] text-[#111B19]">
              Hotel Shared Spaces Register
            </h2>
            <p className="text-xs text-[#54595F]">
              Theatre Area · Kids Club Room · Luggage Storage Room
            </p>
          </div>

          {filteredSpaceBookings.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#54595F]">
              No shared space bookings scheduled.
            </div>
          ) : isPortraitMobile ? (
            <div className="divide-y divide-[#E6E6E6] text-xs">
              {filteredSpaceBookings.map((b) => {
                const school = schoolByRef.get(b.bookingRef);
                return (
                  <div key={b.id} className="p-3 bg-white even:bg-[#F2FBFA]/55 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui font-bold text-[#1F3C47] tabular-nums">
                        {formatDateShort(b.date)} · {b.startTime}–{b.endTime}
                      </span>
                      {(!isSkiRep || b.status !== 'Confirmed') && (
                        <span
                          className={`px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                            b.status === 'TBC'
                              ? 'bg-[#FFFBEB] text-[#D97706]'
                              : 'bg-[#ECFDF5] text-[#16A34A]'
                          }`}
                        >
                          {b.status}
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-[#111B19]">{b.space}</div>
                    <div className="text-[#343739]">{b.title}</div>
                    <div className="text-[11px] text-[#54595F]">
                      {b.bookingRef} · {school?.shortName || b.bookingRef}
                    </div>
                    {isManager && (
                      <div className="pt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSpaceModal(b)}
                          aria-label={`Edit space booking ${b.title}`}
                          className="min-h-[34px] px-3 py-1 rounded-[4px] border border-[#343739] text-[#343739] font-ui text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSpaceBooking(b.id)}
                          aria-label={`Delete space booking ${b.title}`}
                          className="min-h-[34px] px-2.5 py-1 rounded-[4px] border border-[#CF2E2E]/40 text-[#CF2E2E] font-ui text-[10px] font-bold uppercase cursor-pointer inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs min-w-[760px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3">Space</th>
                    <th className="py-2.5 px-3">School</th>
                    <th className="py-2.5 px-3">Booking / Activity</th>
                    <th className="py-2.5 px-3">Status</th>
                    {isManager && <th className="py-2.5 px-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {filteredSpaceBookings.map((b) => {
                    const school = schoolByRef.get(b.bookingRef);
                    return (
                      <tr key={b.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                        <td className="py-2.5 px-3 font-ui font-bold text-[#1F3C47] whitespace-nowrap">
                          {formatDateShort(b.date)}
                        </td>
                        <td className="py-2.5 px-3 font-ui font-bold tabular-nums whitespace-nowrap">
                          {b.startTime}–{b.endTime}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#111B19] whitespace-nowrap">
                          {b.space}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {b.bookingRef} · {school?.shortName || b.bookingRef}
                        </td>
                        <td className="py-2.5 px-3 text-[#111B19]">{b.title}</td>
                        <td className="py-2.5 px-3">
                          {(!isSkiRep || b.status !== 'Confirmed') && (
                            <span
                              className={`px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                                b.status === 'TBC'
                                  ? 'bg-[#FFFBEB] text-[#D97706]'
                                  : 'bg-[#ECFDF5] text-[#16A34A]'
                              }`}
                            >
                              {b.status}
                            </span>
                          )}
                        </td>
                        {isManager && (
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditSpaceModal(b)}
                                aria-label={`Edit space booking ${b.title}`}
                                className="px-2 py-1 rounded-[4px] border border-[#343739] text-[#343739] hover:bg-[#1F3C47] hover:text-white font-ui text-[10px] font-bold uppercase cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSpaceBooking(b.id)}
                                aria-label={`Delete space booking ${b.title}`}
                                className="p-1.5 rounded-[4px] border border-[#CF2E2E]/40 text-[#CF2E2E] hover:bg-[#CF2E2E] hover:text-white cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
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

      {/* SUB-TAB 3: VENUES */}
      {subTab === 'venues_comms' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
            <h2 className="font-display text-[20px] text-[#111B19]">
              Evening Venues &amp; Contacts
            </h2>
            <p className="text-xs text-[#54595F]">
              Venue contacts, addresses, pre-paid badges, and AV / Prize notes
            </p>
          </div>

          {isPortraitMobile ? (
            <div className="divide-y divide-[#E6E6E6]">
              {visibleActivities.map((act) => {
                const school = schoolByRef.get(act.bookingRef);
                if (!school) return null;

                return (
                  <div key={act.id} className="p-3.5 space-y-2 text-xs even:bg-[#F2FBFA]/55">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-ui font-bold text-[#1F3C47]">
                          {formatDateShort(act.date)} ·{' '}
                          <span className="text-[#111B19] tabular-nums">
                            {act.startTime}
                            {act.endTime ? `–${act.endTime}` : ''}
                          </span>
                        </div>
                        <div className="font-semibold text-[#111B19] mt-0.5">
                          {act.bookingRef} · {school.shortName}{' '}
                          <span className="font-normal text-[#54595F] tabular-nums">
                            ({act.paxOverride || school.pax.master} pax)
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap justify-end gap-1 shrink-0">
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[9px] font-bold uppercase">
                          {act.cohort}
                        </span>
                        {(!isSkiRep || act.status !== 'Confirmed') && (
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase ${
                              act.status === 'TBC'
                                ? 'bg-[#FFFBEB] text-[#D97706]'
                                : 'bg-[#ECFDF5] text-[#16A34A]'
                            }`}
                          >
                            {act.status}
                          </span>
                        )}
                        {act.prePaid && (
                          <span className="px-1.5 py-0.5 rounded-[3px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[9px] font-bold uppercase">
                            Pre-Paid
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="font-semibold text-[#111B19] text-[13px]">{act.title}</div>

                    {act.avPrizeInfo && (
                      <div className="text-[11px] text-[#1F3C47]">
                        <strong>AV / Prizes:</strong> {act.avPrizeInfo}
                      </div>
                    )}
                    {act.notes && <div className="text-[11px] text-[#54595F]">{act.notes}</div>}

                    <div className="p-2.5 rounded-[4px] bg-white border border-[#E6E6E6] space-y-0.5 text-[11px]">
                      <div className="font-semibold text-[#111B19]">{act.venue}</div>
                      <div className="text-[#54595F] flex items-start gap-1">
                        <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                        <span>{act.venueAddress}</span>
                      </div>
                      <div className="text-[#1F3C47] font-ui tabular-nums flex items-center gap-1">
                        <Phone className="w-3 h-3 shrink-0 text-[#5AC5F1]" /> {act.venuePhone}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs min-w-[840px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3">Date &amp; Time</th>
                    <th className="py-2.5 px-3">School &amp; Cohort</th>
                    <th className="py-2.5 px-3">Activity &amp; Notes</th>
                    <th className="py-2.5 px-3">Venue, Address &amp; Phone</th>
                    <th className="py-2.5 px-3">Payment / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {visibleActivities.map((act) => {
                    const school = schoolByRef.get(act.bookingRef);
                    if (!school) return null;

                    return (
                      <tr key={act.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="font-ui font-bold text-[#1F3C47]">{formatDateShort(act.date)}</div>
                          <div className="font-ui font-bold text-[#111B19] tabular-nums">
                            {act.startTime}
                            {act.endTime ? `–${act.endTime}` : ''}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="font-semibold text-[#111B19]">
                            {act.bookingRef} · {school.shortName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#1F3C47] text-white font-ui text-[9px] font-bold uppercase">
                              {act.cohort}
                            </span>
                            <span className="text-[11px] text-[#54595F] tabular-nums">
                              {act.paxOverride || school.pax.master} pax
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top">
                          <div className="font-semibold text-[#111B19]">{act.title}</div>
                          {act.avPrizeInfo && (
                            <div className="mt-1 text-[11px] text-[#1F3C47]">
                              <strong>AV / Prizes:</strong> {act.avPrizeInfo}
                            </div>
                          )}
                          {act.notes && <div className="mt-0.5 text-[11px] text-[#54595F]">{act.notes}</div>}
                        </td>

                        <td className="py-2.5 px-3 align-top">
                          <div className="font-semibold text-[#111B19]">{act.venue}</div>
                          <div className="text-[11px] text-[#54595F] inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" /> {act.venueAddress}
                          </div>
                          <div className="text-[11px] text-[#1F3C47] font-ui tabular-nums flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 shrink-0 text-[#5AC5F1]" /> {act.venuePhone}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            {(!isSkiRep || act.status !== 'Confirmed') && (
                              <span
                                className={`px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                                  act.status === 'TBC'
                                    ? 'bg-[#FFFBEB] text-[#D97706]'
                                    : 'bg-[#ECFDF5] text-[#16A34A]'
                                }`}
                              >
                                {act.status}
                              </span>
                            )}
                            {act.prePaid && (
                              <span className="px-2 py-0.5 rounded-[4px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[10px] font-bold uppercase">
                                Pre-Paid
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Activity Modal (Resort Manager Only) */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Evening Activity"
          className="fixed inset-0 z-50 bg-[#111B19]/65 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-[500px] rounded-[6px] border border-[#D4DFE2] overflow-hidden shadow-xl">
            <div className="bg-[#1F3C47] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-display text-[19px]">Add Evening Activity</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close add activity modal"
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    School
                  </label>
                  <select
                    value={actRef}
                    onChange={(e) => setActRef(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    {state.schools.map((s) => (
                      <option key={s.bookingRef} value={s.bookingRef}>
                        {s.bookingRef} — {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Date
                  </label>
                  <select
                    value={actDate}
                    onChange={(e) => setActDate(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    {RESORT_DATES.map((d) => (
                      <option key={d} value={d}>
                        {formatDateShort(d)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Start
                  </label>
                  <input
                    type="time"
                    value={actStart}
                    onChange={(e) => setActStart(e.target.value)}
                    className="w-full h-[38px] px-2 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    End
                  </label>
                  <input
                    type="time"
                    value={actEnd}
                    onChange={(e) => setActEnd(e.target.value)}
                    className="w-full h-[38px] px-2 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Cohort
                  </label>
                  <select
                    value={actCohort}
                    onChange={(e) => setActCohort(e.target.value as 'ALL' | 'GRP 1' | 'GRP 2')}
                    className="w-full h-[38px] px-2 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    <option value="ALL">ALL</option>
                    <option value="GRP 1">GRP 1</option>
                    <option value="GRP 2">GRP 2</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                  Activity Title
                </label>
                <input
                  type="text"
                  required
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="e.g. Hot Chocolate & Crepes Social"
                  className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={actVenue}
                    onChange={(e) => setActVenue(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Venue Phone
                  </label>
                  <input
                    type="text"
                    value={actPhone}
                    onChange={(e) => setActPhone(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={actAddress}
                    onChange={(e) => setActAddress(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Status
                  </label>
                  <select
                    value={actStatus}
                    onChange={(e) => setActStatus(e.target.value as ConfirmationStatus)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="TBC">TBC</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[5px] border border-[#343739] font-ui text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-1.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase cursor-pointer"
                >
                  Save Activity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT SHARED SPACE BOOKING MODAL (Resort Manager Only) */}
      {spaceModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shared Space Booking Editor"
          className="fixed inset-0 z-50 bg-[#111B19]/65 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-[480px] rounded-[6px] border border-[#D4DFE2] overflow-hidden shadow-xl">
            <div className="bg-[#1F3C47] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-display text-[19px]">
                {editingSpaceId ? 'Edit Space Booking' : 'Add Shared Space Booking'}
              </h3>
              <button
                type="button"
                onClick={() => setSpaceModalOpen(false)}
                aria-label="Close space booking modal"
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSpaceBooking} className="p-4 space-y-3 text-xs">
              {spError && (
                <div className="p-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#CF2E2E]/35 text-[#CF2E2E] font-semibold">
                  {spError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Space
                  </label>
                  <select
                    value={spSpace}
                    onChange={(e) => setSpSpace(e.target.value as SpaceBooking['space'])}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    <option value="Theatre Area">Theatre Area</option>
                    <option value="Kids Club Room">Kids Club Room</option>
                    <option value="Luggage Storage Room">Luggage Storage Room</option>
                  </select>
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Date
                  </label>
                  <select
                    value={spDate}
                    onChange={(e) => setSpDate(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    {RESORT_DATES.map((d) => (
                      <option key={d} value={d}>
                        {formatDateShort(d)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={spStart}
                    onChange={(e) => setSpStart(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={spEnd}
                    onChange={(e) => setSpEnd(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    School
                  </label>
                  <select
                    value={spRef}
                    onChange={(e) => setSpRef(e.target.value)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    {state.schools.map((s) => (
                      <option key={s.bookingRef} value={s.bookingRef}>
                        {s.bookingRef} — {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                    Status
                  </label>
                  <select
                    value={spStatus}
                    onChange={(e) => setSpStatus(e.target.value as ConfirmationStatus)}
                    className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="TBC">TBC</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-ui text-[10px] font-bold uppercase text-[#54595F] mb-1">
                  Event / Usage Title
                </label>
                <input
                  type="text"
                  value={spTitle}
                  onChange={(e) => setSpTitle(e.target.value)}
                  placeholder="e.g. Evening Quiz Night / Bag Hold"
                  className="w-full h-[38px] px-2.5 rounded-[4px] border border-[#CFE0E5]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSpaceModalOpen(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[5px] border border-[#343739] font-ui text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-1.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase cursor-pointer"
                >
                  {editingSpaceId ? 'Save Changes' : 'Create Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
