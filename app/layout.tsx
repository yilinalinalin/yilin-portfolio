import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { PageTransitionProvider } from "@/components/PageTransition";
import { SmoothScroll } from "@/components/SmoothScroll";
import { TopBar } from "@/components/TopBar";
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
      {/* Browser extensions (Grammarly and the like) add attributes to <body> before React loads. */}
      <body className="min-h-screen bg-canvas" suppressHydrationWarning>
        <PageTransitionProvider>
          {/* Logo + page on the left, New York time + menu on the right (components/TopBar.tsx) */}
          <TopBar />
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
