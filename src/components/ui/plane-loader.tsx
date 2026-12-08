import * as React from "react";

import { PLANE_FOLD, PLANE_LOWER_WING, PLANE_UPPER_WING } from "@/components/layout/logo-plane";

interface PlaneLoaderProps {
  /** Visible text that also tells assistive tech what is happening. */
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

// Trail the plane flies along, in px of the 160x56 box (md). sm scales the whole box down with CSS.
const FLIGHT = "M8 36 C24 22,40 22,56 36 S88 50,104 36 S136 22,152 30";

/**
 * Brand loader: the paper plane flies along a wavy trail that draws itself, then the trail
 * rubs out and it starts again (1.8s). Use for waits longer than ~150ms. Reduced motion shows
 * the plane resting at the end of a finished trail. Pair with real text via `label`.
 */
export function PlaneLoader({ label, size = "md", className = "" }: PlaneLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`plane-loader plane-loader-${size} inline-flex flex-col items-center gap-2 ${className}`}
    >
      <div className="plane-loader-box" aria-hidden="true">
        <svg viewBox="0 0 160 56" className="plane-loader-trail">
          <path d={FLIGHT} pathLength={1} fill="none" strokeLinecap="round" strokeWidth={4} className="stroke-accent" />
        </svg>
        <span className="plane-loader-plane" style={{ offsetPath: `path('${FLIGHT}')` }}>
          <svg viewBox="225 165 465 310" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={PLANE_UPPER_WING} stroke="currentColor" strokeWidth={46} />
            <path d={PLANE_LOWER_WING} stroke="currentColor" strokeWidth={46} className="fill-accent" />
            <path d={PLANE_FOLD} stroke="currentColor" strokeWidth={36} />
          </svg>
        </span>
      </div>
      {label ? <span className="text-sm text-muted-foreground">{label}</span> : <span className="sr-only">Loading</span>}
    </div>
  );
}

export default PlaneLoader;
