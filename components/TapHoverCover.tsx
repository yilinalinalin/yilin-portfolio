"use client";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * TAP Product Selection Pool cover. Hovering plays three beats, like a short product demo:
 *   0. Wireframe 3: an empty, outlined product pool with three products floating around it.
 *   1. The products get "selected" and drop into the pool; a sheen sweeps the frame as it fills in
 *      as the Opportunity Product Pool (Wireframe 4), then its category menu and filters panel slide up.
 *   2. A second sheen turns it into the Pick-up Product Pool (Wireframe 5), and its three dialogs
 *      pop in one after another.
 * Leaving the card rewinds to beat 0.
 *
 * Every layer is a bitmap cut from the Figma export (2x, cropped to its content). Each moves inside
 * a full-canvas (1440 × 1024) wrapper, so offsets are in % of the canvas and origins sit on the
 * layer's own centre.
 */

const W = 1440;
const H = 1024;
const DIR = "/images/tap-hover";

/** How long beat 1 holds before moving on to beat 2 (ms). */
const BEAT_2_AT = 2300;

type Step = "s0" | "s1" | "s2";

const pctX = (px: number) => `${(px / W) * 100}%`;
const pctY = (px: number) => `${(px / H) * 100}%`;
const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 260, damping: 22, mass: 0.9 } as const;
const pop = { type: "spring", stiffness: 340, damping: 20, mass: 0.8 } as const;
const out = (delay = 0) => ({ duration: 0.3, ease, delay });

// [left, top, width, height] of each bitmap on the canvas.
const BOX = {
  "c-frame": [300, 197, 839, 630],
  "c-lipstick": [1060, 71, 187, 273],
  "c-lipstick-pill": [1195, 259, 76, 50],
  "c-airpods": [164, 630, 208, 154],
  "c-airpods-pill": [159, 740, 76, 50],
  "c-aesop": [1092, 589, 156, 323],
  "c-aesop-pill": [1216, 763, 76, 50],
  "d-screen": [301, 197, 839, 630],
  "d-category": [121, 413, 417, 274],
  "d-filters": [871, 279, 569, 745],
  "e-screen": [266, 164, 909, 697],
  "e-select": [62, 455, 479, 495],
  "e-commission": [1006, 65, 434, 368],
  "e-success": [1087, 609, 292, 302],
} as const satisfies Record<string, readonly [number, number, number, number]>;
type Src = keyof typeof BOX;

const centre = (src: Src) => {
  const [l, t, w, h] = BOX[src];
  return { x: l + w / 2, y: t + h / 2 };
};

// The product pool frame shared by all three wireframes.
const FRAME = { l: 302, t: 198, w: 837, h: 628 };

// Beat 0 → 1: each product drops into an empty slot of the pool's grid, its "Select" pill with it.
const PRODUCTS: { src: Src; pill: Src; slot: { x: number; y: number }; spin: number }[] = [
  { src: "c-airpods", pill: "c-airpods-pill", slot: { x: 549, y: 700 }, spin: 8 },
  { src: "c-lipstick", pill: "c-lipstick-pill", slot: { x: 1043, y: 495 }, spin: -14 },
  { src: "c-aesop", pill: "c-aesop-pill", slot: { x: 918, y: 700 }, spin: 10 },
];

function productVariants(src: Src, slot: { x: number; y: number }, spin: number, i: number): Variants {
  const c = centre(src);
  const shown = { x: "0%", y: "0%", scale: 1, rotate: 0, opacity: 1 };
  const dropped = { x: pctX(slot.x - c.x), y: pctY(slot.y - c.y), scale: 0.3, rotate: spin, opacity: 0 };
  return {
    s0: { ...shown, transition: { ...spring, delay: 0.1 + i * 0.05 } },
    // A small lift first, as if picked up, then into the slot.
    s1: {
      x: ["0%", "0%", dropped.x],
      y: ["0%", pctY(-24), dropped.y],
      scale: [1, 1.06, 0.3],
      rotate: [0, -spin * 0.3, spin],
      opacity: [1, 1, 0],
      transition: { duration: 0.62, times: [0, 0.3, 1], ease, delay: 0.12 + i * 0.07 },
    },
    s2: { ...dropped, transition: { duration: 0 } },
  };
}

function pillVariants(pill: Src, product: Src, slot: { x: number; y: number }, i: number): Variants {
  const c = centre(product);
  return {
    s0: { x: "0%", y: "0%", scale: 1, opacity: 1, transition: { ...spring, delay: 0.1 + i * 0.05 } },
    // Pressed, then carried off with its product.
    s1: {
      x: ["0%", "0%", "0%", pctX(slot.x - c.x)],
      y: ["0%", "0%", pctY(-24), pctY(slot.y - c.y)],
      scale: [1, 0.86, 1.08, 0.3],
      opacity: [1, 1, 1, 0],
      transition: { duration: 0.74, times: [0, 0.12, 0.35, 1], ease, delay: i * 0.07 },
    },
    s2: { opacity: 0, transition: { duration: 0 } },
  };
}

// The pool itself: wireframe → Opportunity Product Pool → Pick-up Product Pool.
const frameVariants: Variants = {
  s0: { opacity: 1, scale: 1, transition: { duration: 0.35, ease } },
  s1: { opacity: 0, scale: 1.01, transition: { duration: 0.35, ease, delay: 0.62 } },
  s2: { opacity: 0, transition: { duration: 0 } },
};
const screen4Variants: Variants = {
  s0: { opacity: 0, scale: 0.985, transition: out() },
  s1: { opacity: 1, scale: 1, transition: { duration: 0.5, ease, delay: 0.55 } },
  s2: { opacity: 0, scale: 1.01, transition: { duration: 0.4, ease, delay: 0.3 } },
};
const screen5Variants: Variants = {
  s0: { opacity: 0, scale: 0.985, transition: out() },
  s1: { opacity: 0, scale: 0.985, transition: out() },
  s2: { opacity: 1, scale: 1, transition: { duration: 0.5, ease, delay: 0.25 } },
};

/** Panel that slides in from an offset (canvas px) during `on`, and back out otherwise. */
function panelVariants(on: Step, from: { x?: number; y?: number; rotate?: number; scale?: number }, delay: number): Variants {
  const hidden = { x: pctX(from.x ?? 0), y: pctY(from.y ?? 0), rotate: from.rotate ?? 0, scale: from.scale ?? 0.92, opacity: 0 };
  const shown = { x: "0%", y: "0%", rotate: 0, scale: 1, opacity: 1 };
  const v: Variants = {};
  for (const s of ["s0", "s1", "s2"] as const) {
    v[s] = s === on ? { ...shown, transition: { ...pop, delay, opacity: { duration: 0.2, delay } } } : { ...hidden, transition: out() };
  }
  return v;
}

// Reduced motion: the same three beats, as plain crossfades.
function fadeOnly(v: Variants): Variants {
  const r: Variants = {};
  for (const [k, def] of Object.entries(v)) {
    const o = (def as { opacity?: number | number[] }).opacity;
    const end = Array.isArray(o) ? o[o.length - 1] : (o ?? 1);
    r[k] = { opacity: end, transition: { duration: 0.3 } };
  }
  return r;
}

function Layer({ src, variants, z }: { src: Src; variants: Variants; z: number }) {
  const [l, t, w, h] = BOX[src];
  const c = centre(src);
  return (
    <motion.div
      variants={variants}
      className="pointer-events-none absolute inset-0"
      style={{ originX: c.x / W, originY: c.y / H, zIndex: z }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${DIR}/${src}.webp`}
        alt=""
        draggable={false}
        decoding="async"
        className="absolute max-w-none select-none"
        style={{ left: pctX(l), top: pctY(t), width: pctX(w), height: pctY(h) }}
      />
    </motion.div>
  );
}

/** A soft diagonal light band that crosses the pool frame once each time the screen changes. */
function Sheen({ step }: { step: Step }) {
  return (
    <div
      className="pointer-events-none absolute overflow-hidden rounded-[6px]"
      style={{ left: pctX(FRAME.l), top: pctY(FRAME.t), width: pctX(FRAME.w), height: pctY(FRAME.h), zIndex: 9 }}
    >
      <AnimatePresence>
        {step !== "s0" && (
          <motion.div
            key={step}
            className="absolute inset-y-[-20%] w-[38%] -skew-x-[18deg]"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.32) 45%, rgba(255,255,255,0.5) 50%, rgba(255,255,255,0.32) 55%, transparent)" }}
            initial={{ left: "-45%", opacity: 0 }}
            animate={{ left: "115%", opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.9, ease: [0.45, 0, 0.25, 1], delay: step === "s1" ? 0.45 : 0.15 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export function TapHoverCover({
  selfHover = true,
  fill = false,
  stage,
  className = "",
}: {
  /** true: reacts to hovering the cover itself. false: follows a parent motion element's "rest" / "hover" variants (e.g. the whole work card). */
  selfHover?: boolean;
  /** Fill a positioned parent of any shape: the canvas spans the full width, centred, with the overflow cropped. */
  fill?: boolean;
  /** With fill, from md up: the canvas's width (fraction of the parent) and its top offset (fraction of
   *  the parent's width), centred horizontally, so text can sit above it. Phones (text under
   *  the card) and the default: full width, centred vertically. */
  stage?: { width: number; top: number };
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const [step, setStep] = useState<Step>("s0");

  // Hover starts the sequence; beat 2 follows on a timer; leaving rewinds.
  useEffect(() => {
    if (!active) {
      setStep("s0");
      return;
    }
    setStep("s1");
    const id = window.setTimeout(() => setStep("s2"), BEAT_2_AT);
    return () => window.clearTimeout(id);
  }, [active]);

  const v = (x: Variants) => (reduce ? fadeOnly(x) : x);

  const hoverProps = selfHover
    ? { onPointerEnter: () => setActive(true), onPointerLeave: () => setActive(false), onFocus: () => setActive(true), onBlur: () => setActive(false), tabIndex: 0 }
    : {};

  return (
    <div
      {...hoverProps}
      role="img"
      aria-label="TAP Product Selection Pool: products dropping into the pool, then the Opportunity and Pick-up product pool screens"
      className={`overflow-hidden bg-[#1D1D1D] outline-none ${fill ? `absolute inset-0 flex items-center ${stage ? "md:items-start" : ""}` : "relative"} ${className}`}
      style={fill ? undefined : { aspectRatio: `${W} / ${H}` }}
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
      <motion.div
        // With fill, the whole canvas fits inside a 16:10 card (87% of its width) instead of being cropped.
        className={`relative mx-auto ${fill ? "w-[87%]" : "w-full"} shrink-0 ${stage ? "md:mt-[var(--stage-top)] md:w-[var(--stage-w)]" : ""}`}
        // % margins resolve against the parent's width.
        style={{ aspectRatio: `${W} / ${H}`, ...(stage ? { "--stage-w": `${stage.width * 100}%`, "--stage-top": `${stage.top * 100}%` } : {}) } as React.CSSProperties}
        initial={false}
        animate={step}
      >
        {/* Beat 2 sits at the back so its success card tucks under the screen, as in the design. */}
        <Layer src="e-success" variants={v(panelVariants("s2", { x: 60, y: 50, rotate: 4 }, 0.85))} z={1} />
        <Layer src="e-screen" variants={v(screen5Variants)} z={2} />
        <Layer src="e-select" variants={v(panelVariants("s2", { x: -70, y: 60, rotate: -3 }, 0.55))} z={4} />
        <Layer src="e-commission" variants={v(panelVariants("s2", { x: 60, y: -50, rotate: 3 }, 0.7))} z={4} />

        {/* Beat 1 */}
        <Layer src="d-screen" variants={v(screen4Variants)} z={3} />
        <Layer src="d-category" variants={v(panelVariants("s1", { x: -60, y: 30 }, 0.95))} z={5} />
        <Layer src="d-filters" variants={v(panelVariants("s1", { y: 90, scale: 0.96 }, 1.08))} z={5} />

        {/* Beat 0 */}
        <Layer src="c-frame" variants={v(frameVariants)} z={6} />
        {PRODUCTS.map((p, i) => (
          <Layer key={p.src} src={p.src} variants={v(productVariants(p.src, p.slot, p.spin, i))} z={7} />
        ))}
        {PRODUCTS.map((p, i) => (
          <Layer key={p.pill} src={p.pill} variants={v(pillVariants(p.pill, p.src, p.slot, i))} z={8} />
        ))}

        {(!reduce || step === "s0") && <Sheen step={step} />}
      </motion.div>
    </div>
  );
}
