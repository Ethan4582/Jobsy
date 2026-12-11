/* eslint-disable @next/next/no-img-element -- ImageResponse renders raw image nodes, not next/image. */
import { ImageResponse } from "next/og";
import { ogLogoData } from "@/lib/og-assets";
import { geistFonts } from "@/lib/og-fonts/geist";

/**
 * Link preview cards, 1200x630. Two layouts share one dark, high-contrast
 * system so a Jobsy link stands out in a feed of white cards: the brand card
 * for the site itself, and the job card for a single role.
 *
 * Company logos are drawn on a light tile because most are made for white
 * backgrounds and would otherwise disappear.
 */

const INK = "#f7f5f0";
const MUTED = "#a09c93";
const BACKDROP = "#141412";
const EMBER = "#f26b21";
const LINE = "rgba(255, 255, 255, 0.11)";
const CHIP = "rgba(255, 255, 255, 0.06)";
const PAD = 68;

const SIZE = { width: 1200, height: 630 } as const;

interface Shell {
  origin: string;
  requestUrl: string;
  badge?: { label: string; live: boolean };
  children: React.ReactNode;
  footnote: string;
}

function Chip({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", padding: "11px 20px", borderRadius: 12,
      background: accent ? "rgba(242, 107, 33, 0.14)" : CHIP,
      border: `1px solid ${accent ? "rgba(242, 107, 33, 0.38)" : LINE}`,
      fontSize: 26, color: accent ? "#ffb184" : INK,
    }}>{children}</div>
  );
}

/** Frame shared by both cards: brand row, body, and a footer rule. */
async function frame({ origin, requestUrl, badge, children, footnote }: Shell) {
  const mark = await ogLogoData(new URL("/jobsy-logo.png", requestUrl).href);
  return (
    <div style={{
      display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: PAD,
      background: BACKDROP, backgroundImage: `linear-gradient(135deg, rgba(242,107,33,0.13) 0%, rgba(20,20,18,0) 46%)`,
      color: INK, fontFamily: "Geist",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {mark ? <img src={mark} alt="" width={52} height={52} style={{ borderRadius: 13 }} />
            : <div style={{ display: "flex", width: 52, height: 52, borderRadius: 13, background: EMBER }} />}
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -0.8 }}>Jobsy</div>
        </div>
        {badge ? (
          <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "11px 22px", borderRadius: 999, background: CHIP, border: `1px solid ${LINE}`, fontSize: 24, color: INK }}>
            <div style={{ display: "flex", width: 11, height: 11, borderRadius: 11, background: badge.live ? "#4ea172" : MUTED }} />
            {badge.label}
          </div>
        ) : null}
      </div>

      {children}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 26, borderTop: `1px solid ${LINE}`, fontSize: 23 }}>
        <div style={{ display: "flex", color: MUTED }}>{footnote}</div>
        <div style={{ display: "flex", color: EMBER, fontWeight: 700 }}>{origin.replace(/^https?:\/\//, "")}</div>
      </div>
    </div>
  );
}

const respond = async (node: Promise<React.ReactElement>) => new ImageResponse(await node, {
  ...SIZE,
  fonts: geistFonts(),
  headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" },
});

export interface JobCard {
  title: string;
  companyName: string;
  companyLogoUrl?: string;
  /** One short place, e.g. "Remote" or "Bangalore". */
  location: string;
  salary: string;
  open: boolean;
  origin: string;
  requestUrl: string;
}

export async function renderJobCard(job: JobCard): Promise<ImageResponse> {
  const logo = await ogLogoData(job.companyLogoUrl);
  const title = job.title.length > 88 ? `${job.title.slice(0, 87).trimEnd()}…` : job.title;
  const titleSize = title.length > 64 ? 48 : title.length > 46 ? 52 : title.length > 28 ? 64 : 76;
  const facts = [job.location, job.salary].filter(Boolean);
  return respond(frame({
    origin: job.origin,
    requestUrl: job.requestUrl,
    badge: { label: job.open ? "Open role" : "Closed role", live: job.open },
    footnote: "Straight from the company career page.",
    children: (
      <div style={{ display: "flex", flexDirection: "column", marginTop: 40, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, height: 64 }}>
          {logo ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 15, background: "#ffffff" }}>
              <img src={logo} alt="" width={48} height={48} style={{ objectFit: "contain" }} />
            </div>
          ) : null}
          <div style={{ display: "flex", fontSize: 32, color: MUTED }}>{job.companyName.length > 48 ? `${job.companyName.slice(0, 47).trimEnd()}…` : job.companyName}</div>
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: titleSize, fontWeight: 700, letterSpacing: -1.8, lineHeight: 1.08, maxHeight: 124, overflow: "hidden" }}>{title}</div>
        {facts.length ? (
          <div style={{ display: "flex", gap: 14, marginTop: 24 }}>
            {facts.map((fact, index) => <Chip key={index} accent={index === 1}>{fact}</Chip>)}
          </div>
        ) : null}
      </div>
    ),
  }));
}

export interface BrandCard {
  headline: string;
  facts: string[];
  badge?: string;
  footnote: string;
  origin: string;
  requestUrl: string;
}

export async function renderBrandCard(card: BrandCard): Promise<ImageResponse> {
  return respond(frame({
    origin: card.origin,
    requestUrl: card.requestUrl,
    badge: card.badge ? { label: card.badge, live: true } : undefined,
    footnote: card.footnote,
    children: (
      <div style={{ display: "flex", flexDirection: "column", marginTop: 62 }}>
        <div style={{ display: "flex", fontSize: 74, fontWeight: 700, letterSpacing: -2.8, lineHeight: 1.08, maxWidth: 940, maxHeight: 260, overflow: "hidden" }}>{card.headline}</div>
        {card.facts.length ? (
          <div style={{ display: "flex", gap: 14, marginTop: 38 }}>
            {card.facts.slice(0, 4).map((fact, index) => <Chip key={index}>{fact}</Chip>)}
          </div>
        ) : null}
      </div>
    ),
  }));
}
