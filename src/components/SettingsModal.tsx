import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  Flag,
  RotateCcw,
  School,
  Share,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_SKI_REP_NAME,
  DEFAULT_SKI_REP_SCHOOL_REF,
  FlaggedClashRequest,
  SchoolGroup,
  UserRole,
} from '../types/ops';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { formatDateShort } from '../utils/opsEngine';

interface SettingsModalProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  schools: SchoolGroup[];
  skiRepSchoolRef: string;
  onChangeSkiRepSchool: (bookingRef: string) => void;
  flaggedClashes: FlaggedClashRequest[];
  onResolveFlag: (flagId: string) => void;
  onResetDemoData: () => void;
  onOpenTravisImport: () => void;
  onOpenBatchPdf: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  role,
  onRoleChange,
  schools,
  skiRepSchoolRef,
  onChangeSkiRepSchool,
  flaggedClashes,
  onResolveFlag,
  onResetDemoData,
  onOpenTravisImport,
  onOpenBatchPdf,
  onClose,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [confirmReset, setConfirmReset] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const isCoverSchool = skiRepSchoolRef !== DEFAULT_SKI_REP_SCHOOL_REF;
  const activeSchool = schools.find((s) => s.bookingRef === skiRepSchoolRef);

  const handleReset = () => {
    onResetDemoData();
    setConfirmReset(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Resort Ops Settings and Tools"
      className="fixed inset-0 z-50 bg-[#111B19]/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-[540px] max-h-[90vh] rounded-[6px] border border-[#D4DFE2] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#1F3C47] text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <h3 className="font-display text-[21px] leading-tight">Settings &amp; Resort Tools</h3>
            <p className="text-xs text-white/75">
              Select Resort Ops · Hotel Uappala Sestriere (Dec 2026)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto ops-scroll space-y-5">
          {/* Active Role Selector (Accessed via Settings button) */}
          <div className="space-y-1.5" data-testid="settings-role-section">
            <label
              htmlFor="role-switcher"
              className="flex items-center gap-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#1F3C47]"
            >
              <Shield className="w-3.5 h-3.5 text-[#5AC5F1]" />
              Active View / Role
            </label>
            <select
              id="role-switcher"
              data-testid="settings-role-switcher"
              value={role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="w-full min-h-[44px] px-3 py-2 rounded-[5px] bg-[#1F3C47] text-white border border-[#1F3C47] font-ui text-xs sm:text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#5AC5F1] cursor-pointer"
            >
              <option value="resort_manager">Resort Manager</option>
              <option value="ski_rep">Ski Rep</option>
              <option value="party_leader">Party Leader</option>
              <option value="ski_school">Ski School</option>
            </select>
          </div>

          {/* Ski Rep Identity & Change Viewing School */}
          {role === 'ski_rep' && (
            <div
              className="p-3.5 rounded-[6px] bg-[#F2FBFA] border border-[#CFE0E5] space-y-3"
              data-testid="settings-rep-school-section"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-[4px] bg-[#1F3C47] text-[#5AC5F1] flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
                      Signed In As Ski Rep
                    </div>
                    <div className="text-sm font-bold text-[#111B19]">
                      {DEFAULT_SKI_REP_NAME}
                    </div>
                  </div>
                </div>
                <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#1F3C47] tabular-nums">
                  Primary: {DEFAULT_SKI_REP_SCHOOL_REF}
                </span>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-school-switcher"
                  className="flex items-center gap-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#1F3C47]"
                >
                  <School className="w-3.5 h-3.5 text-[#5AC5F1]" />
                  Change Viewing School
                </label>
                <select
                  id="settings-school-switcher"
                  data-testid="settings-school-switcher"
                  value={skiRepSchoolRef}
                  onChange={(e) => onChangeSkiRepSchool(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[5px] bg-white border border-[#5AC5F1] text-xs sm:text-sm font-semibold text-[#111B19] focus-visible:outline-2 focus-visible:outline-[#1F3C47] cursor-pointer"
                >
                  {schools.map((s) => (
                    <option key={s.bookingRef} value={s.bookingRef}>
                      {s.bookingRef} — {s.name}
                      {s.bookingRef === DEFAULT_SKI_REP_SCHOOL_REF ? ' (My School)' : ''}
                    </option>
                  ))}
                </select>
                {activeSchool && (
                  <p className="text-[11px] text-[#54595F]">
                    Currently viewing <strong className="text-[#111B19]">{activeSchool.name}</strong> ({activeSchool.pax.master} PAX · {formatDateShort(activeSchool.arrivalDate)} – {formatDateShort(activeSchool.departureDate)}).
                  </p>
                )}
              </div>

              {isCoverSchool && (
                <div className="p-2.5 rounded-[4px] bg-[#FFFBEB] border border-[#D97706]/40 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#92400E]">
                    Cover school active
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeSkiRepSchool(DEFAULT_SKI_REP_SCHOOL_REF)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-white border border-[#D97706] text-[#92400E] hover:bg-[#D97706] hover:text-white font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset to My School
                  </button>
                </div>
              )}
            </div>
          )}

          {role === 'resort_manager' && (
            <div className="space-y-2.5">
              <h4 className="font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
                Resort Manager Admin Tools
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTravisImport();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[5px] bg-white border border-[#343739] text-[#343739] hover:bg-[#5AC5F1] hover:text-white hover:border-[#5AC5F1] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Import TRAVIS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBatchPdf();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  Batch PDFs (13)
                </button>
              </div>
            </div>
          )}

          {(role === 'resort_manager' || role === 'ski_rep') && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#54595F] flex items-center gap-1.5">
                  <Flag className="w-3.5 h-3.5 text-[#5AC5F1]" />
                  Ski Rep Flagged Meal Clashes ({flaggedClashes.filter((f) => !f.resolved).length} open)
                </h4>
              </div>
              {flaggedClashes.length === 0 ? (
                <p className="text-xs text-[#54595F] bg-[#F2FBFA] border border-[#E0ECEF] rounded-[4px] p-3">
                  No meal clash flags submitted by field reps yet. Click any meal cell in Accommodation → Meal Timings to flag a timing clash for the Resort Manager.
                </p>
              ) : (
                <div className="space-y-2">
                  {flaggedClashes.map((f) => (
                    <div
                      key={f.id}
                      className={`p-3 rounded-[4px] border text-xs flex items-start justify-between gap-2 ${
                        f.resolved
                          ? 'bg-[#F5F5F5] border-[#E0E0E0] text-[#54595F]'
                          : 'bg-[#FFFBEB] border-[#D97706]/35 text-[#111B19]'
                      }`}
                    >
                      <div>
                        <div className="font-bold">
                          {f.bookingRef} · {formatDateShort(f.date)} ({f.mealType})
                        </div>
                        <p className="mt-0.5">{f.reason}</p>
                        <div className="text-[11px] text-[#54595F] mt-1">
                          Submitted by {f.submittedBy} at {f.submittedAt}
                        </div>
                      </div>
                      {role === 'resort_manager' && !f.resolved && (
                        <button
                          type="button"
                          onClick={() => onResolveFlag(f.id)}
                          className="px-2.5 py-1 rounded-[4px] bg-[#16A34A] text-white font-ui text-[10px] font-bold uppercase cursor-pointer shrink-0"
                        >
                          Resolve
                        </button>
                      )}
                      {f.resolved && (
                        <span className="inline-flex items-center gap-1 text-[#16A34A] font-ui text-[10px] font-bold uppercase shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Resolved
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h4 className="font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
              Mobile &amp; Offline PWA Installation
            </h4>
            <div className="p-3.5 rounded-[5px] bg-[#E9FFFF]/60 border border-[#CFEAF0] text-xs space-y-2">
              <p className="text-[#343739]">
                Install Select Resort Ops on Android or iOS for full-screen snow-glare ergonomics and offline localStorage caching at 2,035m altitude.
              </p>
              {isInstalled ? (
                <div className="inline-flex items-center gap-1.5 text-[#16A34A] font-bold">
                  <CheckCircle2 className="w-4 h-4" /> Installed in Standalone App Mode
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  onClick={install}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install Select Resort Ops App
                </button>
              ) : isIOS || showIOSGuide ? (
                <div className="p-2.5 rounded-[4px] bg-white border border-[#D4DFE2] text-[#343739] space-y-1">
                  <div className="font-bold text-[#111B19] flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5 text-[#5AC5F1]" /> Install on iPhone / iPad (Safari)
                  </div>
                  <p>1. Tap the <strong>Share</strong> icon in the Safari toolbar.</p>
                  <p>2. Scroll down and select <strong>Add to Home Screen</strong>.</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(true)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-white border border-[#343739] text-[#343739] hover:bg-[#5AC5F1] hover:text-white hover:border-[#5AC5F1] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  View Mobile Install Instructions
                </button>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6E6E6] space-y-2.5">
            <h4 className="font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
              Demo Dataset &amp; Local Storage
            </h4>
            <p className="text-xs text-[#54595F]">
              All schedule edits, meal timings, reconciled pax counts, ski roster edits, damage logs, and rep allocations persist automatically in your browser&apos;s localStorage.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-[5px] bg-white border border-[#CF2E2E] text-[#CF2E2E] hover:bg-[#CF2E2E] hover:text-white transition-colors font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo Data
              </button>
            ) : (
              <div className="p-3 rounded-[5px] bg-[#FEF2F2] border border-[#CF2E2E]/35 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#CF2E2E]">
                  Restore original Dec 2026 seed data (all 13 groups)?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-[4px] bg-white border border-[#343739] font-ui text-xs font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-3 py-1.5 rounded-[4px] bg-[#CF2E2E] text-white font-ui text-xs font-bold uppercase cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
