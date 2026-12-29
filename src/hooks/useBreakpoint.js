import { useState, useEffect } from 'react';

/** Shared layout breakpoints (px). Shell uses isMobile (≤tablet); charts use isPhone for density. */
export const BREAKPOINTS = {
  phone: 600,
  tablet: 1024,
};

function readBreakpointState() {
  if (typeof window === 'undefined') {
    return { width: BREAKPOINTS.tablet + 1, isPhone: false, isMobile: false };
  }
  const width = window.innerWidth;
  return {
    width,
    isPhone: width <= BREAKPOINTS.phone,
    isMobile: width <= BREAKPOINTS.tablet,
  };
}

export function useBreakpoint() {
  const [bp, setBp] = useState(readBreakpointState);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      const update = () => setBp(readBreakpointState());
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const phoneMq = window.matchMedia(`(max-width: ${BREAKPOINTS.phone}px)`);
    const tabletMq = window.matchMedia(`(max-width: ${BREAKPOINTS.tablet}px)`);

    const sync = () => {
      const nextPhone = phoneMq.matches;
      const nextMobile = tabletMq.matches;
      setBp((prev) =>
        prev.isPhone === nextPhone && prev.isMobile === nextMobile
          ? prev
          : { width: window.innerWidth, isPhone: nextPhone, isMobile: nextMobile }
      );
    };

    sync();
    phoneMq.addEventListener('change', sync);
    tabletMq.addEventListener('change', sync);
    return () => {
      phoneMq.removeEventListener('change', sync);
      tabletMq.removeEventListener('change', sync);
    };
  }, []);

  return {
    width: bp.width,
    isPhone: bp.isPhone,
    isTablet: !bp.isPhone && bp.isMobile,
    isMobile: bp.isMobile,
    isDesktop: !bp.isMobile,
  };
}

export default useBreakpoint;