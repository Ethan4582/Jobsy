export function formatRelativeDate(value: string): string {
  if (!value) return "Recently added";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Recently added";
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / (24 * 60 * 60 * 1000)));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

export function displayDate(value: string): string {
  if (!value) return "Not listed";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Not listed";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function initials(value: string): string {
  return value
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
