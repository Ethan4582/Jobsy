import { connection } from "next/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSiteChrome, type SiteChrome } from "@/lib/jobs/repository";

const emptyChrome: SiteChrome = {
  nav: { countries: [], categories: [] },
  footer: { openRoles: 0, hiringCompanies: 0, newToday: 0, newThisWeek: 0, lastScannedAt: "", scanAgeMinutes: null, categories: [], countries: [], workplaces: [], companies: [], fresh: [], lastScan: null },
};

export async function PageShell({ children }: { children: React.ReactNode }) {
  // The header menus and footer show live counts, so every page renders per request.
  await connection();
  const chrome = await getSiteChrome().catch((error) => {
    console.warn("Site navigation data unavailable", error);
    return emptyChrome;
  });
  return (
    <>
      <SiteHeader navFacets={chrome.nav} />
      {children}
      <SiteFooter data={chrome.footer} />
    </>
  );
}
