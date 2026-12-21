import { ConsoleSizes } from "@/components/ConsoleSizes";
import { ProjectSidebar } from "@/components/ProjectSidebar";
import projectStyles from "@/components/ProjectNavigation.module.css";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { projects, site } from "@/content/site";
import { caseStudies } from "@/content/case-studies";
import { CaseSidebar } from "@/components/CaseSidebar";
import { CaseBlock } from "@/components/CaseBlocks";
import { MediaFrame } from "@/components/MediaFrame";
import { TransitionLink } from "@/components/PageTransition";
import { Reveal } from "@/components/Reveal";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return projects.filter((p) => p.hasCaseStudy).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  return { title: p ? `${p.title} — ${site.name}` : site.title, description: p?.description };
}

export default async function CasePage({ params }: { params: Params }) {
  const { slug } = await params;
  const summary = projects.find((p) => p.slug === slug);
  if (!summary) notFound();
  const cs = caseStudies[slug];

  if (!cs) {
    return (
      <main className="mx-auto max-w-[1200px] px-5 py-40 md:px-[90px]">
        <p className="eyebrow text-muted">{summary.meta}</p>
        <h1 className="mt-3 case-title">{summary.title}</h1>
        <p className="reading mt-3 max-w-[560px] text-muted">Case study in progress — check back soon.</p>
        <TransitionLink href="/" className="mt-8 inline-block underline underline-offset-4">
          ← Back to work
        </TransitionLink>
      </main>
    );
  }

  const overview = cs.overviewLabel ?? "Impact";
  const isTap = slug === "tap-product-selection-pool";
  const useProjectNav = Boolean(cs.intro);
  const Sidebar = useProjectNav ? ProjectSidebar : CaseSidebar;
  const cover = <div id={isTap ? "product-journey" : undefined} className={isTap ? "scroll-mt-28" : undefined} data-case-hero>{slug === "tiktok-responsive-design" ? <ConsoleSizes /> : <MediaFrame media={cs.hero} />}</div>;
  const outcomes = cs.sections.flatMap(({ id, impact }) => impact ? [{ id, ...impact }] : []);
  const nav = cs.sections
    .filter((s) => s.nav)
    .map((s) => ({ id: s.id, label: s.nav as string, group: s.navGroup }));

  if (outcomes.length) nav.unshift({ id: "key-metrics", label: overview, group: undefined });

  return (
    <main id={isTap ? "tap-start" : useProjectNav ? "case-start" : undefined} className={useProjectNav ? projectStyles.layout : "mx-auto grid max-w-[1200px] grid-cols-1 gap-x-[64px] px-5 pb-40 pt-[76px] md:grid-cols-[160px_1fr] md:px-[30px] md:pt-[97px]"}>
      <Sidebar projectMeta={cs.intro?.projectMeta ?? summary.meta} title={cs.title} blurb={cs.sidebarBlurb} items={nav} />

      <article className="min-w-0">
        {cs.intro ? <p className="eyebrow text-accent">{cs.intro.label}</p> : cover}
        <h1 className={cs.intro ? "mt-4 case-title" : "mt-[34px] case-title"} aria-label={cs.tagline} data-case-heading>
          {cs.tagline.split(" ").map((word, i) => (
            <span key={i} aria-hidden="true">
              <span style={{ animationDelay: `${200 + i * 26}ms` }}>{word}</span>{" "}
            </span>
          ))}
        </h1>
        {cs.intro && <p className="reading mt-4 max-w-[70ch] text-muted">{cs.intro.summary}</p>}

        {outcomes.length > 0 && (
          <nav id="key-metrics" aria-label={overview} className="mt-8 scroll-mt-24">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <span className="eyebrow text-ink">{overview}</span>
              <span className="text-xs text-muted">{cs.overviewLabel ? "Explore the responsive rules" : "Select a metric to explore the design"}</span>
            </div>
            <div className={`grid gap-px overflow-hidden rounded-xl border border-rule bg-rule ${outcomes.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 lg:grid-cols-4"}`}>
              {outcomes.map((m) => (
                <a key={m.id} href={`#${m.id}`} className="group flex min-w-0 flex-col items-start bg-[#0c1426] p-4 transition-colors hover:bg-[#14274a] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:p-6">
                  <span className={`font-display leading-tight tracking-[-0.04em] text-accent ${outcomes.length === 2 ? "text-[clamp(24px,3.4vw,40px)] max-sm:text-[30px]" : "text-[32px] sm:text-[40px]"}`}>{m.value}</span>
                  <span className="mb-4 mt-1 text-sm leading-snug text-ink">{m.label}</span>
                  <span className="mt-auto flex w-full items-center justify-between gap-1 text-xs text-muted group-hover:text-ink">
                    {m.action}<span aria-hidden className="text-base text-accent transition-transform group-hover:translate-y-0.5">↓</span>
                  </span>
                </a>
              ))}
            </div>
          </nav>
        )}

        <Reveal className="mt-8 grid grid-cols-1 gap-6 border-t border-rule pt-6 sm:grid-cols-3">
          {cs.meta.map((m) => (
            <div key={m.label}>
              <p className="eyebrow text-muted">{m.label}</p>
              {m.value.map((v) => (
                <p key={v} className="mt-1.5 text-sm leading-[1.5]">
                  {v}
                </p>
              ))}
            </div>
          ))}
        </Reveal>

        {cs.intro && (
          <figure className="mt-8">
            {cover}
            {isTap && (
              <figcaption className="mt-3 text-sm leading-relaxed text-muted">
                Animated walkthrough using the original TAP screens. The product data and creator video are illustrative.
              </figcaption>
            )}
          </figure>
        )}

        {cs.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-[110px] scroll-mt-28 space-y-5">
            {s.blocks.map((b, i) => (
              <CaseBlock key={i} block={b} first={i === 0} />
            ))}
            {s.impact && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 text-sm">
                <p className="text-muted"><span className="mr-2 font-medium text-accent">{s.impact.value}</span>{s.impact.label}</p>
                <a className="text-ink hover:text-accent" href="#key-metrics">Back to {overview.toLowerCase()} ↑</a>
              </div>
            )}
          </section>
        ))}
      </article>
    </main>
  );
}
