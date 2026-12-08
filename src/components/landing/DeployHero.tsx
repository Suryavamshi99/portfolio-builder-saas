/**
 * Hero animation: a paper resume folds into a paper plane, flies off trailing a
 * scribble, and lands as a live portfolio site. One 12-second CSS timeline, flat colours only
 * (paper, ink, rose, pink, gold), animating transform / opacity / stroke-dashoffset.
 *
 * Reduced motion shows the finished frame: the live site.
 * Every keyframe is generated below from the beats in the TIMELINE comment, so
 * the percentages stay in one place.
 *
 * TIMELINE (percent of 12s)
 *   0-5    sheet drops in          5-13   resume lines draw
 *   16-25  top corners fold        26-36  slanted edges fold to the centre
 *   36-40  the dart turns side-on  40-46  plane appears, scribble trail draws
 *   46-70  flight to the browser   70-79  site builds, LIVE badge pops
 *   79-91  hold                    91-98  fade out, loop
 */
import { PLANE_FOLD, PLANE_LOWER_WING, PLANE_TRAIL, PLANE_UPPER_WING } from "@/components/layout/logo-plane";

const T = 12; // seconds

type Stop = [number, string];

let counter = 0;
const rules: string[] = [];

/** Register keyframes for `selector`; every stop is `[percent, declarations]`. */
function anim(selector: string, stops: Stop[]) {
  const name = `dh${counter++}`;
  const body = stops.map(([p, d]) => `${+p.toFixed(2)}%{${d}}`).join("");
  rules.push(`@keyframes ${name}{${body}}`);
  rules.push(`${selector}{animation:${name} ${T}s linear infinite both}`);
}

const EASE_IN = "animation-timing-function:cubic-bezier(.5,0,.9,.5)";
const EASE_OUT = "animation-timing-function:cubic-bezier(.1,.6,.3,1)";
const EASE_IO = "animation-timing-function:cubic-bezier(.65,0,.35,1)";
const SPRING = "animation-timing-function:cubic-bezier(.34,1.56,.64,1)";

const show = "opacity:1";
const hide = "opacity:0";

// A fold across a diagonal line through (0,-80): flatten along the perpendicular, then flip.
const diag = (angle: number, s: number) =>
  `transform:translate(0px,-80px) rotate(${angle}deg) scale(1,${s}) rotate(${-angle}deg) translate(0px,80px)`;
// A fold across a vertical line at x.
const vert = (x: number, s: number) => `transform:translate(${x}px,0px) scale(${s},1) translate(${-x}px,0px)`;
const pivot = (x: number, y: number, s: number) =>
  `transform:translate(${x}px,${y}px) scale(${s}) translate(${-x}px,${-y}px)`;

// Flight: a cubic curve from the launch pad to the browser window, eased so it lifts off gently.
const P: [number, number][] = [
  [0, 0],
  [0, -170],
  [220, -190],
  [420, -25],
];
const bez = (u: number) => {
  const m = 1 - u;
  const c = [m * m * m, 3 * m * m * u, 3 * m * u * u, u * u * u];
  return [0, 1].map((k) => c.reduce((a, w, i) => a + w * (P[i]?.[k] ?? 0), 0)) as [number, number];
};
const bezD = (u: number) => {
  const m = 1 - u;
  const c = [3 * m * m, 6 * m * u, 3 * u * u];
  return [0, 1].map((k) => c.reduce((a, w, i) => a + w * ((P[i + 1]?.[k] ?? 0) - (P[i]?.[k] ?? 0)), 0)) as [number, number];
};
const easeIO = (s: number) => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
const FLY_START = 46;
const FLY_END = 70;
const SCALE_END = 0.62;
const at = (s: number) => FLY_START + (FLY_END - FLY_START) * s;
const heading = (u: number) => {
  const [dx, dy] = bezD(u);
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
};

// ---- rules ----------------------------------------------------------------

anim(".dh-stage", [
  [0, hide],
  [3, show],
  [91, show],
  [98, hide],
  [100, hide],
]);

anim(".dh-drop", [
  [0, `${hide};transform:translateY(-26px)`],
  [5, `${show};transform:translateY(0px);${EASE_OUT}`],
  [100, `${show};transform:translateY(0px)`],
]);

anim(".dh-flat", [
  [0, show],
  [15.9, show],
  [16, hide],
  [100, hide],
]);

// Resume content: lines draw in, then everything fades as the folding starts.
anim(".dh-content", [
  [0, show],
  [24, show],
  [26, hide],
  [100, hide],
]);
for (let i = 0; i < 6; i++) {
  const a = 5 + i * 1.3;
  anim(`.dh-line${i}`, [
    [0, "stroke-dashoffset:1"],
    [a, `stroke-dashoffset:1;${EASE_IO}`],
    [a + 3.4, "stroke-dashoffset:0"],
    [100, "stroke-dashoffset:0"],
  ]);
}

// Fold 1: the top corners fold down (paper side flips to the red underside).
anim(".dh-pent", [
  [0, hide],
  [15.9, hide],
  [16, show],
  [25.9, show],
  [26, hide],
  [100, hide],
]);
for (const [side, angle] of [
  ["L", 135],
  ["R", 45],
] as const) {
  anim(`.dh-flap${side}f`, [
    [0, `${hide};${diag(angle, 1)}`],
    [15.9, `${hide};${diag(angle, 1)}`],
    [16, `${show};${diag(angle, 1)};${EASE_IN}`],
    [20.5, `${show};${diag(angle, 0)}`],
    [20.6, `${hide};${diag(angle, 0)}`],
    [100, hide],
  ]);
  anim(`.dh-flap${side}b`, [
    [0, `${hide};${diag(angle, 0)}`],
    [20.5, `${hide};${diag(angle, 0)}`],
    [20.6, `${show};${diag(angle, 0)};${EASE_OUT}`],
    [25.5, `${show};${diag(angle, -1)}`],
    [25.9, `${show};${diag(angle, -1)}`],
    [26, hide],
    [100, hide],
  ]);
}

// Fold 2: the slanted edges fold in to the centre line (red nose pieces fold with them).
anim(".dh-gk", [
  [0, hide],
  [25.9, hide],
  [26, show],
  [100, show],
]);
anim(".dh-foldline", [
  [0, hide],
  [25.9, hide],
  [26, show],
  [100, show],
]);
anim(".dh-crease", [
  [0, hide],
  [35.9, hide],
  [36, show],
  [100, show],
]);
for (const side of ["L", "R"] as const) {
  const angle = side === "L" ? 112.5 : 67.5;
  anim(`.dh-gw${side}`, [
    [0, `${hide};${diag(angle, 1)}`],
    [25.9, `${hide};${diag(angle, 1)}`],
    [26, `${show};${diag(angle, 1)};${EASE_IN}`],
    [30.5, `${show};${diag(angle, 0)}`],
    [30.6, `${hide};${diag(angle, 0)}`],
    [100, hide],
  ]);
  anim(`.dh-wb${side}`, [
    [0, `${hide};${diag(angle, 0)}`],
    [30.5, `${hide};${diag(angle, 0)}`],
    [30.6, `${show};${diag(angle, 0)};${EASE_OUT}`],
    [35.5, `${show};${diag(angle, -1)}`],
    [100, `${show};${diag(angle, -1)}`],
  ]);
}

// The folded dart turns side-on, then hands over to the finished plane.
anim(".dh-turn", [
  [0, `${show};transform:scale(1,1)`],
  [36.5, `${show};transform:scale(1,1);${EASE_IO}`],
  [39.8, `${show};transform:scale(.6,1)`],
  [40.5, `${hide};transform:scale(.6,1)`],
  [100, `${hide};transform:scale(.6,1)`],
]);
anim(".dh-glyph", [
  [0, `${hide};${pivot(0, 0, 0.88)}`],
  [39.6, `${hide};${pivot(0, 0, 0.88)};${SPRING}`],
  [41.5, `${show};${pivot(0, 0, 1)}`],
  [100, `${show};${pivot(0, 0, 1)}`],
]);
anim(".dh-trail", [
  [0, "stroke-dashoffset:1"],
  [40.5, `stroke-dashoffset:1;${EASE_IO}`],
  [45.5, "stroke-dashoffset:0"],
  [100, "stroke-dashoffset:0"],
]);

// Flight: sampled from the curve so the path is smooth and the rocket always faces where it is going.
const fly: Stop[] = [[0, "transform:translate(0px,0px) rotate(0deg) scale(1)"]];
const N = 28;
for (let i = 0; i <= N; i++) {
  const s = i / N;
  const u = easeIO(s);
  const [x, y] = bez(u);
  const sc = 1 - (1 - SCALE_END) * s;
  fly.push([at(s), `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${heading(Math.max(u, 0.001)).toFixed(1)}deg) scale(${sc.toFixed(3)})`]);
}
const last = fly[fly.length - 1]?.[1] ?? "";
fly.push([100, last]);
anim(".dh-fly", fly);

anim(".dh-vanish", [
  [0, `${show};transform:scale(1)`],
  [69, `${show};transform:scale(1);${EASE_IN}`],
  [71.5, `${hide};transform:scale(.15)`],
  [100, `${hide};transform:scale(.15)`],
]);

// The site builds itself in the window.
anim(".dh-win", [
  [0, "opacity:.22"],
  [69, "opacity:.22"],
  [72, `${show};${EASE_OUT}`],
  [100, show],
]);
const parts = ["toolbar", "pill", "h1", "h2", "block", "t0", "t1", "t2"];
parts.forEach((name, i) => {
  const a = 70 + i * 0.95;
  anim(`.dh-p-${name}`, [
    [0, `${hide};transform:translateY(10px)`],
    [a, `${hide};transform:translateY(10px);${EASE_OUT}`],
    [a + 3, `${show};transform:translateY(0px)`],
    [100, `${show};transform:translateY(0px)`],
  ]);
});
anim(".dh-badge", [
  [0, `${hide};${pivot(701, 54, 0.5)}`],
  [75.5, `${hide};${pivot(701, 54, 0.5)}`],
  [75.6, `${show};${pivot(701, 54, 0.5)};${SPRING}`],
  [79.5, `${show};${pivot(701, 54, 1)}`],
  [100, `${show};${pivot(701, 54, 1)}`],
]);
anim(".dh-ring", [
  [0, `${hide};${pivot(605, 190, 0.2)}`],
  [70, `${hide};${pivot(605, 190, 0.2)};${EASE_OUT}`],
  [70.2, `${show};${pivot(605, 190, 0.2)}`],
  [75, `${hide};${pivot(605, 190, 1.9)}`],
  [100, hide],
]);

const CSS = `
.dh svg *{transform-origin:0 0;transform-box:view-box}
.dh-ink{stroke:rgb(var(--foreground));stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
.dh-card{fill:rgb(var(--card))}
.dh-red{fill:rgb(var(--accent))}
.dh-pink{fill:rgb(var(--pink))}
.dh-gold{fill:rgb(var(--gold))}
.dh-soft{stroke:rgb(var(--foreground));stroke-opacity:.34;stroke-width:5;fill:none;stroke-linecap:round;stroke-dasharray:1}
.dh-text{font-family:var(--font-sans);font-weight:700;fill:rgb(var(--foreground))}
.dh-trail{stroke-dasharray:1}
.dh-flat,.dh-content,.dh-pent,.dh-gk,.dh-gwL,.dh-gwR,.dh-wbL,.dh-wbR,.dh-foldline,.dh-crease,
.dh-flapLf,.dh-flapRf,.dh-flapLb,.dh-flapRb,.dh-glyph,.dh-vanish,.dh-turn,.dh-ring{opacity:0}
@media (prefers-reduced-motion:reduce){
  .dh *,.dh{animation:none!important}
}
${rules.join("\n")}
`;

const LINES = ["M-40 22H40", "M-40 38H34", "M-40 54H40", "M-40 70H22", "M-5 4H38", "M-5 -10H30"];

const PENT = "0,-80 50,-30 50,80 -50,80 -50,-30";
const FLAP_L = "-50,-80 0,-80 -50,-30";
const FLAP_R = "50,-80 0,-80 50,-30";
const NOSE_L = "0,-30 0,-80 -50,-30";
const NOSE_R = "0,-30 0,-80 50,-30";
// Second fold: the lines run from the tip to the side edges, bisecting the angle to the centre line.
const TRI_L = "0,-80 -50,-30 -50,40.7";
const TRI_R = "0,-80 50,-30 50,40.7";

function Body() {
  // The sheet after the first fold: paper with the red underside of the folded corners.
  return (
    <>
      <polygon points={PENT} className="dh-card dh-ink" />
      <polygon points={NOSE_L} className="dh-red dh-ink" />
      <polygon points={NOSE_R} className="dh-red dh-ink" />
    </>
  );
}

export function DeployHero({ className = "" }: { className?: string }) {
  return (
    <div className={`dh ${className}`}>
      <style>{CSS}</style>
      <svg
        viewBox="0 0 800 420"
        role="img"
        aria-label="A paper resume folds into a paper plane, flies off, and lands as a live portfolio website."
        className="mx-auto block h-auto w-full max-w-2xl"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id="dh-clip-k">
            <polygon points="0,-80 -60,64.7 -60,90 60,90 60,64.7" />
          </clipPath>
          <clipPath id="dh-clip-wl">
            <polygon points="0,-80 -60,-80 -60,64.7" />
          </clipPath>
          <clipPath id="dh-clip-wr">
            <polygon points="0,-80 60,-80 60,64.7" />
          </clipPath>
          <g id="dh-body">
            <Body />
          </g>
        </defs>

        <g className="dh-stage">
          {/* Destination: the live site, faint until the plane arrives. */}
          <g className="dh-win">
            <rect x="470" y="60" width="270" height="260" rx="16" className="dh-card dh-ink" />
            <g className="dh-p-toolbar">
              <path d="M470 96H740" className="dh-ink" strokeOpacity=".35" strokeWidth="3" />
              {[492, 508, 524].map((x, i) => (
                <circle key={x} cx={x} cy="78" r="4.5" className={i === 0 ? "dh-red" : i === 1 ? "dh-gold" : "dh-pink"} />
              ))}
            </g>
            <g className="dh-p-pill">
              <rect x="545" y="68" width="160" height="20" rx="10" className="dh-ink" fill="none" strokeOpacity=".4" strokeWidth="2.5" />
              <text x="557" y="82.5" fontSize="11" className="dh-text">
                you.shipfolio.xyz
              </text>
            </g>
            <rect x="494" y="118" width="180" height="15" rx="7.5" className="dh-p-h1" fill="rgb(var(--foreground))" />
            <rect x="494" y="142" width="124" height="11" rx="5.5" className="dh-p-h2" fill="rgb(var(--foreground))" fillOpacity=".34" />
            <rect x="494" y="172" width="222" height="68" rx="12" className="dh-p-block dh-pink" />
            {[494, 572, 650].map((x, i) => (
              <rect key={x} x={x} y="256" width="66" height="44" rx="10" className={`dh-p-t${i} ${i === 0 ? "dh-gold" : i === 1 ? "dh-red" : "dh-pink"}`} fillOpacity={i === 1 ? 0.85 : 1} />
            ))}
          </g>

          <g transform="translate(185 215)">
            <g className="dh-fly">
              <g className="dh-vanish">
                <g transform="scale(1.15)">
                  <g className="dh-drop">
                    <rect x="-50" y="-80" width="100" height="160" className="dh-flat dh-card dh-ink" />
                    <g className="dh-content">
                      <circle cx="-26" cy="-8" r="11" className="dh-red" />
                      {LINES.map((d, i) => (
                        <path key={d} d={d} pathLength={1} className={`dh-soft dh-line${i}`} />
                      ))}
                    </g>
                  </g>

                  <g className="dh-turn">
                    {/* Fold 1: the top corners. */}
                    <polygon points={PENT} className="dh-pent dh-card dh-ink" />
                    <polygon points={FLAP_L} className="dh-flapLf dh-card dh-ink" />
                    <polygon points={FLAP_R} className="dh-flapRf dh-card dh-ink" />
                    <polygon points={FLAP_L} className="dh-flapLb dh-red dh-ink" />
                    <polygon points={FLAP_R} className="dh-flapRb dh-red dh-ink" />

                    {/* Fold 2: the slanted edges to the centre line. */}
                    <g className="dh-gk" clipPath="url(#dh-clip-k)">
                      <use href="#dh-body" />
                    </g>
                    <g className="dh-gwL" clipPath="url(#dh-clip-wl)">
                      <use href="#dh-body" />
                    </g>
                    <g className="dh-gwR" clipPath="url(#dh-clip-wr)">
                      <use href="#dh-body" />
                    </g>
                    <polygon points={TRI_L} className="dh-wbL dh-pink dh-ink" />
                    <polygon points={TRI_R} className="dh-wbR dh-pink dh-ink" />
                    <path d="M0 -80L-50 40.7M0 -80L50 40.7" className="dh-foldline dh-ink" fill="none" />
                    <path d="M0 -80V80" className="dh-crease dh-ink" fill="none" />
                  </g>

                  {/* The finished plane: the brand mark, pointing up until it banks away. */}
                  <g className="dh-glyph">
                    <g transform="scale(.36) rotate(-75) translate(-457 -321)" strokeLinecap="round" strokeLinejoin="round">
                      <path d={PLANE_TRAIL} pathLength={1} fill="none" stroke="rgb(var(--accent))" strokeWidth="18" className="dh-trail" />
                      <path d={PLANE_UPPER_WING} className="dh-card" stroke="rgb(var(--foreground))" strokeWidth="13" />
                      <path d={PLANE_LOWER_WING} className="dh-red" stroke="rgb(var(--foreground))" strokeWidth="13" />
                      <path d={PLANE_FOLD} fill="none" stroke="rgb(var(--foreground))" strokeWidth="11" />
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* Arrival: a ring bursts, then the site finishes building and goes LIVE. */}
          <circle cx="605" cy="190" r="60" fill="none" strokeWidth="5" className="dh-ring" stroke="rgb(var(--accent))" />
          <g className="dh-badge">
            <rect x="662" y="40" width="78" height="28" rx="14" className="dh-red" />
            <circle cx="680" cy="54" r="4.5" className="dh-card" />
            <text x="690" y="59" fontSize="13" letterSpacing=".06em" className="dh-text">
              LIVE
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
