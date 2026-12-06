"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BURN_BG as BG, createBurnHole } from "./burnHole";

/** sessionStorage flag: the opening plays once per browser session, not on every return to the homepage. */
export const OPENING_KEY = "opening-played";

/** The line that fills in while the page loads. */
const ROLE = "Product Designer";
/** The loading count never finishes faster than this, so the lines have time to draw. */
const MIN_LOAD_MS = 1700;
/** If the page still hasn't finished loading by now, open anyway. */
const MAX_WAIT_MS = 5000;
/** A short beat on 100% before the hole opens. */
const HOLD_MS = 280;
/** How long the glittering hole takes to swallow the screen. */
const REVEAL_MS = 1900;

const ease = [0.22, 1, 0.36, 1] as const;

type Phase = "loading" | "reveal" | "done";

/**
 * The homepage opening. A dark loading screen where thin construction lines draw themselves and the
 * title fills in with the loading progress; then a ragged, glittering hole opens from the middle
 * and grows until the page is fully revealed.
 *
 * It tells the rest of the page where it is through <html data-opening="loading | reveal | done">,
 * which globals.css uses to hold the hero back and slide it in as the hole opens.
 */
export function Opening() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [pct, setPct] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    let played = false;
    try {
      played = !!sessionStorage.getItem(OPENING_KEY);
    } catch {}
    if (played || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset.opening = "done";
      setPhase("done");
      return;
    }
    root.dataset.opening = "loading";

    const hole = createBurnHole(canvasRef.current!);
    const size = hole.resize;
    window.addEventListener("resize", size);

    let loaded = document.readyState === "complete";
    const onLoad = () => (loaded = true);
    window.addEventListener("load", onLoad);
    const draw = hole.draw;

    const t0 = performance.now();
    let revealAt = 0;
    let revealing = false;
    let lastPct = -1;
    let raf = 0;
    const tick = (now: number) => {
      if (!revealAt) {
        const el = now - t0;
        // Counts with time but waits at 90% until the page's own images and fonts are in.
        const p = Math.min(loaded || el > MAX_WAIT_MS ? 1 : 0.9, el / MIN_LOAD_MS);
        const n = Math.round(p * 100);
        if (n !== lastPct) setPct((lastPct = n));
        if (p >= 1) revealAt = now + HOLD_MS;
      } else if (now >= revealAt) {
        if (!revealing) {
          revealing = true;
          root.dataset.opening = "reveal";
          setPhase("reveal");
        }
        const t = Math.min(1, (now - revealAt) / REVEAL_MS);
        draw(t, (now - revealAt) / 1000);
        if (t >= 1) {
          try {
            sessionStorage.setItem(OPENING_KEY, "1");
          } catch {}
          root.dataset.opening = "done";
          setPhase("done");
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("load", onLoad);
      // Never leave the page hidden or scroll-locked if the opening is torn down midway.
      root.dataset.opening = "done";
    };
  }, []);

  if (phase === "done") return null;

  const shown = Math.round((pct / 100) * ROLE.length);
  const out = phase === "reveal";
  // Lines draw in turn while loading and fade as the hole opens.
  const line = (delay: number, duration = 1.1) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: out ? 0 : 1 },
    transition: {
      pathLength: { duration, delay, ease },
      opacity: out ? { duration: 0.7 } : { duration: 0.2, delay },
    },
  });

  return (
    <div
      aria-hidden
      className="opening-overlay fixed inset-0 z-[95] text-white"
      // Solid until the canvas takes over painting the dark (and the hole in it).
      style={{ backgroundColor: phase === "loading" ? BG : "transparent" }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Construction lines, like the under-drawing of a composition */}
      <svg className="absolute inset-0 h-full w-full" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1">
        <motion.line x1="25%" y1="20%" x2="52%" y2="20%" {...line(0.15)} />
        <motion.line x1="62%" y1="64%" x2="88%" y2="64%" {...line(0.35)} />
        <motion.line x1="75%" y1="64%" x2="75%" y2="92%" {...line(0.55)} />
        <motion.line x1="38%" y1="8%" x2="38%" y2="34%" {...line(0.7)} />
        <motion.circle cx="52%" cy="-18%" r="46%" {...line(0.45, 1.6)} />
        <motion.rect x="25%" y="20%" width="28" height="28" {...line(0.9, 0.8)} />
        <motion.rect x="70%" y="76%" width="18" height="18" {...line(1.05, 0.8)} />
      </svg>

      {/* Title: the name, with the role filling in as the page loads */}
      <motion.div
        className="absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: out ? 0 : 1 }}
        transition={{ duration: out ? 0.6 : 0.8, delay: out ? 0.15 : 0.3 }}
      >
        <p className="font-serif text-[26px] leading-[1.1] md:text-[32px]">Yilin Wang</p>
        <p className="mt-1 whitespace-pre font-serif text-[26px] leading-[1.1] md:text-[32px]">
          {ROLE.slice(0, shown)}
          <span className="font-sans font-light italic text-white/35">{"/".repeat(Math.min(3, ROLE.length - shown))}</span>
        </p>
        <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.06em] text-white/45">
          Loading <span className="tabular-nums">{String(pct).padStart(3, "0")}</span>
        </p>
      </motion.div>
    </div>
  );
}
