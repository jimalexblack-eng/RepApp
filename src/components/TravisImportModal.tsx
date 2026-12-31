import React, { useState } from 'react';
import { AlertTriangle, FileSpreadsheet, X } from 'lucide-react';
import { MOCK_TRAVIS_DIFFS } from '../data/seedData';

interface TravisImportModalProps {
  appliedIds: string[];
  onApplyDiffs: (ids: string[]) => void;
  onClose: () => void;
}

export const TravisImportModal: React.FC<TravisImportModalProps> = ({
  appliedIds,
  onApplyDiffs,
  onClose,
}) => {
  const [selected, setSelected] = useState<string[]>(() =>
    MOCK_TRAVIS_DIFFS.filter((d) => !d.isOverrideConflict && !appliedIds.includes(d.id)).map(
      (d) => d.id
    )
  );

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleApply = () => {
    if (selected.length === 0) return;
    onApplyDiffs(selected);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TRAVIS Import Preview"
      className="fixed inset-0 z-50 bg-[#111B19]/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-[720px] max-h-[90vh] rounded-[6px] border border-[#D4DFE2] flex flex-col overflow-hidden shadow-xl">
        <div className="bg-[#1F3C47] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#5AC5F1]" />
            <div>
              <h3 className="font-display text-[21px] leading-tight">TRAVIS Sync &amp; Import Preview</h3>
              <p className="text-xs text-white/75">
                Review incoming UK office TRAVIS deltas before committing to live Hotel Uappala operations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close TRAVIS import preview"
            className="p-1.5 text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ops-scroll space-y-3">
          {MOCK_TRAVIS_DIFFS.map((diff) => {
            const alreadyApplied = appliedIds.includes(diff.id);
            const isIncluded = selected.includes(diff.id);

            return (
              <div
                key={diff.id}
                className={`p-3.5 rounded-[5px] border ${
                  diff.isOverrideConflict
                    ? 'bg-[#FFFBEB] border-[#D97706]/45'
                    : alreadyApplied
                    ? 'bg-[#F5F5F5] border-[#E0E0E0]'
                    : 'bg-white border-[#DCE6E9]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-sm text-[#111B19]">
                    <span className="font-ui text-xs font-bold text-[#1F3C47] mr-1.5">
                      {diff.bookingRef}
                    </span>
                    {diff.schoolName} — {diff.field}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#E9FFFF] text-[#1F3C47] font-ui text-[10px] font-bold uppercase">
                      {diff.category}
                    </span>
                    {alreadyApplied ? (
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#ECFDF5] text-[#16A34A] font-ui text-[10px] font-bold uppercase">
                        Applied
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggle(diff.id)}
                        className={`px-2.5 py-1 rounded-[4px] font-ui text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                          isIncluded
                            ? 'bg-[#5AC5F1] text-white'
                            : 'bg-white border border-[#343739] text-[#343739] hover:bg-[#F2FBFA]'
                        }`}
                      >
                        {isIncluded ? 'Selected' : 'Skip'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-[4px] bg-[#F2FBFA] border border-[#E0ECEF]">
                    <div className="font-ui text-[10px] font-bold uppercase text-[#54595F]">
                      Current Live Resort Ops
                    </div>
                    <div className="text-[#111B19] font-medium mt-0.5">{diff.currentValue}</div>
                  </div>
                  <div className="p-2 rounded-[4px] bg-white border border-[#5AC5F1]/50">
                    <div className="font-ui text-[10px] font-bold uppercase text-[#1F3C47]">
                      Incoming TRAVIS Value
                    </div>
                    <div className="text-[#111B19] font-semibold mt-0.5">
                      {diff.incomingTravisValue}
                    </div>
                  </div>
                </div>

                {diff.isOverrideConflict && diff.conflictWarning && (
                  <div className="mt-2 flex items-start gap-1.5 text-xs text-[#D97706] font-medium">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{diff.conflictWarning}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 bg-[#F2FBFA] border-t border-[#E6E6E6] flex items-center justify-between gap-3">
          <span className="text-xs text-[#54595F]">
            {selected.length} safe update{selected.length === 1 ? '' : 's'} queued
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-1.5 rounded-[5px] border border-[#343739] text-[#343739] font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={handleApply}
              className="min-h-[38px] px-4 py-1.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] disabled:opacity-45 font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer"
            >
              Apply Selected Updates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
