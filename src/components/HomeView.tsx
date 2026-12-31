import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileDown,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  EventCategory,
  NavTab,
  OpsState,
  RESORT_DATES,
  UserRole,
} from '../types/ops';
import {
  computeClashAlerts,
  computeDailyKpis,
  formatDateCompact,
  formatDateShort,
} from '../utils/opsEngine';
import { SchoolMasterProfile } from './SchoolMasterProfile';
import { RepHubTilesHome } from './RepHubTilesHome';
import { useViewportMode } from '../hooks/useViewportMode';
import { MobileDaySwipeCarousel } from './MobileDaySwipeCarousel';

interface HomeViewProps {
  state: OpsState;
  role: UserRole;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  selectedSchoolRef: string | null;
  onSelectSchool: (bookingRef: string | null) => void;
  skiRepSchoolRef: string;
  onChangeSkiRepSchool: (bookingRef: string) => void;
  onOpenTimetablePdf: (bookingRef: string) => void;
  onJumpToHub: (tab: NavTab, subTab?: string, date?: string) => void;
  onReconcilePax: (bookingRef: string) => void;
}

const RUNSHEET_CATEGORIES: EventCategory[] = ['Travel', 'Logistics', 'Meal', 'Ski', 'Activity'];

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  Travel: 'bg-[#1F3C47] text-white',
  Logistics: 'bg-[#E9FFFF] text-[#1F3C47] border border-[#5AC5F1]/50',
  Meal: 'bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30',
  Ski: 'bg-[#5AC5F1] text-white',
  Activity: 'bg-[#ECFDF5] text-[#15803D] border border-[#16A34A]/30',
};

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  role,
  selectedDate,
  onSelectDate,
  selectedSchoolRef,
  onSelectSchool,
  skiRepSchoolRef,
  onChangeSkiRepSchool,
  onOpenTimetablePdf,
  onJumpToHub,
  onReconcilePax,
}) => {
  const [managerSubView, setManagerSubView] = useState<'bookings_list' | 'today_runsheet'>('bookings_list');
  const [clashesExpanded, setClashesExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [transportFilter, setTransportFilter] = useState<'ALL' | 'Air' | 'Coach'>('ALL');
  const [runSheetCat, setRunSheetCat] = useState<'ALL' | EventCategory>('ALL');
  const { isPortraitMobile } = useViewportMode();

  const kpis = useMemo(() => computeDailyKpis(state, selectedDate), [state, selectedDate]);
  const clashAlerts = useMemo(() => computeClashAlerts(state, selectedDate), [state, selectedDate]);
  const urgentCount = useMemo(() => clashAlerts.filter((a) => a.severity === 'urgent').length, [clashAlerts]);
  const warningCount = useMemo(() => clashAlerts.filter((a) => a.severity === 'warning').length, [clashAlerts]);
  const infoCount = useMemo(() => clashAlerts.filter((a) => a.severity === 'info').length, [clashAlerts]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.schools.filter((s) => {
      if (transportFilter !== 'ALL' && s.transportMode !== transportFilter) return false;
      if (!q) return true;
      return (
        s.bookingRef.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.assignedRep.toLowerCase().includes(q) ||
        s.partyLeaderName.toLowerCase().includes(q)
      );
    });
  }, [state.schools, searchQuery, transportFilter]);

  const runSheetEvents = useMemo(() => {
    return state.events
      .filter((e) => e.date === selectedDate)
      .filter((e) => runSheetCat === 'ALL' || e.category === runSheetCat)
      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.bookingRef.localeCompare(b.bookingRef));
  }, [state.events, selectedDate, runSheetCat]);

  const schoolByRef = useMemo(
    () => new Map(state.schools.map((s) => [s.bookingRef, s])),
    [state.schools]
  );

  // Ski Rep lands on the visual Hub Tiles Home screen
  if (role === 'ski_rep') {
    const school = state.schools.find((s) => s.bookingRef === skiRepSchoolRef) || state.schools[0];
    return (
      <RepHubTilesHome
        school={school}
        onJumpToHub={(tab) => onJumpToHub(tab)}
        onChangeSchool={onChangeSkiRepSchool}
      />
    );
  }

  // Party Leader lands directly on My School (zero KPI strip, zero Clash Alerts)
  if (role === 'party_leader') {
    const activeRef = selectedSchoolRef || skiRepSchoolRef;
    const school = state.schools.find((s) => s.bookingRef === activeRef) || state.schools[0];

    return (
      <SchoolMasterProfile
        state={state}
        school={school}
        role={role}
        onOpenTimetablePdf={onOpenTimetablePdf}
      />
    );
  }

  // Resort Manager inspecting an individual School Master Profile
  if (selectedSchoolRef) {
    const school = state.schools.find((s) => s.bookingRef === selectedSchoolRef);
    if (school) {
      return (
        <SchoolMasterProfile
          state={state}
          school={school}
          role={role}
          onBack={() => onSelectSchool(null)}
          onOpenTimetablePdf={onOpenTimetablePdf}
          onReconcilePax={onReconcilePax}
        />
      );
    }
  }

  // Resort Manager Default: Bookings (Master Bookings List + Secondary Today Run-Sheet)
  return (
    <div className="space-y-4">
      {/* Page Title & Secondary Tab Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HOTEL UAPPALA SESTRIERE · DECEMBER 2026 RESORT OPERATIONS
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            {managerSubView === 'bookings_list' ? 'Master Bookings Register' : 'Today Run-Sheet'}
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Bookings view mode"
          className="inline-flex rounded-[5px] border border-[#343739] overflow-hidden bg-white"
        >
          <button
            type="button"
            role="tab"
            aria-selected={managerSubView === 'bookings_list'}
            onClick={() => setManagerSubView('bookings_list')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer whitespace-nowrap transition-colors ${
              managerSubView === 'bookings_list'
                ? 'bg-[#1F3C47] text-white'
                : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Bookings List
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={managerSubView === 'today_runsheet'}
            onClick={() => setManagerSubView('today_runsheet')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer whitespace-nowrap transition-colors ${
              managerSubView === 'today_runsheet'
                ? 'bg-[#5AC5F1] text-white'
                : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Today Run-Sheet
          </button>
        </div>
      </div>

      {/* Resort-Wide KPI Strip (Resort Manager ONLY) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="manager-kpi-strip">
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-3.5">
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
            Active Groups
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-[28px] text-[#111B19] leading-none tabular-nums">
              {kpis.totalGroups}
            </span>
            <span className="text-xs text-[#54595F] tabular-nums">
              ({kpis.activeGroupsOnDate} in-resort {formatDateShort(selectedDate)})
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-3.5">
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
            Total Guests In-Resort
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-[28px] text-[#111B19] leading-none tabular-nums">
              {kpis.totalGuestsInResort}
            </span>
            <span className="text-xs text-[#54595F]">{formatDateShort(selectedDate)}</span>
          </div>
        </div>

        <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-3.5">
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
            Peak Daily Covers
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-[28px] text-[#1F3C47] leading-none tabular-nums">
              {kpis.peakDailyCovers.toLocaleString()}
            </span>
            <span className="text-xs text-[#54595F]">{formatDateShort(kpis.peakDailyDate)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setClashesExpanded((v) => !v)}
          className={`text-left border rounded-[6px] p-3.5 cursor-pointer transition-colors ${
            kpis.openClashAlerts > 0
              ? 'bg-[#FEF2F2] border-[#CF2E2E]/35 hover:border-[#CF2E2E]'
              : 'bg-[#ECFDF5] border-[#16A34A]/35 hover:border-[#16A34A]'
          }`}
        >
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
            Open Clash Alerts
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`font-display text-[28px] leading-none tabular-nums ${
                kpis.openClashAlerts > 0 ? 'text-[#CF2E2E]' : 'text-[#16A34A]'
              }`}
            >
              {kpis.openClashAlerts}
            </span>
            <span className="text-xs text-[#54595F] tabular-nums">
              {urgentCount} urgent · {warningCount} warnings
            </span>
          </div>
        </button>
      </div>

      {/* Collapsible Automated Operational Clash Alerts Panel (Resort Manager ONLY) */}
      <section
        aria-label="Automated Operational Clash Alerts"
        data-testid="manager-clash-panel"
        className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setClashesExpanded((v) => !v)}
          aria-expanded={clashesExpanded}
          className="w-full px-4 py-2.5 bg-[#1F3C47] text-white flex flex-wrap items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-2">
            {clashesExpanded ? <ChevronDown className="w-4 h-4 text-[#5AC5F1]" /> : <ChevronRight className="w-4 h-4 text-[#5AC5F1]" />}
            <AlertTriangle className="w-4 h-4 text-[#5AC5F1]" />
            <span className="font-ui text-xs font-bold uppercase tracking-[0.6px]">
              Automated Operational Clash Alerts ({kpis.openClashAlerts} clashes{infoCount > 0 ? ` · ${infoCount} reminder` : ''})
            </span>
            {urgentCount > 0 && (
              <span className="px-2 py-0.5 rounded-[4px] bg-[#CF2E2E] text-white font-ui text-[10px] font-bold uppercase tabular-nums">
                {urgentCount} Urgent
              </span>
            )}
            {warningCount > 0 && (
              <span className="px-2 py-0.5 rounded-[4px] bg-[#D97706] text-white font-ui text-[10px] font-bold uppercase tabular-nums">
                {warningCount} Warnings
              </span>
            )}
          </div>
          <span className="font-ui text-[11px] font-bold uppercase tracking-[0.5px] text-[#5AC5F1]">
            {clashesExpanded ? 'Collapse' : 'Expand Alerts'}
          </span>
        </button>

        {clashesExpanded && (
          <div className="divide-y divide-[#E6E6E6]">
            {clashAlerts.length === 0 ? (
              <div className="p-4 text-xs text-[#16A34A] font-semibold">
                All cross-hub schedules, meals, ski shop slots, and rep allocations are clear on {formatDateShort(selectedDate)}.
              </div>
            ) : (
              clashAlerts.map((alert) => {
                const badgeStyle =
                  alert.severity === 'urgent'
                    ? 'bg-[#FEF2F2] text-[#CF2E2E] border-[#CF2E2E]/30'
                    : alert.severity === 'warning'
                    ? 'bg-[#FFFBEB] text-[#D97706] border-[#D97706]/30'
                    : 'bg-[#E9FFFF] text-[#1F3C47] border-[#5AC5F1]/40';

                return (
                  <div
                    key={alert.id}
                    className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 hover:bg-[#F2FBFA]/60 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] border font-ui text-[10px] font-bold uppercase ${badgeStyle}`}
                        >
                          {alert.severity}
                        </span>
                        <span className="font-semibold text-[#111B19]">{alert.title}</span>
                      </div>
                      <p className="text-[#54595F]">{alert.detail}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {alert.reconcileRef && (
                        <button
                          type="button"
                          onClick={() => onReconcilePax(alert.reconcileRef!)}
                          className="min-h-[34px] px-3 py-1 rounded-[4px] bg-[#CF2E2E] text-white hover:bg-[#1F3C47] font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
                        >
                          {alert.actionLabel || 'Reconcile'}
                        </button>
                      )}
                      {!alert.reconcileRef && (
                        <button
                          type="button"
                          onClick={() => onJumpToHub(alert.targetTab, alert.targetSubTab, alert.date)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-[4px] bg-white border border-[#343739] text-[#343739] hover:bg-[#5AC5F1] hover:text-white hover:border-[#5AC5F1] font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
                        >
                          {alert.actionLabel || 'Resolve'}
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* SUB-VIEW A: MASTER BOOKINGS TABLE (DEFAULT) */}
      {managerSubView === 'bookings_list' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          {/* Filter Bar */}
          <div className="px-4 py-3 bg-[#F2FBFA] border-b border-[#DCE6E9] flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[220px] max-w-[380px]">
              <Search className="w-4 h-4 text-[#54595F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Booking Ref, School, Rep, or Party Leader..."
                aria-label="Search bookings"
                className="w-full h-[38px] pl-9 pr-3 rounded-[5px] bg-white border border-[#CFE0E5] text-xs text-[#111B19] focus-visible:outline-2 focus-visible:outline-[#5AC5F1]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'Air', 'Coach'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTransportFilter(mode)}
                  className={`min-h-[36px] px-3 py-1 rounded-[4px] font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer border ${
                    transportFilter === mode
                      ? 'bg-[#1F3C47] text-white border-[#1F3C47]'
                      : 'bg-white text-[#343739] border-[#D4DFE2] hover:bg-[#E9FFFF]'
                  }`}
                >
                  {mode === 'ALL' ? `All Groups (${state.schools.length})` : mode}
                </button>
              ))}
            </div>
          </div>

          {/* 11-Column Monday.com-Style Master Bookings Table */}
          <div className="overflow-x-auto ops-scroll">
            <table className="w-full text-left border-collapse text-xs min-w-[1160px]">
              <thead>
                <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                  <th className="py-2.5 px-3">Booking Ref</th>
                  <th className="py-2.5 px-3">School / Group Name</th>
                  <th className="py-2.5 px-3">Arrival Date</th>
                  <th className="py-2.5 px-3">Arrival Time</th>
                  <th className="py-2.5 px-3">Departure Date</th>
                  <th className="py-2.5 px-3">Departure Time</th>
                  <th className="py-2.5 px-3">PAX</th>
                  <th className="py-2.5 px-3">Transport</th>
                  <th className="py-2.5 px-3">Allocated Rep(s)</th>
                  <th className="py-2.5 px-3">Dietary &amp; Space Flags</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E6E6]">
                {filteredSchools.map((school) => {
                  const severeCount = school.dietaryAlerts
                    .filter((d) => d.severity === 'severe')
                    .reduce((acc, d) => acc + d.count, 0);
                  const paxMismatch =
                    !school.isNonSchoolGroup &&
                    (school.pax.skiHire !== school.pax.master ||
                      school.pax.mealCount !== school.pax.master);
                  const repMissing =
                    !school.isNonSchoolGroup &&
                    (!school.assignedRep || school.assignedRep.toLowerCase() === 'unassigned');

                  return (
                    <tr
                      key={school.bookingRef}
                      className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/50 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-ui font-bold text-[#1F3C47] tabular-nums whitespace-nowrap">
                        {school.bookingRef}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectSchool(school.bookingRef)}
                          className="text-left font-semibold text-[#111B19] hover:text-[#1F3C47] hover:underline cursor-pointer"
                        >
                          {school.name}
                        </button>
                        <div className="text-[11px] text-[#54595F]">PL: {school.partyLeaderName}</div>
                      </td>
                      <td className="py-2.5 px-3 font-ui font-medium text-[#111B19] whitespace-nowrap">
                        {formatDateShort(school.arrivalDate)}
                      </td>
                      <td className="py-2.5 px-3 font-ui font-bold text-[#111B19] tabular-nums whitespace-nowrap">
                        {school.arrivalTime}
                      </td>
                      <td className="py-2.5 px-3 font-ui font-medium text-[#111B19] whitespace-nowrap">
                        {formatDateShort(school.departureDate)}
                      </td>
                      <td className="py-2.5 px-3 font-ui font-bold text-[#111B19] tabular-nums whitespace-nowrap">
                        {school.departureTime}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-ui font-bold text-[#111B19] tabular-nums">
                          {school.pax.master}
                        </div>
                        <div className="text-[10px] text-[#54595F] tabular-nums">
                          {school.pax.pupils}P / {school.pax.adults}A
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                            school.transportMode === 'Coach'
                              ? 'bg-[#FFFBEB] text-[#B45309] border border-[#D97706]/30'
                              : 'bg-[#E9FFFF] text-[#1F3C47] border border-[#5AC5F1]/40'
                          }`}
                        >
                          {school.transportMode}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {repMissing ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#FEF2F2] text-[#CF2E2E] font-ui text-[10px] font-bold uppercase">
                            <ShieldAlert className="w-3 h-3" /> Unassigned
                          </span>
                        ) : (
                          <div>
                            <div className="font-semibold text-[#111B19]">{school.assignedRep}</div>
                            <div className="text-[10px] text-[#54595F] tabular-nums">{school.repPhone}</div>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {severeCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[4px] bg-[#FEF2F2] text-[#CF2E2E] border border-[#CF2E2E]/25 font-ui text-[10px] font-bold uppercase">
                              {severeCount} Severe Allergy
                            </span>
                          )}
                          {paxMismatch && (
                            <span className="px-2 py-0.5 rounded-[4px] bg-[#FFFBEB] text-[#D97706] border border-[#D97706]/30 font-ui text-[10px] font-bold uppercase">
                              PAX Mismatch
                            </span>
                          )}
                          {severeCount === 0 && !paxMismatch && (
                            <span className="text-[#54595F] text-[11px]">
                              {school.dietaryAlerts.length > 0
                                ? `${school.dietaryAlerts.length} dietary note${school.dietaryAlerts.length > 1 ? 's' : ''}`
                                : 'Standard'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectSchool(school.bookingRef)}
                            aria-label={`Open profile for ${school.name}`}
                            className="px-2.5 py-1.5 rounded-[4px] bg-white border border-[#343739] text-[#343739] hover:bg-[#1F3C47] hover:text-white font-ui text-[10px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors"
                          >
                            Open Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenTimetablePdf(school.bookingRef)}
                            aria-label={`Open Timetable PDF for ${school.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-[10px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors"
                          >
                            <FileDown className="w-3 h-3" />
                            Timetable PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-VIEW B: TODAY RUN-SHEET (SECONDARY TAB, 5 STRICTLY SEPARATE CATEGORIES) */}
      {managerSubView === 'today_runsheet' && (
        <div className="space-y-3">
          {/* Date Selector Strip (Landscape / Desktop only; Portrait Mobile uses swipe carousel) */}
          {!isPortraitMobile && (
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-2.5 overflow-x-auto ops-scroll">
              <div className="flex items-center gap-1.5 min-w-max">
                {RESORT_DATES.map((d) => {
                  const { weekday, dayNum, month } = formatDateCompact(d);
                  const isSelected = d === selectedDate;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onSelectDate(d)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-[4px] border text-center cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#1F3C47] text-white border-[#1F3C47]'
                          : 'bg-[#F2FBFA] text-[#343739] border-[#DCE6E9] hover:bg-[#E9FFFF]'
                      }`}
                    >
                      <div className="font-ui text-[10px] uppercase tracking-[0.5px] opacity-80">
                        {weekday}
                      </div>
                      <div className="font-ui text-xs font-bold tabular-nums">
                        {dayNum} {month}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5 Strictly Separate Category Filters */}
          <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
            <div className="px-4 py-3 bg-[#F2FBFA] border-b border-[#DCE6E9] flex flex-wrap items-center justify-between gap-2">
              <div className="font-ui text-xs font-bold uppercase tracking-[0.6px] text-[#1F3C47]">
                {formatDateShort(selectedDate)} · {runSheetEvents.length} Scheduled Movements
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRunSheetCat('ALL')}
                  className={`min-h-[34px] px-2.5 py-1 rounded-[4px] font-ui text-[11px] font-bold uppercase cursor-pointer border ${
                    runSheetCat === 'ALL'
                      ? 'bg-[#1F3C47] text-white border-[#1F3C47]'
                      : 'bg-white text-[#343739] border-[#D4DFE2]'
                  }`}
                >
                  All
                </button>
                {RUNSHEET_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRunSheetCat(cat)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-[4px] font-ui text-[11px] font-bold uppercase cursor-pointer border ${
                      runSheetCat === cat
                        ? 'bg-[#5AC5F1] text-white border-[#5AC5F1]'
                        : 'bg-white text-[#343739] border-[#D4DFE2] hover:bg-[#E9FFFF]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {isPortraitMobile ? (
              <div className="p-3">
                <MobileDaySwipeCarousel
                  dates={RESORT_DATES}
                  selectedDate={selectedDate}
                  onChangeDate={onSelectDate}
                  scopeKey={`runsheet-${runSheetCat}`}
                  ariaLabel="Run-sheet days"
                  testIdPrefix="runsheet-swipe"
                  renderDay={(dayDate, dayIdx) => {
                    const dayItems = state.events
                      .filter((e) => e.date === dayDate)
                      .filter((e) => runSheetCat === 'ALL' || e.category === runSheetCat)
                      .sort(
                        (a, b) =>
                          a.startTime.localeCompare(b.startTime) ||
                          a.bookingRef.localeCompare(b.bookingRef)
                      );
                    return (
                      <div>
                        <div className="bg-[#F2FBFA] px-2.5 py-1.5 border-b border-[#E6E6E6] flex items-center justify-between gap-2">
                          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
                            {formatDateShort(dayDate)} · Day {dayIdx + 1} of {RESORT_DATES.length}
                          </span>
                          <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                            {dayItems.length} {dayItems.length === 1 ? 'movement' : 'movements'}
                          </span>
                        </div>
                        {dayItems.length === 0 ? (
                          <div className="p-4 text-xs text-center text-[#54595F]">
                            No {runSheetCat === 'ALL' ? '' : `${runSheetCat} `}movements on{' '}
                            {formatDateShort(dayDate)}.
                          </div>
                        ) : (
                          <div className="divide-y divide-[#E6E6E6]">
                            {dayItems.map((ev) => {
                              const school = schoolByRef.get(ev.bookingRef);
                              return (
                                <div
                                  key={ev.id}
                                  className="flex items-stretch gap-2.5 px-2.5 py-2 bg-white even:bg-[#F2FBFA]/55"
                                >
                                  <div className="w-[84px] shrink-0 border-r border-[#DCE6E9] pr-2 flex flex-col justify-center gap-1">
                                    <span className="font-ui text-[11px] font-bold text-[#111B19] tabular-nums leading-none whitespace-nowrap">
                                      {ev.startTime}
                                      {ev.endTime ? `–${ev.endTime}` : ''}
                                    </span>
                                    <span
                                      className={`self-start inline-block px-1.5 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase tracking-[0.4px] leading-none ${CATEGORY_BADGE_STYLES[ev.category]}`}
                                    >
                                      {ev.category}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                    <div className="flex items-start justify-between gap-1.5">
                                      <div className="text-[12px] font-semibold text-[#111B19] leading-tight">
                                        {ev.title}
                                      </div>
                                      <span
                                        className={`inline-block px-1.5 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase leading-none shrink-0 ${
                                          ev.status === 'TBC'
                                            ? 'bg-[#FFFBEB] text-[#D97706]'
                                            : 'bg-[#ECFDF5] text-[#16A34A]'
                                        }`}
                                      >
                                        {ev.status}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => onSelectSchool(ev.bookingRef)}
                                      className="self-start text-[11px] font-semibold text-[#1F3C47] hover:underline cursor-pointer"
                                    >
                                      {ev.bookingRef} · {school?.shortName || ev.bookingRef}
                                    </button>
                                    <div className="text-[11px] text-[#54595F] leading-tight">
                                      {ev.location}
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
              </div>
            ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3 w-[105px]">Time</th>
                    <th className="py-2.5 px-3 w-[95px]">Category</th>
                    <th className="py-2.5 px-3 w-[180px]">School</th>
                    <th className="py-2.5 px-3">Event &amp; Venue</th>
                    <th className="py-2.5 px-3 w-[85px] text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {runSheetEvents.map((ev) => {
                    const school = schoolByRef.get(ev.bookingRef);
                    return (
                      <tr key={ev.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                        <td className="py-2 px-3 font-ui font-bold text-[#111B19] tabular-nums whitespace-nowrap">
                          {ev.startTime}
                          {ev.endTime ? `–${ev.endTime}` : ''}
                        </td>
                        <td className="py-2 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase tracking-[0.4px] ${CATEGORY_BADGE_STYLES[ev.category]}`}
                          >
                            {ev.category}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => onSelectSchool(ev.bookingRef)}
                            className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                          >
                            {ev.bookingRef} · {school?.shortName || ev.bookingRef}
                          </button>
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-[#111B19]">{ev.title}</div>
                          <div className="text-[#54595F]">{ev.location}</div>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                              ev.status === 'TBC'
                                ? 'bg-[#FFFBEB] text-[#D97706]'
                                : 'bg-[#ECFDF5] text-[#16A34A]'
                            }`}
                          >
                            {ev.status}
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
