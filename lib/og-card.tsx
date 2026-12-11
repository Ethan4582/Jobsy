/* eslint-disable @next/next/no-img-element -- ImageResponse renders raw image nodes, not next/image. */
import { ImageResponse } from "next/og";
import { ogLogoData } from "@/lib/og-assets";

/**
 * The shared 1200×630 social card: warm paper, a faint drafting grid, the
 * Jobsy mark, a large headline, a row of facts, and a strip of meadow along
 * the bottom echoing the site footer. Used for the home, company and job pages.
 */

const INK = "#1b1a18";
const MUTED = "#6d6a63";
const PAPER = "#f3f2ee";
const RULE = "#e2e0da";
const EMBER = "#e0702c";

export interface OgCardInput {
  /** Small line above the headline, e.g. a company name or "Open role". */
  eyebrow: string;
  title: string;
  subtitle?: string;
  facts?: string[];
  /** Absolute URL of a company logo, if any. */
  logoUrl?: string;
  /** Status chip in the top-right corner. */
  badge?: string;
  /** Line at the bottom-left; defaults to the product promise. */
  footnote?: string;
  origin: string;
  requestUrl: string;
}

function titleSize(title: string) {
  return title.length > 70 ? 46 : title.length > 42 ? 56 : 68;
}

/** Grass tufts along the bottom edge, deterministic so cards render identically. */
function meadow() {
  const blades: string[] = [];
  for (let x = 0; x <= 1200; x += 5) {
    const height = 22 + ((x * 37) % 30);
    const lean = ((x * 13) % 11) - 3;
    blades.push(`M${x - 2.4} 90 Q${x + lean * 0.4} ${90 - height * 0.6} ${x + lean} ${90 - height} Q${x + lean * 0.4 + 1} ${90 - height * 0.6} ${x + 2.4} 90 Z`);
  }
  return blades.join(" ");
}
const MEADOW = meadow();

export async function renderOgCard(input: OgCardInput): Promise<ImageResponse> {
  const [companyLogo, jobsyLogo] = await Promise.all([
    ogLogoData(input.logoUrl),
    ogLogoData(new URL("/jobsy-logo.png", input.requestUrl).href),
  ]);
  const host = input.origin.replace(/^https?:\/\//, "");
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: PAPER, color: INK, fontFamily: "sans-serif", position: "relative" }}>
      <div style={{ display: "flex", position: "absolute", inset: 0, backgroundImage: `linear-gradient(${RULE} 1px, transparent 1px), linear-gradient(90deg, ${RULE} 1px, transparent 1px)`, backgroundSize: "48px 48px", opacity: 0.55 }} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "56px 64px 0", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {jobsyLogo ? <img src={jobsyLogo} alt="" width={48} height={48} style={{ borderRadius: 12 }} /> : <div style={{ display: "flex", width: 48, height: 48, borderRadius: 12, background: INK }} />}
            <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: -1 }}>Jobsy</div>
          </div>
          {input.badge ? <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 12, background: "#ffffff", border: `1px solid ${RULE}`, fontSize: 20, color: INK }}><div style={{ display: "flex", width: 10, height: 10, borderRadius: 10, background: input.badge.startsWith("Closed") ? MUTED : "#2f7d4f" }} />{input.badge}</div> : null}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 56 }}>
          {companyLogo ? <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 14, background: "#ffffff", border: `1px solid ${RULE}` }}><img src={companyLogo} alt="" width={48} height={48} style={{ objectFit: "contain" }} /></div> : null}
          <div style={{ display: "flex", fontSize: 26, color: MUTED }}>{input.eyebrow}</div>
        </div>
        <div style={{ display: "flex", marginTop: 18, fontSize: titleSize(input.title), fontWeight: 700, letterSpacing: -2, lineHeight: 1.06, maxWidth: 1000, maxHeight: 220, overflow: "hidden" }}>{input.title}</div>
        {input.subtitle ? <div style={{ display: "flex", marginTop: 16, fontSize: 26, color: "#3a3935", maxWidth: 980, maxHeight: 70, overflow: "hidden" }}>{input.subtitle}</div> : null}
        {input.facts?.length ? <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 26 }}>{input.facts.slice(0, 5).map((fact, index) => <div key={index} style={{ display: "flex", padding: "9px 16px", borderRadius: 10, background: "#ffffff", border: `1px solid ${RULE}`, fontSize: 21, color: INK }}>{fact}</div>)}</div> : null}
        <div style={{ display: "flex", marginTop: "auto", marginBottom: 18, alignItems: "center", justifyContent: "space-between", fontSize: 20, color: MUTED }}>
          <div style={{ display: "flex" }}>{input.footnote ?? "Fresh roles, straight from company career pages."}</div>
          <div style={{ display: "flex", color: EMBER, fontWeight: 600 }}>{host}</div>
        </div>
      </div>
      <svg width="1200" height="90" viewBox="0 0 1200 90" style={{ display: "flex" }}>
        <rect x="0" y="62" width="1200" height="28" fill="#4f5c1d" />
        <path d={MEADOW} fill="#7a8831" />
      </svg>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
