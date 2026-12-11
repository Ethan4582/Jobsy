"use client";

import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { SCOUT_EVENT, ScoutFigure, SHIRTS, STRIDE_SECONDS, type Scout, type ScoutKind, type ScoutTimeline } from "@/components/footer-character";
import { createMeadow, groundY, meadowPath, SCENE_CX, SCENE_H, SCENE_W, seeded } from "@/components/footer-grass";
import { Town } from "@/components/footer-town";

/**
 * The landscape at the foot of every page. Job scouts drop into a wind-blown
 * meadow, walk a few steps and raise binoculars toward a distant town, each
 * thinking its own three-line pitch above its head on a loop. One scout arrives
 * when the scene first comes into view; the picker sends more on larger screens.
 * Motion pauses off-screen and stays still for visitors who prefer reduced motion.
 */

const SIGN_X = SCENE_CX;
const SIGN_Y = groundY(SIGN_X) + 2.5;
const TREE_X = SCENE_CX + 500;
const TREE_Y = groundY(TREE_X) + 8;
const fixed = (value: number) => Number(value.toFixed(2));
/** Per-element timing travels through custom properties so the opt-in motion rules can use it. */
const timing = (delay: number, duration?: number) => ({ "--delay": `${delay}s`, ...(duration ? { "--duration": `${duration}s` } : {}) }) as CSSProperties;

/** Problem, answer, action. Rotated so repeat visits read differently. */
const PITCHES: Array<[string, string, string]> = [
  ["Same jobs everywhere.", "Fresh jobs here.", "Apply direct."],
  ["Reposts everywhere.", "Found it first.", "Straight to source."],
  ["Is this still open?", "Every role's live.", "Apply with confidence."],
  ["Posted last month?", "Posted this morning.", "Be first in."],
  ["Too many tabs.", "One fresh feed.", "Just apply."],
  ["Recruiters in between?", "Real career pages.", "No middlemen."],
  ["Hidden openings somewhere...", "Spotted a new one.", "Early bird applies."],
  ["Searching every board...", "Jobsy checked already.", "Go apply now."],
  ["Expired listing again?", "Closed roles vanish.", "Only open jobs."],
];

const STARS = (() => {
  const rand = seeded(9);
  return Array.from({ length: 34 }, (_, id) => ({ id, x: fixed(280 + rand() * 1840), y: fixed(24 + rand() * 230), r: fixed(0.6 + rand() * 1.1), delay: fixed(-(rand() * 5)) }));
})();

/** A tapered limb along a cubic curve, as a filled outline. */
function taper([x0, y0, c1x, c1y, c2x, c2y, x1, y1, w0, w1]: number[]) {
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const m = 1 - t;
    const x = m * m * m * x0 + 3 * m * m * t * c1x + 3 * m * t * t * c2x + t * t * t * x1;
    const y = m * m * m * y0 + 3 * m * m * t * c1y + 3 * m * t * t * c2y + t * t * t * y1;
    const dx = 3 * m * m * (c1x - x0) + 6 * m * t * (c2x - c1x) + 3 * t * t * (x1 - c2x);
    const dy = 3 * m * m * (c1y - y0) + 6 * m * t * (c2y - c1y) + 3 * t * t * (y1 - c2y);
    const length = Math.hypot(dx, dy) || 1;
    const half = (w0 + (w1 - w0) * t) / 2;
    left.push(`${fixed(x - (dy / length) * half)} ${fixed(y + (dx / length) * half)}`);
    right.unshift(`${fixed(x + (dy / length) * half)} ${fixed(y - (dx / length) * half)}`);
  }
  return `M${left.join(" L")} L${right.join(" L")}Z`;
}

// A Monterey cypress: three twisting stems from a flared base, angular limbs
// rising and fanning out, and flat shelves of foliage at the ends.
const TRUNK = [
  taper([-9, 14, -12, -22, -6, -50, -16, -92, 19, 9]),
  taper([8, 14, 12, -18, 6, -46, 20, -84, 18, 8]),
  taper([0, 10, 3, -30, -4, -60, 2, -104, 13, 6]),
];
/** Rounded knuckles where stems fork and limbs bend, so the joins read as one piece of wood. */
const KNUCKLES = [[-16, -91, 5], [20, -83, 4.6], [2, -103, 3.6], [-74, -118, 2.8], [-52, -156, 2.6], [-16, -190, 2.2], [28, -196, 2.2], [78, -160, 2.6], [98, -118, 2.7]];
const BARK = "M-12 12 C-14 -14 -9 -44 -15 -84 M-5 12 C-7 -16 -2 -50 -7 -90 M5 12 C8 -14 4 -42 14 -78 M11 12 C14 -12 10 -40 19 -76 M0 6 C2 -26 -3 -58 1 -98";
const LIMBS = [
  [-16, -90, -34, -104, -52, -112, -74, -118, 8, 5], [-74, -118, -96, -124, -116, -128, -138, -134, 5, 2],
  [-15, -92, -22, -118, -34, -140, -52, -156, 7, 4.5], [-52, -156, -64, -166, -74, -176, -84, -186, 4.5, 2],
  [2, -102, -2, -130, -10, -160, -16, -190, 6, 4], [-16, -190, -20, -204, -24, -214, -30, -224, 4, 1.8],
  [2, -102, 10, -134, 18, -166, 28, -196, 6, 4], [28, -196, 34, -212, 40, -224, 48, -236, 4, 1.8],
  [20, -84, 36, -112, 56, -138, 78, -160, 7, 4.5], [78, -160, 90, -170, 100, -180, 112, -190, 4.5, 2],
  [20, -82, 44, -96, 70, -108, 98, -118, 7.5, 4.5], [98, -118, 116, -122, 134, -124, 150, -130, 4.5, 2],
  [-74, -118, -80, -132, -84, -142, -92, -150, 2.6, 1], [98, -118, 104, -132, 112, -142, 124, -150, 2.6, 1],
  [-52, -156, -42, -170, -36, -180, -34, -196, 2.4, 1], [78, -160, 70, -178, 66, -190, 62, -204, 2.4, 1],
  [2, -140, 14, -150, 26, -156, 40, -160, 2.4, 1],
].map(taper);

type Tone = "deep" | "dark" | "mid" | "light" | "hi";
const TONE_ORDER: Tone[] = ["deep", "dark", "mid", "light", "hi"];

/**
 * A foliage shelf in three layers: a shadowed back mass for depth, a dense
 * lit front of needle-like clumps, and a few clumps drooping underneath.
 */
function foliage(dx: number, up: number, w: number, h: number, seed: number) {
  const rand = seeded(seed);
  const cy = -up;
  const clumps: Array<{ cx: number; cy: number; rx: number; ry: number; tone: Tone }> = [];
  const cluster = (count: number, spread: number, lift: number, height: number, size: number, toneAt: (depth: number) => Tone) => {
    for (let k = 0; k < count; k++) {
      const across = rand() * 2 - 1;
      const depth = rand();
      const profile = Math.pow(Math.max(0, 1 - across * across), 0.55);
      const top = cy - lift - height * 0.46 * profile;
      const bottom = cy - lift + height * 0.28 * profile;
      const rx = (size + rand() * size * 1.5) * (0.6 + 0.4 * profile);
      clumps.push({ cx: dx + across * w * spread, cy: top + depth * (bottom - top), rx, ry: rx * (0.3 + rand() * 0.16), tone: toneAt(depth) });
    }
  };
  // Back mass, a little higher and wider, in shadow.
  cluster(Math.round((w * h) / 70), 0.52, h * 0.18, h * 0.9, 3.4, (depth) => (depth < 0.4 ? "dark" : "deep"));
  // Front layer, lit from above.
  cluster(Math.round((w * h) / 30), 0.5, 0, h, 2.6, (depth) => (depth < 0.24 ? (rand() < 0.45 ? "hi" : "light") : depth < 0.6 ? "mid" : "dark"));
  // Drooping clumps on the underside.
  for (let k = 0; k < Math.max(3, Math.round(w / 16)); k++) {
    const across = rand() * 1.6 - 0.8;
    const rx = 2.4 + rand() * 3.4;
    clumps.push({ cx: dx + across * w * 0.5, cy: cy + h * (0.26 + rand() * 0.12), rx, ry: rx * 0.42, tone: rand() < 0.5 ? "deep" : "dark" });
  }
  return clumps
    .sort((a, b) => TONE_ORDER.indexOf(a.tone) - TONE_ORDER.indexOf(b.tone))
    .map((clump) => ({ ...clump, cx: fixed(clump.cx), cy: fixed(clump.cy), rx: fixed(clump.rx), ry: fixed(clump.ry) }));
}

/** Shelves of foliage [dx, up, width, height]; the last row fills gaps between limbs. */
const PADS = [
  [-140, 138, 88, 22], [-108, 124, 60, 16], [-92, 152, 56, 15],
  [-84, 190, 100, 26], [-58, 170, 66, 18], [-34, 198, 52, 14],
  [-30, 228, 104, 28], [-6, 212, 70, 19],
  [48, 242, 116, 30], [20, 228, 76, 21], [62, 206, 54, 15], [40, 162, 60, 16],
  [112, 194, 108, 28], [80, 178, 64, 17], [124, 152, 58, 15],
  [150, 134, 92, 24], [118, 122, 60, 16],
  [-118, 166, 62, 16], [4, 186, 70, 18], [92, 222, 70, 18], [-60, 222, 60, 16], [170, 160, 56, 15], [-164, 116, 50, 14], [14, 254, 78, 20],
].map(([dx, up, w, h], index) => ({ id: index, delay: fixed(-index * 0.6), tint: (["", "warm", "cool"] as const)[index % 3], clumps: foliage(dx, up, w, h * 1.25, 40 + index) }));

/** A loose flock of birds: [x, y, scale, wingbeat cycle seconds, delay]. */
const FLOCK = [
  [0, 0, 0.95, 1.9, 0],
  [26, -12, 0.82, 1.75, -0.6],
  [48, 6, 0.88, 2.05, -1.1],
  [-22, 14, 0.76, 1.82, -1.4],
];

const MEADOW = meadowPath(1);

/** Bird drawn flying right with its shoulder at the origin. */
function Bird({ x, y, scale, beat, delay }: { x: number; y: number; scale: number; beat: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="sc-bird-drift" style={timing(delay * 3, beat * 4)}>
        <g className="sc-bird-bob" style={timing(delay, beat)}>
          <path className="sc-bird-wing sc-bird-wing-far" style={timing(delay, beat)} d="M3 -0.9 C2.4 -3.2 1 -5.6 -0.8 -7.2 L-3 -9.2 C-2.6 -7.4 -1.8 -5.6 -1.2 -4.4 C-0.6 -3 -0.1 -1.6 0.2 -0.5 Z" />
          <path className="sc-bird-body" d="M7.8 -0.2 L6.3 -0.9 C5.5 -1.9 3.7 -2 2.6 -1.3 C0 -1.2 -3 -0.7 -5.2 -0.3 L-8.4 -1.4 L-7.7 0.3 L-8.3 1.5 L-5 0.8 C-2.6 1.4 1 1.6 3.4 1 C4.7 0.6 5.8 0.2 7.8 -0.2 Z" />
          <path className="sc-bird-wing" style={timing(delay, beat)} d="M2.2 -0.9 C1.4 -3.8 -0.6 -6.6 -3.2 -8.4 L-6.8 -11 C-5.8 -8.8 -4.4 -6.8 -3.6 -5.4 C-2.8 -3.8 -2 -2 -1.6 -0.5 Z" />
        </g>
      </g>
    </g>
  );
}

// Where scouts may stand: clear of the signpost, the town and the tree trunk.
const KEEP_CLEAR: Array<[number, number]> = [[SIGN_X - 92, SIGN_X - 4], [1286, 1566], [TREE_X - 36, TREE_X + 36]];
const TOWN_CENTRE = 1428;
const MAX_SCOUTS = 5;
/** Wide enough that neighbouring thoughts do not overlap. */
const MIN_GAP = 130;
/** How long each thought stays up, and the fade between thoughts (ms). */
const THOUGHT_MS = 2600;
const THOUGHT_GAP_MS = 600;
const blocked = (x: number) => KEEP_CLEAR.some(([from, to]) => x > from && x < to);

/** The scene x-range visible in a stage of this size, less a margin. */
function visibleRange(width: number, height: number): [number, number] {
  const scale = Math.max(width / SCENE_W, height / SCENE_H);
  const offset = (width - SCENE_W * scale) / 2;
  return [Math.max(40, -offset / scale + 36), Math.min(SCENE_W - 40, (width - offset) / scale - 36)];
}

function makeTimeline(strides: number): ScoutTimeline {
  const walkAt = 1.25 + Math.random() * 0.3;
  const idleAt = walkAt + strides * STRIDE_SECONDS;
  return { walkAt, strides, raiseAt: idleAt + 0.5 + Math.random() * 0.3, idleAt, blink: -Math.random() * 4 };
}

/** Picks a landing spot and a short walk that stay in view and clear of other scouts. */
function planScout(id: number, kind: ScoutKind, shirt: number, taken: number[], range: [number, number], first: boolean, still: boolean): Scout | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const target = first ? SIGN_X + 32 + Math.random() * 16 : range[0] + Math.random() * (range[1] - range[0]);
    const facing = target < TOWN_CENTRE ? 1 : -1;
    const distance = still ? 0 : first ? 26 + Math.random() * 10 : 30 + Math.random() * 56;
    const start = target - facing * distance;
    const inView = (x: number) => x >= range[0] && x <= range[1];
    if (!inView(target) || !inView(start) || blocked(target) || blocked(start)) continue;
    if (taken.some((x) => Math.abs(x - target) < MIN_GAP || Math.abs(x - start) < MIN_GAP * 0.5)) continue;
    const strides = distance ? Math.max(1, Math.round(distance / 22)) : 0;
    return {
      id, kind, shirt, x: start, y: groundY(start) + 2.5, dx: target - start, dy: groundY(target) - groundY(start), facing,
      timeline: makeTimeline(strides), pose: still ? "look" : "carry",
    };
  }
  return null;
}

/** A shirt colour no visible scout is wearing (or any, if all are taken). */
function freeShirt(present: Scout[]) {
  const used = new Set(present.map((scout) => scout.shirt));
  const free = SHIRTS.map((_, index) => index).filter((index) => !used.has(index));
  const pool = free.length ? free : SHIRTS.map((_, index) => index);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Picks a message set no other scout is showing and this scout did not just show. */
function nextPitch(avoid: Iterable<number>) {
  const skip = new Set(avoid);
  const open = PITCHES.map((_, index) => index).filter((index) => !skip.has(index));
  const pool = open.length ? open : PITCHES.map((_, index) => index);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Everything in the scene that never changes after the first render. */
const Scenery = memo(function Scenery() {
  return (
    <>
      <defs>
        <linearGradient id="sc-meadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sc-meadow-top" />
          <stop offset="1" className="sc-meadow-bottom" />
        </linearGradient>
        <mask id="sc-moon-mask">
          <rect x="1420" y="86" width="64" height="64" fill="white" />
          <circle cx="1460" cy="112" r="15" fill="black" />
        </mask>
      </defs>

      {/* Night sky */}
      <g className="sc-night">
        {STARS.map((star) => <circle key={star.id} className="sc-star" cx={star.x} cy={star.y} r={star.r} style={timing(star.delay)} />)}
        <circle className="sc-moon" cx="1452" cy="118" r="16" mask="url(#sc-moon-mask)" />
      </g>
      <g className="sc-birds">
        <g className="sc-bird-flock">
          {FLOCK.map(([x, y, scale, beat, delay]) => <Bird key={x} x={x} y={y} scale={scale} beat={beat} delay={delay} />)}
        </g>
      </g>

      <Town />

      {/* Lone cypress */}
      <g transform={`translate(${TREE_X} ${fixed(TREE_Y)})`}>
        <g className="sc-tree">
          <path className="sc-trunk" d="M-24 16 Q-15 6 -13 -6 L13 -6 Q15 6 26 16 Z" />
          {TRUNK.map((d) => <path key={d} className="sc-trunk" d={d} />)}
          <path className="sc-bark" d={BARK} />
          <g className="sc-crown">
            {LIMBS.map((d) => <path key={d} className="sc-limb" d={d} />)}
            {KNUCKLES.map(([cx, cy, r]) => <circle key={`${cx},${cy}`} className="sc-limb" cx={cx} cy={cy} r={r} />)}
            {PADS.map((pad) => (
              <g key={pad.id} className={pad.tint ? `sc-pad sc-pad-${pad.tint}` : "sc-pad"} style={timing(pad.delay)}>
                {pad.clumps.map((clump, i) => <ellipse key={i} className={`sc-leaf-${clump.tone}`} cx={clump.cx} cy={clump.cy} rx={clump.rx} ry={clump.ry} />)}
              </g>
            ))}
          </g>
        </g>
      </g>

      {/* Signpost and a briefcase left in the grass */}
      <g transform={`translate(${SIGN_X} ${fixed(SIGN_Y)}) scale(1.25)`}>
        <g transform="rotate(-2 -43 2)">
          <rect className="sc-post" x="-45" y="-50" width="3.6" height="54" rx="1" />
          <path className="sc-plank" d="M-68 -47 H-25 L-18 -40 L-25 -33 H-68 Z" />
          <path className="sc-plank-edge" d="M-68 -35 H-23 L-25 -33 H-68 Z" />
          <text className="sc-sign-text" x="-45" y="-37.3" textAnchor="middle">JOBS</text>
        </g>
        <path className="sc-case-handle" d="M-14.4 -8.2 v-1.6 q0 -1 1 -1 h2.8 q1 0 1 1 v1.6" />
        <rect className="sc-case-body" x="-17" y="-8.6" width="10.4" height="7.8" rx="1.3" />
        <rect className="sc-case-band" x="-17" y="-5.8" width="10.4" height="0.9" />
        <rect className="sc-case-clasp" x="-12.6" y="-6.6" width="1.6" height="1.6" rx="0.3" />
      </g>
    </>
  );
});

/** Height of each scout's head above the ground, plus a little air, in scene units. */
const THOUGHT_LIFT: Record<ScoutKind, number> = { him: 100, her: 95 };

export function FooterScene({ caption, stamp }: { caption: string; stamp: { dateTime: string; label: string } }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const undergrowth = useRef<HTMLCanvasElement>(null);
  const blades = useRef<HTMLCanvasElement>(null);
  const [scouts, setScouts] = useState<Scout[]>([]);

  useEffect(() => {
    const element = root.current;
    const area = stage.current;
    if (!element || !area || !undergrowth.current || !blades.current) return;
    const meadow = createMeadow(undergrowth.current, blades.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 640px)");
    /** Pending timers per scout, cleared when the scout leaves. */
    const schedules = new Map<number, Set<ReturnType<typeof setTimeout>>>();
    /** The message set each scout is currently thinking through. */
    const showing = new Map<number, number>();
    let roster: Scout[] = [];
    let nextId = 1;
    let lastSpawn = 0;
    let arrived = false;
    let visible = false;

    const publish = (next: Scout[]) => {
      roster = next;
      setScouts(next);
    };
    const patch = (id: number, change: Partial<Scout>) => publish(roster.map((scout) => (scout.id === id ? { ...scout, ...change } : scout)));
    const at = (id: number, ms: number, run: () => void) => {
      const timers = schedules.get(id) ?? new Set();
      schedules.set(id, timers);
      const timer = setTimeout(() => { timers.delete(timer); run(); }, ms);
      timers.add(timer);
    };
    const forget = (id: number) => {
      schedules.get(id)?.forEach(clearTimeout);
      schedules.delete(id);
      showing.delete(id);
    };

    /**
     * One look: raise the binoculars, think three lines one at a time (lowering
     * on the last), pause 3–5 seconds, then look again with another set.
     */
    const look = (id: number, delayMs: number) => {
      const set = nextPitch(showing.values());
      showing.set(id, set);
      at(id, delayMs, () => patch(id, { pose: "look" }));
      let clock = delayMs + 950;
      PITCHES[set].forEach((text, line) => {
        at(id, clock, () => patch(id, { thought: { text, shown: true }, ...(line === 2 ? { pose: "rest" } : {}) }));
        at(id, clock + THOUGHT_MS, () => patch(id, { thought: { text, shown: false } }));
        clock += THOUGHT_MS + THOUGHT_GAP_MS;
      });
      at(id, clock + 3000 + Math.random() * 2000, () => look(id, 0));
    };

    const retire = (scout: Scout) => {
      forget(scout.id);
      roster = roster.map((item) => (item.id === scout.id ? { ...item, leaving: true } : item));
      setTimeout(() => publish(roster.filter((item) => item.id !== scout.id)), 650);
    };

    const spawn = (kind: ScoutKind, first = false) => {
      const now = performance.now();
      if (now - lastSpawn < 350) return;
      lastSpawn = now;
      const range = visibleRange(area.clientWidth, area.clientHeight);
      const still = reduced.matches;
      let present = roster.filter((scout) => !scout.leaving);
      const plan = () => planScout(nextId, kind, freeShirt(present), present.map((item) => item.x + item.dx), range, first, still);
      let scout = present.length < MAX_SCOUTS ? plan() : null;
      // Make room by retiring the oldest scouts when the meadow is full or crowded.
      while (!scout && present.length) {
        retire(present[0]);
        present = present.slice(1);
        scout = plan();
      }
      if (!scout) return;
      nextId++;
      publish([...roster, scout]);
      if (still) {
        // Without motion, keep one steady thought instead of a cycling one.
        const set = nextPitch(showing.values());
        showing.set(scout.id, set);
        patch(scout.id, { thought: { text: PITCHES[set][2], shown: true } });
      } else {
        look(scout.id, scout.timeline.raiseAt * 1000);
      }
    };

    const sync = () => {
      const run = visible && !reduced.matches && document.visibilityState === "visible";
      element.toggleAttribute("data-paused", !run);
      meadow?.setRunning(run);
    };
    const resize = new ResizeObserver(() => {
      const width = area.clientWidth;
      const height = area.clientHeight;
      // Thoughts are HTML; hand them the scene's slice transform so they sit over heads.
      const scale = Math.max(width / SCENE_W, height / SCENE_H);
      area.style.setProperty("--scene-scale", String(scale));
      area.style.setProperty("--scene-x", String((width - SCENE_W * scale) / 2));
      area.style.setProperty("--scene-y", String(height - SCENE_H * scale));
      meadow?.resize(width, height);
    });
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
      if (!arrived && entry.intersectionRatio >= 0.35) {
        arrived = true;
        spawn(Math.random() < 0.5 ? "her" : "him", true);
      }
    }, { rootMargin: "120px", threshold: [0, 0.35] });
    const theme = new MutationObserver(() => meadow?.redraw());
    const requested = (event: Event) => {
      // Phones keep a single scout; the picker is hidden there too.
      if (phone.matches) return;
      const kind = (event as CustomEvent<ScoutKind>).detail === "him" ? "him" : "her";
      arrived = true;
      spawn(kind);
      const bottom = area.getBoundingClientRect().bottom;
      if (bottom > window.innerHeight + 12) window.scrollBy({ top: bottom - window.innerHeight + 24, behavior: reduced.matches ? "auto" : "smooth" });
    };
    resize.observe(area);
    view.observe(element);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener(SCOUT_EVENT, requested);
    sync();
    return () => {
      resize.disconnect();
      view.disconnect();
      theme.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener(SCOUT_EVENT, requested);
      [...schedules.keys()].forEach(forget);
      meadow?.destroy();
    };
  }, []);

  return (
    <div ref={root} className="footer-scene" data-paused="">
      <div ref={stage} className="footer-scene-stage">
        <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label="Job scouts stand in a breezy meadow beside a JOBS sign, looking through binoculars at a town where office windows light up and a crane is at work.">
          <Scenery />
          {scouts.map((scout) => <ScoutFigure key={scout.id} scout={scout} />)}
          {/* Meadow body under the blades */}
          <path d={MEADOW} fill="url(#sc-meadow)" />
        </svg>
        <canvas ref={undergrowth} className="footer-scene-grass" aria-hidden="true" />
        <canvas ref={blades} className="footer-scene-grass" aria-hidden="true" />
        <div aria-hidden="true">
          {scouts.map((scout) => (scout.thought ? (
            <p
              key={scout.id}
              className="footer-thought"
              data-shown={scout.thought.shown && !scout.leaving ? "" : undefined}
              style={{ "--thought-x": fixed(scout.x + scout.dx), "--thought-y": fixed(scout.y + scout.dy - THOUGHT_LIFT[scout.kind]) } as CSSProperties}
            >
              “{scout.thought.text}”
            </p>
          ) : null))}
        </div>
        <p className="sr-only">{PITCHES[0].join(" ")}</p>
      </div>
      <p className="footer-scene-caption">
        <span>{caption}</span>
        {stamp.dateTime ? <time dateTime={stamp.dateTime}>{stamp.label}</time> : <small>{stamp.label}</small>}
      </p>
    </div>
  );
}
