import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Hash,
  ImagePlus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DamageLogEntry,
  DamagePhoto,
  DEFAULT_SKI_REP_NAME,
  OpsState,
  SkiShopSubTab,
  UserRole,
} from '../types/ops';
import { formatDateShort } from '../utils/opsEngine';
import {
  compressImageFileToDataUrl,
  filterSkiNumberAssignments,
  findStudentBySkiNumber,
  isValidThreeDigitSkiNumber,
  normalizeSkiNumberInput,
} from '../utils/skiShop';
import { resolveDamagePhotoSrc } from '../utils/demoDamagePhotos';
import { useViewportMode } from '../hooks/useViewportMode';
import { DamageCameraFlowModal } from './DamageCameraFlowModal';

interface SkiShopHubViewProps {
  state: OpsState;
  role: UserRole;
  initialSubTab?: SkiShopSubTab;
  scopedSchoolRef?: string;
  onAddDamageLogEntry: (entry: Omit<DamageLogEntry, 'id' | 'timestamp'>) => void;
  onAddPhotosToDamageLog: (entryId: string, photos: DamagePhoto[]) => void;
  onRemoveDamageLogPhoto: (entryId: string, photoId: string) => void;
  onJumpToSchool: (bookingRef: string) => void;
}

interface LightboxState {
  entryId: string;
  photoIndex: number;
}

function makeTimestampNow(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

export const SkiShopHubView: React.FC<SkiShopHubViewProps> = ({
  state,
  role,
  initialSubTab,
  scopedSchoolRef,
  onAddDamageLogEntry,
  onAddPhotosToDamageLog,
  onRemoveDamageLogPhoto,
  onJumpToSchool,
}) => {
  const { isPortraitMobile } = useViewportMode();
  const isManager = role === 'resort_manager';
  const isSkiRep = role === 'ski_rep';

  const defaultTab: SkiShopSubTab = isSkiRep
    ? initialSubTab === 'damage_log'
      ? 'damage_log'
      : 'ski_numbers'
    : initialSubTab || 'fits_returns';

  const [subTab, setSubTab] = useState<SkiShopSubTab>(defaultTab);
  const [managerSchoolFilter, setManagerSchoolFilter] = useState<string>('S09514');
  const [managerDamageFilter, setManagerDamageFilter] = useState<string>('ALL');
  const [numberSearch, setNumberSearch] = useState('');

  // Pre-Hire Damage Log Form state
  const [dmgSchoolRef, setDmgSchoolRef] = useState(scopedSchoolRef || 'S09514');
  const [dmgSkiNumber, setDmgSkiNumber] = useState('');
  const [dmgStudentName, setDmgStudentName] = useState('');
  const [dmgStagedPhotos, setDmgStagedPhotos] = useState<DamagePhoto[]>([]);
  const [dmgCompressing, setDmgCompressing] = useState(false);
  const [dmgError, setDmgError] = useState('');
  const [appendingEntryId, setAppendingEntryId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [activeCameraSession, setActiveCameraSession] = useState<{
    skiNumber: string;
    studentName: string;
    bookingRef: string;
  } | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const libraryInputRef = useRef<HTMLInputElement>(null);
  const appendInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSkiRep && subTab === 'fits_returns') {
      setSubTab('ski_numbers');
    }
  }, [isSkiRep, subTab]);

  useEffect(() => {
    if (isSkiRep && scopedSchoolRef) {
      setDmgSchoolRef(scopedSchoolRef);
    }
  }, [isSkiRep, scopedSchoolRef]);

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const allHireSchools = useMemo(
    () => state.schools.filter((s) => !s.isNonSchoolGroup && s.pax.skiHire > 0),
    [state.schools]
  );

  const activeSchoolRef = isSkiRep
    ? scopedSchoolRef || allHireSchools[0]?.bookingRef || 'S09514'
    : subTab === 'ski_numbers'
    ? managerSchoolFilter
    : managerDamageFilter !== 'ALL'
    ? managerDamageFilter
    : undefined;

  const activeSchool = useMemo(
    () =>
      activeSchoolRef
        ? state.schools.find((s) => s.bookingRef === activeSchoolRef)
        : undefined,
    [state.schools, activeSchoolRef]
  );

  const inboundFits = useMemo(
    () =>
      [...allHireSchools]
        .filter((s) => s.skiFitDate && s.skiFitTime)
        .sort(
          (a, b) =>
            a.skiFitDate.localeCompare(b.skiFitDate) || a.skiFitTime.localeCompare(b.skiFitTime)
        ),
    [allHireSchools]
  );

  const outboundReturns = useMemo(
    () =>
      [...allHireSchools]
        .filter((s) => s.skiReturnDate && s.skiReturnTime)
        .sort(
          (a, b) =>
            a.skiReturnDate.localeCompare(b.skiReturnDate) ||
            a.skiReturnTime.localeCompare(b.skiReturnTime)
        ),
    [allHireSchools]
  );

  const scopedNumberAssignments = useMemo(() => {
    const targetRef = isSkiRep
      ? scopedSchoolRef || 'S09514'
      : managerSchoolFilter;
    return state.skiNumberAssignments.filter((a) => a.bookingRef === targetRef);
  }, [state.skiNumberAssignments, isSkiRep, scopedSchoolRef, managerSchoolFilter]);

  const filteredNumberAssignments = useMemo(
    () => filterSkiNumberAssignments(scopedNumberAssignments, numberSearch),
    [scopedNumberAssignments, numberSearch]
  );

  const visibleDamageLogs = useMemo(() => {
    if (isSkiRep) {
      const targetRef = scopedSchoolRef || 'S09514';
      return state.damageLogs.filter((d) => d.bookingRef === targetRef);
    }
    if (managerDamageFilter !== 'ALL') {
      return state.damageLogs.filter((d) => d.bookingRef === managerDamageFilter);
    }
    return state.damageLogs;
  }, [state.damageLogs, isSkiRep, scopedSchoolRef, managerDamageFilter]);

  const photoCountBySkiKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of state.damageLogs) {
      map.set(`${d.bookingRef}_${d.skiNumber}`, d.photos.length);
    }
    return map;
  }, [state.damageLogs]);

  const effectiveFormSchoolRef = isSkiRep ? scopedSchoolRef || 'S09514' : dmgSchoolRef;

  const matchedStudent = useMemo(
    () =>
      findStudentBySkiNumber(
        state.skiNumberAssignments,
        effectiveFormSchoolRef,
        dmgSkiNumber
      ),
    [state.skiNumberAssignments, effectiveFormSchoolRef, dmgSkiNumber]
  );

  const existingItemForFormNumber = useMemo(() => {
    const clean = normalizeSkiNumberInput(dmgSkiNumber);
    if (!isValidThreeDigitSkiNumber(clean)) return undefined;
    return state.damageLogs.find(
      (d) => d.bookingRef === effectiveFormSchoolRef && d.skiNumber === clean
    );
  }, [state.damageLogs, effectiveFormSchoolRef, dmgSkiNumber]);

  const handleSkiNumberChange = (raw: string) => {
    const clean = normalizeSkiNumberInput(raw);
    setDmgSkiNumber(clean);
    setDmgError('');
    if (isValidThreeDigitSkiNumber(clean)) {
      const match = findStudentBySkiNumber(
        state.skiNumberAssignments,
        effectiveFormSchoolRef,
        clean
      );
      if (match) {
        setDmgStudentName(match.studentName);
      }
    }
  };

  const handleStartCameraDamageForStudent = (
    skiNumber: string,
    studentName: string,
    bookingRef: string
  ) => {
    setDmgSchoolRef(bookingRef);
    if (isManager) {
      setManagerDamageFilter(bookingRef);
    }
    setActiveCameraSession({ skiNumber, studentName, bookingRef });
  };

  const handleConfirmCameraDamage = (photos: DamagePhoto[]) => {
    if (!activeCameraSession || photos.length === 0) return;
    onAddDamageLogEntry({
      bookingRef: activeCameraSession.bookingRef,
      skiNumber: activeCameraSession.skiNumber,
      studentName: activeCameraSession.studentName,
      photos,
      loggedBy: isManager ? 'Resort Manager' : DEFAULT_SKI_REP_NAME,
    });
    setActiveCameraSession(null);
    setSubTab('damage_log');
  };

  const processSelectedFiles = async (fileList: FileList | null): Promise<DamagePhoto[]> => {
    if (!fileList || fileList.length === 0) return [];
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/') || f.size > 0);
    const stamp = makeTimestampNow();
    const results: DamagePhoto[] = [];
    for (let i = 0; i < files.length; i++) {
      const dataUrl = await compressImageFileToDataUrl(files[i]);
      results.push({
        id: `ph-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        capturedAt: stamp,
      });
    }
    return results;
  };

  const handleStagePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setDmgCompressing(true);
    setDmgError('');
    try {
      const photos = await processSelectedFiles(files);
      setDmgStagedPhotos((prev) => [...prev, ...photos]);
    } catch {
      setDmgError('Could not process one or more photos. Please try again.');
    } finally {
      setDmgCompressing(false);
      e.target.value = '';
    }
  };

  const handleAppendPhotosToExisting = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    const entryId = appendingEntryId;
    if (!files || files.length === 0 || !entryId) return;
    setDmgCompressing(true);
    try {
      const photos = await processSelectedFiles(files);
      if (photos.length > 0) {
        onAddPhotosToDamageLog(entryId, photos);
      }
    } finally {
      setDmgCompressing(false);
      setAppendingEntryId(null);
      e.target.value = '';
    }
  };

  const handleDamageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = normalizeSkiNumberInput(dmgSkiNumber);
    if (!isValidThreeDigitSkiNumber(cleanNum)) {
      setDmgError('Enter a valid 3-digit ski number (e.g. 104).');
      return;
    }
    if (!dmgStudentName.trim()) {
      setDmgError('Enter the student name for this 3-digit ski number.');
      return;
    }
    if (dmgStagedPhotos.length === 0) {
      setDmgError('Attach at least one photo of the equipment item.');
      return;
    }

    onAddDamageLogEntry({
      bookingRef: effectiveFormSchoolRef,
      skiNumber: cleanNum,
      studentName: dmgStudentName.trim(),
      photos: dmgStagedPhotos,
      loggedBy: isManager ? 'Resort Manager' : DEFAULT_SKI_REP_NAME,
    });
    setDmgSkiNumber('');
    setDmgStudentName('');
    setDmgStagedPhotos([]);
    setDmgError('');
  };

  const subTabs: {
    id: SkiShopSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isSkiRep
    ? [
        { id: 'ski_numbers', label: 'Ski Numbers', icon: Hash },
        { id: 'damage_log', label: 'Damage Log', icon: Camera },
      ]
    : [
        { id: 'fits_returns', label: 'Fit & Return Schedule', icon: Clock },
        { id: 'ski_numbers', label: 'Ski Numbers', icon: Hash },
        { id: 'damage_log', label: 'Damage Log', icon: Camera },
      ];

  const lightboxEntry = lightbox
    ? state.damageLogs.find((d) => d.id === lightbox.entryId)
    : undefined;
  const lightboxPhoto =
    lightboxEntry && lightbox
      ? lightboxEntry.photos[
          Math.min(lightbox.photoIndex, Math.max(0, lightboxEntry.photos.length - 1))
        ]
      : undefined;

  const totalVisiblePhotos = visibleDamageLogs.reduce((sum, d) => sum + d.photos.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-ui text-[11px] font-bold uppercase tracking-[0.7px] text-[#54595F]">
            HUB 3 · RENTAL 7 SKI HIRE
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] text-[#111B19] leading-tight">
            Ski Shop
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Ski Shop pages"
          className={`grid ${isSkiRep ? 'grid-cols-2' : 'grid-cols-2 sm:flex sm:flex-wrap'} items-center gap-1.5 w-full sm:w-auto`}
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
                className={`${
                  !isSkiRep && idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                } min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[5px] border font-ui text-[11px] font-bold uppercase tracking-[0.5px] whitespace-nowrap cursor-pointer transition-colors ${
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

      {/* Top School Ski Fit & Ski Return Tile */}
      {activeSchool && (isSkiRep || subTab !== 'fits_returns') && (
        <div
          data-testid="ski-fit-return-tile"
          className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden"
        >
          <div className="px-3.5 sm:px-4 py-2 bg-[#E9FFFF] border-b border-[#CFEAF0] flex items-center justify-between gap-2">
            <span className="font-ui text-[11px] font-bold uppercase tracking-[0.6px] text-[#1F3C47] truncate">
              Rental 7 Times · {activeSchool.shortName}
            </span>
            <span className="font-ui text-[11px] font-bold text-[#54595F] tabular-nums shrink-0">
              {activeSchool.bookingRef}
            </span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#E6E6E6]">
            <div className="px-3.5 sm:px-4 py-3">
              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
                Ski Fit
              </div>
              {activeSchool.skiFitDate && activeSchool.skiFitTime ? (
                <>
                  <div className="font-ui text-[18px] sm:text-[20px] font-bold text-[#111B19] tabular-nums leading-tight mt-0.5">
                    {activeSchool.skiFitTime}
                  </div>
                  <div className="text-xs text-[#54595F] mt-0.5">
                    {formatDateShort(activeSchool.skiFitDate)}
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#54595F] mt-1">No Ski Hire</div>
              )}
            </div>
            <div className="px-3.5 sm:px-4 py-3">
              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#54595F]">
                Ski Return
              </div>
              {activeSchool.skiReturnDate && activeSchool.skiReturnTime ? (
                <>
                  <div className="font-ui text-[18px] sm:text-[20px] font-bold text-[#111B19] tabular-nums leading-tight mt-0.5">
                    {activeSchool.skiReturnTime}
                  </div>
                  <div className="text-xs text-[#54595F] mt-0.5">
                    {formatDateShort(activeSchool.skiReturnDate)}
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#54595F] mt-1">No Ski Hire</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RESORT MANAGER ONLY: CLEAN MULTI-SCHOOL FIT & RETURN SCHEDULE */}
      {isManager && subTab === 'fits_returns' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
            <div className="px-4 py-3 bg-[#1F3C47] text-white">
              <h2 className="font-display text-[19px]">Ski Fits (Chronological)</h2>
              <p className="text-[11px] text-white/75">
                Rental 7 fit schedule alongside hotel arrival times
              </p>
            </div>
            {isPortraitMobile ? (
              <div className="divide-y divide-[#E6E6E6]">
                {inboundFits.map((s) => (
                  <div key={s.bookingRef} className="p-3.5 space-y-1 text-xs even:bg-[#F2FBFA]/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui font-bold text-[#111B19] tabular-nums">
                        {formatDateShort(s.skiFitDate)} · {s.skiFitTime}
                      </span>
                      <span className="font-ui text-[11px] font-semibold text-[#54595F] tabular-nums">
                        {s.pax.skiHire} hire pax
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToSchool(s.bookingRef)}
                      className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left block"
                    >
                      {s.bookingRef} · {s.shortName}
                    </button>
                    <div className="font-ui text-[11px] text-[#54595F] tabular-nums">
                      Hotel arrival {formatDateShort(s.arrivalDate)} · {s.arrivalTime}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto ops-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F2FBFA] text-[#1F3C47] font-ui text-[10px] uppercase tracking-[0.5px] border-b border-[#DCE6E9]">
                      <th className="py-2 px-3">Fit Date &amp; Time</th>
                      <th className="py-2 px-3">School</th>
                      <th className="py-2 px-3">Hotel Arrival</th>
                      <th className="py-2 px-3 text-right">Hire PAX</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {inboundFits.map((s) => (
                      <tr key={s.bookingRef} className="even:bg-[#F2FBFA]/50 hover:bg-[#E9FFFF]/40">
                        <td className="py-2 px-3 font-ui font-bold text-[#111B19] tabular-nums whitespace-nowrap">
                          {formatDateShort(s.skiFitDate)} · {s.skiFitTime}
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => onJumpToSchool(s.bookingRef)}
                            className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                          >
                            {s.bookingRef} · {s.shortName}
                          </button>
                        </td>
                        <td className="py-2 px-3 font-ui tabular-nums text-[#54595F] whitespace-nowrap">
                          {formatDateShort(s.arrivalDate)} · {s.arrivalTime}
                        </td>
                        <td className="py-2 px-3 text-right font-ui font-bold tabular-nums">
                          {s.pax.skiHire}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
            <div className="px-4 py-3 bg-[#1F3C47] text-white">
              <h2 className="font-display text-[19px]">Ski Returns (Chronological)</h2>
              <p className="text-[11px] text-white/75">
                Rental 7 return slots across all hire schools
              </p>
            </div>
            {isPortraitMobile ? (
              <div className="divide-y divide-[#E6E6E6]">
                {outboundReturns.map((s) => (
                  <div key={s.bookingRef} className="p-3.5 space-y-1 text-xs even:bg-[#F2FBFA]/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui font-bold text-[#111B19] tabular-nums">
                        {formatDateShort(s.skiReturnDate)} · {s.skiReturnTime}
                      </span>
                      <span className="font-ui text-[11px] font-semibold text-[#54595F] tabular-nums">
                        {s.pax.skiHire} hire pax
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToSchool(s.bookingRef)}
                      className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left block"
                    >
                      {s.bookingRef} · {s.shortName}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto ops-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F2FBFA] text-[#1F3C47] font-ui text-[10px] uppercase tracking-[0.5px] border-b border-[#DCE6E9]">
                      <th className="py-2 px-3">Return Date &amp; Time</th>
                      <th className="py-2 px-3">School</th>
                      <th className="py-2 px-3 text-right">Hire PAX</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6E6]">
                    {outboundReturns.map((s) => (
                      <tr key={s.bookingRef} className="even:bg-[#F2FBFA]/50 hover:bg-[#E9FFFF]/40">
                        <td className="py-2 px-3 font-ui font-bold text-[#111B19] tabular-nums whitespace-nowrap">
                          {formatDateShort(s.skiReturnDate)} · {s.skiReturnTime}
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => onJumpToSchool(s.bookingRef)}
                            className="font-semibold text-[#111B19] hover:underline cursor-pointer text-left"
                          >
                            {s.bookingRef} · {s.shortName}
                          </button>
                        </td>
                        <td className="py-2 px-3 text-right font-ui font-bold tabular-nums">
                          {s.pax.skiHire}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAGE 1: SKI NUMBERS (SEQUENTIAL 3-DIGIT LIST PER SCHOOL) */}
      {subTab === 'ski_numbers' && (
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-[#F2FBFA] border-b border-[#DCE6E9] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[20px] text-[#111B19] leading-tight">
                Ski Numbers
              </h2>
              <p className="text-xs text-[#54595F] mt-0.5">
                Skis and boots share the same 3-digit number · Poles and helmets are not numbered
              </p>
            </div>
            {scopedNumberAssignments.length > 0 && (
              <div className="font-ui text-xs font-bold text-[#1F3C47] tabular-nums">
                #{scopedNumberAssignments[0].skiNumber}–#
                {scopedNumberAssignments[scopedNumberAssignments.length - 1].skiNumber} ·{' '}
                {scopedNumberAssignments.length} students
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 border-b border-[#E6E6E6] flex flex-col sm:flex-row gap-2.5">
            {isManager && (
              <div className="sm:w-[240px]">
                <label htmlFor="ski-num-school-filter" className="sr-only">
                  Select school
                </label>
                <select
                  id="ski-num-school-filter"
                  value={managerSchoolFilter}
                  onChange={(e) => {
                    setManagerSchoolFilter(e.target.value);
                    setNumberSearch('');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-[5px] border border-[#CFE0E5] bg-white text-xs font-semibold text-[#111B19]"
                >
                  {allHireSchools.map((s) => (
                    <option key={s.bookingRef} value={s.bookingRef}>
                      {s.bookingRef} — {s.shortName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#54595F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                data-testid="ski-numbers-search"
                type="search"
                value={numberSearch}
                onChange={(e) => setNumberSearch(e.target.value)}
                placeholder="Search student name or 3-digit number..."
                className="w-full min-h-[44px] pl-9 pr-3 rounded-[5px] border border-[#CFE0E5] bg-white text-xs text-[#111B19] placeholder:text-[#7A8489]"
              />
            </div>
          </div>

          {filteredNumberAssignments.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#54595F]">
              No matching students or 3-digit ski numbers found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:gap-px md:bg-[#E6E6E6]">
              {filteredNumberAssignments.map((item) => {
                const loggedPhotos = photoCountBySkiKey.get(`${item.bookingRef}_${item.skiNumber}`) || 0;
                return (
                  <div
                    key={item.id}
                    data-testid="ski-number-row"
                    className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white even:bg-[#F2FBFA]/45 md:even:bg-white hover:bg-[#E9FFFF]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-[46px] shrink-0 border-r border-[#DCE6E9] pr-2.5 font-ui text-[15px] font-bold text-[#1F3C47] tabular-nums">
                        {item.skiNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#111B19] truncate">
                          {item.studentName}
                        </div>
                        {loggedPhotos > 0 && (
                          <div className="font-ui text-[10px] font-semibold text-[#D97706] tabular-nums">
                            {loggedPhotos} pre-hire {loggedPhotos === 1 ? 'photo' : 'photos'} logged
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleStartCameraDamageForStudent(
                          item.skiNumber,
                          item.studentName,
                          item.bookingRef
                        )
                      }
                      aria-label={`Open camera to log pre-hire damage for ${item.skiNumber} ${item.studentName}`}
                      className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1 rounded-[4px] border border-[#CFE0E5] bg-white hover:bg-[#E9FFFF] hover:border-[#5AC5F1] text-[#1F3C47] font-ui text-[10px] font-bold uppercase cursor-pointer shrink-0 transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#5AC5F1]" />
                      <span className="hidden sm:inline">Photo</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PAGE 2: PRE-HIRE DAMAGE LOG (PHOTO-FIRST, MULTIPLE PHOTOS PER ITEM) */}
      {subTab === 'damage_log' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Hidden shared multi-photo input for appending directly onto existing cards */}
          <input
            ref={appendInputRef}
            data-testid="append-damage-photo-input"
            type="file"
            accept="image/*"
            multiple
            onChange={handleAppendPhotosToExisting}
            className="hidden"
          />

          {/* Capture Form */}
          <form
            data-testid="damage-log-form"
            onSubmit={handleDamageSubmit}
            className="lg:col-span-5 bg-white border border-[#DCE6E9] rounded-[6px] p-4 space-y-3.5 text-xs"
          >
            <div className="pb-2.5 border-b border-[#E6E6E6]">
              <h2 className="font-display text-[20px] text-[#111B19] leading-tight">
                Log Pre-Hire Damage
              </h2>
              <p className="text-xs text-[#54595F] mt-0.5">
                Photograph existing marks on skis or boots and tag with the 3-digit number
              </p>
            </div>

            {dmgError && (
              <div
                role="alert"
                className="p-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#CF2E2E]/30 text-[#CF2E2E] font-semibold"
              >
                {dmgError}
              </div>
            )}

            {isManager && (
              <div>
                <label
                  htmlFor="dmg-school"
                  className="block font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F] mb-1"
                >
                  School
                </label>
                <select
                  id="dmg-school"
                  value={dmgSchoolRef}
                  onChange={(e) => {
                    const nextRef = e.target.value;
                    setDmgSchoolRef(nextRef);
                    if (isValidThreeDigitSkiNumber(dmgSkiNumber)) {
                      const match = findStudentBySkiNumber(
                        state.skiNumberAssignments,
                        nextRef,
                        dmgSkiNumber
                      );
                      if (match) setDmgStudentName(match.studentName);
                    }
                  }}
                  className="w-full min-h-[44px] px-3 rounded-[4px] border border-[#CFE0E5] bg-white text-xs text-[#111B19]"
                >
                  {allHireSchools.map((s) => (
                    <option key={s.bookingRef} value={s.bookingRef}>
                      {s.bookingRef} — {s.shortName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-12 gap-2.5">
              <div className="col-span-4">
                <label
                  htmlFor="dmg-ski-number"
                  className="block font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F] mb-1"
                >
                  3-Digit #
                </label>
                <input
                  id="dmg-ski-number"
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  value={dmgSkiNumber}
                  onChange={(e) => handleSkiNumberChange(e.target.value)}
                  placeholder="104"
                  className="w-full min-h-[44px] px-3 rounded-[4px] border border-[#CFE0E5] font-ui text-base font-bold text-[#111B19] tabular-nums"
                />
              </div>
              <div className="col-span-8">
                <label
                  htmlFor="dmg-student-name"
                  className="block font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F] mb-1"
                >
                  Student Name
                </label>
                <input
                  id="dmg-student-name"
                  type="text"
                  value={dmgStudentName}
                  onChange={(e) => {
                    setDmgStudentName(e.target.value);
                    setDmgError('');
                  }}
                  placeholder="Auto-fills from 3-digit #"
                  className="w-full min-h-[44px] px-3 rounded-[4px] border border-[#CFE0E5] text-xs text-[#111B19]"
                />
              </div>
            </div>

            {matchedStudent && (
              <div className="text-[11px] text-[#1F3C47] font-medium">
                Matched #{matchedStudent.skiNumber} · {matchedStudent.studentName}
              </div>
            )}

            {existingItemForFormNumber && (
              <div className="px-2.5 py-2 rounded-[4px] bg-[#E9FFFF] border border-[#5AC5F1]/40 text-[11px] text-[#1F3C47]">
                #{existingItemForFormNumber.skiNumber} already has{' '}
                <strong>{existingItemForFormNumber.photos.length}</strong> logged{' '}
                {existingItemForFormNumber.photos.length === 1 ? 'photo' : 'photos'} — new photos
                will be added to this equipment item.
              </div>
            )}

            {/* Multi-photo Capture & Library Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                  Equipment Photos
                </span>
                <span className="font-ui text-[10px] font-semibold text-[#54595F] tabular-nums">
                  {dmgStagedPhotos.length} selected
                </span>
              </div>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={handleStagePhotoFiles}
                className="hidden"
              />
              <input
                ref={libraryInputRef}
                data-testid="damage-photo-input"
                type="file"
                accept="image/*"
                multiple
                onChange={handleStagePhotoFiles}
                className="hidden"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={dmgCompressing}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] border border-[#5AC5F1] bg-[#E9FFFF] hover:bg-[#5AC5F1] hover:text-white text-[#1F3C47] font-ui text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={() => libraryInputRef.current?.click()}
                  disabled={dmgCompressing}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] border border-[#CFE0E5] bg-white hover:bg-[#F2FBFA] text-[#1F3C47] font-ui text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  Add Photos
                </button>
              </div>

              {dmgCompressing && (
                <div className="text-[11px] text-[#54595F]">Preparing photos...</div>
              )}

              {dmgStagedPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {dmgStagedPhotos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="relative aspect-[4/3] rounded-[4px] overflow-hidden border border-[#DCE6E9] bg-[#F2FBFA]"
                    >
                      <img
                        src={resolveDamagePhotoSrc(photo.dataUrl)}
                        alt={`Staged damage photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Remove staged photo ${idx + 1}`}
                        onClick={() =>
                          setDmgStagedPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                        }
                        className="absolute top-1 right-1 w-6 h-6 rounded-[4px] bg-[#111B19]/80 text-white inline-flex items-center justify-center cursor-pointer hover:bg-[#CF2E2E]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={dmgCompressing}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer transition-colors disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4" />
              {existingItemForFormNumber
                ? `Add Photos to #${existingItemForFormNumber.skiNumber}`
                : 'Save Pre-Hire Photos'}
            </button>
          </form>

          {/* Logged Photo Register */}
          <div
            data-testid="damage-log-list"
            className="lg:col-span-7 bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#1F3C47] text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[19px] leading-tight">
                  Pre-Hire Damage Log
                </h2>
                <div className="font-ui text-[11px] text-white/75 tabular-nums">
                  {visibleDamageLogs.length} {visibleDamageLogs.length === 1 ? 'item' : 'items'} ·{' '}
                  {totalVisiblePhotos} {totalVisiblePhotos === 1 ? 'photo' : 'photos'}
                </div>
              </div>

              {isManager && (
                <select
                  aria-label="Filter damage log by school"
                  value={managerDamageFilter}
                  onChange={(e) => setManagerDamageFilter(e.target.value)}
                  className="min-h-[36px] px-2.5 rounded-[4px] bg-white text-[#111B19] text-xs font-semibold"
                >
                  <option value="ALL">All Schools</option>
                  {allHireSchools.map((s) => (
                    <option key={s.bookingRef} value={s.bookingRef}>
                      {s.bookingRef} — {s.shortName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {visibleDamageLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#54595F]">
                No pre-hire damage photos logged for this school yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E6E6E6]">
                {visibleDamageLogs.map((entry) => {
                  const school = state.schools.find((s) => s.bookingRef === entry.bookingRef);
                  return (
                    <div
                      key={entry.id}
                      data-testid="damage-log-card"
                      className="p-3.5 sm:p-4 space-y-2.5 bg-white even:bg-[#F2FBFA]/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-ui text-base font-bold text-[#1F3C47] tabular-nums">
                              #{entry.skiNumber}
                            </span>
                            <span className="text-sm font-semibold text-[#111B19]">
                              {entry.studentName}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#54595F] tabular-nums mt-0.5">
                            {isManager && school && (
                              <span>{entry.bookingRef} {school.shortName} ·</span>
                            )}
                            <span className="whitespace-nowrap">
                              {entry.photos.length} {entry.photos.length === 1 ? 'photo' : 'photos'}
                            </span>
                            <span>·</span>
                            <span className="whitespace-nowrap">{entry.loggedBy}</span>
                            <span>·</span>
                            <span className="whitespace-nowrap">{entry.timestamp}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setAppendingEntryId(entry.id);
                            appendInputRef.current?.click();
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] border border-[#CFE0E5] bg-white hover:bg-[#E9FFFF] hover:border-[#5AC5F1] text-[#1F3C47] font-ui text-[10px] font-bold uppercase tracking-[0.4px] whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-[#5AC5F1]" />
                          Add Photo
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {entry.photos.map((photo, idx) => (
                          <div
                            key={photo.id}
                            className="relative group aspect-[4/3] rounded-[4px] overflow-hidden border border-[#DCE6E9] bg-[#F2FBFA]"
                          >
                            <button
                              type="button"
                              onClick={() => setLightbox({ entryId: entry.id, photoIndex: idx })}
                              aria-label={`Inspect photo ${idx + 1} for ski #${entry.skiNumber} ${entry.studentName}`}
                              className="w-full h-full block cursor-pointer"
                            >
                              <img
                                src={resolveDamagePhotoSrc(photo.dataUrl)}
                                alt={`Pre-hire photo ${idx + 1} for ski #${entry.skiNumber} (${entry.studentName})`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                              />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete photo ${idx + 1} for ski #${entry.skiNumber}`}
                              onClick={() => onRemoveDamageLogPhoto(entry.id, photo.id)}
                              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-[4px] bg-[#111B19]/75 text-white inline-flex items-center justify-center cursor-pointer hover:bg-[#CF2E2E] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Photo Inspection Lightbox */}
      {lightboxEntry && lightboxPhoto && lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo inspection for ski #${lightboxEntry.skiNumber} ${lightboxEntry.studentName}`}
          className="fixed inset-0 z-50 bg-[#111B19]/90 backdrop-blur-sm flex flex-col justify-between p-4"
        >
          <div className="flex items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <div className="font-ui text-sm font-bold tabular-nums">
                #{lightboxEntry.skiNumber} · {lightboxEntry.studentName}
              </div>
              <div className="font-ui text-[11px] text-white/75 tabular-nums">
                Photo {lightbox.photoIndex + 1} of {lightboxEntry.photos.length} ·{' '}
                {lightboxPhoto.capturedAt}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close photo preview"
              className="min-h-[44px] min-w-[44px] rounded-[5px] bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center py-4 relative">
            {lightboxEntry.photos.length > 1 && (
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setLightbox((prev) =>
                    prev
                      ? {
                          ...prev,
                          photoIndex:
                            (prev.photoIndex - 1 + lightboxEntry.photos.length) %
                            lightboxEntry.photos.length,
                        }
                      : null
                  )
                }
                className="min-h-[44px] min-w-[44px] mr-2 rounded-[5px] bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={resolveDamagePhotoSrc(lightboxPhoto.dataUrl)}
              alt={`Full view pre-hire photo for ski #${lightboxEntry.skiNumber}`}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] max-w-full rounded-[6px] object-contain border border-white/15"
            />

            {lightboxEntry.photos.length > 1 && (
              <button
                type="button"
                aria-label="Next photo"
                onClick={() =>
                  setLightbox((prev) =>
                    prev
                      ? {
                          ...prev,
                          photoIndex: (prev.photoIndex + 1) % lightboxEntry.photos.length,
                        }
                      : null
                  )
                }
                className="min-h-[44px] min-w-[44px] ml-2 rounded-[5px] bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Instant Camera Capture -> Confirm Pre-Hire Damage Flow */}
      {activeCameraSession && (
        <DamageCameraFlowModal
          skiNumber={activeCameraSession.skiNumber}
          studentName={activeCameraSession.studentName}
          existingPhotoCount={
            photoCountBySkiKey.get(
              `${activeCameraSession.bookingRef}_${activeCameraSession.skiNumber}`
            ) || 0
          }
          onConfirm={handleConfirmCameraDamage}
          onCancel={() => setActiveCameraSession(null)}
        />
      )}
    </div>
  );
};
