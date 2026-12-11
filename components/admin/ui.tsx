import Link from "next/link";
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "lucide-react";
import { cn } from "cn";
import type { Bucket, Share } from "@/lib/admin/analytics";
import { percentChange } from "@/lib/admin/analytics";

/* ---------- Page scaffolding ---------- */

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="adm-page-header">
      <div>
        {eyebrow ? <p className="adm-eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? <p className="adm-page-description">{description}</p> : null}
      </div>
      {actions ? <div className="adm-page-actions">{actions}</div> : null}
    </header>
  );
}

export function Panel({ title, info, actions, children, className, flush }: { title?: React.ReactNode; info?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn("adm-panel", flush && "adm-panel-flush", className)}>
      {title ? (
        <header className="adm-panel-header">
          <h2 title={info}>{title}</h2>
          {actions ? <div className="adm-panel-actions">{actions}</div> : null}
        </header>
      ) : null}
      <div className="adm-panel-body">{children}</div>
    </section>
  );
}

export function Segmented({ items, label }: { items: Array<{ label: string; href: string; active: boolean; count?: number }>; label: string }) {
  return (
    <nav className="adm-segmented" aria-label={label}>
      {items.map((item) => (
        <Link key={item.href} href={item.href} aria-current={item.active ? "page" : undefined} scroll={false}>
          {item.label}
          {item.count !== undefined ? <span className="adm-segmented-count">{item.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/* ---------- Status ---------- */

const tones: Record<string, "good" | "warn" | "bad" | "neutral" | "info"> = {
  open: "good", ok: "good", resolved: "good", shipped: "good", added: "good",
  pending: "warn", new: "warn", empty: "warn", planned: "info", in_progress: "info",
  closed: "neutral", dismissed: "neutral", declined: "neutral", rejected: "neutral",
  failed: "bad", issue: "warn",
};

const statusLabels: Record<string, string> = { in_progress: "In progress", ok: "Healthy", empty: "Empty", failed: "Failed" };

export function StatusPill({ status, label, tone }: { status: string; label?: string; tone?: "good" | "warn" | "bad" | "neutral" | "info" }) {
  const text = label || statusLabels[status] || status.charAt(0).toUpperCase() + status.slice(1);
  return <span className="adm-pill" data-tone={tone || tones[status] || "neutral"}><span aria-hidden="true" />{text}</span>;
}

/* ---------- KPI ---------- */

export function Delta({ value, previous, suffix = "vs last week" }: { value: number; previous: number; suffix?: string }) {
  const change = percentChange(value, previous);
  const direction = change === null ? "up" : change > 0 ? "up" : change < 0 ? "down" : "flat";
  const Icon = direction === "up" ? ArrowUpRightIcon : direction === "down" ? ArrowDownRightIcon : MinusIcon;
  const text = change === null ? "New" : `${change > 0 ? "+" : ""}${change}%`;
  return (
    <span className="adm-delta" data-direction={direction}>
      <Icon aria-hidden="true" />
      <strong>{text}</strong> {suffix}
    </span>
  );
}

export function Spark({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(1, ...values);
  return (
    <span className="adm-spark" role="img" aria-label={`${label}: ${values.join(", ")}`}>
      {values.map((value, index) => (
        <span key={index} data-last={index === values.length - 1 ? "true" : undefined} style={{ height: `${Math.max(8, (value / max) * 100)}%` }} />
      ))}
    </span>
  );
}

export function KpiCard({ label, value, unit, spark, footer, href }: { label: string; value: string | number; unit?: string; spark?: number[]; footer?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <div className="adm-kpi-top">
        <div>
          <p className="adm-kpi-label">{label}</p>
          <p className="adm-kpi-value">{value}{unit ? <span>{unit}</span> : null}</p>
        </div>
        {spark ? <Spark values={spark} label={`${label}, last 12 days`} /> : null}
      </div>
      {footer ? <div className="adm-kpi-footer">{footer}</div> : null}
    </>
  );
  return href ? <Link href={href} className="adm-kpi">{body}</Link> : <div className="adm-kpi">{body}</div>;
}

/* ---------- Charts ---------- */

/** Pixel-grid column chart: one column per bucket, cells fill to the bucket's share of the peak. */
export function PixelTrend({ buckets, levels = 12, caption }: { buckets: Bucket[]; levels?: number; caption: string }) {
  const max = Math.max(1, ...buckets.map((bucket) => bucket.added));
  const niceMax = Math.max(levels, Math.ceil(max / levels) * levels);
  const labelEvery = Math.max(1, Math.ceil(buckets.length / 8));
  return (
    <figure className="adm-trend">
      <div className="adm-trend-plot">
        <div className="adm-trend-axis" aria-hidden="true">
          {[niceMax, Math.round(niceMax / 2), 0].map((tick) => <span key={tick}>{tick}</span>)}
        </div>
        <div className="adm-trend-columns" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}>
          {buckets.map((bucket) => {
            const filled = bucket.added ? Math.max(1, Math.round((bucket.added / niceMax) * levels)) : 0;
            return (
              <div key={bucket.key} className="adm-trend-column" tabIndex={0} aria-label={`${bucket.label}: ${bucket.added} added, ${bucket.closed} closed`}>
                {Array.from({ length: levels }, (_, cell) => (
                  <span key={cell} data-on={levels - cell <= filled ? "true" : undefined} />
                ))}
                <div className="adm-tooltip" role="presentation">
                  <p>{bucket.label}</p>
                  <dl>
                    <div><dt><i data-series="added" />Added</dt><dd>{bucket.added}</dd></div>
                    <div><dt><i data-series="closed" />Closed</dt><dd>{bucket.closed}</dd></div>
                  </dl>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="adm-trend-labels" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {buckets.map((bucket, index) => <span key={bucket.key}>{index % labelEvery === 0 ? bucket.label : ""}</span>)}
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead><tr><th>Period</th><th>Added</th><th>Closed</th></tr></thead>
        <tbody>{buckets.map((bucket) => <tr key={bucket.key}><td>{bucket.label}</td><td>{bucket.added}</td><td>{bucket.closed}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

/** Horizontal magnitude bars with direct labels; values in text ink, never series colour. */
export function BreakdownBars({ items, empty = "No data yet.", hrefFor }: { items: Share[]; empty?: string; hrefFor?: (label: string) => string | undefined }) {
  if (!items.length) return <p className="adm-empty-line">{empty}</p>;
  const max = Math.max(...items.map((item) => item.value));
  return (
    <ul className="adm-bars">
      {items.map((item) => {
        const href = hrefFor?.(item.label);
        const label = href ? <Link href={href}>{item.label}</Link> : item.label;
        return (
          <li key={item.label} title={`${item.label}: ${item.value} (${Math.round(item.share * 100)}%)`}>
            <div className="adm-bar-meta"><span>{label}</span><span className="adm-num">{item.value}<small>{Math.round(item.share * 100)}%</small></span></div>
            <div className="adm-bar-track" aria-hidden="true"><span style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }} data-muted={item.label === "Other" ? "true" : undefined} /></div>
          </li>
        );
      })}
    </ul>
  );
}

/** Thin vertical bars on a full-height track (revenue-breakdown style) for small ordered series. */
export function ColumnBars({ items, unit = "Roles" }: { items: Array<{ label: string; value: number }>; unit?: string }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  const columns = { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` };
  const labelEvery = Math.max(1, Math.ceil(items.length / 6));
  return (
    <figure>
      <div className="adm-columns" style={columns}>
        {items.map((item) => (
          <div key={item.label} className="adm-column" tabIndex={0} aria-label={`${item.label}: ${item.value}`}>
            <div className="adm-column-track"><span style={{ height: `${item.value ? Math.max(4, (item.value / max) * 100) : 0}%` }} /></div>
            <div className="adm-tooltip" role="presentation"><p>{item.label}</p><dl><div><dt>{unit}</dt><dd>{item.value}</dd></div></dl></div>
          </div>
        ))}
      </div>
      <div className="adm-column-labels" style={columns} aria-hidden="true">
        {items.map((item, index) => <span key={item.label}>{index % labelEvery === 0 ? item.label : ""}</span>)}
      </div>
    </figure>
  );
}

export function Meter({ label, value, hint }: { label: string; value: number; hint?: string }) {
  const percent = Math.round(value * 100);
  return (
    <div className="adm-meter">
      <div className="adm-meter-meta"><span>{label}</span><strong className="adm-num">{percent}%</strong></div>
      <div className="adm-meter-track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={label}><span style={{ width: `${percent}%` }} /></div>
      {hint ? <p>{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: React.ComponentType<{ "aria-hidden"?: boolean }>; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="adm-empty">
      <span className="adm-empty-icon"><Icon aria-hidden /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function Pager({ page, pageCount, hrefFor, total, label }: { page: number; pageCount: number; hrefFor: (page: number) => string; total: number; label: string }) {
  return (
    <nav className="adm-pager" aria-label={`${label} pages`}>
      <span className="adm-num">{total} {label}</span>
      <div>
        <span className="adm-num">Page {page} of {pageCount}</span>
        {page > 1 ? <Link href={hrefFor(page - 1)} aria-label="Previous page">‹</Link> : <span aria-hidden="true">‹</span>}
        {page < pageCount ? <Link href={hrefFor(page + 1)} aria-label="Next page">›</Link> : <span aria-hidden="true">›</span>}
      </div>
    </nav>
  );
}

export function timeAgo(value: string, now = Date.now()): string {
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return "—";
  const minutes = Math.round((now - at) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function dateTime(value: string): string {
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return "—";
  return new Date(at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
}
