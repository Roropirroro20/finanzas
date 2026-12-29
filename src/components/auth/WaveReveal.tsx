import { useId, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO } from '../../lib/motion';

interface WaveRevealProps {
  children: ReactNode;
  theme: 'light' | 'dark';
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(max-width: 767px)').matches;
}

export function WaveReveal({ children, theme }: WaveRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMobile] = useState(detectMobileViewport);
  const [done, setDone] = useState(false);
  const rawId = useId();
  const clipId = `wave-reveal-${rawId.replace(/[:]/g, '')}`;

  const showCurtain = !prefersReducedMotion && !done;
  const isDark = theme === 'dark';

  const baseFill = isDark ? '#0C100E' : '#F4F5F2';
  const crestFill = isDark ? '#131916' : '#E7EFEA';
  const accentStroke = isDark ? '#22B57D' : '#0F7A56';
  const accentGlow = isDark ? 'rgba(100, 207, 166, 0.32)' : 'rgba(15, 122, 86, 0.24)';
  const gridStroke = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(20, 29, 24, 0.05)';

  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <>
      <motion.div
        className="wave-reveal-content"
        initial={{ opacity: 0.9, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.52, ease: EASE_OUT_EXPO }}
      >
        {children}
      </motion.div>

      {showCurtain && (
        <motion.div
          className="wave-reveal-curtain"
          aria-hidden="true"
          initial={isMobile ? { y: '0%', opacity: 1 } : { x: '0%', opacity: 1 }}
          animate={
            isMobile
              ? { y: '-108%', opacity: [1, 1, 0] }
              : { x: '108%', opacity: [1, 1, 0] }
          }
          transition={{
            duration: isMobile ? 0.64 : 0.82,
            ease: EASE_OUT_EXPO,
            times: [0, 0.72, 1],
          }}
          onAnimationComplete={() => setDone(true)}
        >
          {isMobile ? (
            <svg
              className="wave-reveal-svg"
              viewBox="0 0 400 900"
              preserveAspectRatio="none"
            >
              <defs>
                <clipPath id={clipId}>
                  <path d="M0,0 L400,0 L400,820 C320,865 260,790 190,835 C120,880 55,815 0,850 Z" />
                </clipPath>
                <pattern id={`${clipId}-grid`} width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke={gridStroke} strokeWidth="1" />
                </pattern>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <rect width="400" height="900" fill={baseFill} />
                <rect width="400" height="900" fill={`url(#${clipId}-grid)`} />
                <path
                  d="M0,810 C70,780 135,845 205,800 C275,755 335,825 400,790 L400,900 L0,900 Z"
                  fill={crestFill}
                  opacity="0.72"
                />
              </g>
              <path
                d="M0,850 C55,815 120,880 190,835 C260,790 320,865 400,820"
                fill="none"
                stroke={accentGlow}
                strokeWidth="12"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M0,850 C55,815 120,880 190,835 C260,790 320,865 400,820"
                fill="none"
                stroke={accentStroke}
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : (
            <svg
              className="wave-reveal-svg wave-reveal-svg-desktop"
              viewBox="0 0 1440 900"
              preserveAspectRatio="none"
            >
              <defs>
                <clipPath id={clipId}>
                  <path d="M180,0 C115,150 245,280 160,445 C75,610 220,745 140,900 L1440,900 L1440,0 Z" />
                </clipPath>
                <pattern id={`${clipId}-grid`} width="36" height="36" patternUnits="userSpaceOnUse">
                  <path d="M 36 0 L 0 0 0 36" fill="none" stroke={gridStroke} strokeWidth="1" />
                </pattern>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <rect width="1440" height="900" fill={baseFill} />
                <rect width="1440" height="900" fill={`url(#${clipId}-grid)`} />
                <path
                  d="M210,0 C145,155 275,285 190,450 C105,615 245,745 170,900 L310,900 L310,0 Z"
                  fill={crestFill}
                  opacity="0.82"
                />
              </g>
              <path
                d="M180,0 C115,150 245,280 160,445 C75,610 220,745 140,900"
                fill="none"
                stroke={accentGlow}
                strokeWidth="16"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M180,0 C115,150 245,280 160,445 C75,610 220,745 140,900"
                fill="none"
                stroke={accentStroke}
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
        </motion.div>
      )}
    </>
  );
}
