import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { siteInfo } from "@/lib/seo";
import { SiteInteractions } from "@/components/site-interactions";
export const metadata: Metadata = {
  metadataBase: new URL(siteInfo.origin),
  applicationName: siteInfo.name,
  icons: { icon: [16, 32, 48].map(size => ({ url: "/favicon-" + size + "x" + size + ".png?v=034", sizes: size + "x" + size, type: "image/png" })) },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#111111" };
const preloader = "(()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var r=document.documentElement;r.classList.add('loading');var finish=function(){r.classList.remove('loading')};document.addEventListener('DOMContentLoaded',function(){requestAnimationFrame(finish)},{once:true});setTimeout(finish,450)}})()";
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en-NZ" suppressHydrationWarning>
    <head>
      <link rel="describedby" href={siteInfo.origin + "/llms.txt"} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Pirata+One&amp;family=IBM+Plex+Mono:wght@400;500;600&amp;family=Inter:wght@400;600;700&amp;display=swap" />
      <link rel="stylesheet" href="/assets/site.css?v=0612" />
      <script dangerouslySetInnerHTML={{ __html: preloader }} />
    </head>
    <body id="top">{children}<SiteInteractions /></body>
  </html>;
}
