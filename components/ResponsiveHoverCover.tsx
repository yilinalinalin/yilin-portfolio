"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * Homepage cover for the TikTok responsive design project.
 *
 * At rest the LIVE console shows at its design size (1440 × 780). On hover the window resizes to the
 * minimum breakpoint (1280 × 680), then opens up to the maximum (1920 × 1080), swapping in the screen
 * designed for each size. Leaving the card resizes it back. The window keeps true proportions between
 * sizes: the 1920-wide screen takes 86% of the tile, the others scale down from that.
 *
 * Screens are rendered from the Figma SVG exports to /public/images/responsive/*.webp.
 */

type Size = "design" | "min" | "max";

const SCREENS: Record<Size, { src: string; w: number; h: number; label: string }> = {
  design: { src: "/images/responsive/design-2.webp", w: 1440, h: 780, label: "Design" },
  min: { src: "/images/responsive/min.webp", w: 1280, h: 680, label: "Min" },
  max: { src: "/images/responsive/max.webp", w: 1920, h: 1080, label: "Max" },
};

/** Share of the stage's width the widest (1920) screen takes. */
const MAX_SHARE = 0.86;

/** Window width as % of the stage, keeping every screen in true proportion to the others; the
 *  stage keeps the 1920 screen's shape, so this works in a cover of any shape. */
function frame(size: Size) {
  const s = SCREENS[size];
  return { width: `${(s.w / SCREENS.max.w) * MAX_SHARE * 100}%`, aspectRatio: s.w / s.h };
}

/** When the window opens up from the minimum to the maximum after hovering starts. */
const MAX_AT = 1300;

const ease = [0.22, 1, 0.36, 1] as const;

export function ResponsiveHoverCover({
  selfHover = true,
  className = "",
}: {
  /** true: reacts to hovering the cover itself. false: follows a parent motion element's "rest" / "hover" variants (the whole work card). */
  selfHover?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const [size, setSize] = useState<Size>("design");

  // Hover: shrink to the minimum, then open up to the maximum and hold. Leaving: back to the design size.
  useEffect(() => {
    if (!active) {
      setSize("design");
      return;
    }
    setSize("min");
    const id = window.setTimeout(() => setSize("max"), MAX_AT);
    return () => window.clearTimeout(id);
  }, [active]);

  const hoverProps = selfHover
    ? { onPointerEnter: () => setActive(true), onPointerLeave: () => setActive(false), onFocus: () => setActive(true), onBlur: () => setActive(false), tabIndex: 0 }
    : {};

  const s = SCREENS[size];

  return (
    <div
      {...hoverProps}
      role="img"
      aria-label="Responsive LIVE console: the screen resizes from its 1440 design to the 1280 minimum and the 1920 maximum layouts"
      className={`absolute inset-0 overflow-hidden bg-[#1D1D1D] outline-none ${className}`}
    >
      {/* Follows the card's own hover: the parent motion element passes "rest" / "hover" down to this. */}
      {!selfHover && (
        <motion.span
          aria-hidden
          className="hidden"
          variants={{ rest: { opacity: 0 }, hover: { opacity: 1 } }}
          onAnimationStart={(def) => setActive(def === "hover")}
        />
      )}

      {/* The browser window, centred a little above the middle to leave room for the size readout. The
          stage is the largest box of the max screen's shape that fits, so wide and tall covers both work. */}
      <div className="absolute inset-x-0 top-0 bottom-[11%] flex items-center justify-center" style={{ containerType: "size" }}>
        <div
          className="relative flex items-center justify-center"
          style={{ width: `min(100cqw, 100cqh * ${SCREENS.max.w / (SCREENS.max.h * 1.04)})`, aspectRatio: `${SCREENS.max.w} / ${SCREENS.max.h * 1.04}` }}
        >
        <motion.div
          className="relative overflow-hidden rounded-[6px] bg-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] ring-1 ring-white/10"
          initial={false}
          animate={frame(size)}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease }}
        >
          {(Object.keys(SCREENS) as Size[]).map((k) => (
            <motion.img
              key={k}
              src={SCREENS[k].src}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-left-top"
              initial={false}
              animate={{ opacity: k === size ? 1 : 0 }}
              transition={{ duration: reduce ? 0.2 : 0.45, ease, delay: k === size && !reduce ? 0.15 : 0 }}
            />
          ))}
        </motion.div>
        </div>
      </div>

      {/* Size readout, like a browser's responsive toolbar. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[5%] flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-1 font-mono text-[11px] tracking-[0.04em] text-white/70 tabular-nums">
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${size === "design" ? "bg-white/40" : "bg-[#25F4EE]"}`} />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={size}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease }}
            >
              {s.label} · {s.w} × {s.h}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </div>
  );
}
