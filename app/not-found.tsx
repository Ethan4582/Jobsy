import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

/** An articulated desk lamp, drawn facing right with its base centred at x = 50. */
function DeskLamp() {
  return (
    <svg className="lamp-svg" viewBox="0 0 150 170" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lamp-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="lamp-shade-top" />
          <stop offset="1" className="lamp-shade-bottom" />
        </linearGradient>
        <radialGradient id="lamp-beam" cx="0" cy="0.5" r="1" fx="0" fy="0.5">
          <stop offset="0" className="lamp-beam-start" />
          <stop offset="1" className="lamp-beam-end" />
        </radialGradient>
      </defs>
      <ellipse className="lamp-base-side" cx="50" cy="160" rx="38" ry="9" />
      <ellipse className="lamp-base-top" cx="50" cy="155" rx="38" ry="9" />
      <ellipse className="lamp-base-shine" cx="36" cy="152" rx="15" ry="2.6" />
      <polyline className="lamp-spring" points="43,132 38,126 48,120 39,114 49,108 40,102 50,96 41,90 51,84 46,80" />
      <line className="lamp-arm" x1="47" y1="138" x2="66" y2="74" />
      <line className="lamp-arm lamp-arm-thin" x1="55" y1="138" x2="72" y2="78" />
      <rect className="lamp-hub" x="39" y="130" width="22" height="24" rx="5" />
      <circle className="lamp-knob" cx="50" cy="141" r="3" />
      <line className="lamp-arm" x1="67" y1="72" x2="34" y2="32" />
      <line className="lamp-arm lamp-arm-thin" x1="73" y1="76" x2="40" y2="37" />
      <circle className="lamp-joint" cx="68" cy="73" r="6.5" />
      <g className="lamp-head">
        <g transform="translate(-6 -16) rotate(48 40 46)">
          <polygon className="lamp-beam" points="96,18 96,74 360,190 360,-98" fill="url(#lamp-beam)" />
          <circle className="lamp-cap" cx="49" cy="46" r="12.5" />
          <path className="lamp-shade" d="M46 32.5 L92 19 Q103 46 92 73 L46 59.5 Z" fill="url(#lamp-shade)" />
          <path className="lamp-shade-line" d="M56 31 L58.5 61" />
          <ellipse className="lamp-rim" cx="94" cy="46" rx="6" ry="26.5" />
          <circle className="lamp-bulb" cx="92" cy="46" r="9.5" />
        </g>
        <circle className="lamp-joint" cx="34" cy="30" r="5.5" />
      </g>
    </svg>
  );
}

export default function NotFound() {
  return (
    <PageShell>
      <main id="main-content" className="page-width lamp-404">
        <div className="lamp-digits" aria-hidden="true">
          <span>4</span><span>0</span><span>4</span>
          <span className="lamp-contact" />
          <div className="lamp-runner">
            <div className="lamp-hop">
              <div className="lamp-face"><DeskLamp /></div>
            </div>
          </div>
        </div>
        <h1><span className="sr-only">Error 404. </span>Oops… this page clocked out.</h1>
        <p>The lamp searched every careers page — this one isn’t here. The role may have closed, or the link moved.</p>
        <div className="lamp-404-actions">
          <Button size="lg" render={<Link href="/jobs" />}>Browse open roles<ArrowRightIcon aria-hidden="true" /></Button>
          <Button size="lg" variant="outline" render={<Link href="/" />}>Back to home</Button>
        </div>
      </main>
    </PageShell>
  );
}
