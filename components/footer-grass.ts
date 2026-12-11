/**
 * Wind-blown meadow for the footer scene. The ground line is shared with the
 * SVG layers so the figure, sign, town and tree stand exactly on the grass.
 *
 * Two canvases: a dense undergrowth painted once per resize or theme change,
 * and a lighter layer of taller blades that bend in rolling gusts every frame.
 * Thousands of individually bending blades are far cheaper on a canvas than as
 * animated SVG nodes.
 */

export const SCENE_W = 2400;
export const SCENE_H = 460;
/** Horizontal centre of the scene, where the figure stands. */
export const SCENE_CX = 1200;

/** Top edge of the meadow at scene x. Low in the middle, rising to both sides. */
export function groundY(x: number): number {
  const u = (x - SCENE_CX) / 720;
  return 386 - 74 * (1 - Math.exp(-1.2 * u * u)) + 3.5 * Math.sin(x * 0.0105 + 0.4) + 2 * Math.sin(x * 0.031 + 2.1);
}

/** SVG path for the solid meadow body that sits under the blades. */
export function meadowPath(offset: number): string {
  const points: string[] = [];
  for (let x = -20; x <= SCENE_W + 20; x += 12) points.push(`${x} ${(groundY(x) + offset).toFixed(1)}`);
  return `M${points.join(" L")} V${SCENE_H + 10} H-20Z`;
}

/** Deterministic generator so the meadow and tree look the same on every visit. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BANDS = 5;
const COLORS = 5;
const STRIDE = 7;
const GUST_CELL = 8;
const ROWS = 22;
/** Highest point any blade reaches; the canvases only cover the band below it. */
const GRASS_TOP = 288;

interface Palette { under: string[][]; blades: string[][]; stem: string; flower: string; sheen: [number, number, number, number] }

function hex(value: string): [number, number, number] {
  const n = Number.parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blend(from: string, to: string, amount: number): string {
  const a = hex(from);
  const b = hex(to);
  return `rgb(${a.map((channel, i) => Math.round(channel + (b[i] - channel) * amount)).join(" ")})`;
}

/** Five colours per depth band, fading from hazy far grass to rich near grass. */
function bands(far: string[], near: string[]) {
  return Array.from({ length: BANDS }, (_, band) => far.map((color, i) => blend(color, near[i], band / (BANDS - 1))));
}

const LIGHT: Palette = {
  under: bands(["#9a9d57", "#8e934d", "#a6a763", "#858b47", "#959953"], ["#3d4816", "#46531b", "#364013", "#505d21", "#303911"]),
  blades: bands(["#b8b66d", "#abab60", "#c2bf7a", "#a0a359", "#b1b068"], ["#5c6a21", "#6c7a29", "#53601d", "#7a8831", "#8c983f"]),
  stem: "rgb(196 186 140 / 0.72)",
  flower: "rgb(242 240 226 / 0.8)",
  sheen: [255, 244, 200, 0.2],
};

const DARK: Palette = {
  under: bands(["#323a2b", "#2d3427", "#373f2f", "#2a3124", "#30382a"], ["#151b10", "#1a2213", "#12170d", "#1f2817", "#0f140b"]),
  blades: bands(["#424b39", "#3c4434", "#4a5340", "#37402f", "#444d3a"], ["#25301c", "#2e3a22", "#212a19", "#344128", "#3d4a2e"]),
  stem: "rgb(98 102 80 / 0.7)",
  flower: "rgb(160 168 140 / 0.35)",
  sheen: [186, 200, 166, 0.07],
};

/** Gust strength (0..1) at x and time t: two waves rolling left to right. */
function gust(x: number, t: number) {
  const wave = Math.sin(x * 0.0068 - t * 0.95);
  const swell = Math.sin(x * 0.0021 - t * 0.29 + 1.7);
  return 0.5 + 0.5 * wave * (0.62 + 0.38 * swell);
}

/** Grass grows in clumps rather than an even carpet. */
function clump(x: number) {
  return 0.8 + 0.2 * Math.sin(x * 0.083) + 0.14 * Math.sin(x * 0.021 + 1.3);
}

interface Field { x0: number; x1: number; under: Float32Array[]; blades: Float32Array[]; stems: Float32Array; flowers: Float32Array }

function scatter(x0: number, x1: number, seed: number, spacing: [number, number], push: (x: number, y: number, v: number, size: number, band: number, rand: () => number) => void) {
  const rand = seeded(seed);
  // Wider viewports reveal more meadow; thin the blades so the cost stays flat.
  const spread = Math.max(1, (x1 - x0) / 1500);
  for (let row = 0; row <= ROWS + 1; row++) {
    const v = Math.pow(row / ROWS, 1.3);
    const size = 0.5 + 0.95 * Math.min(1.05, v);
    const band = Math.min(BANDS - 1, Math.floor(v * BANDS));
    let x = x0 + rand() * spacing[1] * size;
    while (x < x1) {
      const top = groundY(x);
      const y = top + v * (SCENE_H + 8 - top) + (rand() - 0.5) * 3 * size;
      push(x, y, v, size, band, rand);
      x += (spacing[0] + rand() * (spacing[1] - spacing[0])) * size * spread;
    }
  }
}

function buildField(x0: number, x1: number): Field {
  const under: number[][] = Array.from({ length: BANDS * COLORS }, () => []);
  const blades: number[][] = Array.from({ length: BANDS * COLORS }, () => []);
  const stems: number[] = [];
  const flowers: number[] = [];

  scatter(x0, x1, 3, [1.7, 3.7], (x, y, v, size, band, rand) => {
    const height = (4.5 + rand() * 5) * size * clump(x);
    under[band * COLORS + Math.floor(rand() * COLORS)].push(x, y, height, (0.6 + rand() * 0.45) * size, (rand() - 0.4) * 0.5, 0, 1);
    // Tiny wildflowers scattered through the meadow.
    if (v > 0.04 && v < 0.95 && rand() < 0.018) flowers.push(x + rand() * 2, y - height * (0.5 + rand() * 0.4), (0.45 + rand() * 0.45) * size);
  });

  scatter(x0, x1, 11, [4.5, 8.5], (x, y, v, size, band, rand) => {
    const tall = rand() < 0.1 ? 1.5 : 1;
    const height = (7 + rand() * 8) * size * clump(x) * tall;
    const width = (0.48 + rand() * 0.5) * size;
    blades[band * COLORS + Math.floor(rand() * COLORS)].push(x, y, height, width, (rand() - 0.42) * 0.5, rand() * Math.PI * 2, 0.7 + rand() * 0.6);
    if (v > 0.2 && v < 0.9 && rand() < 0.006) {
      stems.push(x, y, (24 + rand() * 14) * size, (rand() - 0.4) * 0.3, rand() * Math.PI * 2, 1.15 + rand() * 0.4, size);
    }
  });

  return { x0, x1, under: under.map((list) => Float32Array.from(list)), blades: blades.map((list) => Float32Array.from(list)), stems: Float32Array.from(stems), flowers: Float32Array.from(flowers) };
}

export interface Meadow {
  resize(width: number, height: number): void;
  setRunning(running: boolean): void;
  redraw(): void;
  destroy(): void;
}

/** A still frame with a gentle gust for reduced motion and first paint. */
const STILL_TIME = 3.4;

export function createMeadow(baseCanvas: HTMLCanvasElement, bladeCanvas: HTMLCanvasElement): Meadow | null {
  const base = baseCanvas.getContext("2d");
  const ctx = bladeCanvas.getContext("2d");
  if (!base || !ctx) return null;

  let field: Field | null = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let canvasTop = 0;
  let gusts = new Float32Array(0);
  let time = STILL_TIME;
  let frame = 0;
  let lastNow = 0;
  let minInterval = 15;
  let paced = 0;
  let pacedSince = 0;

  const palette = () => (document.documentElement.classList.contains("dark") ? DARK : LIGHT);

  function prepare(target: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.clearRect(0, 0, canvas.width, canvas.height);
    target.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * (offsetY - canvasTop));
  }

  /** Adds tapered, curved blades to the current path. */
  function trace(target: CanvasRenderingContext2D, list: Float32Array, t: number, still: boolean) {
    const x0 = field ? field.x0 : 0;
    for (let i = 0; i < list.length; i += STRIDE) {
      const x = list[i];
      const y = list[i + 1];
      const h = list[i + 2];
      const w = list[i + 3];
      const phase = list[i + 5];
      const flex = list[i + 6];
      const angle = still
        ? list[i + 4] + 0.16
        : list[i + 4] + flex * (0.06 + 0.4 * gusts[((x - x0) / GUST_CELL) | 0]) + 0.05 * flex * Math.sin(t * (2.6 + (phase % 1.2)) + phase);
      const tipX = x + Math.sin(angle) * h;
      const tipY = y - Math.cos(angle) * h;
      const midX = x + Math.sin(angle * 0.5) * h * 0.5;
      const midY = y - Math.cos(angle * 0.5) * h * 0.55;
      target.moveTo(x - w, y);
      target.quadraticCurveTo(midX - w * 0.35, midY, tipX, tipY);
      target.quadraticCurveTo(midX + w * 0.35, midY, x + w, y);
    }
  }

  function drawUndergrowth() {
    if (!field || !base) return;
    const theme = palette();
    prepare(base, baseCanvas);
    field.under.forEach((list, bucket) => {
      if (!list.length) return;
      base.fillStyle = theme.under[Math.floor(bucket / COLORS)][bucket % COLORS];
      base.beginPath();
      trace(base, list, 0, true);
      base.fill();
    });
    const { flowers } = field;
    base.fillStyle = theme.flower;
    base.beginPath();
    for (let i = 0; i < flowers.length; i += 3) {
      base.moveTo(flowers[i] + flowers[i + 2], flowers[i + 1]);
      base.arc(flowers[i], flowers[i + 1], flowers[i + 2], 0, Math.PI * 2);
    }
    base.fill();
  }

  function drawBlades(t: number) {
    if (!field || !ctx) return;
    const theme = palette();
    const { x0, x1, blades, stems } = field;
    prepare(ctx, bladeCanvas);
    for (let i = 0; i < gusts.length; i++) gusts[i] = gust(x0 + i * GUST_CELL, t);

    for (let band = 0; band < BANDS; band++) {
      if (band === BANDS - 1 && stems.length) {
        ctx.strokeStyle = theme.stem;
        ctx.fillStyle = theme.stem;
        ctx.lineWidth = 0.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i < stems.length; i += STRIDE) {
          const x = stems[i];
          const y = stems[i + 1];
          const h = stems[i + 2];
          const angle = stems[i + 3] + stems[i + 5] * (0.08 + 0.42 * gusts[((x - x0) / GUST_CELL) | 0]) + 0.07 * Math.sin(t * 1.7 + stems[i + 4]);
          const tipX = x + Math.sin(angle) * h;
          const tipY = y - Math.cos(angle) * h;
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + Math.sin(angle * 0.4) * h * 0.5, y - h * 0.55, tipX, tipY);
          const radius = 3 * stems[i + 6];
          ctx.moveTo(tipX + Math.sin(angle) * radius, tipY - Math.cos(angle) * radius);
          ctx.ellipse(tipX, tipY, 0.9 * stems[i + 6], radius, angle, -Math.PI / 2, Math.PI * 1.5);
        }
        ctx.stroke();
      }
      for (let color = 0; color < COLORS; color++) {
        const list = blades[band * COLORS + color];
        if (!list.length) continue;
        ctx.fillStyle = theme.blades[band][color];
        ctx.beginPath();
        trace(ctx, list, t, false);
        ctx.fill();
      }
    }

    // Light catching the blades where the gust is strongest.
    const [red, green, blue, alpha] = theme.sheen;
    const sheen = ctx.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 20; i++) {
      const strength = Math.max(0, gust(x0 + ((x1 - x0) * i) / 20, t) - 0.55) / 0.45;
      sheen.addColorStop(i / 20, `rgb(${red} ${green} ${blue} / ${(strength * alpha).toFixed(3)})`);
    }
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = sheen;
    ctx.fillRect(x0, GRASS_TOP, x1 - x0, SCENE_H);
    ctx.globalCompositeOperation = "source-over";
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - lastNow < minInterval) return;
    const elapsed = lastNow ? Math.min(now - lastNow, 100) : 16;
    lastNow = now;
    time += elapsed / 1000;
    drawBlades(time);
    // If the device cannot hold ~40 fps, settle at 30; the sway is slow enough to stay smooth.
    if (minInterval < 31) {
      if (!pacedSince) pacedSince = now;
      if (++paced === 45) {
        if ((now - pacedSince) / 44 > 25) minInterval = 31;
        paced = 0;
        pacedSince = 0;
      }
    }
  }

  return {
    resize(nextWidth, nextHeight) {
      if (!nextWidth || !nextHeight) return;
      width = nextWidth;
      height = nextHeight;
      // Wide screens show grass large enough that 1.5x stays crisp and paints far fewer pixels.
      dpr = Math.min(window.devicePixelRatio || 1, nextWidth >= 1100 ? 1.5 : 2);
      scale = Math.max(width / SCENE_W, height / SCENE_H);
      offsetX = (width - SCENE_W * scale) / 2;
      offsetY = height - SCENE_H * scale;
      canvasTop = Math.max(0, Math.floor(offsetY + GRASS_TOP * scale));
      for (const canvas of [baseCanvas, bladeCanvas]) {
        canvas.style.height = `${height - canvasTop}px`;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round((height - canvasTop) * dpr);
      }
      const x0 = Math.max(0, -offsetX / scale - 24);
      const x1 = Math.min(SCENE_W, (width - offsetX) / scale + 24);
      if (!field || Math.abs(field.x0 - x0) > 1 || Math.abs(field.x1 - x1) > 1) {
        field = buildField(x0, x1);
        gusts = new Float32Array(Math.ceil((x1 - x0) / GUST_CELL) + 2);
      }
      drawUndergrowth();
      drawBlades(time);
    },
    setRunning(running) {
      if (running && !frame) {
        lastNow = 0;
        paced = 0;
        pacedSince = 0;
        frame = requestAnimationFrame(tick);
      } else if (!running && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    redraw() {
      drawUndergrowth();
      drawBlades(time);
    },
    destroy() {
      cancelAnimationFrame(frame);
      frame = 0;
      field = null;
    },
  };
}
