/** Safe to import from client components. Stored values stay stable for existing reports; labels are what visitors see. */
export const issueReasons = ["Job expired", "Broken URL", "Other"] as const;
export const issueReasonLabels: Record<(typeof issueReasons)[number], string> = { "Job expired": "Expired job", "Broken URL": "Broken URL", Other: "Other" };
