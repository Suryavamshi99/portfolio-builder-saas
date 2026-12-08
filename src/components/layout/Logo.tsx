import * as React from "react";

import { AURORA_STOPS, FOLIO_GRADIENT, FOLIO_PATH, LOGO_VIEWBOX, SHIP_PATH } from "./logo-paths";
import {
  PLANE_FOLD,
  PLANE_LOWER_WING,
  PLANE_LOCKUP_TRANSFORM,
  PLANE_STROKE,
  PLANE_SYMBOL_VIEWBOX,
  PLANE_TRAIL,
  PLANE_UPPER_WING,
} from "./logo-plane";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  /** Override the "ship" half of the wordmark (defaults to text-foreground, a
   *  theme token): needed when the logo sits over content with its own fixed
   *  palette, like a video background. It is applied as the text colour, and
   *  the outlines use currentColor. The "folio" half is always the Aurora gradient. */
  wordmarkClassName?: string;
  /** Draw the plane in once on mount (pop wings, draw trail and fold). Static by default; reduced motion shows the finished mark. */
  animate?: boolean;
  /** Gentle idle float of the plane (hero only: keep to one looping motif per screen). */
  float?: boolean;
}

// Heights are for the whole lockup box (the plane fills about 70% of it).
const LOCKUP_HEIGHT = {
  sm: "h-8",
  md: "h-9 sm:h-10",
  lg: "h-14",
  xl: "h-20 sm:h-24",
} as const;

const SYMBOL_SIZE = {
  sm: "size-7",
  md: "size-8 sm:size-9",
  lg: "size-12",
  xl: "size-20",
} as const;

/**
 * The Shipfolio logo: a hand-drawn paper plane (a folio, sent) with a wavy trail,
 * plus the outlined "shipfolio" wordmark in Aurora. The plane lives in ./logo-plane
 * (masters in brand/logo/scribble); the wordmark in ./logo-paths.
 */
export function Logo({
  className = "",
  showWordmark = true,
  size = "md",
  wordmarkClassName = "text-foreground",
  animate = false,
  float = false,
}: LogoProps) {
  const uid = React.useId().replace(/:/g, "");
  const folioId = `${uid}-folio`;
  const anim = (animate ? " logo-plane-anim" : "") + (float ? " logo-plane-float" : "");

  // Outlines follow the text colour; the lower wing and the trail use the accent token. All flat.
  const plane = (
    <g strokeLinecap="round" strokeLinejoin="round" className={`logo-plane${anim}`}>
      <path
        d={PLANE_TRAIL}
        pathLength={1}
        fill="none"
        className="stroke-accent logo-plane-draw logo-plane-trail"
        style={{ "--i": 0 } as React.CSSProperties}
        strokeWidth={PLANE_STROKE.trail}
      />
      <path
        d={PLANE_UPPER_WING}
        fill="none"
        stroke="currentColor"
        className="logo-plane-pop"
        style={{ "--i": 1 } as React.CSSProperties}
        strokeWidth={PLANE_STROKE.wing}
      />
      <path
        d={PLANE_LOWER_WING}
        stroke="currentColor"
        className="fill-accent logo-plane-pop"
        style={{ "--i": 2 } as React.CSSProperties}
        strokeWidth={PLANE_STROKE.wing}
      />
      <path
        d={PLANE_FOLD}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        className="logo-plane-draw"
        style={{ "--i": 3 } as React.CSSProperties}
        strokeWidth={PLANE_STROKE.fold}
      />
    </g>
  );

  if (!showWordmark) {
    return (
      <span className={`logo-root inline-flex select-none text-foreground ${className}`}>
        <svg
          viewBox={PLANE_SYMBOL_VIEWBOX}
          role="img"
          aria-label="Shipfolio"
          className={`${SYMBOL_SIZE[size]} shrink-0`}
          xmlns="http://www.w3.org/2000/svg"
        >
          {plane}
        </svg>
      </span>
    );
  }

  return (
    <span className={`logo-root inline-flex select-none ${wordmarkClassName} ${className}`}>
      <svg
        viewBox={`0 0 ${LOGO_VIEWBOX.width} ${LOGO_VIEWBOX.height}`}
        role="img"
        aria-label="Shipfolio"
        className={`${LOCKUP_HEIGHT[size]} w-auto shrink-0`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id={folioId}
            gradientUnits="userSpaceOnUse"
            x1={FOLIO_GRADIENT.x1}
            y1={FOLIO_GRADIENT.y1}
            x2={FOLIO_GRADIENT.x2}
            y2={FOLIO_GRADIENT.y2}
          >
            {AURORA_STOPS.map((s) => (
              <stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
        </defs>
        <g transform={PLANE_LOCKUP_TRANSFORM}>{plane}</g>
        <path fill="currentColor" d={SHIP_PATH} />
        <path fill={`url(#${folioId})`} d={FOLIO_PATH} />
      </svg>
    </span>
  );
}

export default Logo;
