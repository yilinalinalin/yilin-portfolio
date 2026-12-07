import { projects, recognitions } from "@/content/site";
import { WorkGrid, type WorkItem } from "@/components/ProjectRow";
// The previous hero (photo card, CV block, email bubble) is still in components/Hero.tsx: swap <BallHero /> for <Hero /> to bring it back.
import { BallHero } from "@/components/BallHero";
import { Opening } from "@/components/Opening";
import { BlobFooter } from "@/components/BlobFooter";

// Award cards (Globbbe, The Game of Equality, DataSense) are hidden for now; set to true to show
// them again, which also brings back the All / Products / Awards chips above the grid.
const SHOW_AWARDS = false;

// Products (the case studies) first, then awards. Creative work gets its own tag once it's added.
const work: WorkItem[] = [
  ...projects
    .filter((p) => !p.unlisted)
    .map((p) => ({
      key: p.slug,
      tag: "products" as const,
      title: p.title.replace(" 🚧", ""),
      meta: p.meta,
      description: p.description,
      cover: p.covers[0],
      hoverCover: p.hoverCover,
      coverLayout: p.coverLayout,
      poster: p.poster,
      coverBackground: p.coverBackground,
      href: p.hasCaseStudy ? `/work/${p.slug}` : undefined,
      inProgress: !p.hasCaseStudy,
    })),
  ...(SHOW_AWARDS ? recognitions : []).map((r) => ({
    key: `award-${r.title}`,
    tag: "awards" as const,
    title: r.title,
    meta: r.meta,
    description: r.description,
    cover: r.cover,
    coverBackground: r.coverBackground,
    placeholder: r.award,
    href: r.href || undefined,
  })),
];

export default function Home() {
  return (
    <main>
      {/* Decides before first paint whether the opening plays (once per session), so nothing flashes. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){var d=document.documentElement;try{d.dataset.opening=(sessionStorage.getItem("opening-played")||matchMedia("(prefers-reduced-motion: reduce)").matches)?"done":"loading"}catch(e){d.dataset.opening="done"}})()`,
        }}
      />
      <Opening />

      {/* Hero: glass balls around the headline (components/BallHero.tsx) */}
      <BallHero />

      {/* Projects: products and awards in one grid, with tags to light up each kind */}
      {/* Full-bleed band in the Capybara.AI cover's colour (#1D1D1D) */}
      <div id="work" className="scroll-mt-0 bg-[#1D1D1D]">
        <section className="mx-auto max-w-[1200px] px-5 pb-8 pt-16 md:px-[30px]">
          <h2 className="sr-only">Selected Projects</h2>
          <WorkGrid items={work} />
        </section>
      </div>

      {/* Closing band: quote + hoverable half sphere rising out of the footer (components/BlobFooter.tsx) */}
      <BlobFooter />
    </main>
  );
}
