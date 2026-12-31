import React, { useMemo, useState } from 'react';
import {
  Bus,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Train,
} from 'lucide-react';
import {
  DEFAULT_SKI_REP_NAME,
  OpsState,
  TravelSubTab,
  UserRole,
} from '../types/ops';
import { formatDateShort } from '../utils/opsEngine';
import { useViewportMode } from '../hooks/useViewportMode';

interface TravelHubViewProps {
  state: OpsState;
  role: UserRole;
  initialSubTab?: TravelSubTab;
  scopedSchoolRef?: string;
  onJumpToSchool: (bookingRef: string) => void;
}

export const TravelHubView: React.FC<TravelHubViewProps> = ({
  state,
  role,
  initialSubTab = 'uk_to_resort',
  scopedSchoolRef,
  onJumpToSchool,
}) => {
  const { isPortraitMobile } = useViewportMode();
  const [subTab, setSubTab] = useState<TravelSubTab>(initialSubTab);

  const isSkiRep = role === 'ski_rep';
  const isPartyLeader = role === 'party_leader';

  const schoolByRef = useMemo(
    () => new Map(state.schools.map((s) => [s.bookingRef, s])),
    [state.schools]
  );

  const matchesScope = (bookingRef: string) => {
    if ((isPartyLeader || isSkiRep) && scopedSchoolRef) return bookingRef === scopedSchoolRef;
    return true;
  };

  const ukToResortTransfers = useMemo(
    () =>
      state.transfers
        .filter((t) => t.direction === 'Inbound' && matchesScope(t.bookingRef))
        .sort((a, b) => a.date.localeCompare(b.date) || a.pickupTime.localeCompare(b.pickupTime)),
    [state.transfers, isPartyLeader, isSkiRep, scopedSchoolRef]
  );

  const resortToUkTransfers = useMemo(
    () =>
      state.transfers
        .filter((t) => t.direction === 'Outbound' && matchesScope(t.bookingRef))
        .sort((a, b) => a.date.localeCompare(b.date) || a.pickupTime.localeCompare(b.pickupTime)),
    [state.transfers, isPartyLeader, isSkiRep, scopedSchoolRef]
  );

  const excursionShuttles = useMemo(
    () =>
      state.transfers
        .filter((t) => t.direction === 'Excursion' && matchesScope(t.bookingRef))
        .sort((a, b) => a.date.localeCompare(b.date) || a.pickupTime.localeCompare(b.pickupTime)),
    [state.transfers, isPartyLeader, isSkiRep, scopedSchoolRef]
  );

  const subTabs: { id: TravelSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    isPartyLeader
      ? [
          { id: 'uk_to_resort', label: 'UK to Resort', icon: Bus },
          { id: 'resort_to_uk', label: 'Resort to UK', icon: Bus },
          { id: 'excursions', label: 'Excursions & Shuttles', icon: Navigation },
        ]
      : [
          { id: 'uk_to_resort', label: 'UK to Resort', icon: Bus },
          { id: 'resort_to_uk', label: 'Resort to UK', icon: Bus },
          { id: 'excursions', label: 'Excursions & Shuttles', icon: Navigation },
          { id: 'rep_travel', label: isSkiRep ? 'My Travel' : 'Rep Travel', icon: Train },
        ];

  const visibleReps = useMemo(
    () =>
      isSkiRep
        ? state.reps.filter(
            (r) => r.name.toLowerCase() === DEFAULT_SKI_REP_NAME.toLowerCase()
          )
        : state.reps,
    [state.reps, isSkiRep]
  );

  const activeDirectionTransfers =
    subTab === 'uk_to_resort' ? ukToResortTransfers : resortToUkTransfers;
  const activeDirectionLabel = subTab === 'uk_to_resort' ? 'UK to Resort' : 'Resort to UK';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HUB 5 · TRAVEL CATEGORY ONLY — AIRPORTS, COACHES &amp; SHUTTLES
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            Travel
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Travel hub sections"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto"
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
                className={`min-h-[40px] inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-[5px] border font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors ${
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

      {/* SUB-TABS 1 & 2: UK TO RESORT / RESORT TO UK (ZERO COACH ARRIVED BUTTONS) */}
      {(subTab === 'uk_to_resort' || subTab === 'resort_to_uk') && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
            <h2 className="font-display text-[20px] text-[#111B19]">
              {activeDirectionLabel} Transfers
            </h2>
            <p className="text-xs text-[#54595F]">
              Flights, ferry refs, hold bags, airport coach park walking instructions, Italian coach suppliers (Garofalo / Furno), and Verified Departure Overrides
            </p>
          </div>

          {isPortraitMobile ? (
            <div className="divide-y divide-[#E6E6E6]">
              {activeDirectionTransfers.map((tr) => {
                const school = schoolByRef.get(tr.bookingRef);
                if (!school) return null;

                return (
                  <div key={tr.id} className="p-3.5 space-y-2.5 text-xs even:bg-[#F2FBFA]/55">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                              tr.direction === 'Inbound'
                                ? 'bg-[#E9FFFF] text-[#1F3C47] border border-[#5AC5F1]/40'
                                : 'bg-[#1F3C47] text-white'
                            }`}
                          >
                            {tr.direction === 'Inbound' ? 'UK to Resort' : 'Resort to UK'}
                          </span>
                          <span className="font-ui font-bold text-[#1F3C47]">
                            {formatDateShort(tr.date)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJumpToSchool(tr.bookingRef)}
                          className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left mt-1 block"
                        >
                          {tr.bookingRef} · {school.shortName}{' '}
                          <span className="font-normal text-[#54595F] tabular-nums">
                            ({school.pax.master} pax)
                          </span>
                        </button>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-ui text-[9px] font-bold uppercase text-[#54595F]">
                          Pickup
                        </div>
                        <div className="font-ui font-bold text-base text-[#111B19] tabular-nums">
                          {tr.pickupTime}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="font-semibold text-[#111B19]">{tr.route}</div>
                      {tr.flightCode && (
                        <div className="text-[11px] text-[#343739] font-ui tabular-nums">
                          Flight: <strong>{tr.flightCode}</strong>
                          {tr.flightTime ? ` · ${tr.flightTime}` : ''}
                          {tr.flightRefs && tr.flightRefs.length > 0
                            ? ` · PNRs: ${tr.flightRefs.join(', ')}`
                            : ''}
                        </div>
                      )}
                      {tr.ferryRef && (
                        <div className="text-[11px] text-[#343739] font-ui">
                          Ferry Ref: <strong>{tr.ferryRef}</strong>
                        </div>
                      )}
                      {tr.airportWalkInstructions && (
                        <div className="text-[11px] text-[#54595F] flex items-start gap-1">
                          <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-[#5AC5F1]" />
                          <span>{tr.airportWalkInstructions}</span>
                        </div>
                      )}
                      {tr.travisOverrideNote && (
                        <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-[4px] bg-[#ECFDF5] border border-[#16A34A]/30 text-[#15803D] text-[11px] font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>Verified Departure Override: {tr.travisOverrideNote}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-2.5 rounded-[4px] bg-white border border-[#E6E6E6] space-y-1 text-[11px]">
                      <div className="font-semibold text-[#111B19]">
                        {tr.operator} · <span className="font-normal text-[#54595F]">{tr.vehicleSize}</span>
                      </div>
                      <div className="text-[#1F3C47] font-medium">
                        {tr.driverName} · <span className="font-ui tabular-nums">{tr.driverPhone}</span>
                      </div>
                      <div className="text-[#54595F]">Hold Bags: {tr.bagsSummary}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs min-w-[960px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Date &amp; Pickup</th>
                    <th className="py-2.5 px-3">School</th>
                    <th className="py-2.5 px-3">Route, Flights / Ferry &amp; Airport Walk Notes</th>
                    <th className="py-2.5 px-3">Supplier, Vehicle &amp; Driver</th>
                    <th className="py-2.5 px-3">Hold Bags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {activeDirectionTransfers.map((tr) => {
                    const school = schoolByRef.get(tr.bookingRef);
                    if (!school) return null;

                    return (
                        <tr key={tr.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                          <td className="py-2.5 px-3 align-top whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                                tr.direction === 'Inbound'
                                  ? 'bg-[#E9FFFF] text-[#1F3C47] border border-[#5AC5F1]/40'
                                  : 'bg-[#1F3C47] text-white'
                              }`}
                            >
                              {tr.direction === 'Inbound' ? 'UK to Resort' : 'Resort to UK'}
                            </span>
                          </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="font-ui font-bold text-[#1F3C47]">{formatDateShort(tr.date)}</div>
                          <div className="font-ui font-bold text-[#111B19] text-sm tabular-nums">
                            {tr.pickupTime}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onJumpToSchool(tr.bookingRef)}
                            className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                          >
                            {tr.bookingRef} · {school.shortName}
                          </button>
                          <div className="text-[11px] text-[#54595F] tabular-nums">{school.pax.master} pax</div>
                        </td>

                        <td className="py-2.5 px-3 align-top space-y-1">
                          <div className="font-semibold text-[#111B19]">{tr.route}</div>
                          {tr.flightCode && (
                            <div className="text-[11px] text-[#343739] font-ui tabular-nums">
                              Flight: <strong>{tr.flightCode}</strong>
                              {tr.flightTime ? ` · ${tr.flightTime}` : ''}
                              {tr.flightRefs && tr.flightRefs.length > 0
                                ? ` · PNRs: ${tr.flightRefs.join(', ')}`
                                : ''}
                            </div>
                          )}
                          {tr.ferryRef && (
                            <div className="text-[11px] text-[#343739] font-ui">
                              Ferry Ref: <strong>{tr.ferryRef}</strong>
                            </div>
                          )}
                          {tr.airportWalkInstructions && (
                            <div className="text-[11px] text-[#54595F] inline-flex items-start gap-1">
                              <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-[#5AC5F1]" />
                              <span>{tr.airportWalkInstructions}</span>
                            </div>
                          )}
                          {tr.travisOverrideNote && (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#ECFDF5] border border-[#16A34A]/30 text-[#15803D] text-[11px] font-semibold">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              Verified Departure Override: {tr.travisOverrideNote}
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="font-semibold text-[#111B19]">{tr.operator}</div>
                          <div className="text-[11px] text-[#54595F]">{tr.vehicleSize}</div>
                          <div className="text-[11px] text-[#1F3C47] font-medium mt-0.5">
                            {tr.driverName} · <span className="font-ui tabular-nums">{tr.driverPhone}</span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top text-[#54595F] whitespace-nowrap">
                          {tr.bagsSummary}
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

      {/* SUB-TAB 2: EXCURSION & INTER-RESORT SHUTTLES */}
      {subTab === 'excursions' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
            <h2 className="font-display text-[20px] text-[#111B19]">
              Excursion &amp; Inter-Resort Shuttles
            </h2>
            <p className="text-xs text-[#54595F]">
              Montgenevre day trip coaches, Borgata Torchlight Descent return shuttles, and Sauze di Cesana winter activity transfers
            </p>
          </div>

          {isPortraitMobile ? (
            <div className="divide-y divide-[#E6E6E6]">
              {excursionShuttles.length === 0 ? (
                <div className="py-6 px-4 text-center text-xs text-[#54595F]">
                  No excursion shuttles scheduled for the selected school scope.
                </div>
              ) : (
                excursionShuttles.map((tr) => {
                  const school = schoolByRef.get(tr.bookingRef);
                  if (!school) return null;
                  return (
                    <div key={tr.id} className="p-3.5 space-y-2 text-xs even:bg-[#F2FBFA]/55">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-ui font-bold text-[#111B19] tabular-nums">
                            {formatDateShort(tr.date)} · {tr.pickupTime}
                          </div>
                          <div className="font-semibold text-[#1F3C47] mt-0.5">
                            {tr.bookingRef} · {school.shortName} ({school.pax.master} pax)
                          </div>
                        </div>
                        {(!isSkiRep || tr.status !== 'Confirmed') && (
                          <span
                            className={`px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase shrink-0 ${
                              tr.status === 'TBC'
                                ? 'bg-[#FFFBEB] text-[#D97706]'
                                : 'bg-[#ECFDF5] text-[#16A34A]'
                            }`}
                          >
                            {tr.status}
                          </span>
                        )}
                      </div>

                      <div className="font-semibold text-[#111B19]">{tr.route}</div>
                      <div className="text-[11px] text-[#54595F]">{tr.bagsSummary}</div>

                      <div className="p-2.5 rounded-[4px] bg-white border border-[#E6E6E6] space-y-0.5 text-[11px]">
                        <div className="font-medium text-[#111B19]">
                          {tr.operator} · <span className="text-[#54595F]">{tr.vehicleSize}</span>
                        </div>
                        <div className="text-[#1F3C47]">
                          {tr.driverName} · <span className="font-ui tabular-nums">{tr.driverPhone}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="overflow-x-auto ops-scroll">
              <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                <thead>
                  <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                    <th className="py-2.5 px-3">Date &amp; Pickup</th>
                    <th className="py-2.5 px-3">School</th>
                    <th className="py-2.5 px-3">Shuttle / Excursion Route</th>
                    <th className="py-2.5 px-3">Supplier &amp; Vehicle</th>
                    <th className="py-2.5 px-3">Driver</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E6]">
                  {excursionShuttles.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 px-4 text-center text-[#54595F]">
                        No excursion shuttles scheduled for the selected school scope.
                      </td>
                    </tr>
                  ) : (
                    excursionShuttles.map((tr) => {
                      const school = schoolByRef.get(tr.bookingRef);
                      if (!school) return null;
                      return (
                        <tr key={tr.id} className="even:bg-[#F2FBFA]/55 hover:bg-[#E9FFFF]/40">
                          <td className="py-2.5 px-3 font-ui font-bold tabular-nums whitespace-nowrap">
                            {formatDateShort(tr.date)} · {tr.pickupTime}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#111B19] whitespace-nowrap">
                            {tr.bookingRef} · {school.shortName} ({school.pax.master} pax)
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#111B19]">{tr.route}</div>
                            <div className="text-[11px] text-[#54595F]">{tr.bagsSummary}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-[#111B19]">{tr.operator}</div>
                            <div className="text-[11px] text-[#54595F]">{tr.vehicleSize}</div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div>{tr.driverName}</div>
                            <div className="text-[11px] text-[#54595F] font-ui tabular-nums">{tr.driverPhone}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            {(!isSkiRep || tr.status !== 'Confirmed') && (
                              <span
                                className={`px-2 py-0.5 rounded-[4px] font-ui text-[10px] font-bold uppercase ${
                                  tr.status === 'TBC'
                                    ? 'bg-[#FFFBEB] text-[#D97706]'
                                    : 'bg-[#ECFDF5] text-[#16A34A]'
                                }`}
                              >
                                {tr.status}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: MY TRAVEL / REP TRAVEL */}
      {subTab === 'rep_travel' && !isPartyLeader && (
        <div className="space-y-4">
          {isSkiRep ? (
            visibleReps.map((rep) => {
              const parseLeg = (raw: string) => {
                const [dateRaw, restRaw = ''] = raw.split('·').map((s) => s.trim());
                const timeMatch = restRaw.match(/^(\d{2}:\d{2})\s+(.*)$/);
                const time = timeMatch ? timeMatch[1] : '';
                const afterTime = timeMatch ? timeMatch[2] : restRaw;
                const noteMatch = afterTime.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
                const route = noteMatch ? noteMatch[1].trim() : afterTime.trim();
                const transport = noteMatch ? noteMatch[2].trim() : '';
                return { date: dateRaw || raw, time, route, transport };
              };

              const inboundLeg = parseLeg(rep.stationTransferIn);
              const outboundLeg = parseLeg(rep.stationTransferOut);

              return (
                <div key={rep.id} className="space-y-3" data-testid="my-travel-cards">
                  {/* Compact Rep Identity Strip */}
                  <div className="bg-white border border-[#DCE6E9] rounded-[6px] px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#111B19]">{rep.name}</span>
                    <span className="font-ui tabular-nums text-[11px] text-[#54595F] inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#5AC5F1]" /> {rep.phone}
                    </span>
                  </div>

                  {/* Two Clearly Separated Journey Cards: UK to Resort (Inbound) & Resort to UK (Outbound) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {/* Inbound Card: UK to Resort */}
                    <div
                      data-testid="my-travel-inbound-card"
                      className="bg-white border border-[#5AC5F1]/60 rounded-[6px] overflow-hidden shadow-[0_2px_10px_rgba(31,60,71,0.05)]"
                    >
                      <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[10px] font-bold uppercase tracking-[0.5px]">
                            Inbound
                          </span>
                          <h2 className="font-display text-[19px] text-[#111B19] leading-tight">
                            UK to Resort
                          </h2>
                        </div>
                        <Train className="w-4 h-4 text-[#1F3C47] shrink-0" />
                      </div>
                      <div className="p-4 space-y-3 text-xs">
                        <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#E6E6E6]">
                          <div>
                            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                              Travel Date
                            </div>
                            <div className="font-ui text-sm font-bold text-[#1F3C47] mt-0.5">
                              {inboundLeg.date}
                            </div>
                          </div>
                          {inboundLeg.time && (
                            <div className="text-right">
                              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                                Transfer Time
                              </div>
                              <div className="font-ui text-lg font-bold text-[#111B19] tabular-nums mt-0.5">
                                {inboundLeg.time}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                            Route
                          </div>
                          <div className="text-sm font-semibold text-[#111B19]">
                            {inboundLeg.route}
                          </div>
                        </div>
                        {inboundLeg.transport && (
                          <div className="px-3 py-2 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9] flex items-center justify-between gap-2">
                            <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                              Transfer / Service
                            </span>
                            <span className="font-semibold text-[#1F3C47]">
                              {inboundLeg.transport}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Outbound Card: Resort to UK */}
                    <div
                      data-testid="my-travel-outbound-card"
                      className="bg-white border border-[#1F3C47]/35 rounded-[6px] overflow-hidden shadow-[0_2px_10px_rgba(31,60,71,0.05)]"
                    >
                      <div className="px-4 py-3 bg-[#1F3C47] text-white flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-[4px] bg-[#5AC5F1] text-white font-ui text-[10px] font-bold uppercase tracking-[0.5px]">
                            Outbound
                          </span>
                          <h2 className="font-display text-[19px] text-white leading-tight">
                            Resort to UK
                          </h2>
                        </div>
                        <Train className="w-4 h-4 text-[#5AC5F1] shrink-0" />
                      </div>
                      <div className="p-4 space-y-3 text-xs">
                        <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#E6E6E6]">
                          <div>
                            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                              Travel Date
                            </div>
                            <div className="font-ui text-sm font-bold text-[#1F3C47] mt-0.5">
                              {outboundLeg.date}
                            </div>
                          </div>
                          {outboundLeg.time && (
                            <div className="text-right">
                              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                                Departure Time
                              </div>
                              <div className="font-ui text-lg font-bold text-[#111B19] tabular-nums mt-0.5">
                                {outboundLeg.time}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                            Route
                          </div>
                          <div className="text-sm font-semibold text-[#111B19]">
                            {outboundLeg.route}
                          </div>
                        </div>
                        {outboundLeg.transport && (
                          <div className="px-3 py-2 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9] flex items-center justify-between gap-2">
                            <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                              Transfer / Service
                            </span>
                            <span className="font-semibold text-[#1F3C47]">
                              {outboundLeg.transport}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            /* Resort Manager: All Reps Station Transfers */
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
              <div className="px-4 py-3 bg-[#E9FFFF] border-b border-[#CFEAF0]">
                <h2 className="font-display text-[20px] text-[#111B19]">
                  Rep Station Transfers (Oulx / Turin ↔ Hotel Uappala)
                </h2>
                <p className="text-xs text-[#54595F]">
                  December 2026 Select Ski Rep UK to Resort &amp; Resort to UK rail/shuttle logistics
                </p>
              </div>
              {isPortraitMobile ? (
                <div className="divide-y divide-[#E6E6E6]">
                  {visibleReps.map((rep) => (
                    <div key={rep.id} className="p-3.5 space-y-2 text-xs even:bg-[#F2FBFA]/55">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111B19]">{rep.name}</span>
                        <span className="font-ui tabular-nums text-[11px] text-[#54595F] inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#5AC5F1]" /> {rep.phone}
                        </span>
                      </div>
                      <div className="p-2 rounded-[4px] bg-[#E9FFFF]/60 border border-[#5AC5F1]/35 space-y-0.5">
                        <div className="font-ui font-bold uppercase text-[9.5px] tracking-[0.5px] text-[#1F3C47]">
                          Inbound · UK to Resort
                        </div>
                        <div className="text-[11px] text-[#111B19]">{rep.stationTransferIn}</div>
                      </div>
                      <div className="p-2 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9] space-y-0.5">
                        <div className="font-ui font-bold uppercase text-[9.5px] tracking-[0.5px] text-[#54595F]">
                          Outbound · Resort to UK
                        </div>
                        <div className="text-[11px] text-[#111B19]">{rep.stationTransferOut}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto ops-scroll">
                  <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                    <thead>
                      <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
                        <th className="py-2.5 px-3">Rep Name</th>
                        <th className="py-2.5 px-3">Phone</th>
                        <th className="py-2.5 px-3">UK to Resort (Oulx → Uappala)</th>
                        <th className="py-2.5 px-3">Resort to UK (Uappala → Oulx)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E6E6]">
                      {visibleReps.map((rep) => (
                        <tr key={rep.id} className="even:bg-[#F2FBFA]/55">
                          <td className="py-2.5 px-3 font-semibold text-[#111B19] whitespace-nowrap">
                            {rep.name}
                          </td>
                          <td className="py-2.5 px-3 font-ui tabular-nums text-[#54595F] whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-[#5AC5F1]" /> {rep.phone}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[#111B19]">{rep.stationTransferIn}</td>
                          <td className="py-2.5 px-3 text-[#111B19]">{rep.stationTransferOut}</td>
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
    </div>
  );
};
