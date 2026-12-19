import { projectGroups, projects, recognitions, type ProjectSummary } from "@/content/site";
import { WorkGrid, type WorkItem } from "@/components/ProjectRow";
import { WorkShowcase } from "@/components/WorkShowcase";
import styles from "@/components/LensHero.module.css";
import { LensHero } from "@/components/LensHero";
import { Opening } from "@/components/Opening";

// Award cards (Globbbe, The Game of Equality, DataSense) are hidden for now; set to true to show
// them again, which also brings back the All / Products / Awards chips above the grid.
const SHOW_AWARDS = false;

const toItem = (p: ProjectSummary): WorkItem => ({
  key: p.slug,
  tag: "products" as const,
  title: p.title.replace(" 🚧", ""),
  meta: p.meta,
  description: p.description,
  cover: p.covers[0],
  hoverCover: p.hoverCover,
  coverLayout: p.coverLayout,
  wide: p.wide,
  feature: p.feature,
  progressLabel: p.progressLabel,
  coverAspect: p.coverAspect,
  coverZoom: p.coverZoom,
  poster: p.poster,
  coverBackground: p.coverBackground,
  href: p.hasCaseStudy ? `/work/${p.slug}` : undefined,
  inProgress: !p.hasCaseStudy,
});

const listed = projects.filter((p) => !p.unlisted);

// One homepage section per group (content/site.ts), each with its own heading and grid.
const sections = projectGroups
  .map((g) => ({ ...g, items: listed.filter((p) => p.group === g.id).map(toItem) }))
  .filter((g) => g.items.length > 0);

// Projects without a group, plus awards when they're switched on, go in a last section with no heading.
const rest: WorkItem[] = [
  ...listed.filter((p) => !p.group).map(toItem),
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
      {/* Run on a fresh homepage load or reload. In-site returns and anchors stay instant. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){
            var root = document.documentElement;
            var nav = performance.getEntriesByType("navigation")[0];
            var skip = location.hash || (nav && nav.type === "back_forward") || matchMedia("(prefers-reduced-motion: reduce)").matches;
            root.dataset.opening = skip ? "done" : "loading";
            if (!skip) setTimeout(function(){
              if (root.dataset.opening === "loading") root.dataset.opening = "done";
            }, 6000);
          })()`,
        }}
      />
      <Opening />

      <div className={styles.home}>
      <LensHero />

      {/* Projects, in sections by what each one shows about how Yilin works */}
      {/* Full-bleed band on the page black */}
      <div id="work" className={styles.work}>
        <section className="pb-8">
          <WorkShowcase groups={sections.map((g) => ({ id: g.id, title: g.title, items: g.items }))} />
          {rest.length > 0 && (
            <div className={sections.length ? "mt-24 md:mt-40" : ""}>
              <WorkGrid items={rest} />
            </div>
          )}
        </section>
      </div>
      </div>
    </main>
  );
}
