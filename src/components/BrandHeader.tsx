import React, { useEffect, useRef, useState } from 'react';
import {
  BedDouble,
  Bus,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileDown,
  FileSpreadsheet,
  LayoutGrid,
  MountainSnow,
  Phone,
  School,
  Settings,
  Sparkles,
  Users,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import {
  DEFAULT_SKI_REP_NAME,
  DEFAULT_SKI_REP_SCHOOL_REF,
  NavTab,
  SchoolGroup,
  UserRole,
} from '../types/ops';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useViewportMode } from '../hooks/useViewportMode';
import { formatDateShort } from '../utils/opsEngine';

interface BrandHeaderProps {
  role: UserRole;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  activeRepSchool?: SchoolGroup;
  onOpenTravisImport: () => void;
  onOpenBatchPdf: () => void;
  onOpenSettings: () => void;
  openFlagsCount: number;
}

export const SelectTwinPeakLogo: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 select-none">
    <svg
      width={compact ? 26 : 36}
      height={compact ? 20 : 28}
      viewBox="0 0 44 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M2 30L16 5L25 21L31 11L42 30H2Z" fill="#5AC5F1" />
      <path d="M16 5L11.5 13L14.5 15L17.2 12.6L20.3 15L16 5Z" fill="#FFFFFF" />
      <path d="M31 11L27.8 16.2L30.2 17.5L32.4 15.8L34.6 17.8L31 11Z" fill="#FFFFFF" />
      <rect x="2" y="31.5" width="40" height="2.2" fill="#1F3C47" />
    </svg>
    <div className="flex items-center gap-1.5 leading-none">
      <span className="font-display text-[19px] sm:text-[21px] md:text-[22px] font-bold tracking-tight text-[#343739]">
        select
      </span>
      <div className={`${compact ? 'hidden xl:flex' : 'flex'} flex-col border-l border-[#343739]/25 pl-1.5`}>
        <span className="font-ui text-[8.5px] font-bold uppercase tracking-[0.8px] text-[#343739]">
          SCHOOL SKIING
        </span>
        <span className="font-ui text-[7.5px] font-bold uppercase tracking-[0.7px] text-[#5AC5F1] mt-0.5">
          EMPLOYEE OWNED
        </span>
      </div>
    </div>
  </div>
);

interface NavItemDef {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function getNavItemsForRole(role: UserRole): NavItemDef[] {
  if (role === 'resort_manager') {
    return [
      { id: 'home', label: 'Bookings', icon: ClipboardList },
      { id: 'accommodation', label: 'Accommodation', icon: BedDouble },
      { id: 'ski_school', label: 'Ski School', icon: MountainSnow },
      { id: 'ski_shop', label: 'Ski Shop', icon: Wrench },
      { id: 'evening_entertainment', label: 'Evening Entertainment', icon: Sparkles },
      { id: 'travel', label: 'Travel', icon: Bus },
      { id: 'rep_management', label: 'Rep Management', icon: Users },
    ];
  }

  if (role === 'ski_rep') {
    return [
      { id: 'home', label: 'Hubs', icon: LayoutGrid },
      { id: 'my_school', label: 'Itinerary', icon: CalendarDays },
      { id: 'accommodation', label: 'Accommodation', icon: BedDouble },
      { id: 'ski_school', label: 'Ski School', icon: MountainSnow },
      { id: 'ski_shop', label: 'Ski Shop', icon: Wrench },
      { id: 'evening_entertainment', label: 'Evening Entertainment', icon: Sparkles },
      { id: 'travel', label: 'Travel', icon: Bus },
    ];
  }

  if (role === 'party_leader') {
    return [
      { id: 'home', label: 'My School', icon: School },
      { id: 'accommodation', label: 'Accommodation', icon: BedDouble },
      { id: 'ski_school', label: 'Ski School', icon: MountainSnow },
      { id: 'evening_entertainment', label: 'Evening Entertainment', icon: Sparkles },
      { id: 'travel', label: 'Travel', icon: Bus },
    ];
  }

  // ski_school role
  return [{ id: 'ski_school', label: 'Ski School', icon: MountainSnow }];
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({
  role,
  activeTab,
  onTabChange,
  activeRepSchool,
  onOpenTravisImport,
  onOpenBatchPdf,
  onOpenSettings,
  openFlagsCount,
}) => {
  const isOnline = useOnlineStatus();
  const { isLandscapeMobile } = useViewportMode();
  const [tripDetailsOpen, setTripDetailsOpen] = useState(false);
  const [dragProgress, setDragProgress] = useState<number | null>(null);
  const [bottomScrollHints, setBottomScrollHints] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });
  const headerRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const bottomScrollRef = useRef<HTMLDivElement | null>(null);
  const tripDetailsOpenRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  const dragStateRef = useRef<{
    active: boolean;
    dragging: boolean;
    source: 'touch' | 'pointer' | null;
    startY: number;
    startX: number;
    startOpen: boolean;
    drawerHeight: number;
    latestProgress: number;
  }>({
    active: false,
    dragging: false,
    source: null,
    startY: 0,
    startX: 0,
    startOpen: false,
    drawerHeight: 96,
    latestProgress: 0,
  });

  useEffect(() => {
    tripDetailsOpenRef.current = tripDetailsOpen;
  }, [tripDetailsOpen]);

  const navItems = getNavItemsForRole(role);
  const homeTabId: NavTab = role === 'ski_school' ? 'ski_school' : 'home';
  const hideBottomBar = role === 'ski_rep' && activeTab === 'home';
  const isCoverSchool =
    role === 'ski_rep' &&
    activeRepSchool !== undefined &&
    activeRepSchool.bookingRef !== DEFAULT_SKI_REP_SCHOOL_REF;

  const isDrawerDragging = dragProgress !== null;
  const effectiveProgress = dragProgress !== null ? dragProgress : tripDetailsOpen ? 1 : 0;

  // 1-to-1 finger-tracking drag from top; snaps closed if released before fully in place; auto-hides on scroll down
  useEffect(() => {
    if (role !== 'ski_rep' || !activeRepSchool) return;

    let lastScrollY = window.scrollY;

    const finishDrag = () => {
      const ds = dragStateRef.current;
      if (ds.dragging) {
        if (!ds.startOpen) {
          // Only lock open if dragged fully into place; otherwise snap closed again
          const shouldStayOpen = ds.latestProgress >= 0.92;
          setTripDetailsOpen(shouldStayOpen);
        } else {
          // Dragging up from open closes once pulled back noticeably
          const shouldStayOpen = ds.latestProgress >= 0.8;
          setTripDetailsOpen(shouldStayOpen);
        }
        setDragProgress(null);
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 250);
      }
      ds.active = false;
      ds.dragging = false;
      ds.source = null;
    };

    const handleScroll = () => {
      const currentY = window.scrollY;
      if (tripDetailsOpenRef.current && !dragStateRef.current.dragging && currentY > lastScrollY + 4) {
        setTripDetailsOpen(false);
      }
      lastScrollY = currentY;
    };

    const handleWheel = (e: WheelEvent) => {
      if (tripDetailsOpenRef.current && e.deltaY > 10) {
        setTripDetailsOpen(false);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const x = e.touches[0].clientX;
      const isOpen = tripDetailsOpenRef.current;
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 64;
      // Only allow pulling open when the finger starts right at the top bar area
      const eligible = isOpen || y <= headerBottom + 20;
      if (!eligible) return;

      const measuredHeight = Math.max(drawerRef.current?.offsetHeight || 96, 60);
      dragStateRef.current = {
        active: true,
        dragging: false,
        source: 'touch',
        startY: y,
        startX: x,
        startOpen: isOpen,
        drawerHeight: measuredHeight,
        latestProgress: isOpen ? 1 : 0,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active || ds.source !== 'touch' || e.touches.length !== 1) return;

      const currentY = e.touches[0].clientY;
      const currentX = e.touches[0].clientX;
      const dy = currentY - ds.startY;
      const dx = Math.abs(currentX - ds.startX);

      if (!ds.dragging) {
        if (Math.abs(dy) < 5 && dx < 5) return;
        // Cancel if user is scrolling horizontally or scrolling normal page content
        if (dx > Math.abs(dy) * 0.9) {
          ds.active = false;
          return;
        }
        if (!ds.startOpen && dy <= 0) {
          ds.active = false;
          return;
        }
        if (ds.startOpen && dy >= 0) {
          ds.active = false;
          return;
        }
        ds.dragging = true;
      }

      if (e.cancelable) {
        e.preventDefault();
      }
      const rawProgress = ds.startOpen ? 1 + dy / ds.drawerHeight : dy / ds.drawerHeight;
      const clamped = Math.max(0, Math.min(1, rawProgress));
      ds.latestProgress = clamped;
      setDragProgress(clamped);
    };

    const handleTouchEnd = () => {
      if (dragStateRef.current.source === 'touch') {
        finishDrag();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active || ds.source !== 'pointer') return;

      const dy = e.clientY - ds.startY;
      const dx = Math.abs(e.clientX - ds.startX);

      if (!ds.dragging) {
        if (Math.abs(dy) < 5 && dx < 5) return;
        if (dx > Math.abs(dy)) {
          ds.active = false;
          return;
        }
        if (!ds.startOpen && dy <= 0) {
          ds.active = false;
          return;
        }
        if (ds.startOpen && dy >= 0) {
          ds.active = false;
          return;
        }
        ds.dragging = true;
      }

      const rawProgress = ds.startOpen ? 1 + dy / ds.drawerHeight : dy / ds.drawerHeight;
      const clamped = Math.max(0, Math.min(1, rawProgress));
      ds.latestProgress = clamped;
      setDragProgress(clamped);
    };

    const handlePointerUp = () => {
      if (dragStateRef.current.source === 'pointer') {
        finishDrag();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (tripDetailsOpenRef.current && e.key === 'Escape') {
        setTripDetailsOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [role, activeRepSchool]);

  // Close trip details if role changes away from ski_rep
  useEffect(() => {
    if (role !== 'ski_rep') {
      setTripDetailsOpen(false);
      setDragProgress(null);
    }
  }, [role]);

  const updateBottomScrollHints = () => {
    const el = bottomScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = maxScroll > 4 && el.scrollLeft < maxScroll - 4;
    setBottomScrollHints((prev) =>
      prev.canScrollLeft === nextLeft && prev.canScrollRight === nextRight
        ? prev
        : { canScrollLeft: nextLeft, canScrollRight: nextRight }
    );
  };

  useEffect(() => {
    if (hideBottomBar) return;
    const el = bottomScrollRef.current;
    if (!el) return;

    updateBottomScrollHints();
    const rafId = window.requestAnimationFrame(updateBottomScrollHints);

    const handleResize = () => updateBottomScrollHints();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateBottomScrollHints);
      observer.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [role, activeTab, isLandscapeMobile, navItems.length, hideBottomBar]);

  const handleScrollBottomBar = (direction: -1 | 1) => {
    const el = bottomScrollRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return; // Handled by native touch listeners above
    if (role !== 'ski_rep' || !activeRepSchool) return;
    const target = e.target as HTMLElement;
    if (target.closest('select, option')) return;

    const isOpen = tripDetailsOpenRef.current;
    const measuredHeight = Math.max(drawerRef.current?.offsetHeight || 96, 60);
    dragStateRef.current = {
      active: true,
      dragging: false,
      source: 'pointer',
      startY: e.clientY,
      startX: e.clientX,
      startOpen: isOpen,
      drawerHeight: measuredHeight,
      latestProgress: isOpen ? 1 : 0,
    };
  };

  const handleTopBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (role !== 'ski_rep' || !activeRepSchool) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-header-action="true"], select, option')) {
      return;
    }
    setTripDetailsOpen((prev) => !prev);
  };

  const handleNavAction = (tab: NavTab) => {
    setTripDetailsOpen(false);
    setDragProgress(null);
    onTabChange(tab);
  };

  return (
    <>
      <header
        ref={headerRef}
        className="no-print sticky top-0 z-40 bg-[#E9FFFF] border-b border-[#CFEAF0] touch-none"
        style={{ boxShadow: '0 4px 40px rgba(0,0,0,0.08)' }}
      >
        {/* Single Main Header Row — tap or drag down from top bar in Ski Rep view to reveal Hotel & Trip Details */}
        <div
          onClick={handleTopBarClick}
          onPointerDown={handleHeaderPointerDown}
          data-testid="brand-header-bar"
          className={`relative max-w-[1440px] mx-auto px-2.5 sm:px-5 ${
            isLandscapeMobile ? 'h-[44px]' : 'h-[54px] md:h-[62px]'
          } flex items-center justify-between gap-1.5 sm:gap-2 ${
            role === 'ski_rep' ? 'cursor-pointer select-none' : ''
          }`}
        >
          {/* Left: Select School Skiing Twin-Peak Brand Lockup */}
          <button
            type="button"
            data-header-action="true"
            onClick={() => handleNavAction(homeTabId)}
            className="flex items-center text-left focus-visible:outline-2 focus-visible:outline-[#1F3C47] rounded-[4px] shrink-0 cursor-pointer"
            aria-label="Select School Skiing Resort Ops Home"
          >
            <SelectTwinPeakLogo compact />
          </button>

          {/* Center: Desktop Primary Navigation Links (xl+ only; mobile/tablet use scrollable bottom bar) */}
          <nav
            aria-label="Primary resort operations hubs"
            className="hidden xl:flex items-center gap-0.5 min-w-0"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-header-action="true"
                  onClick={() => handleNavAction(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`font-ui text-[11px] font-bold uppercase tracking-[0.55px] px-2.5 py-2 rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-[#111B19] bg-white/95 border-[#5AC5F1]'
                      : 'text-[#343739] hover:text-[#111B19] hover:bg-white/60 border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Signed-In Rep Detail + Role Switcher + Manager Actions + Settings */}
          <div className="flex items-center gap-1.5 shrink-0 min-w-0">
            {!isOnline && (
              <span
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#FFFBEB] text-[#D97706] border border-[#D97706]/30 font-ui text-[10px] font-bold uppercase tracking-[0.4px]"
                title="Offline Mode — Using cached localStorage data"
              >
                <WifiOff className="w-3.5 h-3.5" />
                Offline
              </span>
            )}

            {role === 'ski_rep' && activeRepSchool && (
              <button
                type="button"
                data-header-action="true"
                onClick={() => setTripDetailsOpen((prev) => !prev)}
                aria-expanded={tripDetailsOpen}
                aria-controls="header-trip-details-drawer"
                data-testid="header-rep-identity"
                title="Tap or swipe down to view hotel and trip details"
                className={`inline-flex items-center gap-1.5 text-right leading-tight px-2 py-1 rounded-[4px] transition-colors cursor-pointer min-w-0 max-w-[215px] sm:max-w-[260px] ${
                  tripDetailsOpen ? 'bg-white/90' : 'hover:bg-white/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-ui text-[11px] font-bold text-[#111B19] truncate">
                    {DEFAULT_SKI_REP_NAME}
                  </div>
                  <div
                    className={`font-ui text-[10px] font-semibold truncate tabular-nums ${
                      isCoverSchool ? 'text-[#B45309]' : 'text-[#54595F]'
                    }`}
                  >
                    {activeRepSchool.bookingRef} · {activeRepSchool.shortName}
                  </div>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#1F3C47] shrink-0 transition-transform duration-150 ${
                    tripDetailsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            {role === 'resort_manager' && (
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  type="button"
                  data-header-action="true"
                  onClick={onOpenTravisImport}
                  className="h-[36px] inline-flex items-center gap-1.5 px-2.5 rounded-[5px] bg-white border border-[#343739] text-[#343739] hover:bg-[#5AC5F1] hover:text-white hover:border-[#5AC5F1] transition-colors font-ui text-[11px] font-bold uppercase tracking-[0.5px] whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  Import TRAVIS
                </button>
                <button
                  type="button"
                  data-header-action="true"
                  onClick={onOpenBatchPdf}
                  className="h-[36px] inline-flex items-center gap-1.5 px-2.5 rounded-[5px] bg-[#5AC5F1] text-white hover:bg-[#1F3C47] transition-colors font-ui text-[11px] font-bold uppercase tracking-[0.5px] whitespace-nowrap cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 shrink-0" />
                  Batch PDFs
                </button>
              </div>
            )}

            <button
              type="button"
              data-header-action="true"
              onClick={() => {
                setTripDetailsOpen(false);
                onOpenSettings();
              }}
              data-testid="open-settings-btn"
              aria-label="Open settings, switch role, change school, and resort tools"
              className="relative min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[5px] bg-white border border-[#343739]/30 text-[#343739] hover:bg-[#1F3C47] hover:text-white hover:border-[#1F3C47] transition-colors cursor-pointer shrink-0"
            >
              <Settings className="w-4 h-4" />
              {role === 'resort_manager' && openFlagsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-[4px] bg-[#CF2E2E] text-white font-ui text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {openFlagsCount}
                </span>
              )}
              {isCoverSchool && (
                <span
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#D97706] border border-white"
                  title="Viewing cover school"
                />
              )}
            </button>
          </div>

          {/* Subtle pull-down gesture indicator on Ski Rep top bar */}
          {role === 'ski_rep' && activeRepSchool && !tripDetailsOpen && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[3px] left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-full bg-[#1F3C47]/20"
            />
          )}
        </div>

        {/* Interactive Finger-Tracking Hotel & Trip Detail Drawer (follows drag; snaps closed if released early) */}
        {role === 'ski_rep' && activeRepSchool && (
          <div
            className={`absolute left-0 right-0 top-full z-40 overflow-hidden ${
              tripDetailsOpen || isDrawerDragging ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div
              ref={drawerRef}
              id="header-trip-details-drawer"
              data-testid="header-trip-details-drawer"
              data-state={tripDetailsOpen ? 'open' : isDrawerDragging ? 'dragging' : 'closed'}
              data-progress={effectiveProgress.toFixed(2)}
              role="region"
              aria-label="Hotel and trip details"
              aria-hidden={!tripDetailsOpen && !isDrawerDragging}
              style={{
                transform: `translate3d(0, ${-((1 - effectiveProgress) * 100)}%, 0)`,
              }}
              className={`bg-white border-b border-[#CFEAF0] shadow-[0_12px_32px_rgba(17,27,25,0.14)] will-change-transform ${
                isDrawerDragging ? 'transition-none' : 'transition-transform duration-200 ease-out'
              }`}
            >
              <div className="max-w-[1440px] mx-auto px-3.5 sm:px-5 py-3 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="font-display text-[20px] sm:text-[22px] text-[#111B19] leading-tight">
                      {activeRepSchool.name}
                    </span>
                    <span className="font-ui text-[11px] font-bold text-[#1F3C47] tabular-nums">
                      {formatDateShort(activeRepSchool.arrivalDate)} ({activeRepSchool.arrivalTime}) –{' '}
                      {formatDateShort(activeRepSchool.departureDate)} ({activeRepSchool.departureTime})
                    </span>
                  </div>
                  <p className="text-xs font-ui text-[#343739] tabular-nums leading-snug">
                    <strong className="text-[#1F3C47]">Hotel Uappala Sestriere</strong>
                    {' · '}
                    <strong className="text-[#111B19]">{activeRepSchool.bookingRef}</strong>
                    {' · '}
                    <strong className="text-[#111B19]">{activeRepSchool.pax.master} PAX</strong>
                    {' · '}
                    {activeRepSchool.transportMode}
                    {' · '}
                    <span className="text-[#54595F]">
                      PL: {activeRepSchool.partyLeaderName}
                    </span>
                    {' '}
                    <span className="inline-flex items-center gap-0.5 text-[#54595F]">
                      <Phone className="w-3 h-3 text-[#5AC5F1]" />
                      {activeRepSchool.partyLeaderPhone}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setTripDetailsOpen(false)}
                  data-testid="close-trip-details-btn"
                  aria-label="Close hotel and trip details"
                  tabIndex={tripDetailsOpen ? 0 : -1}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[5px] bg-[#F2FBFA] border border-[#CFE0E5] text-[#343739] hover:bg-[#1F3C47] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {/* Subtle bottom pull-lock accent bar while dragging */}
              <div className="h-[2px] w-full bg-[#E9FFFF] overflow-hidden">
                <div
                  className="h-full bg-[#5AC5F1] origin-left"
                  style={{
                    transform: `scaleX(${effectiveProgress})`,
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Horizontally Scrollable Bottom Hubs Bar (<1280px — shown inside hubs, hidden on Rep tiles home) */}
      {navItems.length > 1 && !hideBottomBar && (
        <nav
          aria-label="Scrollable resort hubs navigation"
          data-testid="bottom-hubs-nav"
          className="no-print xl:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#D9E6EA] shadow-[0_-4px_20px_rgba(17,27,25,0.06)]"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="relative">
            <div
              ref={bottomScrollRef}
              onScroll={updateBottomScrollHints}
              data-testid="bottom-hubs-scroll"
              className="flex items-stretch overflow-x-auto ops-scroll snap-x snap-proximity scroll-smooth px-1 scroll-px-10"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavAction(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`shrink-0 snap-start cursor-pointer relative transition-colors whitespace-nowrap ${
                      isLandscapeMobile
                        ? 'h-[44px] px-3 flex items-center justify-center gap-1.5'
                        : 'min-w-[82px] h-[56px] px-3 flex flex-col items-center justify-center gap-0.5'
                    } ${
                      isActive
                        ? 'text-[#111B19] bg-[#E9FFFF]/80 font-bold'
                        : 'text-[#54595F] hover:text-[#111B19]'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-0 left-2 right-2 h-[3px] bg-[#5AC5F1]" />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#1F3C47]' : 'text-[#54595F]'
                      }`}
                    />
                    <span className="font-ui text-[10px] uppercase tracking-[0.45px]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Left scroll arrow indicator when earlier hubs exist off-screen */}
            {bottomScrollHints.canScrollLeft && (
              <div className="pointer-events-none absolute left-0 top-0 bottom-0 flex items-center pl-1 pr-5 bg-gradient-to-r from-white via-white/95 to-transparent">
                <button
                  type="button"
                  onClick={() => handleScrollBottomBar(-1)}
                  data-testid="bottom-hubs-scroll-left"
                  aria-label="Scroll hubs left"
                  className="pointer-events-auto w-6 h-7 flex items-center justify-center rounded-[4px] bg-[#E9FFFF] border border-[#5AC5F1]/70 text-[#1F3C47] shadow-xs hover:bg-[#5AC5F1] hover:text-white active:scale-95 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            )}

            {/* Right scroll arrow indicator when more hubs exist off-screen */}
            {bottomScrollHints.canScrollRight && (
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 flex items-center justify-end pl-5 pr-1 bg-gradient-to-l from-white via-white/95 to-transparent">
                <button
                  type="button"
                  onClick={() => handleScrollBottomBar(1)}
                  data-testid="bottom-hubs-scroll-right"
                  aria-label="Scroll hubs right"
                  className="pointer-events-auto w-6 h-7 flex items-center justify-center rounded-[4px] bg-[#E9FFFF] border border-[#5AC5F1]/70 text-[#1F3C47] shadow-xs hover:bg-[#5AC5F1] hover:text-white active:scale-95 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </>
  );
};
