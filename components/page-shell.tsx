import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getNavFacets } from "@/lib/jobs/repository";

export async function PageShell({ children }: { children: React.ReactNode }) {
  const navFacets = await getNavFacets().catch(() => ({
    countries: [],
    categories: [],
  }));
  return (
    <>
      <SiteHeader navFacets={navFacets} />
      {children}
      <SiteFooter />
    </>
  );
}
