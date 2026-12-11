import { SmoothScroll } from "@/components/smooth-scroll";
import type { Metadata } from "next";
import Script from "next/script";
import { TooltipProvider } from "@/components/ui/tooltip";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";
import "./chrome.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  title: { default: "Jobsy — fresh software roles", template: "%s · Jobsy" },
  description: "A focused feed of recent software engineering jobs from company career pages.",
  metadataBase: new URL(siteUrl),
  openGraph: { type: "website", siteName: "Jobsy", title: "Jobsy — fresh software roles", description: "Discover your next role, straight from company career pages.", images: [{ url: "/social-image", width: 1200, height: 630, alt: "Jobsy — real jobs, straight from company career pages" }] },
  twitter: { card: "summary_large_image", title: "Jobsy — fresh software roles", description: "Discover your next role, straight from company career pages.", images: ["/social-image"] },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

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
