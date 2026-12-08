/**
 * The Shipfolio scribble paper plane: a folded sheet (a "folio") sent off with a wavy trail.
 * Hand-made on purpose: wobbly vertices, round line ends, thick strokes. Flat colour only:
 * outlines use currentColor, the lower wing and the trail use the accent token.
 * Source masters live in brand/logo/scribble. Coordinates are in a 900x600 drawing space.
 */
export const PLANE_UPPER_WING = "M231 302.1 L682.9 181.1 L402.5 345.8Z";
export const PLANE_LOWER_WING = "M401 348.2 L681 176.7 L456.8 464.5Z";
export const PLANE_FOLD = "M405 345 C406.1 351.4,409.3 369.3,411.5 383.5 C413.7 397.7,416.9 422.3,418 430.1";
export const PLANE_TRAIL =
  "M105 468.5 C107.7 471.1,115.8 481.4,121.3 483.9 C126.7 486.3,132.1 485.3,137.5 483.1 C142.9 480.9,148.3 475.3,153.8 470.8 C159.2 466.3,164.6 458.5,170 456.1 C175.4 453.7,180.8 454.2,186.3 456.5 C191.7 458.7,197.1 465.1,202.5 469.3 C207.9 473.6,213.3 479.6,218.8 481.7 C224.2 483.8,229.6 483.6,235 481.7 C240.4 479.8,245.8 474.5,251.3 470.3 C256.7 466.1,262.1 458.8,267.5 456.4 C272.9 454,278.3 453.4,283.8 455.9 C289.2 458.4,297.3 468.9,300 471.5";

/** Stroke widths in drawing-space units (thicker than the 18 used on the 900x600 master, so it holds up small). */
export const PLANE_STROKE = { wing: 34, fold: 27, trail: 26 } as const;

/** Square view box around the plane, for the symbol on its own. */
export const PLANE_SYMBOL_VIEWBOX = "74 0 640 640";

/** Maps the plane into the 256-unit symbol slot of the horizontal lockup (leaves room before the wordmark). */
export const PLANE_LOCKUP_TRANSFORM = "matrix(0.329 0 0 0.329 -1.6 22.7)";
