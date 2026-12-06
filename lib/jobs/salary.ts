/** Compact only amounts inside an already identified salary, never arbitrary description text. */
export function compactSalary(value: string): string {
  return value.replace(/\b(?:\d{1,3}(?:,\d{3})+|\d{4,})(?:\.\d+)?\b/g, raw => {
    const amount = Number(raw.replaceAll(",", ""));
    return amount >= 1000 ? `${Number((amount / 1000).toFixed(5))}K` : raw;
  });
}
