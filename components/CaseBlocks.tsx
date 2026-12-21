import { ContainerRule } from "./ConsoleSizes";
import { CaseDialog } from "./CaseDialog";
import type { Block } from "@/content/types";
import { Carousel } from "./Carousel";
import { MediaFrame } from "./MediaFrame";
import { Reveal } from "./Reveal";
import { TransitionLink } from "./PageTransition";
import { Prototype } from "./prototypes";
import { FeatureMap } from "./FeatureMap";
import { Flow } from "./Flow";
import { FlowToggle } from "./FlowToggle";

const eyebrow = "eyebrow text-muted";
const body = "reading text-muted";

// Sections sit 110px apart (mt-[110px] on <section>). An eyebrow heading partway through a
// section starts a new part too, so it gets the same gap: 20px from space-y-5 + 90px.
export function CaseBlock({ block, first }: { block: Block; first?: boolean }) {
  switch (block.kind) {
    case "controlPriority":
      return (
        <Reveal>
          <div className="relative">
            <MediaFrame media={block.media} />
            {/* Match the source diagram's coordinates so the translations scale with its guides. */}
            <svg aria-hidden="true" viewBox="0 0 1044 536" className="absolute inset-0 h-full w-full"
              textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="28" fill="#004e78">
              <rect x="222" y="54" width="342" height="124" rx="9" fill="#ceeeff" />
              <text x="393" y="89" fontWeight="600">Min. width 76 px</text>
              <text x="393" y="127">Truncate the name</text>
              <text x="393" y="161">with an ellipsis.</text>
              <rect x="578" y="182" width="176" height="48" rx="9" fill="#ceeeff" />
              <text x="666" y="216" fontWeight="600">Min. 24 px</text>
            </svg>
          </div>
        </Reveal>
      );
    case "containerRule":
      return <ContainerRule />;
    case "details":
      return (
        <CaseDialog label={block.label} title={block.title}>
          {block.blocks.map((child, i) => (
            <CaseBlock key={i} block={child} first={i === 0} />
          ))}
        </CaseDialog>
      );
    case "heading":
      return (
        <Reveal className={block.small ? "pt-10" : block.eyebrow && !first ? "pt-[90px]" : ""}>
          {block.eyebrow && <p className={eyebrow}>{block.eyebrow}</p>}
          {block.title && (
            <h2 className={`section-title text-ink ${block.small ? "text-xl" : "mt-3"}`}>
              {block.title}
            </h2>
          )}
          {block.body?.map((p, i) =>
            Array.isArray(p) ? (
              // A bullet list sits tight under the paragraph that introduces it.
              <ul key={i} className={`${body} mt-0.5 list-disc pl-5`}>
                {p.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            ) : (
              <p key={i} className={`${body} ${i === 0 ? "mt-2" : "mt-3"}`}>
                {p}
              </p>
            )
          )}
        </Reveal>
      );
    case "media":
      return (
        <Reveal>
          <MediaFrame media={block.media} />
        </Reveal>
      );
    case "pair":
      return (
        <Reveal className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MediaFrame media={block.items[0]} />
          <MediaFrame media={block.items[1]} />
        </Reveal>
      );
    case "cards":
      return (
        <Reveal className="grid grid-cols-1 gap-[6px] sm:grid-cols-2">
          {block.items.map((c) =>
            block.withMedia ? (
              <div key={c.title}>
                {c.media && <MediaFrame media={c.media} />}
                <div className="px-[3px] pt-3">
                  <p className="text-base font-medium leading-[1.35] text-ink">{c.title}</p>
                  <p className={`${body} mt-2`}>{c.body}</p>
                </div>
              </div>
            ) : (
              <div key={c.title} className="rounded-[3px] bg-well px-6 py-7">
                <p className="text-base font-medium tracking-[-0.015em] text-ink">{c.title}</p>
                <p className={`${body} mt-2`}>{c.body}</p>
              </div>
            )
          )}
        </Reveal>
      );
    case "captioned":
      return (
        <Reveal className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(230px,1fr)] lg:gap-[30px]">
          <MediaFrame media={block.media} />
          <div className={`flex flex-col ${block.alignCaption === "end" ? "justify-end" : "justify-center lg:justify-end lg:pb-14"}`}>
            {block.title && <p className="text-base font-medium tracking-[-0.015em] text-ink">{block.title}</p>}
            <p className={`${body} mt-1`}>{block.body}</p>
            {block.highlights && (
              <div className="mt-4">
                <p className={eyebrow}>Design highlights</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {block.highlights.map((h) => (
                    <li key={h} className="rounded-full bg-well px-3 py-1 text-sm leading-[1.3] text-ink">
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {/* "#section" scrolls down this page; "/work/..." opens another case with the page transition. */}
            {block.link &&
              (block.link.href.startsWith("/") ? (
                <TransitionLink
                  href={block.link.href}
                  className="group mt-4 inline-flex items-center gap-1.5 self-start text-sm text-accent"
                >
                  {block.link.label}
                  <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
                    →
                  </span>
                </TransitionLink>
              ) : (
                <a
                  href={block.link.href}
                  className="group mt-4 inline-flex items-center gap-1.5 self-start text-sm text-accent"
                >
                  {block.link.label}
                  <span aria-hidden className="transition-transform duration-300 group-hover:translate-y-0.5">
                    ↓
                  </span>
                </a>
              ))}
          </div>
        </Reveal>
      );
    case "table":
      return (
        <Reveal className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-y border-rule">
                {block.columns.map((c) => (
                  <th key={c} scope="col" className={`${eyebrow} py-3 pr-6 font-normal`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r} className="border-b border-rule align-top">
                  {row.map((cell, c) => (
                    <td
                      key={c}
                      className={`py-4 pr-6 text-sm leading-[1.4] ${
                        c === 0 ? "w-[110px] text-muted" : c === row.length - 1 ? "text-ink" : "text-muted"
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      );
    case "tldr":
      return (
        <Reveal>
          <dl className="border-t border-rule">
            {block.items.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-1 gap-1 border-b border-rule py-4 md:grid-cols-[140px_1fr] md:gap-[30px]"
              >
                <dt className={`${eyebrow} md:pt-[3px]`}>{item.label}</dt>
                <dd className="reading text-ink">{item.body}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      );
    case "learnings":
      return (
        <Reveal>
          <ol className="border-t border-rule">
            {block.items.map((l, i) => (
              <li
                key={l.title}
                className="grid grid-cols-[44px_1fr] gap-x-4 border-b border-rule py-6 md:grid-cols-[72px_1fr] md:gap-x-[30px]"
              >
                <span className="eyebrow pt-1 text-accent">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="subheading text-ink">{l.title}</p>
                  {l.body && <p className={`${body} mt-2 max-w-[620px]`}>{l.body}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      );
    case "flow":
      return (
        <Reveal>
          <Flow title={block.title} steps={block.steps} total={block.total} />
        </Reveal>
      );
    case "flowToggle":
      return (
        <Reveal>
          <FlowToggle views={block.views} />
        </Reveal>
      );
    case "persona":
      return (
        <Reveal className="rounded-[4px] border border-rule bg-white/[0.03] p-5 md:p-7">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-well md:h-16 md:w-16">
              {block.avatar?.src && <MediaFrame media={{ ...block.avatar, aspect: "1/1" }} />}
            </div>
            <div>
              <p className={eyebrow}>{block.role}</p>
              <p className="mt-1 section-title text-ink">{block.name}</p>
              <p className={`${body} mt-2 max-w-[620px]`}>{block.summary}</p>
            </div>
          </div>
          <div
            className={`mt-6 grid grid-cols-1 gap-[6px] ${
              block.columns.filter((c) => !c.ordered).length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"
            }`}
          >
            {block.columns.map((col) => {
              const label = (it: (typeof col.items)[number]) => (typeof it === "string" ? it : it.label);
              const detail = (it: (typeof col.items)[number]) => (typeof it === "string" ? undefined : it.detail);
              if (col.ordered) {
                // Ranked: one block per item, left to right from most to least important.
                return (
                  <div key={col.title} className="rounded-[3px] bg-well px-5 py-5 md:col-span-full">
                    <p className={eyebrow}>{col.title}</p>
                    <ol className={`mt-3 grid grid-cols-1 gap-[6px] sm:grid-cols-2 ${col.items.length >= 4 ? "lg:grid-cols-4" : col.items.length === 3 ? "lg:grid-cols-3" : ""}`}>
                      {col.items.map((it, i) => (
                        <li key={i} className="rounded-[3px] bg-[#1f1f1f] px-4 py-4">
                          <span className="eyebrow pt-1 text-accent">{i + 1}</span>
                          <p className="mt-3 text-sm leading-[1.35] text-ink">{label(it)}</p>
                          {detail(it) && <p className="mt-1 text-xs leading-[1.4] text-muted">{detail(it)}</p>}
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              }
              return (
                <div key={col.title} className="rounded-[3px] bg-well px-5 py-5">
                  <p className={eyebrow}>{col.title}</p>
                  <ul className="mt-3 list-disc space-y-2 pl-4">
                    {col.items.map((it, i) => (
                      <li key={i} className="reading text-ink">
                        {label(it)}
                        {detail(it) && <span className="text-muted"> · {detail(it)}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Reveal>
      );
    case "highlight":
      return (
        <Reveal className={first ? "" : "pt-10"}>
          <p className={eyebrow}>
            Highlight {block.number} · {block.pool}
          </p>
          <h3 className="mt-2 section-title text-ink">{block.title}</h3>
          <div className="mt-5 space-y-3">
            <MediaFrame media={block.media} />
            {block.media2 && <MediaFrame media={block.media2} />}
          </div>
          <div className={`mt-5 grid grid-cols-1 gap-5 md:gap-[30px] ${block.metric && !block.metric.quote ? "md:grid-cols-[1fr_220px]" : ""}`}>
            <div>
              {block.body.map((p, i) =>
                Array.isArray(p) ? (
                  <ul key={i} className={`${body} mt-1 list-disc pl-5`}>
                    {p.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i} className={`${body} ${i === 0 ? "" : "mt-3"}`}>
                    {p}
                  </p>
                )
              )}
              {block.levels && (
                <div className="mt-5 grid grid-cols-1 gap-[6px] sm:grid-cols-2">
                  {block.levels.map((lv) => (
                    <div key={lv.title} className="rounded-[3px] bg-well px-5 py-4">
                      <p className={eyebrow}>{lv.title}</p>
                      <ul className="mt-2 space-y-1">
                        {lv.items.map((it) => (
                          <li key={it} className="reading text-ink">
                            {it}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {block.metric &&
              (block.metric.quote ? (
                // With a quote, the tile runs full width: the number on the left, the quote on the right.
                <div className="grid grid-cols-1 gap-5 rounded-[3px] bg-teal-tile px-6 py-6 md:grid-cols-[minmax(0,240px)_1fr] md:gap-8 md:px-8">
                  <div>
                    <p className="metric text-ink">{block.metric.value}</p>
                    <p className="mt-2 text-sm leading-[1.35] text-ink/80">{block.metric.label}</p>
                  </div>
                  <p className="border-t border-ink/15 pt-5 pull-quote text-ink md:border-l md:border-t-0 md:pl-8 md:pt-0">
                    “{block.metric.quote}”
                    <span className="eyebrow mt-2 block text-ink/60">Affiliate agency user</span>
                  </p>
                </div>
              ) : (
                <div className="flex flex-col justify-center rounded-[3px] bg-teal-tile px-6 py-6 md:self-start">
                  <p className="metric text-ink">{block.metric.value}</p>
                  <p className="mt-2 text-sm leading-[1.35] text-ink/80">{block.metric.label}</p>
                </div>
              ))}
          </div>
        </Reveal>
      );
    case "featureMap":
      return (
        <Reveal>
          <FeatureMap groups={block.groups} />
        </Reveal>
      );
    case "pools":
      return (
        <Reveal className="grid grid-cols-1 gap-[6px] md:grid-cols-2">
          {block.items.map((pool, i) => (
            <div key={pool.name} className="flex flex-col rounded-[4px] border border-rule bg-white/[0.03] p-5 md:p-7">
              <p className={eyebrow}>
                Pool {i + 1} · for {pool.user}
              </p>
              <p className="mt-1 section-title text-ink">{pool.name}</p>
              <p className="mt-5 eyebrow text-accent">Goal</p>
              <p className="mt-1 reading text-ink">{pool.goal}</p>
              {pool.features && pool.features.length > 0 && <p className={`${eyebrow} mt-5`}>Features</p>}
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {pool.features?.map((f) => (
                  <li key={f} className="rounded-full bg-well px-3 py-1 text-sm leading-[1.3] text-ink">
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Reveal>
      );
    case "quotes":
      return (
        <Reveal className="grid grid-cols-1 gap-[6px] sm:grid-cols-2 lg:grid-cols-3">
          {block.items.map((q, i) => (
            <figure key={i} className="flex flex-col justify-between rounded-[3px] bg-well px-6 py-7">
              <blockquote className="pull-quote text-ink">“{q.quote}”</blockquote>
              <figcaption className={`${eyebrow} mt-5`}>{q.who}</figcaption>
            </figure>
          ))}
        </Reveal>
      );
    case "cta":
      return (
        <Reveal>
          <a href={block.href} className="inline-flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-sm text-white shadow-sm transition-opacity hover:opacity-90">
            {block.label} <span aria-hidden>↓</span>
          </a>
        </Reveal>
      );
    case "note":
      return (
        <Reveal className="rounded-[4px] border border-dashed border-accent/50 px-5 py-4">
          <p className="eyebrow text-accent">{block.label}</p>
          <p className={`${body} mt-1`}>{block.body}</p>
        </Reveal>
      );
    case "prototype":
      return (
        <Reveal>
          <Prototype name={block.name} />
          {block.caption && <p className={`${body} mt-3`}>{block.caption}</p>}
        </Reveal>
      );
    case "carousel":
      return (
        <Reveal>
          <Carousel items={block.items} label={block.label} compact={block.compact} />
        </Reveal>
      );
    case "metrics":
      return (
        <Reveal>
          {/* A 1px gap over a rule-colored card draws the lines between cells, in any grid shape */}
          <div
            className={`grid grid-cols-1 gap-px overflow-hidden rounded-[16px] border border-rule bg-rule shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${
              block.items.length === 1 ? "" :
              block.items.length === 3 ? "sm:grid-cols-3" :
              block.items.some((m) => m.value.length > 7) ? "lg:grid-cols-2" : "sm:grid-cols-2"
            }`}
          >
            {block.items.map((m) => (
              <div key={m.label} className="flex min-w-0 flex-col bg-[#0c1426] px-6 py-8 lg:px-9 lg:py-10">
                {/* The cell is a size container, so the number scales to fit its cell on any screen */}
                <div className="@container flex flex-1 flex-col">
                  <p className="eyebrow text-accent">{m.label}</p>
                  <p className="metric mt-4 text-accent" data-series={m.value.length > 7}>{m.value}</p>
                  <p className="reading mt-4 max-w-[36ch] text-muted">{m.body}</p>
                  {m.link && (
                    <a
                      href={m.link.href}
                      className="group mt-auto inline-flex items-center gap-1.5 self-start pt-5 text-sm font-medium text-accent"
                    >
                      <span className="underline-offset-4 group-hover:underline">{m.link.label}</span>
                      <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      );
    case "retention": {
      const { items } = block;
      const firstDay = items[0].day;
      const span = items[items.length - 1].day - firstDay || 1;
      const ceiling = Math.max(50, ...items.map(({ percent }) => Math.ceil(percent / 10) * 10));
      const points = items.map(({ day, percent }) => ({
        day, percent,
        x: ((day - firstDay) / span) * 100,
        y: (1 - percent / ceiling) * 100,
      }));
      return (
        <Reveal>
          <figure className="@container rounded-xl border border-rule bg-[#0c1426]">
            <figcaption className="eyebrow px-[5%] pt-6 text-ink">App retention</figcaption>
            <div className="relative mt-7 mr-10 mb-14 ml-14 h-[clamp(200px,34cqw,310px)] sm:mr-16 sm:ml-20">
              <div aria-hidden="true">
                {Array.from({ length: ceiling / 10 + 1 }, (_, i) => (
                  <div key={i} className="absolute inset-x-0 border-t border-white/10"
                    style={{ bottom: `${(i * 1000) / ceiling}%` }}>
                    <span className="absolute right-full mr-3 -translate-y-1/2 text-xs tabular-nums text-[#a5b2c9]">
                      {i * 10}%
                    </span>
                  </div>
                ))}
              </div>
              <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                <polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
                  fill="none" stroke="#699fff" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
              <ol>
                {points.map(({ day, percent, x, y }) => (
                  <li key={day} className="absolute inset-y-0" style={{ left: `${x}%` }}>
                    <span className="absolute top-full mt-3 -translate-x-1/2 whitespace-nowrap text-xs text-[#bcc6d9] sm:text-sm">Day {day}</span>
                    <span className="absolute bottom-0 border-l border-dashed border-[#699fff]/35" style={{ top: `${y}%` }}>
                      <span aria-hidden className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#699fff] bg-[#0c1426]" />
                      <span className="absolute bottom-full mb-2.5 -translate-x-1/2 px-1 font-display text-[clamp(16px,3cqw,25px)] leading-tight text-white">{percent}%</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </figure>
        </Reveal>
      );
    }
  }
}
