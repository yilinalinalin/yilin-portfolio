"use client";
import Image from "next/image";
import { TransitionLink as Link } from "./PageTransition";
import { AnimatePresence, motion, useInView, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Reveal } from "./Reveal";
import { CapyHoverCover } from "./CapyHoverCover";
import { TapHoverCover } from "./TapHoverCover";
import { LiveHoverCover } from "./LiveHoverCover";
import { AlertsHoverCover } from "./AlertsHoverCover";
import type { HoverCover } from "@/content/site";

const isVideo = (src: string) => /\.(mp4|webm)$/i.test(src);

function Cover({
  src,
  alt,
  aspect,
  poster,
  background,
  placeholder,
  hoverCover,
  overlay,
  cursorLabel,
  layout,
}: {
  /** "side" (md up): a 2:1 card with the text in a left column and the animated cover on the right;
   *  "side-right" mirrors it. */
  layout?: "side" | "side-right";
  /** Text laid over the cover's top-left corner (from md up). */
  overlay?: ReactNode;
  /** Replaces the mouse pointer over the cover with a pill that says this (e.g. "View case"). */
  cursorLabel?: string;
  src: string | null;
  /** Animated cover driven by the card's hover; takes the place of `src`. */
  hoverCover?: HoverCover;
  alt: string;
  aspect: string;
  poster?: string;
  background?: string;
  /** Shown centered on the dark tile while there's no cover image yet. */
  placeholder?: string;
}) {
  const fit = background ? "object-contain" : "object-cover";
  const isSide = layout === "side" || layout === "side-right";
  // Custom cursor: follows the pointer with a light spring; mouse only, so touch never shows it.
  const [pointer, setPointer] = useState(false);
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const sx = useSpring(cx, { stiffness: 600, damping: 40, mass: 0.4 });
  const sy = useSpring(cy, { stiffness: 600, damping: 40, mass: 0.4 });
  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    cx.set(e.clientX - r.left);
    cy.set(e.clientY - r.top);
  };
  const cursorProps = cursorLabel
    ? {
        onPointerEnter: (e: React.PointerEvent<HTMLDivElement>) => {
          if (e.pointerType !== "mouse") return;
          // Start at the pointer instead of sliding in from the corner.
          const r = e.currentTarget.getBoundingClientRect();
          sx.jump(e.clientX - r.left);
          sy.jump(e.clientY - r.top);
          track(e);
          setPointer(true);
        },
        onPointerMove: track,
        onPointerLeave: () => setPointer(false),
      }
    : {};
  return (
    // The cursor pill sits outside the clipped cover, so it can hang past the card's edge instead of being cut off.
    <div {...cursorProps} className={`relative ${cursorLabel && pointer ? "cursor-none" : ""}`}>
      <div
        // @container: overlay text sizes itself in cqw, i.e. in proportion to the cover's width.
        className={`@container relative overflow-hidden rounded-[8px] ${isSide ? "aspect-[16/10] bg-[#1D1D1D] md:aspect-[2/1]" : "bg-[#1a1a1a]"}`}
        style={{ aspectRatio: isSide ? undefined : aspect, backgroundColor: background }}
      >
        {!src && placeholder && (
          <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
            <span className="font-serif text-[22px] leading-[1.25] text-white/70 md:text-[26px]">{placeholder}</span>
          </div>
        )}
        {/* With text over the cover, the artwork shrinks a little and drops below it, running off the
            bottom edge like the reference layout. */}
        {hoverCover === "capybara" && <CapyHoverCover selfHover={false} fill stage={overlay ? { width: 0.86, top: 0.155 } : undefined} />}
        {/* TAP stays whole: it tucks up beside the text (its pieces clear the words) and its bottom edge
            stops just inside the card, so nothing is cropped. */}
        {hoverCover === "tap" && <TapHoverCover selfHover={false} fill stage={overlay ? { width: 0.73, top: 0.1 } : undefined} />}
        {hoverCover === "live" && (
          <LiveHoverCover selfHover={false} fill side={layout === "side"} stage={overlay && layout !== "side" ? { width: 0.8, top: 0.15 } : undefined} />
        )}
        {hoverCover === "alerts" && (
          <AlertsHoverCover
            selfHover={false}
            fill
            side={isSide ? (layout === "side-right" ? "left" : "right") : undefined}
            stage={overlay && !isSide ? { width: 0.8, top: 0.15 } : undefined}
          />
        )}
        {src && !hoverCover && (
          <motion.div
            className="absolute inset-0"
            variants={{ rest: { scale: 1 }, hover: { scale: 1.03 } }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {isVideo(src) ? (
              <video src={src} poster={poster} aria-label={alt} className={`h-full w-full ${fit}`} autoPlay loop muted playsInline />
            ) : (
              <Image src={src} alt={alt} fill sizes="(min-width: 1400px) 1100px, 100vw" className={fit} />
            )}
          </motion.div>
        )}
        {overlay &&
          (layout === "side" ? (
            // Left column, vertically centred, ~4% in from the left edge.
            <div className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden items-center pl-[4cqw] md:flex">{overlay}</div>
          ) : layout === "side-right" ? (
            // Right column, the mirror of "side": ~4% in from the right edge.
            <div className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-[35cqw] items-center pr-[4cqw] md:flex">{overlay}</div>
          ) : (
            // Top-left, like the reference: ~6% in from the left, ~8% down, statement up to ~47% wide.
            <div className="pointer-events-none absolute left-0 top-0 z-20 hidden pl-[6.3cqw] pt-[7.5cqw] md:block">{overlay}</div>
          ))}
      </div>
      <AnimatePresence>
        {cursorLabel && pointer && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 z-30 whitespace-nowrap rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#1c1c1c] shadow-[0_6px_20px_rgba(0,0,0,0.35)]"
            style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {cursorLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export type WorkTag = "products" | "awards" | "creatives";

/** One card in the homepage grid: a product case study, an award, or (later) creative work. */
export type WorkItem = {
  key: string;
  tag: WorkTag;
  title: string;
  /** "TikTok/2024" style; shown as small caps tags on the right. */
  meta: string;
  description?: string;
  cover: string | null;
  hoverCover?: HoverCover;
  coverLayout?: "side" | "side-right";
  poster?: string;
  coverBackground?: string;
  /** Dark-tile label when there's no cover yet. */
  placeholder?: string;
  /** "/work/..." opens in place with the page transition; "https://..." opens in a new tab. */
  href?: string;
  inProgress?: boolean;
};

// "All" (null) shows everything in the original order; the others light up one kind.
// Add { id: "creatives", label: "Creatives", icon: "🎨" } once there are creative projects.
const TAGS: { id: WorkTag | null; label: string; icon: string }[] = [
  { id: null, label: "All", icon: "🌐" },
  { id: "products", label: "Products", icon: "📱" },
  { id: "awards", label: "Awards", icon: "🏆" },
];

// Soft raised pill; the selected one looks pressed in.
const chipRaised =
  "bg-gradient-to-b from-[#262626] to-[#1c1c1c] text-ink shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] hover:from-[#2c2c2c] hover:to-[#212121]";
const chipPressed = "bg-[#101010] text-ink shadow-[inset_0_2px_6px_rgba(0,0,0,0.6),inset_0_-1px_0_rgba(255,255,255,0.06)]";

/** True on touch screens (no hover), where the animated covers play by themselves instead. */
function useNoHover() {
  const [noHover, setNoHover] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setNoHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return noHover;
}

function WorkCard({ item, dimmed }: { item: WorkItem; dimmed: boolean }) {
  // Phones can't hover, so an animated cover plays once most of the card is on screen and resets when it scrolls away.
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.6 });
  const autoPlay = useNoHover() && !!item.hoverCover && inView;
  const tags = item.meta.split("/").join(" · ");
  // Animated covers carry their text in the top-left corner instead of below (from md up; phones
  // keep it under the cover, where there's room): a small label over a large serif statement,
  // then the tags. Sizes are in cqw so the proportions hold at any width.
  const textInCover = !!item.hoverCover;
  // Side layout: a narrower column (~30% of the card) and slightly smaller statement, like the reference.
  const side = item.coverLayout === "side" || item.coverLayout === "side-right";
  const overlay = textInCover ? (
    <div className={side ? "max-w-[31cqw]" : "max-w-[47cqw]"}>
      <h3 className={`${side ? "text-[max(12px,1.1cqw)]" : "text-[max(12px,1.3cqw)]"} font-semibold leading-[1.3] tracking-[-0.01em] text-ink`}>
        {item.title}
        {item.inProgress && <span className="ml-2 font-normal text-subtle">In progress</span>}
      </h3>
      {item.description && (
        <p className={`mt-[0.9cqw] font-serif ${side ? "text-[max(16px,2.2cqw)]" : "text-[max(18px,2.4cqw)]"} leading-[1.05] tracking-[-0.015em] text-ink`}>{item.description}</p>
      )}
      <p className="mt-[1.6cqw] inline-block rounded-[4px] bg-white/[0.07] px-2 py-1 font-mono text-[max(10px,0.85cqw)] uppercase tracking-[0.06em] text-muted">{tags}</p>
    </div>
  ) : undefined;
  const body = (
    <motion.div ref={ref} initial="rest" whileHover="hover" animate={autoPlay ? "hover" : "rest"} className="group">
      <Cover
        overlay={overlay}
        layout={item.coverLayout}
        cursorLabel={item.href?.startsWith("/") ? "View case" : item.inProgress ? "In progress" : undefined}
        src={item.cover}
        hoverCover={item.hoverCover}
        poster={item.poster}
        background={item.coverBackground}
        placeholder={item.placeholder}
        alt={`${item.title} cover`}
        aspect="16 / 10"
      />
      <div className={textInCover ? "md:hidden" : undefined}>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-[22px] leading-[1.3] text-ink md:text-[26px]">
          {item.title}
          {item.inProgress && <span className="ml-2 align-middle font-sans text-[12px] text-subtle">In progress</span>}
          {item.href?.startsWith("http") && (
            <span aria-hidden className="ml-1.5 inline-block font-sans text-[14px] text-subtle transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
              ↗
            </span>
          )}
        </h3>
        <p className="shrink-0 font-mono text-[12px] uppercase tracking-[0.06em] text-subtle">{tags}</p>
      </div>
      {item.description && <p className="mt-1.5 max-w-[620px] text-[15px] leading-[1.45] text-muted md:text-[16px]">{item.description}</p>}
      </div>
    </motion.div>
  );

  const link = !item.href ? (
    body
  ) : item.href.startsWith("/") ? (
    <Link href={item.href} aria-label={`Open ${item.title}`} className="block">
      {body}
    </Link>
  ) : (
    <a href={item.href} target="_blank" rel="noreferrer" aria-label={`${item.title} (opens in a new tab)`} className="block">
      {body}
    </a>
  );

  return (
    <Reveal>
      {/* Dimmed cards fade back while another tag is lit, but stay clickable. */}
      <div className={`transition-[opacity,filter] duration-500 ${dimmed ? "opacity-25 grayscale" : "opacity-100"}`}>{link}</div>
    </Reveal>
  );
}

/**
 * Every project as a wide card, one to a row, with Products / Awards / Creatives tags
 * on top. Picking a tag lights up its cards, moves them to the top, and dims the rest; "All" restores
 * everything in its original order.
 */
export function WorkGrid({ items }: { items: WorkItem[] }) {
  const [active, setActive] = useState<WorkTag | null>(null);
  // A lit tag pulls its cards to the top, keeping each group's own order; no tag keeps the original order.
  const ordered = active ? [...items.filter((i) => i.tag === active), ...items.filter((i) => i.tag !== active)] : items;
  return (
    <>
      {/* Chips only make sense with more than one kind of project in the grid. */}
      {new Set(items.map((i) => i.tag)).size > 1 && (
      <div role="group" aria-label="Highlight projects by type" className="flex flex-wrap gap-2.5">
        {TAGS.map((t) => {
          const empty = t.id !== null && !items.some((i) => i.tag === t.id);
          const on = active === t.id;
          return (
            <button
              key={t.label}
              type="button"
              disabled={empty}
              aria-pressed={on}
              onClick={() => setActive(t.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[14px] transition-[box-shadow,background-color] duration-200 ${
                on ? chipPressed : empty ? `${chipRaised} cursor-default opacity-50 hover:shadow-none` : chipRaised
              }`}
            >
              <span aria-hidden className="text-[16px] leading-none">
                {t.icon}
              </span>
              {t.label}
              {empty && <span className="text-[12px] text-subtle">Soon</span>}
            </button>
          );
        })}
      </div>
      )}
      <div className="grid grid-cols-1 gap-y-16 md:gap-y-28">
        {ordered.map((i) => (
          // `layout` slides each card to its new spot when a tag reorders the grid.
          <motion.div key={i.key} id={`project-${i.key}`} layout transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <WorkCard item={i} dimmed={active !== null && i.tag !== active} />
          </motion.div>
        ))}
      </div>
    </>
  );
}
