import React from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { formatDateShort } from '../utils/opsEngine';
import { getAdjacentDate } from '../utils/mobileLayout';

interface MobileDayNavigatorProps {
  dates: readonly string[];
  selectedDate: string;
  onChangeDate: (date: string) => void;
  weekViewHint?: string;
}

export const MobileDayNavigator: React.FC<MobileDayNavigatorProps> = ({
  dates,
  selectedDate,
  onChangeDate,
  weekViewHint = 'Rotate phone to landscape for full week view',
}) => {
  const currentIdx = dates.indexOf(selectedDate);
  const effectiveDate = currentIdx === -1 && dates.length > 0 ? dates[0] : selectedDate;
  const effectiveIdx = currentIdx === -1 ? 0 : currentIdx;
  const canPrev = effectiveIdx > 0;
  const canNext = effectiveIdx < dates.length - 1;

  return (
    <div className="space-y-1.5" data-testid="mobile-day-navigator">
      <div className="flex items-center gap-1.5 bg-white border border-[#CFE0E5] rounded-[6px] p-1">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onChangeDate(getAdjacentDate(dates, effectiveDate, -1))}
          aria-label="Previous day"
          className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-[4px] bg-[#F2FBFA] text-[#1F3C47] border border-[#DCE6E9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0">
          <label className="sr-only" htmlFor="mobile-day-select">
            Select day
          </label>
          <select
            id="mobile-day-select"
            value={effectiveDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="w-full min-h-[42px] px-2.5 rounded-[4px] bg-[#E9FFFF] border border-[#5AC5F1]/50 font-ui text-xs font-bold uppercase tracking-[0.5px] text-[#111B19] text-center cursor-pointer"
          >
            {dates.map((d, idx) => (
              <option key={d} value={d}>
                {formatDateShort(d)} (Day {idx + 1} of {dates.length})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onChangeDate(getAdjacentDate(dates, effectiveDate, 1))}
          aria-label="Next day"
          className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-[4px] bg-[#F2FBFA] text-[#1F3C47] border border-[#DCE6E9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {weekViewHint && (
        <div className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-[4px] bg-[#F2FBFA] border border-[#DCE6E9] text-[11px] text-[#54595F]">
          <RotateCw className="w-3.5 h-3.5 text-[#5AC5F1] shrink-0" />
          <span>{weekViewHint}</span>
        </div>
      )}
    </div>
  );
};
