"use client";

import { SCOUT_EVENT, ScoutPortrait, type ScoutKind } from "@/components/footer-character";

const SCOUTS: Array<{ kind: ScoutKind; label: string }> = [
  { kind: "her", label: "Send her to scout for jobs" },
  { kind: "him", label: "Send him to scout for jobs" },
];

/** Two small buttons that drop a scout into the footer scene. Hidden on phones. */
export function ScoutPicker() {
  return (
    <div className="footer-scouts">
      <span>Send a scout</span>
      {SCOUTS.map(({ kind, label }) => (
        <button
          key={kind}
          type="button"
          aria-label={label}
          title={label}
          onClick={() => window.dispatchEvent(new CustomEvent<ScoutKind>(SCOUT_EVENT, { detail: kind }))}
        >
          <ScoutPortrait kind={kind} />
        </button>
      ))}
    </div>
  );
}
