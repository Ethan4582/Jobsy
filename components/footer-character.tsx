import { memo, type CSSProperties } from "react";

/**
 * The two job scouts that drop into the footer scene. Both share one rig
 * (shoulder, elbow, hand and hip pivots), so a single CSS timeline drives
 * either of them: drop, land, walk, raise binoculars, search, lower, idle.
 * The drop and walk timings arrive as custom properties set when a scout
 * spawns; after that the scene switches poses (carry, look, rest) and the
 * joints ease between them.
 */

export type ScoutKind = "him" | "her";

/** Window event the scout picker sends and the footer scene listens for. */
export const SCOUT_EVENT = "jobsy:scout";

/** Seconds for one full walking stride (two steps). */
export const STRIDE_SECONDS = 0.84;

export interface ScoutTimeline {
  walkAt: number;
  strides: number;
  /** When the scout first raises the binoculars. */
  raiseAt: number;
  /** When the walk ends and idle breathing starts. */
  idleAt: number;
  blink: number;
}

/** carry: binoculars at the waist; look: at the eyes; rest: lowered with a smile. */
export type ScoutPose = "carry" | "look" | "rest";

/** Shirt colours for light and dark mode. Visible scouts never share one. */
export const SHIRTS: Array<[string, string]> = [
  ["#d9d5cc", "#a9a59c"],
  ["#c4683c", "#9a5634"],
  ["#7f9cc0", "#56708f"],
  ["#d4a548", "#a07c34"],
  ["#8fa07a", "#66745a"],
  ["#9a6b86", "#6f4d61"],
  ["#5f9a94", "#43706b"],
  ["#e08a6e", "#a8634f"],
];

export interface Scout {
  id: number;
  kind: ScoutKind;
  /** Where the scout lands, in scene units. */
  x: number;
  y: number;
  /** Walk offset from the landing spot to where the scout searches. */
  dx: number;
  dy: number;
  facing: 1 | -1;
  timeline: ScoutTimeline;
  /** Index into SHIRTS. */
  shirt: number;
  pose: ScoutPose;
  /** The thought above the scout's head; hidden while fading between lines. */
  thought?: { text: string; shown: boolean };
  leaving?: boolean;
}

const SIZE: Record<ScoutKind, number> = { him: 1.24, her: 1.17 };

function shoe(heel: number) {
  return `M${heel} 0 L${heel} -2.4 Q${heel} -3.6 ${heel + 1.4} -3.6 L${heel + 4.6} -3.6 Q${heel + 7} -3.2 ${heel + 8} -1.2 L${heel + 8} 0 Z`;
}

const seconds = (value: number) => `${value.toFixed(2)}s`;

export const ScoutFigure = memo(function ScoutFigure({ scout }: { scout: Scout }) {
  const { kind, x, y, dx, dy, facing, timeline: t } = scout;
  const size = SIZE[kind];
  const style = {
    "--walk-at": seconds(t.walkAt),
    "--strides": t.strides,
    "--steps": t.strides * 2,
    "--walk-for": seconds(t.strides * STRIDE_SECONDS),
    "--dx": `${dx.toFixed(1)}px`,
    "--dy": `${dy.toFixed(1)}px`,
    "--idle-at": seconds(t.idleAt),
    "--blink": seconds(t.blink),
    "--shirt": SHIRTS[scout.shirt][0],
    "--shirt-dark": SHIRTS[scout.shirt][1],
  } as CSSProperties;

  return (
    <g className="ch" data-scout={kind} data-pose={scout.pose} data-leaving={scout.leaving ? "" : undefined} style={style}>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <g className="ch-walk">
          <g className="ch-drop">
            <g transform={`scale(${facing * size} ${size})`}>
              <g className="ch-land">
                <g className="ch-bob">
                  <g className="ch-breathe">
                    {/* Far arm, behind the body. Drawn raised; the timeline lowers it. */}
                    <g className="ch-scope">
                      <g className="ch-arm ch-arm-far">
                        <path className="ch-sleeve-far" d="M2 -57.5 L10.04 -50.75" />
                        <g className="ch-forearm ch-forearm-far">
                          <path className="ch-sleeve-far" d="M10.04 -50.75 L10.88 -62.72" />
                          <circle className="ch-skin" cx="10.88" cy="-62.9" r="1.35" />
                        </g>
                      </g>
                    </g>

                    <g className="ch-leg ch-leg-back">
                      <path className="ch-bottom-far" d="M-4.3 -36 L1.1 -36 L0.28 -19 L-0.4 -3.4 L-4.4 -3.4 L-4.32 -19 Z" />
                      <path className="ch-shoe" d={shoe(-5)} />
                      <rect className="ch-sole" x="-5" y="-0.9" width="8" height="0.9" />
                    </g>
                    <g className="ch-leg ch-leg-front">
                      <path className="ch-bottom" d="M-1.1 -36 L4.3 -36 L4.94 -19 L5.6 -3.4 L1.6 -3.4 L0.34 -19 Z" />
                      <path className="ch-seam" d="M2.8 -34 L3.5 -19 L4.2 -4.4" />
                      <path className="ch-shoe" d={shoe(1.4)} />
                      <rect className="ch-sole" x="1.4" y="-0.9" width="8" height="0.9" />
                    </g>

                    {kind === "him" ? (
                      <>
                        <path className="ch-top" d="M-3.2 -61 Q-6.2 -60.2 -6.5 -56 L-6.9 -44 Q-7 -37 -6.3 -33 L5.7 -33 Q6.5 -38 6.3 -44 Q6.1 -52 4.7 -58 Q3.1 -61.1 0.8 -61.3 Z" />
                        <path className="ch-top-shade" d="M-3.2 -61 Q-6.2 -60.2 -6.5 -56 L-6.9 -44 Q-7 -37 -6.3 -33 L-2.4 -33 Q-3 -45 -1.8 -60.8 Z" />
                        <path className="ch-fold" d="M-6.3 -34.6 H5.6 M1.4 -46 Q2.6 -42 2.2 -37 M-1.8 -60.6 L0.6 -58.8 L3 -60.8" />
                      </>
                    ) : (
                      <>
                        <path className="ch-top" d="M-2.8 -60.6 Q-5.7 -59.8 -6 -55.6 L-6.4 -44 Q-6.7 -38 -6.1 -33.6 L5.5 -33.6 Q6.2 -38 6 -44 Q5.8 -51 4.6 -57.6 Q3 -60.8 0.8 -61 Z" />
                        <path className="ch-top-shade" d="M-2.8 -60.6 Q-5.7 -59.8 -6 -55.6 L-6.4 -44 Q-6.7 -38 -6.1 -33.6 L-2.2 -33.6 Q-2.8 -45 -1.6 -60.4 Z" />
                        <rect className="ch-top-shade" x="-6.2" y="-35.4" width="11.8" height="1.8" rx="0.6" />
                        <path className="ch-strap" d="M3.6 -59.4 L-5.4 -40.2" />
                        <rect className="ch-bag" x="-8.6" y="-41.6" width="5.4" height="4.4" rx="0.9" />
                        <path className="ch-fold" d="M-1.6 -60.4 Q0.6 -58.4 2.8 -60.6" />
                      </>
                    )}
                    <rect className="ch-skin" x="0" y="-63.6" width="2.8" height="4" />

                    <g className="ch-scope">
                      <g className="ch-head">
                        {kind === "her" ? (
                          <g className="ch-pony">
                            <path className="ch-hair" d="M-2.6 -70.6 Q-7.6 -70.4 -8 -65.4 Q-8.2 -61.2 -6.2 -58.6 Q-6.9 -62.6 -5.4 -65.8 Q-4.3 -68 -2.4 -68.8 Z" />
                            <circle className="ch-tie" cx="-3.3" cy="-69.6" r="0.85" />
                          </g>
                        ) : null}
                        <circle className="ch-skin" cx="1.6" cy="-67.4" r="4.6" />
                        <ellipse className="ch-skin-shade" cx="0.3" cy="-67" rx="0.9" ry="1.3" />
                        <path className="ch-nose" d="M6.1 -67.6 L6.75 -66.3 L6.05 -66" />
                        {kind === "her" ? <circle className="ch-cheek" cx="3.7" cy="-65.9" r="0.9" /> : null}
                        <g className="ch-eye">
                          <ellipse className="ch-pupil" cx="4.1" cy="-67.8" rx={kind === "her" ? 0.62 : 0.55} ry={kind === "her" ? 0.86 : 0.8} />
                          <circle className="ch-catchlight" cx="4.28" cy="-68.08" r="0.2" />
                        </g>
                        {kind === "her" ? <path className="ch-lash" d="M4.5 -68.6 L5.3 -69.1" /> : null}
                        <path className="ch-brow" d={kind === "her" ? "M3.1 -69.7 Q4.2 -70.5 5.3 -69.9" : "M3.1 -69.5 Q4.2 -70.1 5.3 -69.6"} />
                        <path className="ch-mouth" d="M4.3 -65 H5.5" />
                        <path className="ch-smile" d="M4.1 -65.3 Q4.9 -64.4 5.8 -65.4" />
                        <path
                          className="ch-hair"
                          d={kind === "her"
                            ? "M-3.4 -66 Q-3.9 -73 2 -72.9 Q6.9 -72.6 6.4 -68.2 Q4.6 -70.2 2.4 -70 Q0.8 -69.4 -0.2 -66.8 Q-1.2 -64.6 -2.2 -62.6 Q-3.4 -63.8 -3.4 -66 Z"
                            : "M-3.1 -66.4 Q-3.6 -72.6 1.8 -72.5 Q6.6 -72.3 6.3 -68.6 Q3.9 -70.4 1.2 -69.6 Q0.2 -67.2 -1.4 -63.4 Q-3 -64.2 -3.1 -66.4 Z"}
                        />
                      </g>
                      {/* Near arm with the binoculars in hand. */}
                      <g className="ch-arm ch-arm-near">
                        <path className="ch-sleeve-edge" d="M-0.8 -57.5 L7.24 -50.75" />
                        <path className="ch-sleeve" d="M-0.8 -57.5 L7.24 -50.75" />
                        <g className="ch-forearm ch-forearm-near">
                          <path className="ch-sleeve-edge" d="M7.24 -50.75 L8.49 -62.68" />
                          <path className="ch-sleeve" d="M7.24 -50.75 L8.49 -62.68" />
                          <g className="ch-bino">
                            <path className="ch-bino-far" d="M4.8 -71.4 L10.6 -71.8 Q13.4 -71.8 13.4 -69.8 L13.4 -68.6 Q13.4 -66.8 10.6 -67 L4.8 -67.4 Z" />
                            <rect className="ch-bino-rim" x="12.9" y="-71.8" width="1" height="4.8" rx="0.5" />
                            <rect className="ch-bino-far" x="6.8" y="-71.2" width="2.4" height="2.2" rx="0.4" />
                            <path className="ch-bino-body" d="M4.2 -69.2 L10.4 -69.8 Q13.6 -70 13.6 -67.2 L13.6 -65.8 Q13.6 -63.2 10.4 -63.6 L4.2 -64.4 Z" />
                            <rect className="ch-bino-far" x="3.4" y="-68.8" width="1.4" height="4" rx="0.5" />
                            <rect className="ch-bino-rim" x="12.9" y="-70" width="1.3" height="6.8" rx="0.6" />
                            <rect className="ch-glint" x="13.6" y="-68.6" width="0.6" height="2" rx="0.3" />
                          </g>
                          <circle className="ch-skin" cx="8.5" cy="-63.2" r="1.5" />
                        </g>
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
});

/** Head-and-shoulders portrait used on the scout picker buttons. */
export function ScoutPortrait({ kind }: { kind: ScoutKind }) {
  return (
    <svg className="scout-portrait" data-scout={kind} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path className="ch-top" d={kind === "her" ? "M4.5 24 Q5 17.6 12 16.8 Q19 17.6 19.5 24 Z" : "M3.5 24 Q4 17 12 16.4 Q20 17 20.5 24 Z"} />
      <rect className="ch-skin" x="10.4" y="13.4" width="3.2" height="3.8" rx="1" />
      {kind === "her" ? <path className="ch-hair" d="M6.2 10.6 Q4.6 16.4 7.4 18.6 Q7.8 14.4 8.4 11.4 Z M17.8 10.6 Q19.4 16.4 16.6 18.6 Q16.2 14.4 15.6 11.4 Z" /> : null}
      <circle className="ch-skin" cx="12" cy="10" r="5.2" />
      <path
        className="ch-hair"
        d={kind === "her"
          ? "M6.6 10.6 Q6.4 4.2 12 4.2 Q17.6 4.2 17.4 10.6 Q16.4 7.6 13.6 6.9 Q11 8.6 7.8 8.8 Q7 9.6 6.6 10.6 Z"
          : "M6.8 9.6 Q6.6 4 12 4 Q17.4 4 17.2 9 Q16.6 7.2 14.6 6.6 Q11.4 7.6 8.2 7.4 Q7.2 8.2 6.8 9.6 Z"}
      />
      <circle className="ch-pupil" cx="10" cy="10.6" r="0.7" />
      <circle className="ch-pupil" cx="14" cy="10.6" r="0.7" />
      <path className="ch-smile-mark" d="M10.4 12.9 Q12 14.1 13.6 12.9" />
    </svg>
  );
}
