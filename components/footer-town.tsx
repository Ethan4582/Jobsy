import type { CSSProperties, ReactNode } from "react";
import { seeded } from "@/components/footer-grass";

/**
 * The distant town in the footer scene: a hazy far skyline behind seven
 * distinct buildings, including a glass tower with a passing reflection and a
 * site under construction whose crane slowly slews and lifts a beam. Office
 * windows switch on and off as roles open. Every colour comes from the scene's
 * CSS variables, so the town follows light and dark mode.
 */

const BASE = 420;
const fixed = (value: number) => Number(value.toFixed(2));
const timing = (delay: number, duration?: number) => ({ "--delay": `${delay}s`, ...(duration ? { "--duration": `${duration}s` } : {}) }) as CSSProperties;

interface Pane { x: number; y: number; w: number; h: number; lit: boolean; delay: number; duration: number }

/** A grid of window panes; roughly `lit` of them glow on their own schedule. */
function panes(seed: number, x: number, y: number, cols: number, rows: number, w: number, h: number, gapX: number, gapY: number, lit = 0.42): Pane[] {
  const rand = seeded(seed);
  const out: Pane[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const on = rand() < lit;
      out.push({ x: fixed(x + col * (w + gapX)), y: fixed(y + row * (h + gapY)), w, h, lit: on, delay: fixed(-(rand() * 16)), duration: fixed(8 + rand() * 10) });
    }
  }
  return out;
}

function Panes({ list, className = "sc-pane", rx = 0.5 }: { list: Pane[]; className?: string; rx?: number }) {
  return (
    <>
      {list.map((pane) => <rect key={`${pane.x}-${pane.y}`} className={className} x={pane.x} y={pane.y} width={pane.w} height={pane.h} rx={rx} />)}
      {list.filter((pane) => pane.lit).map((pane) => <rect key={`lit-${pane.x}-${pane.y}`} className="sc-window" x={pane.x} y={pane.y} width={pane.w} height={pane.h} rx={rx} style={timing(pane.delay, pane.duration)} />)}
    </>
  );
}

/** Body of a building with a shaded return on its right-hand side. */
function Block({ x, w, top, side = 0.2, children }: { x: number; w: number; top: number; side?: number; children?: ReactNode }) {
  const shade = Math.round(w * side);
  return (
    <g>
      <rect className="sc-facade" x={x} y={top} width={w} height={BASE - top} />
      <rect className="sc-return" x={x + w - shade} y={top} width={shade} height={BASE - top} />
      {children}
    </g>
  );
}

// Heritage block with a cornice and a rooftop water tank.
const HERITAGE = { x: 1300, w: 30, top: 328 };
const HERITAGE_PANES = panes(21, 1304, 342, 3, 6, 4.2, 6, 3.4, 4.4);

// Glass tower with stepped crown and spire.
const GLASS = { x: 1334, w: 30, top: 268 };
const GLASS_PANES = panes(22, 1336.6, 272, 5, 16, 3.6, 5.6, 1.4, 2.6, 0.3);

// Slab with continuous ribbon windows and a roof garden.
const RIBBON = { x: 1370, w: 42, top: 302 };
const RIBBON_ROWS = Array.from({ length: 10 }, (_, row) => RIBBON.top + 8 + row * 8);
const RIBBON_PANES = panes(23, 1373, 308, 6, 10, 4.6, 3.4, 0.9, 4.6, 0.34);

// Tower with a sloped crown.
const SLOPED = { x: 1418, w: 24, top: 282 };
const SLOPED_PANES = panes(24, 1422.5, 290, 2, 9, 3, 9, 4, 4, 0.4);

// Construction site and crane.
const SITE = { x: 1448, w: 32, top: 322 };
const SITE_PANES = panes(25, 1451.5, 344, 4, 6, 3.8, 5, 2.6, 4.2);

// Rounded modern block.
const ROUNDED = { x: 1486, w: 36, top: 310 };
const ROUNDED_PANES = panes(26, 1489, 320, 4, 8, 4.2, 5, 3, 4.4);

// Low office with a sawtooth roof.
const SAW = { x: 1526, w: 30, top: 340 };
const SAW_PANES = panes(27, 1529, 346, 3, 3, 5, 4.4, 3, 3.6, 0.5);

const FAR = [
  [1286, 16, 338], [1316, 22, 318], [1350, 18, 330], [1390, 24, 300], [1428, 20, 324],
  [1460, 26, 312], [1498, 22, 326], [1534, 26, 332], [1566, 20, 344],
];

/** Zig-zag lattice between two parallel lines, for the crane. */
function lattice(x0: number, y0: number, x1: number, y1: number, offsetX: number, offsetY: number, steps: number) {
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const side = i % 2 ? 1 : 0;
    points.push(`${fixed(x0 + (x1 - x0) * t + offsetX * side)} ${fixed(y0 + (y1 - y0) * t + offsetY * side)}`);
  }
  return `M${points.join(" L")}`;
}

const MAST_X = 1474;
const MAST_TOP = 234;

export function Town() {
  return (
    <g className="sc-town">
      <defs>
        <linearGradient id="sc-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className="sc-glass-light" />
          <stop offset="1" className="sc-glass-dark" />
        </linearGradient>
        <linearGradient id="sc-glint-band" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sc-glint-clear" />
          <stop offset="0.5" className="sc-glint-bright" />
          <stop offset="1" className="sc-glint-clear" />
        </linearGradient>
        <linearGradient id="sc-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sc-haze-clear" />
          <stop offset="1" className="sc-haze-solid" />
        </linearGradient>
        <clipPath id="sc-glass-clip">
          <rect x={GLASS.x} y={GLASS.top - 20} width={GLASS.w} height={BASE - GLASS.top + 20} />
        </clipPath>
      </defs>

      {/* Far skyline, softened by distance */}
      <g className="sc-far-city">
        {FAR.map(([x, w, top]) => <rect key={x} x={x} y={top} width={w} height={BASE - top} />)}
        <path d="M1402 300 Q1402 288 1414 288 Q1426 288 1426 300 Z" />
        <rect x="1413" y="280" width="1.4" height="9" />
      </g>

      {/* Heritage block */}
      <Block {...HERITAGE}>
        <rect className="sc-trim" x={HERITAGE.x - 1.6} y={HERITAGE.top - 2.6} width={HERITAGE.w + 3.2} height="3" />
        <rect className="sc-trim" x={HERITAGE.x} y={HERITAGE.top + 8} width={HERITAGE.w} height="1.2" />
        <Panes list={HERITAGE_PANES} rx={1.2} />
        {HERITAGE_PANES.map((pane) => <rect key={`sill-${pane.x}-${pane.y}`} className="sc-trim" x={pane.x - 0.6} y={pane.y + pane.h} width={pane.w + 1.2} height="0.8" />)}
        <g className="sc-tank">
          <path className="sc-trim-line" d={`M${HERITAGE.x + 6.5} ${HERITAGE.top - 8} L${HERITAGE.x + 5.6} ${HERITAGE.top - 2.6} M${HERITAGE.x + 13.5} ${HERITAGE.top - 8} L${HERITAGE.x + 14.4} ${HERITAGE.top - 2.6} M${HERITAGE.x + 6} ${HERITAGE.top - 5} H${HERITAGE.x + 14}`} />
          <rect className="sc-facade" x={HERITAGE.x + 5} y={HERITAGE.top - 16} width="10" height="8.4" rx="1.4" />
          <path className="sc-return" d={`M${HERITAGE.x + 11.5} ${HERITAGE.top - 16} H${HERITAGE.x + 13.6} Q${HERITAGE.x + 15} ${HERITAGE.top - 16} ${HERITAGE.x + 15} ${HERITAGE.top - 14.6} V${HERITAGE.top - 9} Q${HERITAGE.x + 15} ${HERITAGE.top - 7.6} ${HERITAGE.x + 13.6} ${HERITAGE.top - 7.6} H${HERITAGE.x + 11.5} Z`} />
          <path className="sc-trim" d={`M${HERITAGE.x + 4.4} ${HERITAGE.top - 16} L${HERITAGE.x + 10} ${HERITAGE.top - 21} L${HERITAGE.x + 15.6} ${HERITAGE.top - 16} Z`} />
          <path className="sc-trim-line" d={`M${HERITAGE.x + 5} ${HERITAGE.top - 12.6} H${HERITAGE.x + 15} M${HERITAGE.x + 5} ${HERITAGE.top - 10} H${HERITAGE.x + 15}`} />
        </g>
      </Block>

      {/* Glass tower */}
      <g>
        <rect x={GLASS.x + 10} y={GLASS.top - 20} width={GLASS.w - 20} height="9" fill="url(#sc-glass)" />
        <rect x={GLASS.x + 5} y={GLASS.top - 11} width={GLASS.w - 10} height="11" fill="url(#sc-glass)" />
        <rect x={GLASS.x} y={GLASS.top} width={GLASS.w} height={BASE - GLASS.top} fill="url(#sc-glass)" />
        <Panes list={GLASS_PANES} className="sc-pane-glass" rx={0.3} />
        <path className="sc-mullion" d={Array.from({ length: 6 }, (_, i) => `M${fixed(GLASS.x + 1.6 + i * 5)} ${GLASS.top} V${BASE}`).join(" ")} />
        <path className="sc-floor-line" d={Array.from({ length: 17 }, (_, i) => `M${GLASS.x} ${fixed(GLASS.top + 10.9 + 8.2 * i)} H${GLASS.x + GLASS.w}`).join(" ")} />
        <rect className="sc-trim" x={GLASS.x + 4} y={GLASS.top - 1.2} width={GLASS.w - 8} height="1.6" />
        <rect className="sc-trim" x={GLASS.x + 9} y={GLASS.top - 12} width={GLASS.w - 18} height="1.4" />
        <g clipPath="url(#sc-glass-clip)">
          <rect className="sc-glint-sweep" x={GLASS.x - 10} y={GLASS.top - 62} width={GLASS.w + 20} height="34" fill="url(#sc-glint-band)" />
        </g>
        <path className="sc-trim-line" d={`M${GLASS.x + 15} ${GLASS.top - 20} V${GLASS.top - 44}`} />
        <circle className="sc-beacon" cx={GLASS.x + 15} cy={GLASS.top - 45} r="1.8" />
      </g>

      {/* Ribbon-window slab */}
      <Block {...RIBBON} side={0.16}>
        {RIBBON_ROWS.map((y) => <rect key={y} className="sc-pane" x={RIBBON.x + 3} y={y - 2} width={RIBBON.w - 9.5} height="3.4" />)}
        <Panes list={RIBBON_PANES} rx={0} />
        <path className="sc-mullion" d={RIBBON_ROWS.map((y) => Array.from({ length: 6 }, (_, i) => `M${fixed(RIBBON.x + 8.5 + i * 5.5)} ${y - 2} v3.4`).join(" ")).join(" ")} />
        <rect className="sc-trim" x={RIBBON.x - 1} y={RIBBON.top - 1.6} width={RIBBON.w + 2} height="2" />
        <rect className="sc-trim" x={RIBBON.x + 6} y={RIBBON.top - 5.6} width="7" height="4" rx="0.6" />
        <rect className="sc-trim" x={RIBBON.x + 15} y={RIBBON.top - 4.4} width="5" height="2.8" rx="0.6" />
        <g className="sc-roof-garden">
          <ellipse cx={RIBBON.x + 27} cy={RIBBON.top - 2.4} rx="3.4" ry="2.2" />
          <ellipse cx={RIBBON.x + 32} cy={RIBBON.top - 3} rx="2.8" ry="2.8" />
          <ellipse cx={RIBBON.x + 36.6} cy={RIBBON.top - 2.2} rx="3" ry="2" />
        </g>
      </Block>

      {/* Sloped-crown tower */}
      <g>
        <path className="sc-facade" d={`M${SLOPED.x} ${BASE} V${SLOPED.top - 16} L${SLOPED.x + SLOPED.w} ${SLOPED.top} V${BASE} Z`} />
        <path className="sc-return" d={`M${SLOPED.x + SLOPED.w - 5} ${BASE} V${SLOPED.top - 3.3} L${SLOPED.x + SLOPED.w} ${SLOPED.top} V${BASE} Z`} />
        <path className="sc-trim-line sc-trim-strong" d={`M${SLOPED.x - 0.6} ${SLOPED.top - 16.4} L${SLOPED.x + SLOPED.w + 0.6} ${SLOPED.top - 0.4}`} />
        <Panes list={SLOPED_PANES} rx={0.4} />
        <path className="sc-trim-line" d={`M${SLOPED.x + 4} ${SLOPED.top - 13.4} V${SLOPED.top - 26}`} />
        <path className="sc-flag" d={`M${SLOPED.x + 4.4} ${SLOPED.top - 26} h5 l-1.2 1.6 l1.2 1.6 h-5 Z`} />
      </g>

      {/* Construction site */}
      <Block x={SITE.x} w={SITE.w} top={SITE.top + 18}>
        <Panes list={SITE_PANES} rx={0.4} />
      </Block>
      <path className="sc-frame" d={[
        ...[0, 8, 16, 24, 32].map((dx) => `M${SITE.x + dx} ${SITE.top} V${SITE.top + 18}`),
        ...[0, 6, 12].map((dy) => `M${SITE.x} ${SITE.top + dy} H${SITE.x + SITE.w}`),
        `M${SITE.x} ${SITE.top + 12} L${SITE.x + 8} ${SITE.top + 6} M${SITE.x + 16} ${SITE.top + 12} L${SITE.x + 24} ${SITE.top}`,
      ].join(" ")} />

      {/* Tower crane */}
      <g className="sc-crane">
        <path className="sc-crane-steel" d={`M${MAST_X - 2} ${SITE.top + 18} V${MAST_TOP} M${MAST_X + 2} ${SITE.top + 18} V${MAST_TOP}`} />
        <path className="sc-crane-lace" d={lattice(MAST_X - 2, SITE.top + 18, MAST_X - 2, MAST_TOP, 4, 0, 26)} />
        <rect className="sc-crane-cab" x={MAST_X - 3.4} y={MAST_TOP + 2} width="6.8" height="5" rx="0.8" />
        <g className="sc-crane-jib">
          <path className="sc-crane-steel" d={`M${MAST_X} ${MAST_TOP - 9} V${MAST_TOP} M${MAST_X - 58} ${MAST_TOP + 0.5} H${MAST_X + 20} M${MAST_X - 58} ${MAST_TOP + 3.5} H${MAST_X + 20}`} />
          <path className="sc-crane-lace" d={lattice(MAST_X - 58, MAST_TOP + 0.5, MAST_X + 20, MAST_TOP + 0.5, 0, 3, 26)} />
          <path className="sc-crane-cable" d={`M${MAST_X} ${MAST_TOP - 9} L${MAST_X - 56} ${MAST_TOP + 0.5} M${MAST_X} ${MAST_TOP - 9} L${MAST_X + 18} ${MAST_TOP + 0.5}`} />
          <rect className="sc-crane-weight" x={MAST_X + 12} y={MAST_TOP + 3.5} width="7" height="5.5" rx="0.6" />
          <g className="sc-crane-hook">
            <path className="sc-crane-cable sc-crane-line" d={`M${MAST_X - 38} ${MAST_TOP + 3.5} V${MAST_TOP + 28}`} />
            <g className="sc-crane-load">
              <path className="sc-crane-cable" d={`M${MAST_X - 38} ${MAST_TOP + 28} L${MAST_X - 43} ${MAST_TOP + 32} M${MAST_X - 38} ${MAST_TOP + 28} L${MAST_X - 33} ${MAST_TOP + 32}`} />
              <rect className="sc-crane-beam" x={MAST_X - 46} y={MAST_TOP + 32} width="16" height="2.4" rx="0.3" />
            </g>
          </g>
        </g>
        <circle className="sc-beacon sc-beacon-slow" cx={MAST_X} cy={MAST_TOP - 10} r="1.5" />
      </g>

      {/* Rounded modern block */}
      <g>
        <path className="sc-facade" d={`M${ROUNDED.x} ${BASE} V${ROUNDED.top + 10} Q${ROUNDED.x} ${ROUNDED.top} ${ROUNDED.x + 10} ${ROUNDED.top} H${ROUNDED.x + ROUNDED.w} V${BASE} Z`} />
        <rect className="sc-return" x={ROUNDED.x + ROUNDED.w - 7} y={ROUNDED.top} width="7" height={BASE - ROUNDED.top} />
        <Panes list={ROUNDED_PANES} rx={0.8} />
        <path className="sc-trim-line" d={`M${ROUNDED.x + 26} ${ROUNDED.top} V${ROUNDED.top - 10} M${ROUNDED.x + 30} ${ROUNDED.top} V${ROUNDED.top - 6} M${ROUNDED.x + 24} ${ROUNDED.top - 7} H${ROUNDED.x + 28}`} />
      </g>

      {/* Sawtooth office */}
      <Block {...SAW} side={0.14}>
        <path className="sc-facade" d={`M${SAW.x} ${SAW.top} L${SAW.x + 7.5} ${SAW.top - 6} V${SAW.top} L${SAW.x + 15} ${SAW.top - 6} V${SAW.top} L${SAW.x + 22.5} ${SAW.top - 6} V${SAW.top} L${SAW.x + 30} ${SAW.top - 6} V${SAW.top} Z`} />
        <path className="sc-pane" d={`M${SAW.x + 6.8} ${SAW.top - 5} V${SAW.top} H${SAW.x + 7.5} V${SAW.top - 5.6} Z M${SAW.x + 14.3} ${SAW.top - 5} V${SAW.top} H${SAW.x + 15} V${SAW.top - 5.6} Z M${SAW.x + 21.8} ${SAW.top - 5} V${SAW.top} H${SAW.x + 22.5} V${SAW.top - 5.6} Z`} />
        <Panes list={SAW_PANES} rx={0.5} />
      </Block>

      {/* Distance haze where the town meets the meadow */}
      <rect x="1270" y="330" width="320" height="70" fill="url(#sc-haze)" />
    </g>
  );
}
