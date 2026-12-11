import { cn } from "cn";

/**
 * Jobsy brand mark: a rounded tile carrying the overlapping "J" glyph.
 * Colours come from `--logo-*` tokens so the tile inverts in dark mode.
 */
export function JobsyMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("jobsy-mark", className)} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 32 32" width={size} height={size} focusable="false">
        <path
          className="jobsy-mark-stem"
          d="M15.4 11.1c0-1.1.7-2.1 1.7-2.5l6.6-2.8c.8-.3 1.6.3 1.6 1.1v12.4c0 4-3.2 7.2-7.2 7.2h-2.7V11.1Z"
        />
        <rect className="jobsy-mark-bowl" x="6" y="17.2" width="17.4" height="9.3" rx="4.65" />
      </svg>
    </span>
  );
}

export function JobsyWordmark({ size = 30 }: { size?: number }) {
  return (
    <>
      <JobsyMark size={size} />
      <span>Jobsy</span>
    </>
  );
}
