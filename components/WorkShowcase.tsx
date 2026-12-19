"use client";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { TransitionLink as Link } from "./PageTransition";
import { Cover, type WorkItem } from "./ProjectRow";
import styles from "./WorkShowcase.module.css";

/**
 * The homepage projects, laid out like an agency "Our work" reel:
 * - From md up, one sticky column on the left holds the sentence for the group of the project in view,
 *   that project's name, its description and its tag; every cover scrolls past in one column on the
 *   right, evenly spaced, with no break between groups. Whichever cover sits nearest the middle of the
 *   screen is the active one: it shows at full strength, the others dim, and the left column swaps to
 *   its words. Crossing into the next group swaps the sentence with the same word-by-word reveal.
 * - Phones: each group's sentence, then each cover with its words underneath, in order.
 */

const ease = [0.22, 1, 0.36, 1] as const;

/** The section sentence: each word slides up from behind its own mask, one after another. */
function RevealTitle({ text, id, className = "" }: { text: string; id?: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px -15% 0px" });
  const reduce = useReducedMotion();
  const words = text.replace("0 to 1.", "0\u00a0to\u00a01.").split(" ");
  return (
    <h2 ref={ref} id={id} aria-label={text} className={`${styles.statement} ${className}`}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: "110%", opacity: 0 }}
            animate={inView ? { y: "0%", opacity: 1 } : undefined}
            transition={{ duration: 0.9, ease, delay: 0.05 + i * 0.045 }}
          >
            {w}
            {i < words.length - 1 ? "\u00a0" : ""}
          </motion.span>
        </span>
      ))}
    </h2>
  );
}

/** Tag line, "TikTok/2024" → "TikTok · 2024". */
const tags = (meta: string) => meta.split("/").join(" · ");

function statusFor(item: WorkItem) {
  return item.inProgress ? (item.progressLabel ?? "In progress") : undefined;
}

/** A cover on the right; dims while another project is the active one. */
function ShowcaseCover({ item, active }: { item: WorkItem; active: boolean }) {
  // Pointer position over the cover, for the glass rim's light (CSS variables, no re-render).
  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--rx", `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty("--ry", `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  const cover = (
    <motion.div
      initial="rest"
      whileHover="hover"
      onPointerEnter={track}
      onPointerMove={track}
      className="rim-host transition-[opacity,filter] duration-300 ease-out md:data-[dim=true]:opacity-45 md:data-[dim=true]:saturate-50"
      data-dim={!active}
    >
      <Cover
        cursorLabel={item.href?.startsWith("/") ? "View case" : statusFor(item)}
        src={item.cover}
        hoverCover={item.hoverCover}
        poster={item.poster}
        background={item.coverBackground}
        placeholder={item.placeholder}
        alt={`${item.title} cover`}
        aspect="179 / 100"
        zoom={item.coverZoom}
        rim
      />
    </motion.div>
  );

  return item.href?.startsWith("/") ? (
    <Link href={item.href} aria-label={`Open ${item.title}`} className="block">
      {cover}
    </Link>
  ) : (
    cover
  );
}

function ProjectCopy({ item }: { item: WorkItem }) {
  const status = statusFor(item);
  return (
    <div className={styles.copy}>
      <h3 className={styles.title}>{item.title}</h3>
      {item.description && <p className={styles.description}>{item.description}</p>}
      <div className={styles.info}>
        <span className={styles.meta}>{tags(item.meta)}</span>
        {status ? (
          <span className={styles.meta}>{status}</span>
        ) : item.href ? (
          <Link href={item.href} className={styles.link} aria-label={`View ${item.title} case`}>
            View case
            <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M1.5 10.5 10.5 1.5M2 1.5h8.5V10" />
            </svg>
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export type ShowcaseGroup = { id: string; title: string; items: WorkItem[] };

export function WorkShowcase({ groups }: { groups: ShowcaseGroup[] }) {
  // Every project in order, each tagged with its group.
  const all = groups.flatMap((g, gi) => g.items.map((item) => ({ item, group: gi })));
  const [active, setActive] = useState(0);
  const current = all[active] ?? all[0];
  const item = current.item;
  const group = groups[current.group];
  const reduce = useReducedMotion();

  // The active project is the cover whose centre is nearest the middle of the screen. Measured on every
  // scroll frame, so it flips at the same point scrolling down or back up, however fast the scroll.
  const covers = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      // Tall displays can show several covers. Keep the first active
      // when it lands, even if two more already fit below it.
      const first = covers.current[0];
      const mid = Math.min(window.innerHeight / 2, first ? first.offsetHeight * 0.85 + 72 : Infinity);
      let best = 0;
      let bestDist = Infinity;
      covers.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setActive(best);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      cancelAnimationFrame(frame);
    };
  }, [all.length]);

  return (
    <section aria-label="Selected work" className={styles.grid}>
      <div className={styles.desktop} data-details="head">
        <div className={styles.column}>
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={group.id} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.14 } }}>
                <RevealTitle text={group.title} id={`group-${group.id}`} />
              </motion.div>
            </AnimatePresence>
          </div>
          <div aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.32, ease } }}
                exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0 : 0.14 } }}
              >
                <ProjectCopy item={item} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className={styles.stack}>
        {all.map(({ item: it, group: gi }, i) => (
          <div key={it.key} id={`project-${it.key}`} data-details={i > 0 ? "tail" : undefined}>
            {(i === 0 || all[i - 1].group !== gi) && (
              <div className={styles.mobile} data-details={i === 0 ? "head" : undefined}>
                <RevealTitle text={groups[gi].title} />
              </div>
            )}
            <div data-lead-slot={i === 0 ? "" : undefined} ref={(el) => { covers.current[i] = el; }}>
              <div data-lead-art={i === 0 ? "" : undefined}>
                <ShowcaseCover item={it} active={i === active} />
              </div>
            </div>
            <div className={styles.mobile} data-details={i === 0 ? "tail" : undefined}>
              <ProjectCopy item={it} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
