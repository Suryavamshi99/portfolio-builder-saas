// Rebuilds the scribble-plane logo assets (SVG masters, favicons, app icons, social image).
// Run: node scripts/build-logo-assets.mjs   (uses sharp, already a dependency)
import fs from "node:fs";
import sharp from "sharp";

const src = fs.readFileSync("src/components/layout/logo-plane.ts", "utf8");
const grab = (n) => src.match(new RegExp(`export const ${n} =\\s*\\n?\\s*"([^"]+)"`))[1];
const P = { up: grab("PLANE_UPPER_WING"), lo: grab("PLANE_LOWER_WING"), fold: grab("PLANE_FOLD"), trail: grab("PLANE_TRAIL") };
const logoPaths = fs.readFileSync("src/components/layout/logo-paths.ts", "utf8");
const gp = (n) => logoPaths.match(new RegExp(`export const ${n} = "([^"]+)"`))[1];
const SHIP = gp("SHIP_PATH"), FOLIO = gp("FOLIO_PATH");

const PAPER = "#0B0D12", INK = "#F6F6F3", ACC = "#3457E8";
const W = { wing: 34, fold: 27, trail: 26 };
const plane = ({ ink = INK, accent = ACC, trail = true, flat = false } = {}) =>
  `<g stroke-linecap="round" stroke-linejoin="round">` +
  (trail ? `<path d="${P.trail}" fill="none" stroke="${flat ? ink : accent}" stroke-width="${W.trail}"/>` : "") +
  `<path d="${P.up}" fill="none" stroke="${ink}" stroke-width="${W.wing}"/>` +
  `<path d="${P.lo}" fill="${flat ? "none" : accent}" stroke="${ink}" stroke-width="${W.wing}"/>` +
  `<path d="${P.fold}" fill="none" stroke="${ink}" stroke-width="${W.fold}"/></g>`;
const head = (vb, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><title>Shipfolio</title>${extra}`;
const SYM_VB = "74 0 640 640";
const out = {};

out["symbol-color.svg"] = head(SYM_VB) + plane() + "</svg>";
out["symbol-one-colour.svg"] = head(SYM_VB) + plane({ flat: true, ink: "#111111" }) + "</svg>";
out["symbol-white.svg"] = head(SYM_VB) + plane({ flat: true, ink: "#FFFFFF" }) + "</svg>";
// Favicon: no trail, tight crop, paper tile, thicker strokes read at 16px.
const fav = (vb) => head(vb, `<rect x="-900" y="-900" width="3000" height="3000" fill="${PAPER}"/>`) +
  `<g stroke-linecap="round" stroke-linejoin="round"><path d="${P.up}" fill="none" stroke="${INK}" stroke-width="44"/><path d="${P.lo}" fill="${ACC}" stroke="${INK}" stroke-width="44"/><path d="${P.fold}" fill="none" stroke="${INK}" stroke-width="36"/></g></svg>`;
out["favicon.svg"] = fav("170 90 580 420");
// Lockup (horizontal): plane in the 256 slot, outlined wordmark with Aurora "folio".
const lockup = (inkWord) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 793 256"><title>Shipfolio</title><defs><linearGradient id="a" gradientUnits="userSpaceOnUse" x1="498" y1="60" x2="753" y2="200"><stop offset="0%" stop-color="#3457E8"/><stop offset="50%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#34D399"/></linearGradient></defs><g transform="matrix(0.329 0 0 0.329 -1.6 22.7)">${plane({ ink: inkWord })}</g><path fill="${inkWord}" d="${SHIP}"/><path fill="url(#a)" d="${FOLIO}"/></svg>`;
out["lockup-horizontal-reversed.svg"] = lockup(INK);
out["lockup-horizontal-color.svg"] = lockup("#14161C");

for (const [n, s] of Object.entries(out)) fs.writeFileSync(`brand/logo/scribble/${n}`, s);

// Public site files
fs.writeFileSync("public/favicon.svg", out["favicon.svg"]);
const png = (svg, size, file, density = 300) => sharp(Buffer.from(svg), { density }).resize(size, size).png().toFile(file);
const tile = (inner, vb) => head(vb, `<rect x="-900" y="-900" width="3000" height="3000" fill="${PAPER}"/>`) + inner + "</svg>";
const iconSvg = fav("150 70 620 460").replace(/viewBox="[^"]+"/, 'viewBox="150 -10 620 620"'); // square crop
const maskable = fav("0 -120 900 840").replace(/viewBox="[^"]+"/, 'viewBox="-60 -150 1020 900"'); // extra safe-zone
const sizes = [[16, "favicon-16.png"], [32, "favicon-32.png"], [180, "apple-touch-icon.png"], [192, "icon-192.png"], [512, "icon-512.png"]];
for (const [s, f] of sizes) { await png(iconSvg, s, `public/${f}`); await png(iconSvg, s, `brand/logo/web/${f}`); }
await png(maskable, 512, "public/icon-maskable-512.png"); await png(maskable, 512, "brand/logo/web/icon-maskable-512.png");
await png(iconSvg, 48, "brand/logo/web/favicon-48.png"); await png(iconSvg, 96, "brand/logo/web/favicon-96.png");
// ICO with embedded PNGs: 16, 32, 48
const ico = async (file) => {
  const imgs = await Promise.all([16, 32, 48].map((s) => sharp(Buffer.from(iconSvg), { density: 300 }).resize(s, s).png().toBuffer()));
  const hdr = Buffer.alloc(6); hdr.writeUInt16LE(0, 0); hdr.writeUInt16LE(1, 2); hdr.writeUInt16LE(imgs.length, 4);
  let off = 6 + 16 * imgs.length; const dirs = [], sz = [16, 32, 48];
  imgs.forEach((b, i) => { const d = Buffer.alloc(16); d[0] = sz[i]; d[1] = sz[i]; d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6); d.writeUInt32LE(b.length, 8); d.writeUInt32LE(off, 12); off += b.length; dirs.push(d); });
  fs.writeFileSync(file, Buffer.concat([hdr, ...dirs, ...imgs]));
};
await ico("public/favicon.ico"); await ico("brand/logo/web/favicon.ico");
// Social share image 1200x630: lockup centred on paper.
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><defs><linearGradient id="a" gradientUnits="userSpaceOnUse" x1="498" y1="60" x2="753" y2="200"><stop offset="0%" stop-color="#3457E8"/><stop offset="50%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#34D399"/></linearGradient></defs><rect width="1200" height="630" fill="${PAPER}"/><g transform="translate(25.1 119.4) scale(1.45)"><g transform="matrix(0.329 0 0 0.329 -1.6 22.7)">${plane()}</g><path fill="${INK}" d="${SHIP}"/><path fill="url(#a)" d="${FOLIO}"/></g></svg>`;
fs.writeFileSync("brand/logo/scribble/og-image.svg", og);
await sharp(Buffer.from(og), { density: 144 }).resize(1200, 630).png().toFile("public/og-image.png");
fs.copyFileSync("public/og-image.png", "brand/logo/web/og-image.png");
console.log("done");
