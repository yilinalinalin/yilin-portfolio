import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { PageTransitionProvider } from "@/components/PageTransition";
import { SmoothScroll } from "@/components/SmoothScroll";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  openGraph: { title: site.title, description: site.description, type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The homepage's opening script sets <html data-opening> before React loads; that's expected.
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-canvas">
        <PageTransitionProvider>
          <div className="overflow-x-clip">{children}</div>
          <Footer />
        </PageTransitionProvider>
        {/* Wheel / trackpad scrolling eases a little instead of jumping. */}
        <SmoothScroll />
        {/* Vercel Web Analytics: cookie-free page views, shown in the project's Analytics tab */}
        <Analytics />
      </body>
    </html>
  );
}
