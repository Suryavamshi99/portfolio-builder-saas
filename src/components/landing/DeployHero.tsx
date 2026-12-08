/**
 * Hero animation: a paper resume folds into a paper rocket, launches, and lands
 * as a live portfolio site. One 12-second CSS timeline, flat colours only
 * (paper, ink, rocket red), animating transform / opacity / stroke-dashoffset.
 *
 * Reduced motion shows the finished frame: the live site and its caption.
 * Every keyframe is generated below from the beats in the TIMELINE comment, so
 * the percentages stay in one place.
 *
 * TIMELINE (percent of 12s)
 *   0-5    sheet drops in          5-13   resume lines draw
 *   16-25  top corners fold        26-31  side flaps fold behind
 *   31-37  fins and porthole pop   40-47  engine lights, rumble, ground puffs
 *   46-70  flight to the browser   70-79  site builds, LIVE badge pops
 *   79-91  hold                    91-98  fade out, loop
 */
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
  [420, -35],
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

// Fold 2: the side flaps fold away behind the body.
anim(".dh-gc", [
  [0, hide],
  [25.9, hide],
  [26, show],
  [100, show],
]);
anim(".dh-crease", [
  [0, hide],
  [25.9, hide],
  [26, show],
  [100, show],
]);
for (const [side, x] of [
  ["L", -25],
  ["R", 25],
] as const) {
  anim(`.dh-gs${side}`, [
    [0, `${hide};${vert(x, 1)}`],
    [25.9, `${hide};${vert(x, 1)}`],
    [26, `${show};${vert(x, 1)};${EASE_IO}`],
    [31, `${show};${vert(x, 0)}`],
    [31.1, `${hide};${vert(x, 0)}`],
    [100, hide],
  ]);
}

// Fins and porthole pop.
for (const [side, x] of [
  ["L", -25],
  ["R", 25],
] as const) {
  anim(`.dh-fin${side}`, [
    [0, `${hide};${pivot(x, 50, 0)}`],
    [31, `${hide};${pivot(x, 50, 0)}`],
    [31.1, `${show};${pivot(x, 50, 0)};${SPRING}`],
    [36, `${show};${pivot(x, 50, 1)}`],
    [100, `${show};${pivot(x, 50, 1)}`],
  ]);
}
anim(".dh-port", [
  [0, `${hide};${pivot(0, -5, 0)}`],
  [33, `${hide};${pivot(0, -5, 0)}`],
  [33.1, `${show};${pivot(0, -5, 0)};${SPRING}`],
  [37, `${show};${pivot(0, -5, 1)}`],
  [100, `${show};${pivot(0, -5, 1)}`],
]);

// Engine: the flame lights, the rocket rumbles, smoke puffs spread on the pad.
const flame = (s: number) => `transform:translate(0px,82px) scale(1,${s}) translate(0px,-82px)`;
anim(".dh-flame", [
  [0, `${hide};${flame(0)}`],
  [40, `${hide};${flame(0)}`],
  [40.1, `${show};${flame(0)};${SPRING}`],
  [43.5, `${show};${flame(1)}`],
  [70, `${show};${flame(1)}`],
  [71.5, `${hide};${flame(1)}`],
  [100, hide],
]);
const rumble: Stop[] = [[0, "transform:translateX(0px)"], [41.9, "transform:translateX(0px)"]];
for (let i = 0; i < 8; i++) rumble.push([42 + i * 0.5, `transform:translateX(${i % 2 ? 1.6 : -1.6}px)`]);
rumble.push([46.1, "transform:translateX(0px)"], [100, "transform:translateX(0px)"]);
anim(".dh-shake", rumble);

for (const [i, dx] of [-70, -36, 36, 70].entries()) {
  const sx = dx < 0 ? -1 : 1;
  anim(`.dh-gp${i}`, [
    [0, `${hide};transform:translate(${sx * 14}px,0px) scale(.3)`],
    [43, `${hide};transform:translate(${sx * 14}px,0px) scale(.3);${EASE_OUT}`],
    [45, `${show};transform:translate(${dx * 0.6}px,-4px) scale(1)`],
    [53, `${hide};transform:translate(${dx * 1.15}px,-12px) scale(1.5)`],
    [100, hide],
  ]);
}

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

// Trail puffs, dropped behind the rocket as it flies.
const PUFFS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((s) => {
  const u = easeIO(s);
  const [x, y] = bez(u);
  const [dx, dy] = bezD(Math.max(u, 0.001));
  const len = Math.hypot(dx, dy) || 1;
  const sc = 1 - (1 - SCALE_END) * s;
  return { s, x: x - (dx / len) * 92 * sc, y: y - (dy / len) * 92 * sc, r: 7 * sc + 2 };
});
PUFFS.forEach((p, i) => {
  anim(`.dh-tp${i}`, [
    [0, `${hide};transform:scale(.3)`],
    [at(p.s), `${hide};transform:scale(.3);${EASE_OUT}`],
    [at(p.s) + 1.2, `${show};transform:scale(1)`],
    [at(p.s) + 9, `${hide};transform:scale(1.8)`],
    [100, hide],
  ]);
});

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
  [0, `${hide};${pivot(701, 64, 0.5)}`],
  [75.5, `${hide};${pivot(701, 64, 0.5)}`],
  [75.6, `${show};${pivot(701, 64, 0.5)};${SPRING}`],
  [79.5, `${show};${pivot(701, 64, 1)}`],
  [100, `${show};${pivot(701, 64, 1)}`],
]);
anim(".dh-ring", [
  [0, `${hide};${pivot(605, 200, 0.2)}`],
  [70, `${hide};${pivot(605, 200, 0.2)};${EASE_OUT}`],
  [70.2, `${show};${pivot(605, 200, 0.2)}`],
  [75, `${hide};${pivot(605, 200, 1.9)}`],
  [100, hide],
]);

// Captions under the stage.
const caps: [number, number][] = [
  [3, 25],
  [25, 45],
  [45, 70],
  [70, 92],
];
caps.forEach(([a, b], i) => {
  const stops: Stop[] = [
    [0, hide],
    [a, `${hide};transform:translateY(6px)`],
    [a + 2, `${show};transform:translateY(0px)`],
    [b - 1.5, `${show};transform:translateY(0px)`],
    [b + 0.5, `${hide};transform:translateY(-6px)`],
    [100, hide],
  ];
  if (i === 0) stops[1] = [a, `${hide};transform:translateY(6px)`];
  anim(`.dh-cap${i}`, stops);
});

const CSS = `
.dh svg *{transform-origin:0 0;transform-box:view-box}
.dh-ink{stroke:rgb(var(--foreground));stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
.dh-card{fill:rgb(var(--card))}
.dh-red{fill:rgb(var(--accent))}
.dh-soft{stroke:rgb(var(--foreground));stroke-opacity:.34;stroke-width:5;fill:none;stroke-linecap:round;stroke-dasharray:1;pathLength:1}
.dh-text{font-family:var(--font-sans);font-weight:700;fill:rgb(var(--foreground))}
.dh-caps{position:relative;height:1.75rem}
.dh-cap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:600;letter-spacing:-.01em}
.dh-cap0,.dh-cap1,.dh-cap2{opacity:0}
.dh-flat,.dh-content,.dh-pent,.dh-gc,.dh-gsL,.dh-gsR,.dh-crease,.dh-flapLf,.dh-flapRf,.dh-flapLb,.dh-flapRb,
.dh-finL,.dh-finR,.dh-port,.dh-flame,.dh-vanish,.dh-ring,.dh-gp0,.dh-gp1,.dh-gp2,.dh-gp3,
.dh-tp0,.dh-tp1,.dh-tp2,.dh-tp3,.dh-tp4,.dh-tp5,.dh-tp6,.dh-tp7{opacity:0}
.dh-flick{transform-origin:0 82px;animation:dhflick .18s ease-in-out infinite alternate}
@keyframes dhflick{from{transform:scaleY(1)}to{transform:scaleY(.8)}}
@media (prefers-reduced-motion:reduce){
  .dh *,.dh{animation:none!important}
}
${rules.join("\n")}
`;

const LINES = [
  "M-40 22H40",
  "M-40 38H34",
  "M-40 54H40",
  "M-40 70H22",
  "M-5 4H38",
  "M-5 -10H30",
];

const PENT = "0,-80 50,-30 50,80 -50,80 -50,-30";
const FLAP_L = "-50,-80 0,-80 -50,-30";
const FLAP_R = "50,-80 0,-80 50,-30";
const NOSE_L = "0,-30 0,-80 -50,-30";
const NOSE_R = "0,-30 0,-80 50,-30";

const CAPTIONS = ["Your resume", "Folded into a rocket", "Launched", "Live at your own link"] as const;

function Body() {
  // The finished rocket body (paper, red nose) before any strip is clipped away.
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
        viewBox="0 0 800 440"
        role="img"
        aria-label="A paper resume folds into a rocket, launches, and lands as a live portfolio website."
        className="mx-auto block h-auto w-full max-w-2xl"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id="dh-clip-c">
            <rect x="-25" y="-90" width="50" height="180" />
          </clipPath>
          <clipPath id="dh-clip-l">
            <rect x="-60" y="-90" width="35" height="180" />
          </clipPath>
          <clipPath id="dh-clip-r">
            <rect x="25" y="-90" width="35" height="180" />
          </clipPath>
          <g id="dh-body">
            <Body />
          </g>
        </defs>

        <g className="dh-stage">
          {/* Destination: the live site, faint until the rocket arrives. */}
          <g className="dh-win">
            <rect x="470" y="70" width="270" height="260" rx="16" className="dh-card dh-ink" />
            <g className="dh-p-toolbar">
              <path d="M470 106H740" className="dh-ink" strokeOpacity=".35" strokeWidth="3" />
              {[492, 508, 524].map((x) => (
                <circle key={x} cx={x} cy="88" r="4.5" className="dh-red" />
              ))}
            </g>
            <g className="dh-p-pill">
              <rect x="545" y="78" width="160" height="20" rx="10" className="dh-ink" fill="none" strokeOpacity=".4" strokeWidth="2.5" />
              <text x="557" y="92.5" fontSize="11" className="dh-text">
                you.shipfolio.xyz
              </text>
            </g>
            <rect x="494" y="128" width="180" height="15" rx="7.5" className="dh-p-h1 dh-ink" fill="rgb(var(--foreground))" strokeWidth="0" />
            <rect x="494" y="152" width="124" height="11" rx="5.5" className="dh-p-h2" fill="rgb(var(--foreground))" fillOpacity=".34" />
            <rect x="494" y="182" width="222" height="68" rx="12" className="dh-p-block dh-red" fillOpacity=".16" />
            {[494, 572, 650].map((x, i) => (
              <rect key={x} x={x} y="266" width="66" height="44" rx="10" className={`dh-p-t${i}`} fill="rgb(var(--foreground))" fillOpacity=".1" />
            ))}
          </g>

          {/* Pad smoke and flight trail. */}
          <g transform="translate(185 235)">
            {[-70, -36, 36, 70].map((dx, i) => (
              <circle key={dx} cx={dx < 0 ? -18 : 18} cy="104" r={i === 1 || i === 2 ? 16 : 12} className={`dh-gp${i} dh-card dh-ink`} strokeWidth="3.5" />
            ))}
            {PUFFS.map((p, i) => (
              <circle key={p.s} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.r.toFixed(1)} className={`dh-tp${i} dh-card dh-ink`} strokeWidth="3" />
            ))}

            <g className="dh-fly">
              <g className="dh-vanish dh-vanish-keep">
                <g className="dh-shake">
                  <g transform="scale(1.15)">
                    {/* Engine flame and fins sit behind the body. */}
                    <g className="dh-flame">
                      <g className="dh-flick">
                        <path d="M-15 82C-15 112 -5 130 0 152C5 130 15 112 15 82Z" className="dh-red dh-ink" />
                        <path d="M-6 84C-6 102 -2 112 0 124C2 112 6 102 6 84Z" className="dh-card" />
                      </g>
                    </g>
                    <polygon points="-25,28 -54,80 -25,72" className="dh-finL dh-red dh-ink" />
                    <polygon points="25,28 54,80 25,72" className="dh-finR dh-red dh-ink" />

                    <g className="dh-drop">
                      <rect x="-50" y="-80" width="100" height="160" className="dh-flat dh-card dh-ink" />
                      <g className="dh-content">
                        <circle cx="-26" cy="-8" r="11" className="dh-red" />
                        {LINES.map((d, i) => (
                          <path key={d} d={d} pathLength={1} className={`dh-soft dh-line${i}`} />
                        ))}
                      </g>
                    </g>

                    {/* Fold 1: the top corners. */}
                    <polygon points={PENT} className="dh-pent dh-card dh-ink" />
                    <polygon points={FLAP_L} className="dh-flapLf dh-card dh-ink" />
                    <polygon points={FLAP_R} className="dh-flapRf dh-card dh-ink" />
                    <polygon points={FLAP_L} className="dh-flapLb dh-red dh-ink" />
                    <polygon points={FLAP_R} className="dh-flapRb dh-red dh-ink" />

                    {/* Fold 2: the side flaps. */}
                    <g className="dh-gc" clipPath="url(#dh-clip-c)">
                      <use href="#dh-body" />
                    </g>
                    <g className="dh-gsL" clipPath="url(#dh-clip-l)">
                      <use href="#dh-body" />
                    </g>
                    <g className="dh-gsR" clipPath="url(#dh-clip-r)">
                      <use href="#dh-body" />
                    </g>
                    <path d="M-25 -55V80M25 -55V80" className="dh-crease dh-ink" fill="none" />

                    <circle cx="0" cy="-5" r="12" className="dh-port dh-card dh-ink" />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* Arrival: a ring bursts, then the site finishes building and goes LIVE. */}
          <circle cx="605" cy="200" r="60" fill="none" strokeWidth="5" className="dh-ring" stroke="rgb(var(--accent))" />
          <g className="dh-badge">
            <rect x="662" y="50" width="78" height="28" rx="14" className="dh-red" />
            <circle cx="680" cy="64" r="4.5" className="dh-card" />
            <text x="690" y="69" fontSize="13" letterSpacing=".06em" className="dh-text" fill="#fff" style={{ fill: "rgb(var(--accent-foreground))" }}>
              LIVE
            </text>
          </g>
        </g>
      </svg>

      <div className="dh-caps text-sm text-foreground sm:text-base" aria-hidden="true">
        {CAPTIONS.map((c, i) => (
          <span key={c} className={`dh-cap dh-cap${i}`}>
            <span className="mr-2 text-accent">{i + 1}</span>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}
