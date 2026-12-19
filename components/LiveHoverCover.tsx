"use client";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * LIVE Diagnosis cover. Hovering plays three beats, like a short product demo:
 *   0. Wireframe 6: a loose stack of LIVE suggestion cards, with the LIVE Moderator's cursor beside them.
 *   1. The "Pin product" card straightens and flies onto the livestream dashboard (Wireframe 7) as the
 *      other cards fall away; a sheen sweeps the screen and the moderator's cursor moves over to
 *      "Pin product No.3" and clicks it.
 *   2. The suggestion tucks back into the dashboard and the product list pops out with No.3 pinned
 *      to the top (Wireframe 8).
 * Leaving the card rewinds to beat 0.
 *
 * Every layer is a bitmap cut from the Figma export (2x, cropped to its content). Each moves inside
 * a full-canvas (1440 × 1024) wrapper, so offsets are in % of the canvas and origins sit on the
 * layer's own centre.
 */

const W = 1440;
const H = 1024;
const DIR = "/images/live-hover";

/** How long beat 1 holds before moving on to beat 2 (ms). */
const BEAT_2_AT = 2300;

type Step = "s0" | "s1" | "s2";

const pctX = (px: number) => `${(px / W) * 100}%`;
const pctY = (px: number) => `${(px / H) * 100}%`;
const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 260, damping: 22, mass: 0.9 } as const;
const pop = { type: "spring", stiffness: 300, damping: 21, mass: 0.85 } as const;
const out = (delay = 0) => ({ duration: 0.3, ease, delay });

// [left, top, width, height] of each bitmap on the canvas.
const BOX = {
  "f-card1": [211, 208, 790, 289],
  "f-card2": [345, 359, 770, 221],
  "f-card3": [441, 449, 770, 231],
  "f-card4": [338, 570, 789, 236],
  "f-cursor": [1092, 603, 189, 76],
  "g-screen": [231, 246, 979, 532],
  "g-suggest": [541, 253, 868, 256],
  "h-panel": [58, 393, 591, 580],
} as const satisfies Record<string, readonly [number, number, number, number]>;
type Src = keyof typeof BOX;

const centre = (src: Src) => {
  const [l, t, w, h] = BOX[src];
  return { x: l + w / 2, y: t + h / 2 };
};

// The dashboard screen, for the sheen.
const SCREEN = { l: 233, t: 248, w: 975, h: 528 };

// Where the white suggestion card sits in Wireframe 7, and the small one it tucks into in Wireframe 8.
const SUGGESTION = { x: 975, y: 384 };
const SUGGESTION_SMALL = { x: 1035, y: 357 };

// The cursor's move from beside the stack (Wireframe 6) to the Pin button (Wireframe 7).
const CURSOR_TO = { x: 1227 - 1092, y: 395 - 603 };

// Beat 0 → 1 for the other three cards: they fall back into the screen and fade, one after another.
// tilt: the angle baked into each card's bitmap.
const OTHERS: { src: Src; tilt: number; drop: { x: number; y: number } }[] = [
  { src: "f-card2", tilt: 4, drop: { x: -20, y: 70 } },
  { src: "f-card3", tilt: -6, drop: { x: 10, y: 80 } },
  { src: "f-card4", tilt: 3, drop: { x: -10, y: 90 } },
];

// The "Pin product" card: straightens out and lands where the dashboard's suggestion card is, same width.
const CARD1_TILT = -9.2;
const card1Variants: Variants = (() => {
  const c = centre("f-card1");
  const landed = { x: pctX(SUGGESTION.x - c.x), y: pctY(SUGGESTION.y - c.y), rotate: -CARD1_TILT, scale: 1 };
  return {
    s0: { x: "0%", y: "0%", rotate: 0, scale: 1, opacity: 1, transition: { ...spring, delay: 0.12 } },
    // A small lift as it's picked out of the stack, then over onto the screen; it hands off to the
    // dashboard's own suggestion card as it lands.
    s1: {
      x: ["0%", pctX(-10), landed.x],
      y: ["0%", pctY(-30), landed.y],
      rotate: [0, -2, landed.rotate],
      scale: [1, 1.04, 1],
      opacity: [1, 1, 1, 0],
      transition: {
        duration: 0.75,
        times: [0, 0.3, 1],
        ease,
        delay: 0.08,
        opacity: { duration: 0.85, times: [0, 0.3, 0.88, 1], delay: 0.08 },
      },
    },
    s2: { ...landed, opacity: 0, transition: { duration: 0 } },
  };
})();

function otherVariants(o: (typeof OTHERS)[number], i: number): Variants {
  const gone = { x: pctX(o.drop.x), y: pctY(o.drop.y), rotate: -o.tilt * 0.5, scale: 0.88, opacity: 0 };
  return {
    s0: { x: "0%", y: "0%", rotate: 0, scale: 1, opacity: 1, transition: { ...spring, delay: 0.16 + i * 0.05 } },
    s1: { ...gone, transition: { duration: 0.45, ease, delay: 0.04 + i * 0.06 } },
    s2: { ...gone, transition: { duration: 0 } },
  };
}

// The dashboard rises in behind the flying card and stays up for beats 1 and 2.
const screenVariants: Variants = {
  s0: { y: pctY(40), scale: 0.92, opacity: 0, transition: out() },
  s1: { y: "0%", scale: 1, opacity: 1, transition: { ...spring, delay: 0.22, opacity: { duration: 0.35, delay: 0.22 } } },
  s2: { y: "0%", scale: 1, opacity: 1, transition: out() },
};

// The dashboard's suggestion card: takes over from the flying card, with a soft pop when the
// cursor clicks Pin; in beat 2 it shrinks back into the small suggestion slot.
const suggestVariants: Variants = (() => {
  const c = centre("g-suggest");
  return {
    s0: { x: "0%", y: "0%", scale: 1, opacity: 0, transition: { duration: 0.2, ease } },
    s1: {
      x: "0%",
      y: "0%",
      scale: [1, 1, 1, 0.985, 1],
      opacity: [0, 1, 1, 1, 1],
      transition: { duration: 1.75, times: [0, 0.08, 0.86, 0.92, 1], delay: 0.7, ease },
    },
    s2: {
      x: pctX(SUGGESTION_SMALL.x - c.x),
      y: pctY(SUGGESTION_SMALL.y - c.y),
      scale: 0.45,
      opacity: 0,
      transition: { duration: 0.45, ease, opacity: { duration: 0.3, delay: 0.12 } },
    },
  };
})();

// The LIVE Moderator's cursor: glides over to the Pin button, then clicks.
const cursorVariants: Variants = {
  s0: { x: "0%", y: "0%", scale: 1, opacity: 1, transition: { ...spring, delay: 0.1 } },
  s1: {
    x: ["0%", "0%", pctX(CURSOR_TO.x), pctX(CURSOR_TO.x)],
    y: ["0%", "0%", pctY(CURSOR_TO.y), pctY(CURSOR_TO.y)],
    scale: [1, 1, 1, 1, 0.84, 1],
    opacity: 1,
    transition: {
      duration: 1.9,
      ease,
      delay: 0.45,
      x: { duration: 1.9, times: [0, 0.05, 0.45, 1], ease, delay: 0.45 },
      y: { duration: 1.9, times: [0, 0.05, 0.45, 1], ease, delay: 0.45 },
      scale: { duration: 1.9, times: [0, 0.45, 0.78, 0.84, 0.88, 0.95], delay: 0.45 },
    },
  },
  s2: { x: pctX(CURSOR_TO.x), y: pctY(CURSOR_TO.y + 14), scale: 1, opacity: 0, transition: { duration: 0.3, ease } },
};

// Beat 2: the product list pops out of the dashboard's own list, with the pinned product on top.
const panelVariants: Variants = (() => {
  const hidden = { x: pctX(55), y: pctY(-30), scale: 0.66, rotate: -2, opacity: 0 };
  return {
    s0: { ...hidden, transition: out() },
    s1: { ...hidden, transition: out() },
    s2: { x: "0%", y: "0%", scale: 1, rotate: 0, opacity: 1, transition: { ...pop, delay: 0.3, opacity: { duration: 0.2, delay: 0.3 } } },
  };
})();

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

/** A soft diagonal light band that crosses the dashboard once each time it changes. */
function Sheen({ step }: { step: Step }) {
  return (
    <div
      className="pointer-events-none absolute overflow-hidden rounded-[4px]"
      style={{ left: pctX(SCREEN.l), top: pctY(SCREEN.t), width: pctX(SCREEN.w), height: pctY(SCREEN.h), zIndex: 3 }}
    >
      <AnimatePresence>
        {step !== "s0" && (
          <motion.div
            key={step}
            className="absolute inset-y-[-20%] w-[38%] -skew-x-[18deg]"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.28) 45%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0.28) 55%, transparent)" }}
            initial={{ left: "-45%", opacity: 0 }}
            animate={{ left: "115%", opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.9, ease: [0.45, 0, 0.25, 1], delay: step === "s1" ? 0.4 : 0.1 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Side layout panel (md up): top 6%, right 4%, bottom 6%, left 40% of the card, borderless.
// The artwork inside is drawn 10% wider than the panel (the canvas edges are mostly empty).
const SIDE_PANEL = "md:inset-[6%_4%_6%_40%] md:overflow-visible md:bg-transparent";
const SIDE_CANVAS = "md:mx-[-5%] md:w-[110%]";

export function LiveHoverCover({
  selfHover = true,
  fill = false,
  stage,
  side = false,
  className = "",
}: {
  /** With fill, from md up: the canvas sits in a panel on the right ~half of the
   *  parent, leaving a left column for text. Phones: full width, centred vertically. */
  side?: boolean;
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
      aria-label="LIVE Diagnosis: a suggestion card lands on the livestream dashboard, the moderator pins the product, and the product list updates"
      className={`overflow-hidden bg-[#1D1D1D] outline-none ${fill ? `absolute inset-0 flex items-center ${stage ? "md:items-start" : ""}` : "relative"} ${side ? SIDE_PANEL : ""} ${className}`}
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
        className={`relative mx-auto w-full shrink-0 ${stage ? "md:mt-[var(--stage-top)] md:w-[var(--stage-w)]" : ""} ${side ? SIDE_CANVAS : ""}`}
        // % margins resolve against the parent's width.
        style={{ aspectRatio: `${W} / ${H}`, ...(stage ? { "--stage-w": `${stage.width * 100}%`, "--stage-top": `${stage.top * 100}%` } : {}) } as React.CSSProperties}
        initial={false}
        animate={step}
      >
        {/* Beats 1–2: the dashboard, its suggestion card, and the product list. */}
        <Layer src="g-screen" variants={v(screenVariants)} z={1} />
        {(!reduce || step === "s0") && <Sheen step={step} />}
        <Layer src="g-suggest" variants={v(suggestVariants)} z={4} />
        <Layer src="h-panel" variants={v(panelVariants)} z={5} />

        {/* Beat 0: the stack of suggestion cards; the Pin card flies onto the dashboard. */}
        {OTHERS.map((o, i) => (
          <Layer key={o.src} src={o.src} variants={v(otherVariants(o, i))} z={6 + i} />
        ))}
        <Layer src="f-card1" variants={v(card1Variants)} z={5} />
        <Layer src="f-cursor" variants={v(cursorVariants)} z={10} />
      </motion.div>
    </div>
  );
}
