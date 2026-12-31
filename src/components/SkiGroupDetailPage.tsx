import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  Check,
  ChevronLeft,
  MoveHorizontal,
  Users,
  X,
} from 'lucide-react';
import { SkiGroupCard, SkiGroupStudent } from '../types/ops';
import {
  LONG_PRESS_SELECT_MS,
  MAX_RECOMMENDED_GROUP_SIZE,
  parseAbilityCode,
  resolveSwipeRevealOffset,
  shouldSnapSwipeOpen,
  SWIPE_MOVE_ACTION_WIDTH,
  wouldBatchExceedGroupLimit,
} from '../utils/skiSchool';

const SWIPE_HINT_STORAGE_KEY = 'select_ops_skigroup_swipe_count';

interface SkiGroupDetailPageProps {
  schoolName: string;
  group: SkiGroupCard;
  allSchoolGroups: SkiGroupCard[];
  students: SkiGroupStudent[];
  canReallocate: boolean;
  onBack: () => void;
  onReallocateStudent: (studentId: string, targetGroupId: string) => void;
  onReallocateStudents: (studentIds: string[], targetGroupId: string) => void;
}

interface PendingOverLimitMove {
  students: SkiGroupStudent[];
  targetGroupId: string;
  targetGroupLabel: string;
  targetAbilityLevel: string;
  currentTargetCount: number;
}

interface SwipeableStudentRowProps {
  student: SkiGroupStudent;
  index: number;
  groupAbilityCode: string;
  canReallocate: boolean;
  isOpen: boolean;
  isSelectionMode: boolean;
  isSelected: boolean;
  selectedCount: number;
  onOpenChange: (open: boolean, viaSwipe?: boolean) => void;
  onPressMove: (student: SkiGroupStudent) => void;
  onLongPressSelect: (studentId: string) => void;
  onToggleSelect: (studentId: string) => void;
  onBatchSwipeMove: () => void;
}

const SwipeableStudentRow: React.FC<SwipeableStudentRowProps> = ({
  student,
  index,
  groupAbilityCode,
  canReallocate,
  isOpen,
  isSelectionMode,
  isSelected,
  selectedCount,
  onOpenChange,
  onPressMove,
  onLongPressSelect,
  onToggleSelect,
  onBatchSwipeMove,
}) => {
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    pointerType: 'mouse' | 'touch';
    pointerId: number | null;
    startX: number;
    startY: number;
    baseOffset: number;
    startTime: number;
    lockedAxis: 'horizontal' | 'vertical' | null;
    lastOffset: number;
    didDrag: boolean;
    didLongPress: boolean;
  }>({
    active: false,
    pointerType: 'touch',
    pointerId: null,
    startX: 0,
    startY: 0,
    baseOffset: 0,
    startTime: 0,
    lockedAxis: null,
    lastOffset: 0,
    didDrag: false,
    didLongPress: false,
  });

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearLongPressTimer();
  }, []);

  const restingOffset = !isSelectionMode && isOpen ? -SWIPE_MOVE_ACTION_WIDTH : 0;
  const currentOffset = dragOffset !== null ? dragOffset : restingOffset;
  const isDragging = dragOffset !== null;

  const startGesture = (
    clientX: number,
    clientY: number,
    pointerType: 'mouse' | 'touch',
    pointerId: number | null = null
  ) => {
    if (!canReallocate) return;
    clearLongPressTimer();
    const initialBase = !isSelectionMode && isOpen ? -SWIPE_MOVE_ACTION_WIDTH : 0;
    gestureRef.current = {
      active: true,
      pointerType,
      pointerId,
      startX: clientX,
      startY: clientY,
      baseOffset: initialBase,
      startTime: Date.now(),
      lockedAxis: null,
      lastOffset: initialBase,
      didDrag: false,
      didLongPress: false,
    };

    // Click and hold (long press) enters multi-select mode / toggles selection
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      const g = gestureRef.current;
      if (!g.active || g.lockedAxis !== null) return;
      g.didLongPress = true;
      g.active = false;
      setDragOffset(null);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(12);
        } catch {
          // ignore vibration errors
        }
      }
      onLongPressSelect(student.id);
    }, LONG_PRESS_SELECT_MS);
  };

  const moveGesture = (
    clientX: number,
    clientY: number,
    captureEl?: HTMLDivElement | null
  ) => {
    const g = gestureRef.current;
    if (!g.active) return;
    const dx = clientX - g.startX;
    const dy = clientY - g.startY;

    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      clearLongPressTimer();
    }

    if (!g.lockedAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        g.lockedAxis = 'vertical';
        g.active = false;
        return;
      }
      g.lockedAxis = 'horizontal';
      if (
        g.pointerType === 'mouse' &&
        g.pointerId !== null &&
        captureEl &&
        !captureEl.hasPointerCapture(g.pointerId)
      ) {
        try {
          captureEl.setPointerCapture(g.pointerId);
        } catch {
          // ignore pointer capture error
        }
      }
    }

    if (g.lockedAxis === 'horizontal') {
      g.didDrag = true;
      const next = resolveSwipeRevealOffset(g.baseOffset, dx, SWIPE_MOVE_ACTION_WIDTH);
      g.lastOffset = next;
      setDragOffset(next);
    }
  };

  const endGesture = (clientX: number) => {
    clearLongPressTimer();
    const g = gestureRef.current;
    if (!g.active) {
      setDragOffset(null);
      return;
    }
    g.active = false;
    const dx = clientX - g.startX;
    const elapsedMs = Math.max(1, Date.now() - g.startTime);

    if (g.lockedAxis === 'horizontal') {
      const openNext = shouldSnapSwipeOpen({
        finalOffset: g.lastOffset,
        deltaX: dx,
        elapsedMs,
        actionWidth: SWIPE_MOVE_ACTION_WIDTH,
      });
      setDragOffset(null);

      if (isSelectionMode) {
        if (openNext) {
          onBatchSwipeMove();
        }
      } else {
        onOpenChange(openNext, openNext && !isOpen);
      }
    } else {
      setDragOffset(null);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    startGesture(e.touches[0].clientX, e.touches[0].clientY, 'touch');
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    moveGesture(e.touches[0].clientX, e.touches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.changedTouches[0];
    endGesture(touch ? touch.clientX : gestureRef.current.startX);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !canReallocate) return;
    startGesture(e.clientX, e.clientY, 'mouse', e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !gestureRef.current.active) return;
    moveGesture(e.clientX, e.clientY, e.currentTarget);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    endGesture(e.clientX);
  };

  const handleSurfaceClick = () => {
    if (gestureRef.current.didLongPress) {
      gestureRef.current.didLongPress = false;
      return;
    }
    if (gestureRef.current.didDrag) {
      gestureRef.current.didDrag = false;
      return;
    }
    if (isSelectionMode) {
      onToggleSelect(student.id);
      return;
    }
    if (isOpen) {
      onOpenChange(false);
    }
  };

  const revealedWidth = Math.min(SWIPE_MOVE_ACTION_WIDTH + 18, Math.max(0, -currentOffset));

  return (
    <div
      data-testid="group-student-row"
      data-student-id={student.id}
      data-swipe-open={!isSelectionMode && isOpen ? 'true' : 'false'}
      data-selected={isSelected ? 'true' : 'false'}
      className="relative overflow-hidden flex items-stretch bg-white"
    >
      {/* Foreground Swipeable Student Surface */}
      <div
        data-testid={`student-swipe-surface-${student.id}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={(e) => {
          if (canReallocate) e.preventDefault();
        }}
        onClick={handleSurfaceClick}
        className={`relative z-10 flex-1 min-w-0 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2.5 select-none touch-pan-y transition-colors ${
          isSelected
            ? 'bg-[#E9FFFF]/75 border-l-[3px] border-l-[#5AC5F1]'
            : index % 2 === 1
            ? 'bg-[#F8FCFC]'
            : 'bg-white'
        } ${
          isDragging ? 'cursor-grabbing' : canReallocate ? 'cursor-grab' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {isSelectionMode ? (
            <span
              aria-hidden="true"
              data-testid={`student-checkbox-${student.id}`}
              className={`w-5 h-5 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                isSelected
                  ? 'bg-[#1F3C47] border-[#1F3C47] text-white'
                  : 'bg-white border-[#B9CED4] text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          ) : (
            <span className="w-5 text-right font-ui text-xs font-bold text-[#54595F] tabular-nums shrink-0">
              {index + 1}.
            </span>
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#111B19] truncate">
              {student.studentName}
            </div>
            <div className="text-[11px] text-[#54595F] truncate">
              Ability {student.abilityCode}
              {student.abilityCode !== groupAbilityCode
                ? ` · Moved into ${groupAbilityCode}`
                : ''}
            </div>
          </div>
        </div>

        {canReallocate && !isSelectionMode && (
          <button
            type="button"
            aria-label={
              isOpen
                ? `Close move option for ${student.studentName}`
                : `Reveal move option for ${student.studentName}`
            }
            data-testid={`student-swipe-toggle-${student.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (gestureRef.current.didDrag || gestureRef.current.didLongPress) {
                gestureRef.current.didDrag = false;
                gestureRef.current.didLongPress = false;
                return;
              }
              onOpenChange(!isOpen);
            }}
            className="min-h-[36px] min-w-[36px] -mr-1 inline-flex items-center justify-center rounded-[4px] text-[#8FA4AC] hover:text-[#1F3C47] hover:bg-[#E9FFFF] cursor-pointer transition-colors shrink-0"
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-[#1F3C47]' : ''
              }`}
            />
          </button>
        )}

        {canReallocate && isSelectionMode && isSelected && (
          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.4px] text-[#1F3C47] shrink-0">
            Selected
          </span>
        )}
      </div>

      {/* Revealed Right Action Drawer (slides in from right on swipe left) */}
      {canReallocate && (
        <div
          style={{ width: `${revealedWidth}px` }}
          className={`shrink-0 overflow-hidden bg-[#1F3C47] flex items-stretch ${
            isDragging ? '' : 'transition-[width] duration-200 ease-out'
          }`}
        >
          <button
            type="button"
            data-testid={`swipe-move-btn-${student.id}`}
            aria-label={
              isSelectionMode
                ? `Move ${selectedCount} selected students to another group`
                : `Move ${student.studentName} to another group`
            }
            tabIndex={isOpen ? 0 : -1}
            onClick={() => (isSelectionMode ? onBatchSwipeMove() : onPressMove(student))}
            className="w-full min-w-[104px] bg-[#1F3C47] hover:bg-[#5AC5F1] active:bg-[#5AC5F1] text-white font-ui text-[11px] font-bold uppercase tracking-[0.5px] flex items-center justify-center gap-1.5 px-2.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
            <span>{isSelectionMode ? `Move (${selectedCount})` : 'Move'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const SkiGroupDetailPage: React.FC<SkiGroupDetailPageProps> = ({
  schoolName,
  group,
  allSchoolGroups,
  students,
  canReallocate,
  onBack,
  onReallocateStudent,
  onReallocateStudents,
}) => {
  const [openSwipeStudentId, setOpenSwipeStudentId] = useState<string | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [movingStudents, setMovingStudents] = useState<SkiGroupStudent[]>([]);
  const [pendingMove, setPendingMove] = useState<PendingOverLimitMove | null>(null);
  const [statusNotice, setStatusNotice] = useState<string>('');
  const [swipeHintCount, setSwipeHintCount] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(SWIPE_HINT_STORAGE_KEY);
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const otherGroups = useMemo(
    () => allSchoolGroups.filter((g) => g.id !== group.id),
    [allSchoolGroups, group.id]
  );

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.studentName.localeCompare(b.studentName)),
    [students]
  );

  // Keep selected IDs synced if students leave this group
  const activeSelectedIds = useMemo(() => {
    const validIds = new Set(sortedStudents.map((s) => s.id));
    return selectedStudentIds.filter((id) => validIds.has(id));
  }, [selectedStudentIds, sortedStudents]);

  const selectedIdSet = useMemo(() => new Set(activeSelectedIds), [activeSelectedIds]);
  const selectedStudentsList = useMemo(
    () => sortedStudents.filter((s) => selectedIdSet.has(s.id)),
    [sortedStudents, selectedIdSet]
  );

  const isSelectionMode = activeSelectedIds.length > 0;
  const isOverLimit = sortedStudents.length > MAX_RECOMMENDED_GROUP_SIZE;
  const allowMove = canReallocate && otherGroups.length > 0;

  const recordSwipeDiscovery = () => {
    setSwipeHintCount((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem(SWIPE_HINT_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleLongPressSelect = (studentId: string) => {
    setOpenSwipeStudentId(null);
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev : [...prev, studentId]
    );
  };

  const handleToggleSelect = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSelectAll = () => {
    setOpenSwipeStudentId(null);
    setSelectedStudentIds(sortedStudents.map((s) => s.id));
  };

  const handleClearSelection = () => {
    setSelectedStudentIds([]);
    setOpenSwipeStudentId(null);
  };

  const handleOpenMovePicker = (targets: SkiGroupStudent[]) => {
    if (targets.length === 0) return;
    setMovingStudents(targets);
    setPendingMove(null);
    setStatusNotice('');
  };

  const handleBatchSwipeMove = () => {
    if (selectedStudentsList.length === 0) return;
    recordSwipeDiscovery();
    handleOpenMovePicker(selectedStudentsList);
  };

  const handleCloseMovePicker = () => {
    setMovingStudents([]);
    setPendingMove(null);
    setOpenSwipeStudentId(null);
  };

  const commitMove = (studentsToMove: SkiGroupStudent[], target: SkiGroupCard) => {
    if (studentsToMove.length === 1) {
      onReallocateStudent(studentsToMove[0].id, target.id);
      setStatusNotice(
        `Moved ${studentsToMove[0].studentName} to ${target.groupLabel} (${target.abilityLevel}).`
      );
    } else {
      onReallocateStudents(
        studentsToMove.map((s) => s.id),
        target.id
      );
      setStatusNotice(
        `Moved ${studentsToMove.length} students to ${target.groupLabel} (${
          target.studentCount + studentsToMove.length
        } pupils).`
      );
    }
    setPendingMove(null);
    setMovingStudents([]);
    setSelectedStudentIds([]);
    setOpenSwipeStudentId(null);
  };

  const handleSelectTargetGroup = (studentsToMove: SkiGroupStudent[], targetGroupId: string) => {
    const target = otherGroups.find((g) => g.id === targetGroupId);
    if (!target || studentsToMove.length === 0) return;

    setStatusNotice('');

    if (
      wouldBatchExceedGroupLimit(
        target.studentCount,
        studentsToMove.length,
        MAX_RECOMMENDED_GROUP_SIZE
      )
    ) {
      setPendingMove({
        students: studentsToMove,
        targetGroupId: target.id,
        targetGroupLabel: target.groupLabel,
        targetAbilityLevel: target.abilityLevel,
        currentTargetCount: target.studentCount,
      });
      return;
    }

    commitMove(studentsToMove, target);
  };

  const confirmPendingOverLimitMove = () => {
    if (!pendingMove) return;
    const target = otherGroups.find((g) => g.id === pendingMove.targetGroupId);
    if (!target) {
      setPendingMove(null);
      return;
    }
    commitMove(pendingMove.students, target);
  };

  const groupAbilityCode = parseAbilityCode(group.abilityLevel);

  const movingSummaryNames = useMemo(() => {
    if (movingStudents.length === 0) return '';
    if (movingStudents.length === 1) return movingStudents[0].studentName;
    if (movingStudents.length <= 3) {
      return movingStudents.map((s) => s.studentName).join(', ');
    }
    return `${movingStudents
      .slice(0, 2)
      .map((s) => s.studentName)
      .join(', ')} + ${movingStudents.length - 2} more`;
  }, [movingStudents]);

  return (
    <div data-testid="ski-group-detail-page" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          data-testid="back-to-groups-btn"
          className="min-h-[44px] inline-flex items-center gap-2 px-3 rounded-[5px] border border-[#CFE0E5] bg-white hover:bg-[#E9FFFF] text-[#1F3C47] font-ui text-[11px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Back to Ski Group Allocation
        </button>
      </div>

      {/* Group Summary Header */}
      <div className="bg-white border border-[#DCE6E9] rounded-[6px] overflow-hidden">
        <div className="px-4 py-3.5 bg-[#1F3C47] text-white flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#5AC5F1]">
              {schoolName} · {group.discipline}
            </div>
            <h2 className="font-display text-[22px] leading-tight mt-0.5">
              {group.groupLabel} — {group.abilityLevel}
            </h2>
          </div>

          <div className="text-right shrink-0">
            <div className="font-ui text-lg font-bold tabular-nums leading-none">
              {sortedStudents.length}
              <span className="text-xs font-normal text-white/75">
                {' '}
                / {MAX_RECOMMENDED_GROUP_SIZE} pupils
              </span>
            </div>
            {isOverLimit && (
              <div
                data-testid="group-over-12-indicator"
                className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#FEF3C7] text-[#92400E] font-ui text-[10px] font-bold uppercase tracking-[0.4px]"
              >
                <AlertTriangle className="w-3 h-3 shrink-0" />
                Over 12 pupils
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-3 bg-[#F2FBFA] border-b border-[#DCE6E9] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#343739]">
          <div>
            <span className="text-[#54595F]">Instructor:</span>{' '}
            <strong className="text-[#111B19]">{group.instructorName}</strong>
          </div>
          <div className="font-ui tabular-nums">
            <span className="text-[#54595F]">Contact:</span> {group.instructorPhone}
          </div>
          <div>
            <span className="text-[#54595F]">Meeting Point:</span>{' '}
            <strong className="text-[#1F3C47]">{group.lollipopNumber}</strong>
          </div>
        </div>

        {isOverLimit && (
          <div
            role="status"
            className="px-4 py-2.5 bg-[#FFFBEB] border-b border-[#FDE68A] flex items-start gap-2 text-xs text-[#92400E]"
          >
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <span>
              This group currently has <strong>{sortedStudents.length} pupils</strong> (above the
              12-pupil recommended ratio). Hold to select students or swipe left to move.
            </span>
          </div>
        )}

        {statusNotice && (
          <div
            role="status"
            data-testid="reallocation-status-notice"
            className="px-4 py-2.5 bg-[#E9FFFF] border-b border-[#5AC5F1]/35 flex items-center gap-2 text-xs font-medium text-[#1F3C47]"
          >
            <Check className="w-4 h-4 text-[#1F3C47] shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Students List Header / Active Multi-Select Toolbar */}
        {isSelectionMode ? (
          <div
            data-testid="multi-select-toolbar"
            className="px-3.5 sm:px-4 py-2.5 bg-[#E9FFFF] border-b border-[#5AC5F1]/50 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2">
              <span
                data-testid="multi-select-count"
                className="font-ui text-xs font-bold uppercase tracking-[0.4px] text-[#1F3C47] tabular-nums"
              >
                {activeSelectedIds.length} selected
              </span>
              <span className="text-[#54595F] text-[11px] hidden sm:inline">
                · Tap more or swipe left to move
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {activeSelectedIds.length < sortedStudents.length && (
                <button
                  type="button"
                  data-testid="multi-select-all-btn"
                  onClick={handleSelectAll}
                  className="min-h-[34px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white hover:bg-[#F2FBFA] text-[#1F3C47] font-ui text-[10px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors"
                >
                  All
                </button>
              )}
              <button
                type="button"
                data-testid="multi-select-clear-btn"
                onClick={handleClearSelection}
                className="min-h-[34px] px-2.5 rounded-[4px] border border-[#CFE0E5] bg-white hover:bg-[#F2FBFA] text-[#54595F] font-ui text-[10px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                data-testid="multi-select-move-btn"
                onClick={handleBatchSwipeMove}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-[4px] bg-[#1F3C47] hover:bg-[#5AC5F1] text-white font-ui text-[10px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
              >
                <ArrowRightLeft className="w-3 h-3 shrink-0" />
                Move ({activeSelectedIds.length})
              </button>
            </div>
          </div>
        ) : (
          <div className="px-4 py-2.5 bg-white border-b border-[#E6E6E6] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
              <Users className="w-3.5 h-3.5 text-[#5AC5F1]" />
              Allocated Students ({sortedStudents.length})
            </div>
            {allowMove && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#54595F]">
                <ChevronLeft className="w-3 h-3 text-[#5AC5F1]" />
                Hold to select · Swipe left
              </span>
            )}
          </div>
        )}

        {sortedStudents.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#54595F]">
            No students are currently allocated to {group.groupLabel}.
          </div>
        ) : (
          <div className="divide-y divide-[#E6E6E6]">
            {sortedStudents.map((student, idx) => (
              <SwipeableStudentRow
                key={student.id}
                student={student}
                index={idx}
                groupAbilityCode={groupAbilityCode}
                canReallocate={allowMove}
                isOpen={openSwipeStudentId === student.id}
                isSelectionMode={isSelectionMode}
                isSelected={selectedIdSet.has(student.id)}
                selectedCount={activeSelectedIds.length}
                onOpenChange={(open, viaSwipe) => {
                  setOpenSwipeStudentId(open ? student.id : null);
                  if (open && viaSwipe) {
                    recordSwipeDiscovery();
                  }
                }}
                onPressMove={(st) => handleOpenMovePicker([st])}
                onLongPressSelect={handleLongPressSelect}
                onToggleSelect={handleToggleSelect}
                onBatchSwipeMove={handleBatchSwipeMove}
              />
            ))}
          </div>
        )}
      </div>

      {/* Discreet Discovery Tooltip (dismissed after 2 swipes, or live prompt in selection mode) */}
      {allowMove && sortedStudents.length > 0 && (isSelectionMode || swipeHintCount < 2) && (
        <div className="flex justify-center">
          <div
            data-testid="student-swipe-tooltip"
            role="note"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#1F3C47]/88 text-white/95 font-ui text-[10px] font-medium tracking-[0.2px] shadow-sm"
          >
            <MoveHorizontal className="w-3 h-3 text-[#5AC5F1] shrink-0" />
            <span>
              {isSelectionMode
                ? `Swipe left to move ${activeSelectedIds.length} selected ${
                    activeSelectedIds.length === 1 ? 'student' : 'students'
                  }`
                : 'Hold to multi-select · Swipe left to move'}
            </span>
          </div>
        </div>
      )}

      {/* Move Student(s) to Another Group Sheet / Modal */}
      {movingStudents.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            movingStudents.length === 1
              ? `Move ${movingStudents[0].studentName} to another group`
              : `Move ${movingStudents.length} students to another group`
          }
          data-testid="move-student-modal"
          onClick={handleCloseMovePicker}
          className="fixed inset-0 z-50 bg-[#111B19]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-[10px] sm:rounded-[6px] border border-[#DCE6E9] shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col"
          >
            <div className="px-4 py-3 bg-[#1F3C47] text-white flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-ui text-[10px] font-bold uppercase tracking-[0.6px] text-[#5AC5F1]">
                  Move to Another Group
                </div>
                <h3 className="font-display text-[20px] leading-tight mt-0.5 truncate">
                  {movingStudents.length === 1
                    ? movingStudents[0].studentName
                    : `${movingStudents.length} Students`}
                </h3>
                <div className="text-[11px] text-white/80 mt-0.5 truncate">
                  {movingStudents.length === 1
                    ? `From ${group.groupLabel} (${group.abilityLevel})`
                    : movingSummaryNames}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseMovePicker}
                aria-label="Close move student picker"
                className="min-h-[36px] min-w-[36px] rounded-[4px] bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 space-y-3 overflow-y-auto">
              {/* Non-blocking Over-12 Warning Confirmation */}
              {pendingMove ? (
                <div
                  role="alert"
                  data-testid="over-12-warning"
                  className="p-3.5 rounded-[5px] bg-[#FFFBEB] border border-[#D97706]/45 space-y-3 text-xs"
                >
                  <div className="flex items-start gap-2.5 text-[#92400E]">
                    <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold text-[#92400E]">Group size warning</div>
                      <p>
                        <strong>{pendingMove.targetGroupLabel}</strong> ({pendingMove.targetAbilityLevel})
                        currently has <strong>{pendingMove.currentTargetCount} pupils</strong>. Moving{' '}
                        <strong>
                          {pendingMove.students.length === 1
                            ? pendingMove.students[0].studentName
                            : `${pendingMove.students.length} students`}
                        </strong>{' '}
                        will take it to{' '}
                        <strong>
                          {pendingMove.currentTargetCount + pendingMove.students.length} pupils
                        </strong>{' '}
                        (above the recommended limit of 12).
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="confirm-over-12-move"
                      onClick={confirmPendingOverLimitMove}
                      className="min-h-[44px] px-3.5 rounded-[4px] bg-[#D97706] hover:bg-[#B45309] text-white font-ui text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors"
                    >
                      Move Anyway ({pendingMove.currentTargetCount + pendingMove.students.length}{' '}
                      pupils)
                    </button>
                    <button
                      type="button"
                      data-testid="cancel-over-12-move"
                      onClick={() => setPendingMove(null)}
                      className="min-h-[44px] px-3.5 rounded-[4px] border border-[#CFE0E5] bg-white hover:bg-[#F2FBFA] text-[#343739] font-ui text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer transition-colors"
                    >
                      Choose Another Group
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                    Select Destination Group
                  </div>
                  <div className="divide-y divide-[#E6E6E6] border border-[#DCE6E9] rounded-[5px] overflow-hidden">
                    {otherGroups.map((target) => {
                      const projectedCount = target.studentCount + movingStudents.length;
                      const willExceed = wouldBatchExceedGroupLimit(
                        target.studentCount,
                        movingStudents.length,
                        MAX_RECOMMENDED_GROUP_SIZE
                      );
                      return (
                        <button
                          key={target.id}
                          type="button"
                          data-testid={`move-target-group-${target.id}`}
                          onClick={() => handleSelectTargetGroup(movingStudents, target.id)}
                          className="w-full min-h-[54px] px-3.5 py-2.5 bg-white hover:bg-[#E9FFFF] active:bg-[#E9FFFF] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#111B19] truncate">
                              {target.groupLabel} · {target.abilityLevel}
                            </div>
                            <div className="text-[11px] text-[#54595F] truncate mt-0.5">
                              {target.instructorName} · {target.lollipopNumber}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`font-ui text-xs font-bold tabular-nums ${
                                willExceed ? 'text-[#B45309]' : 'text-[#1F3C47]'
                              }`}
                            >
                              {movingStudents.length > 1
                                ? `${target.studentCount} → ${projectedCount}`
                                : `${target.studentCount} / ${MAX_RECOMMENDED_GROUP_SIZE}`}
                            </div>
                            {willExceed && (
                              <div className="font-ui text-[9px] font-bold uppercase text-[#D97706]">
                                Over 12 warning
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
