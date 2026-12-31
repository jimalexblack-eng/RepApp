import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { OpsState, SchoolGroup } from '../types/ops';
import { formatDateShort } from '../utils/opsEngine';
import { SelectTwinPeakLogo } from './BrandHeader';

interface TimetablePdfModalProps {
  state: OpsState;
  bookingRefs: string[]; // Single ref or all 13 refs for Batch Export
  onClose: () => void;
}

type PdfVersionMode = 'live_confirmed' | 'provisional';

const SingleSchoolTimetablePage: React.FC<{
  state: OpsState;
  school: SchoolGroup;
  versionMode: PdfVersionMode;
}> = ({ state, school, versionMode }) => {
  const schoolEvents = state.events
    .filter((e) => e.bookingRef === school.bookingRef)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const dates = Array.from(new Set(schoolEvents.map((e) => e.date)));

  return (
    <div className="timetable-page bg-white border border-[#D5E4E8] rounded-[4px] overflow-hidden mb-6 last:mb-0">
      {/* Glacier Ice Brand Header Banner */}
      <div className="bg-[#E9FFFF] px-6 py-4 border-b border-[#5AC5F1]/40 flex flex-wrap items-center justify-between gap-4">
        <SelectTwinPeakLogo />
        <div className="text-right">
          <div className="flex items-center justify-end gap-2">
            <span className="font-ui text-[10px] font-bold uppercase tracking-[0.8px] text-[#54595F]">
              OFFICIAL SKI WEEK TIMETABLE · HOTEL UAPPALA SESTRIERE
            </span>
            <span
              className={`px-2 py-0.5 rounded-[3px] font-ui text-[9px] font-bold uppercase tracking-[0.5px] ${
                versionMode === 'provisional'
                  ? 'bg-[#FFFBEB] text-[#D97706] border border-[#D97706]/35'
                  : 'bg-[#ECFDF5] text-[#16A34A] border border-[#16A34A]/35'
              }`}
            >
              {versionMode === 'provisional' ? 'PROVISIONAL DRAFT' : 'LIVE CONFIRMED'}
            </span>
          </div>
          <h2 className="font-display text-[24px] text-[#111B19] leading-tight mt-0.5">
            {school.name}
          </h2>
          <div className="font-ui text-xs text-[#1F3C47] font-semibold tabular-nums">
            Ref: {school.bookingRef} · {formatDateShort(school.arrivalDate)} –{' '}
            {formatDateShort(school.departureDate)} · {school.pax.master} Pax
          </div>
        </div>
      </div>

      {/* Trip Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3 bg-[#F2FBFA] border-b border-[#E6E6E6] text-xs">
        <div>
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
            Travel &amp; Baggage
          </div>
          <div className="font-semibold text-[#111B19]">{school.transportSummary}</div>
          {school.flightRefs && school.flightRefs.length > 0 && (
            <div className="text-[11px] text-[#54595F]">Refs: {school.flightRefs.join(', ')}</div>
          )}
        </div>
        <div>
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
            Board &amp; Meals
          </div>
          <div className="font-semibold text-[#111B19]">{school.boardBasis}</div>
          <div className="text-[11px] text-[#54595F]">
            First: {school.firstIncludedMeal}
          </div>
        </div>
        <div>
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
            Ski School &amp; Fit
          </div>
          <div className="font-semibold text-[#111B19]">{school.skiPlanSummary}</div>
          {school.skiFitDate && (
            <div className="text-[11px] text-[#54595F] tabular-nums">
              Fit: {formatDateShort(school.skiFitDate)} {school.skiFitTime}
            </div>
          )}
        </div>
        <div>
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
            Select Resort Rep
          </div>
          <div className="font-semibold text-[#111B19]">{school.assignedRep}</div>
          <div className="text-[11px] text-[#54595F] tabular-nums">{school.repPhone}</div>
        </div>
      </div>

      {/* Dense Branded Timetable Grid */}
      <div className="px-6 py-4">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#1F3C47] text-white font-ui text-[10px] uppercase tracking-[0.6px]">
              <th className="py-2 px-2.5 w-[115px]">Day</th>
              <th className="py-2 px-2.5 w-[88px]">Time</th>
              <th className="py-2 px-2.5 w-[80px]">Category</th>
              <th className="py-2 px-2.5">Scheduled Programme &amp; Venue</th>
              <th className="py-2 px-2.5 w-[90px] text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E6E6]">
            {dates.map((date) => {
              const items = schoolEvents.filter((e) => e.date === date);
              return items.map((ev, idx) => {
                const displayStatus = versionMode === 'provisional' ? 'Provisional' : ev.status;
                return (
                  <tr key={ev.id} className="even:bg-[#F2FBFA]/60">
                    <td className="py-1.5 px-2.5 font-ui font-bold text-[#1F3C47] align-top whitespace-nowrap">
                      {idx === 0 ? formatDateShort(date) : ''}
                    </td>
                    <td className="py-1.5 px-2.5 font-ui font-bold text-[#111B19] tabular-nums align-top whitespace-nowrap">
                      {ev.startTime}
                      {ev.endTime ? `–${ev.endTime}` : ''}
                    </td>
                    <td className="py-1.5 px-2.5 font-ui text-[10px] font-bold uppercase tracking-[0.4px] text-[#54595F] align-top">
                      {ev.category}
                    </td>
                    <td className="py-1.5 px-2.5 align-top">
                      <span className="font-semibold text-[#111B19]">{ev.title}</span>
                      <span className="text-[#54595F]"> — {ev.location}</span>
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-ui text-[10px] font-bold uppercase align-top">
                      <span
                        className={
                          displayStatus === 'Confirmed' ? 'text-[#16A34A]' : 'text-[#D97706]'
                        }
                      >
                        {displayStatus}
                      </span>
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>

        {school.dietaryAlerts.some((d) => d.separatePrep) && (
          <div className="mt-3 px-3 py-2 rounded-[4px] bg-[#FEF2F2] border border-[#CF2E2E]/30 text-[11px] text-[#CF2E2E]">
            <strong>Dietary Kitchen Protocol:</strong>{' '}
            {school.dietaryAlerts
              .filter((d) => d.separatePrep)
              .map((d) => `${d.count}× ${d.description} (Separate Prep)`)
              .join(' · ')}
          </div>
        )}
      </div>

      {/* Select Sky Blue Brand Footer Bar */}
      <div className="bg-[#5AC5F1] text-white px-6 py-2 flex items-center justify-between font-ui text-[10px] font-bold uppercase tracking-[0.7px]">
        <span>Select School Travel · Employee Owned · selectschoolskiing.com</span>
        <span>Hotel Uappala Sestriere · 24/7 Duty Office: +44 7700 900199</span>
      </div>
    </div>
  );
};

export const TimetablePdfModal: React.FC<TimetablePdfModalProps> = ({
  state,
  bookingRefs,
  onClose,
}) => {
  const [versionMode, setVersionMode] = useState<PdfVersionMode>('live_confirmed');

  const schools = bookingRefs
    .map((ref) => state.schools.find((s) => s.bookingRef === ref))
    .filter((s): s is SchoolGroup => Boolean(s));

  if (schools.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ski Week Timetable PDF Preview"
      className="fixed inset-0 z-50 bg-[#111B19]/70 flex items-center justify-center p-2 sm:p-6 overflow-y-auto print-only-sheet"
    >
      <div className="bg-[#F5F7F8] w-full max-w-[960px] max-h-[92vh] rounded-[6px] border border-[#D4DFE2] flex flex-col overflow-hidden print-only-sheet">
        {/* Non-printing Toolbar */}
        <div className="no-print bg-[#1F3C47] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[20px] leading-tight">
              {schools.length > 1
                ? `Batch Ski Week Timetables (${schools.length} Groups)`
                : `Ski Week Timetable — ${schools[0].shortName} (${schools[0].bookingRef})`}
            </h3>
            <p className="text-xs text-white/75">
              Live-synced with Meal Timings, Ski School &amp; Evening Entertainment · A4 Portrait Print / PDF
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Provisional vs Live Confirmed Toggle */}
            <div className="inline-flex rounded-[4px] border border-white/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setVersionMode('provisional')}
                className={`min-h-[36px] px-2.5 py-1 font-ui text-[10px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors ${
                  versionMode === 'provisional'
                    ? 'bg-[#D97706] text-white'
                    : 'bg-transparent text-white/80 hover:bg-white/10'
                }`}
              >
                Provisional
              </button>
              <button
                type="button"
                onClick={() => setVersionMode('live_confirmed')}
                className={`min-h-[36px] px-2.5 py-1 font-ui text-[10px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors ${
                  versionMode === 'live_confirmed'
                    ? 'bg-[#5AC5F1] text-white'
                    : 'bg-transparent text-white/80 hover:bg-white/10'
                }`}
              >
                Live Confirmed
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-white hover:text-[#1F3C47] transition-colors font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close timetable preview"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-[5px] bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Content */}
        <div className="p-4 sm:p-6 overflow-y-auto ops-scroll print-only-sheet">
          {schools.map((school) => (
            <SingleSchoolTimetablePage
              key={school.bookingRef}
              state={state}
              school={school}
              versionMode={versionMode}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
