import { useEffect, useState } from 'react';
import {
  isMobileLandscapeViewport,
  isMobilePortraitViewport,
} from '../utils/mobileLayout';

export interface ViewportMode {
  isPortraitMobile: boolean;
  isLandscapeMobile: boolean;
}

function readViewportMode(): ViewportMode {
  if (typeof window === 'undefined') {
    return { isPortraitMobile: false, isLandscapeMobile: false };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    isPortraitMobile: isMobilePortraitViewport(w, h),
    isLandscapeMobile: isMobileLandscapeViewport(w, h),
  };
}

/**
 * Live viewport orientation hook.
 * Automatically updates when a mobile user rotates between portrait (Day View)
 * and landscape (Full Week View).
 */
export function useViewportMode(): ViewportMode {
  const [mode, setMode] = useState<ViewportMode>(readViewportMode);

  useEffect(() => {
    const handleResize = () => {
      const next = readViewportMode();
      setMode((prev) =>
        prev.isPortraitMobile === next.isPortraitMobile &&
        prev.isLandscapeMobile === next.isLandscapeMobile
          ? prev
          : next
      );
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return mode;
}
