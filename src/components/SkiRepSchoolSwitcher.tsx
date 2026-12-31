import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_SKI_REP_SCHOOL_REF,
  SchoolGroup,
} from '../types/ops';

interface SkiRepSchoolSwitcherProps {
  schools: SchoolGroup[];
  selectedRef: string;
  onChangeSchool: (bookingRef: string) => void;
  showAllToggle?: boolean;
  showingAll?: boolean;
  onToggleShowAll?: (showAll: boolean) => void;
}

export const SkiRepSchoolSwitcher: React.FC<SkiRepSchoolSwitcherProps> = ({
  schools,
  selectedRef,
  onChangeSchool,
  showAllToggle = false,
  showingAll = false,
  onToggleShowAll,
}) => {
  const isCoverSchool = selectedRef !== DEFAULT_SKI_REP_SCHOOL_REF;
  const activeSchool = schools.find((s) => s.bookingRef === selectedRef);

  if (!showAllToggle && !isCoverSchool) {
    return null;
  }

  return (
    <div className="space-y-2">
      {showAllToggle && onToggleShowAll && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="text-xs text-[#54595F]">
            Scope:{' '}
            <strong className="text-[#111B19]">
              {showingAll
                ? 'All Resort Groups'
                : `${selectedRef} ${activeSchool?.shortName || ''}`}
            </strong>
          </div>
          <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex rounded-[5px] border border-[#343739] overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => onToggleShowAll(false)}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer text-center transition-colors ${
                !showingAll
                  ? 'bg-[#1F3C47] text-white'
                  : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
              }`}
            >
              Selected School Only
            </button>
            <button
              type="button"
              onClick={() => onToggleShowAll(true)}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer text-center transition-colors ${
                showingAll
                  ? 'bg-[#5AC5F1] text-white'
                  : 'bg-white text-[#343739] hover:bg-[#F2FBFA]'
              }`}
            >
              Show All Schools
            </button>
          </div>
        </div>
      )}

      {isCoverSchool && (
        <div className="bg-[#FFFBEB] border border-[#D97706]/40 rounded-[5px] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#92400E]">
            Viewing Cover School — currently viewing {selectedRef} outside your primary assignment ({DEFAULT_SKI_REP_SCHOOL_REF} Gosfield School).
          </span>
          <button
            type="button"
            onClick={() => onChangeSchool(DEFAULT_SKI_REP_SCHOOL_REF)}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-white border border-[#D97706] text-[#92400E] hover:bg-[#D97706] hover:text-white font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to My School
          </button>
        </div>
      )}
    </div>
  );
};
