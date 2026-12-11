import { SmoothScroll } from "@/components/smooth-scroll";
import type { Metadata } from "next";
import Script from "next/script";
import { TooltipProvider } from "@/components/ui/tooltip";
import { themeBootScript } from "@/lib/theme";
import { getSiteOrigin } from "@/lib/site-origin";
import "./globals.css";
import "./chrome.css";

/**
 * Resolved per request, so link previews work even when NEXT_PUBLIC_SITE_URL
 * is missing from the deployment build: a build-time fallback of
 * "http://localhost:3000" makes every relative og:image unreachable to the
 * crawlers at LinkedIn, X and WhatsApp, which silently drops the preview card.
 */
export async function generateMetadata(): Promise<Metadata> {
  const origin = await getSiteOrigin();
  const title = "Jobsy: fresh software roles";
  const description = "Discover your next role, straight from company career pages.";
  const image = { url: `${origin}/social-image`, width: 1200, height: 630, alt: "Jobsy: real jobs, straight from company career pages" };
  return {
    title: { default: title, template: "%s · Jobsy" },
    description: "A focused feed of recent software engineering jobs from company career pages.",
    metadataBase: new URL(origin),
    openGraph: { type: "website", siteName: "Jobsy", title, description, url: origin, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    icons: {
      icon: "/icon.png",
      apple: "/apple-icon.png",
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const analyticsToken = process.env.NEXT_PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN;

  return (
    <html lang="en" className="font-sans" suppressHydrationWarning>
      <head>
        {/* Applies the saved colour theme before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <SmoothScroll /><TooltipProvider>{children}</TooltipProvider>
      </body>
      {analyticsToken ? (
        <Script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: analyticsToken })}
          strategy="afterInteractive"
        />
      ) : null}
    </html>
  );
}
