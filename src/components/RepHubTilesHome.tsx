import React, { useState } from 'react';
import {
  BedDouble,
  Bus,
  CalendarDays,
  ChevronRight,
  MountainSnow,
  RotateCcw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_SKI_REP_SCHOOL_REF,
  NavTab,
  SchoolGroup,
} from '../types/ops';
import { useViewportMode } from '../hooks/useViewportMode';

import hubMySchoolImg from '../assets/images/hub_my_school_1797694907277.jpg';
import hubAccommodationImg from '../assets/images/hub_accommodation_1797690047168.jpg';
import hubSkiSchoolImg from '../assets/images/hub_ski_school_1797690045424.jpg';
import hubSkiShopImg from '../assets/images/hub_ski_shop_1797690045954.jpg';
import hubEveningImg from '../assets/images/hub_evening_entertainment_1797690046595.jpg';
import hubTravelImg from '../assets/images/hub_travel_1797690047768.jpg';

interface RepHubTilesHomeProps {
  school: SchoolGroup;
  onJumpToHub: (tab: NavTab) => void;
  onChangeSchool: (bookingRef: string) => void;
}

interface HubTileDef {
  id: NavTab;
  title: string;
  image: string;
  imageAlt: string;
  icon: React.ComponentType<{ className?: string }>;
  fallbackGradient: string;
}

export const RepHubTilesHome: React.FC<RepHubTilesHomeProps> = ({
  school,
  onJumpToHub,
  onChangeSchool,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const { isLandscapeMobile } = useViewportMode();
  const isCoverSchool = school.bookingRef !== DEFAULT_SKI_REP_SCHOOL_REF;

  const hubTiles: HubTileDef[] = [
    {
      id: 'my_school',
      title: 'Itinerary',
      image: hubMySchoolImg,
      imageAlt: 'British school ski group and teachers on a sunlit Sestriere alpine terrace',
      icon: CalendarDays,
      fallbackGradient: 'from-[#1F3C47] via-[#285E73] to-[#5AC5F1]',
    },
    {
      id: 'accommodation',
      title: 'Accommodation',
      image: hubAccommodationImg,
      imageAlt: 'Hotel Uappala Sestriere alpine terrace and dining room in snow',
      icon: BedDouble,
      fallbackGradient: 'from-[#1F3C47] via-[#2C5464] to-[#5AC5F1]',
    },
    {
      id: 'ski_school',
      title: 'Ski School',
      image: hubSkiSchoolImg,
      imageAlt: 'School ski group following an instructor on a sunlit Sestriere piste',
      icon: MountainSnow,
      fallbackGradient: 'from-[#1F3C47] via-[#256D85] to-[#5AC5F1]',
    },
    {
      id: 'ski_shop',
      title: 'Ski Shop',
      image: hubSkiShopImg,
      imageAlt: 'Alpine ski rental workshop with racked skis, boots, and helmets',
      icon: Wrench,
      fallbackGradient: 'from-[#1F3C47] via-[#344E58] to-[#5AC5F1]',
    },
    {
      id: 'evening_entertainment',
      title: 'Evening Entertainment',
      image: hubEveningImg,
      imageAlt: 'Warmly lit Sestriere alpine chalet pizzeria in the snow at twilight',
      icon: Sparkles,
      fallbackGradient: 'from-[#111B19] via-[#1F3C47] to-[#3B6E8C]',
    },
    {
      id: 'travel',
      title: 'Travel',
      image: hubTravelImg,
      imageAlt: 'Executive touring coach travelling along a snow-lined Italian alpine pass',
      icon: Bus,
      fallbackGradient: 'from-[#1F3C47] via-[#2F5A6B] to-[#5AC5F1]',
    },
  ];

  // Symmetrical 6-tile adaptive grid: 2x3 on portrait mobile, 3x2 on landscape mobile, tablet & desktop
  const gridLayoutClass = isLandscapeMobile
    ? 'grid-cols-3 grid-rows-2 gap-2'
    : 'grid-cols-2 grid-rows-3 md:grid-cols-3 md:grid-rows-2 gap-2.5 sm:gap-3.5';

  return (
    <div
      className={`flex-1 min-h-0 flex flex-col ${
        isLandscapeMobile ? 'gap-2' : 'gap-2.5 sm:gap-3'
      }`}
    >
      {isCoverSchool && (
        <div className="shrink-0 bg-[#FFFBEB] border border-[#D97706]/40 rounded-[6px] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-semibold text-[#92400E]">
            Cover School: {school.bookingRef} {school.shortName} (Primary: {DEFAULT_SKI_REP_SCHOOL_REF})
          </span>
          <button
            type="button"
            onClick={() => onChangeSchool(DEFAULT_SKI_REP_SCHOOL_REF)}
            className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] bg-white border border-[#D97706] text-[#92400E] hover:bg-[#D97706] hover:text-white font-ui text-[10px] font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to My School
          </button>
        </div>
      )}

      {/* Operational Hub Tiles Grid — Dynamically fills entire screen with zero scrolling */}
      <section
        aria-label="Resort operations hubs"
        className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2"
      >
        {!isLandscapeMobile && (
          <div className="shrink-0 px-0.5">
            <h1 className="font-display text-[20px] sm:text-[24px] text-[#111B19] leading-tight">
              Operational Hubs
            </h1>
          </div>
        )}

        <div
          className={`flex-1 min-h-0 grid ${gridLayoutClass}`}
          data-testid="rep-hub-tiles-grid"
        >
          {hubTiles.map((tile) => {
            const Icon = tile.icon;
            const imageFailed = failedImages[tile.id];

            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onJumpToHub(tile.id)}
                data-testid={`hub-tile-${tile.id}`}
                className="group h-full min-h-0 text-left bg-white border border-[#DCE6E9] hover:border-[#5AC5F1] rounded-[6px] overflow-hidden shadow-[0_2px_10px_rgba(31,60,71,0.06)] active:scale-[0.985] transition-all cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-[#5AC5F1]"
              >
                {/* Fluid Alpine Visual Header */}
                <div
                  className={`relative flex-1 min-h-0 w-full overflow-hidden bg-gradient-to-br ${tile.fallbackGradient}`}
                >
                  {!imageFailed ? (
                    <img
                      src={tile.image}
                      alt={tile.imageAlt}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [tile.id]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Icon className="w-8 h-8 text-white/85" />
                    </div>
                  )}

                  {/* Top-left Hub Icon Badge */}
                  <div
                    className={`absolute top-1.5 left-1.5 sm:top-2 sm:left-2 ${
                      isLandscapeMobile ? 'w-6 h-6' : 'w-7 h-7 sm:w-8 sm:h-8'
                    } rounded-[4px] bg-[#1F3C47]/90 text-[#5AC5F1] flex items-center justify-center shadow-sm`}
                  >
                    <Icon className={isLandscapeMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                  </div>
                </div>

                {/* Crisp White Footer — Hub Title Only */}
                <div
                  className={`shrink-0 flex items-center justify-between gap-1 bg-white ${
                    isLandscapeMobile ? 'px-2 py-1.5' : 'px-2.5 py-2 sm:px-3.5 sm:py-2.5'
                  }`}
                >
                  <span
                    className={`font-display text-[#111B19] leading-[1.15] group-hover:text-[#1F3C47] ${
                      isLandscapeMobile
                        ? 'text-[12.5px]'
                        : 'text-[14px] sm:text-[18px]'
                    }`}
                  >
                    {tile.title}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5AC5F1] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
