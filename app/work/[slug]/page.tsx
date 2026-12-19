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

  const nav = cs.sections
    .filter((s) => s.nav)
    .map((s) => ({ id: s.id, label: s.nav as string, group: s.navGroup }));

  return (
    <main className="mx-auto grid max-w-[1200px] grid-cols-1 gap-x-[64px] px-5 pb-40 pt-[76px] md:grid-cols-[160px_1fr] md:px-[30px] md:pt-[97px]">
      <CaseSidebar title={cs.title} blurb={cs.sidebarBlurb} items={nav} />

      <article className="min-w-0">
        <div data-case-hero>
          <MediaFrame media={cs.hero} />
        </div>
        <h1 className="mt-[34px] case-title" aria-label={cs.tagline} data-case-heading>
          {cs.tagline.split(" ").map((word, i) => (
            <span key={i} aria-hidden="true">
              <span style={{ animationDelay: `${200 + i * 26}ms` }}>{word}</span>{" "}
            </span>
          ))}
        </h1>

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

        {cs.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-[110px] scroll-mt-28 space-y-5">
            {s.blocks.map((b, i) => (
              <CaseBlock key={i} block={b} first={i === 0} />
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
