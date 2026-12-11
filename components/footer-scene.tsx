"use client";

import { useEffect, useRef } from "react";

/**
 * Animated landscape at the foot of every page: a commuter with a briefcase
 * walks over the hills toward a small town whose office windows switch on as
 * roles open. Day in light mode, night in dark mode. Motion pauses off-screen
 * and stays still for visitors who prefer reduced motion.
 */

const HILL_FRONT = "M0 262 C 200 244, 420 246, 640 260 S 1040 284, 1240 268 S 1400 252, 1440 256";
const WALK_PATH = "M-90 270 L0 262 C 200 244, 420 246, 640 260 S 1040 284, 1240 268 S 1400 252, 1440 256 L1560 262";

const BUILDINGS = [
  { x: 902, w: 34, top: 152 },
  { x: 940, w: 24, top: 126 },
  { x: 968, w: 42, top: 162 },
  { x: 1014, w: 22, top: 140 },
  { x: 1040, w: 36, top: 168 },
  { x: 1080, w: 26, top: 178 },
];

/** Deterministic pseudo-random so server and client render identical markup. */
function seeded(index: number) {
  const value = Math.sin(index * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

const WINDOWS = BUILDINGS.flatMap((building, b) => {
  const cols = Math.max(2, Math.floor((building.w - 6) / 7));
  const rows = Math.floor((206 - building.top - 10) / 9);
  const cells: Array<{ x: number; y: number; delay: number; duration: number; id: string }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = b * 100 + r * 10 + c;
      if (seeded(i) < 0.5) continue;
      cells.push({ id: `${b}-${r}-${c}`, x: building.x + 4 + c * 7, y: building.top + 6 + r * 9, delay: -(seeded(i + 7) * 14), duration: 7 + seeded(i + 3) * 9 });
    }
  }
  return cells;
});

const STARS = Array.from({ length: 22 }, (_, i) => ({ id: i, x: 40 + seeded(i + 200) * 1360, y: 18 + seeded(i + 300) * 120, r: 0.7 + seeded(i + 400) * 1.1, delay: -(seeded(i + 500) * 5) }));

const TUFTS = [96, 232, 388, 520, 812, 948, 1104, 1380];

/** A loose clump of grass blades rooted at (x, y). */
function tuft(x: number, y: number) {
  return [[-6, -9, -9], [-3, -12, -4], [0, -15, 1], [3, -11, 5], [6, -8, 9]]
    .map(([cx, cy, tip]) => `M${x + tip * 0.2} ${y} Q${x + cx} ${y + cy * 0.6} ${x + tip} ${y + cy}`)
    .join(" ");
}

export function FooterScene({ caption, detail }: { caption: string; detail: string }) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const element = root.current;
    const canvas = svg.current;
    if (!element || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      const run = visible && !reduced.matches;
      element.toggleAttribute("data-paused", !run);
      if (run) canvas.unpauseAnimations();
      else canvas.pauseAnimations();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { rootMargin: "120px" });
    observer.observe(element);
    reduced.addEventListener("change", sync);
    sync();
    return () => { observer.disconnect(); reduced.removeEventListener("change", sync); };
  }, []);

  return (
    <div ref={root} className="footer-scene" data-paused="">
      <svg ref={svg} viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A commuter with a briefcase walks over green hills toward a small town where office windows light up.">
        <defs>
          <linearGradient id="sc-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="sc-front-top" />
            <stop offset="1" className="sc-front-bottom" />
          </linearGradient>
          <radialGradient id="sc-glow">
            <stop offset="0.25" className="sc-glow-top" />
            <stop offset="1" className="sc-glow-bottom" />
          </radialGradient>
          <pattern id="sc-grass" width="16" height="10" patternUnits="userSpaceOnUse">
            <path className="sc-blade" d="M2 10 Q3 5 1.5 1 M7 10 Q8 6 9.5 2.5 M12 10 Q11.5 6 13 3" />
          </pattern>
          <mask id="sc-moon-mask">
            <rect x="1290" y="60" width="90" height="90" fill="white" />
            <circle cx="1342" cy="98" r="20" fill="black" />
          </mask>
          <path id="sc-walk" d={WALK_PATH} />
        </defs>

        {/* Sky */}
        <circle className="sc-sun-halo" cx="1332" cy="106" r="54" fill="url(#sc-glow)" />
        <circle className="sc-sun" cx="1332" cy="106" r="19" />
        <circle className="sc-moon" cx="1332" cy="106" r="18" mask="url(#sc-moon-mask)" />
        <g className="sc-stars">
          {STARS.map((star) => <circle key={star.id} className="sc-star" cx={star.x.toFixed(1)} cy={star.y.toFixed(1)} r={star.r.toFixed(2)} style={{ animationDelay: `${star.delay.toFixed(2)}s` }} />)}
        </g>
        <g className="sc-clouds">
          <g className="sc-cloud" style={{ animationDuration: "150s", animationDelay: "-40s" }}>
            <ellipse cx="0" cy="64" rx="46" ry="12" /><ellipse cx="22" cy="54" rx="26" ry="14" /><ellipse cx="-18" cy="58" rx="20" ry="10" />
          </g>
          <g className="sc-cloud" style={{ animationDuration: "190s", animationDelay: "-120s" }}>
            <ellipse cx="0" cy="104" rx="36" ry="9" /><ellipse cx="14" cy="96" rx="20" ry="11" />
          </g>
          <g className="sc-cloud sc-cloud-far" style={{ animationDuration: "240s", animationDelay: "-10s" }}>
            <ellipse cx="0" cy="36" rx="30" ry="7" /><ellipse cx="12" cy="30" rx="16" ry="8" />
          </g>
        </g>
        <g className="sc-birds">
          <g className="sc-bird-flock">
            <path className="sc-bird" d="M0 0 q5 -5 10 0 q5 -5 10 0" />
            <path className="sc-bird" d="M18 -12 q4 -4 8 0 q4 -4 8 0" style={{ animationDelay: "-0.3s" }} />
            <path className="sc-bird" d="M34 4 q3.5 -3.5 7 0 q3.5 -3.5 7 0" style={{ animationDelay: "-0.6s" }} />
          </g>
        </g>

        {/* Town on the far ridge */}
        <g className="sc-town">
          {BUILDINGS.map((building) => <rect key={building.x} className="sc-building" x={building.x} y={building.top} width={building.w} height={210 - building.top} rx="1.5" />)}
          <line className="sc-antenna" x1="952" y1="126" x2="952" y2="108" />
          <circle className="sc-beacon" cx="952" cy="106" r="2.4" />
          {WINDOWS.map((cell) => <rect key={`off-${cell.id}`} className="sc-window-off" x={cell.x} y={cell.y} width="3.4" height="4.4" rx="0.6" />)}
          {WINDOWS.map((cell) => <rect key={`on-${cell.id}`} className="sc-window" x={cell.x} y={cell.y} width="3.4" height="4.4" rx="0.6" style={{ animationDelay: `${cell.delay.toFixed(2)}s`, animationDuration: `${cell.duration.toFixed(2)}s` }} />)}
        </g>

        {/* Hills */}
        <path className="sc-hill-far" d="M0 214 C 160 196, 320 190, 470 200 S 760 222, 900 206 S 1120 190, 1260 198 S 1400 210, 1440 204 V300 H0Z" />
        <path className="sc-hill-mid" d="M0 238 C 180 222, 360 216, 540 228 S 860 252, 1040 242 S 1300 224, 1440 232 V300 H0Z" />

        {/* Lone tree */}
        <g className="sc-tree">
          <path className="sc-trunk" d="M1238 272 C 1236 240, 1232 214, 1222 182 M1232 226 C 1250 210, 1266 198, 1288 188 M1228 206 C 1210 194, 1196 186, 1176 182 M1226 192 C 1234 176, 1240 164, 1252 150" />
          <g className="sc-canopy">
            <ellipse className="sc-leaf-dark" cx="1188" cy="180" rx="36" ry="10" />
            <ellipse className="sc-leaf-dark" cx="1290" cy="186" rx="40" ry="11" />
            <ellipse className="sc-leaf-dark" cx="1246" cy="160" rx="44" ry="11" />
            <ellipse className="sc-leaf" cx="1196" cy="172" rx="30" ry="9" />
            <ellipse className="sc-leaf" cx="1286" cy="178" rx="32" ry="9" />
            <ellipse className="sc-leaf" cx="1240" cy="150" rx="38" ry="10" />
            <ellipse className="sc-leaf" cx="1262" cy="134" rx="26" ry="8" />
            <ellipse className="sc-leaf-light" cx="1236" cy="142" rx="24" ry="6" />
            <ellipse className="sc-leaf-light" cx="1280" cy="170" rx="18" ry="5" />
            <ellipse className="sc-leaf-light" cx="1190" cy="166" rx="14" ry="4" />
            <ellipse className="sc-leaf-light" cx="1258" cy="127" rx="13" ry="4" />
          </g>
        </g>

        {/* Signpost */}
        <g className="sc-sign">
          <rect className="sc-wood" x="703" y="236" width="3" height="30" rx="1" />
          <rect className="sc-wood" x="684" y="226" width="44" height="15" rx="2.5" />
          <text className="sc-sign-text" x="706" y="236.5" textAnchor="middle">JOBS →</text>
        </g>

        {/* Front hill and grass */}
        <path className="sc-hill-front" d={`${HILL_FRONT} V300 H0Z`} fill="url(#sc-front)" />
        <path className="sc-grass" d={`${HILL_FRONT} V300 H0Z`} fill="url(#sc-grass)" />
        {TUFTS.map((x, i) => (
          <path key={x} className="sc-tuft" style={{ animationDelay: `${-i * 0.7}s` }} d={tuft(x, 268 + (i % 3) * 7)} />
        ))}

        {/* Commuter */}
        <g className="sc-walker">
          <animateMotion dur="52s" repeatCount="indefinite" calcMode="linear">
            <mpath href="#sc-walk" />
          </animateMotion>
          <g className="sc-body" transform="translate(0 1) scale(1.3)">
            <line className="sc-leg sc-leg-back" x1="0" y1="-11" x2="0" y2="0" />
            <line className="sc-arm sc-arm-back" x1="0" y1="-19" x2="0" y2="-12" />
            <rect className="sc-torso" x="-3" y="-21" width="6" height="11" rx="2.4" />
            <line className="sc-leg sc-leg-front" x1="0" y1="-11" x2="0" y2="0" />
            <g className="sc-arm-front">
              <line className="sc-arm" x1="0" y1="-19" x2="0.5" y2="-12" />
              <rect className="sc-case" x="-2.4" y="-12.5" width="6" height="4.6" rx="0.8" />
            </g>
            <circle className="sc-head" cx="0.4" cy="-24.6" r="3.2" />
            <path className="sc-hair" d="M-2.8 -25.4 a3.2 3.2 0 0 1 6.4 0 q-3 -1.2 -6.4 0Z" />
          </g>
        </g>
      </svg>
      <p className="footer-scene-caption">
        <span>{caption}</span>
        <small>{detail}</small>
      </p>
    </div>
  );
}
