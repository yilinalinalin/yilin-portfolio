"use client";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * Alerts Center cover. Hovering plays three beats, like a short product demo:
 *   0. Wireframe 9: a lock screen (a faint dot grid on its glass) with a "Nike AJ Price Drop!" notification.
 *   1. The notification is tapped and flies up into the price-drop card as the app's "Your saved"
 *      screen springs in (Wireframe 10); a sheen sweeps the screen, the tab bar slides up and two
 *      saved products pop out as bubbles beside it.
 *   2. The bubbles drop into the Saved tab, which gives a little bump, and a "9" badge pops on it
 *      (Wireframe 11), like the reference recording.
 * Leaving the card rewinds to beat 0.
 *
 * Every layer is a bitmap cut from the Figma export (2x, cropped to its content). Each moves inside
 * a full-canvas (1440 × 1024) wrapper, so offsets are in % of the canvas and origins sit on the
 * layer's own centre.
 */

const W = 1440;
const H = 1024;
const DIR = "/images/alerts-hover";

/** How long beat 1 holds before moving on to beat 2 (ms). */
const BEAT_2_AT = 2400;

type Step = "s0" | "s1" | "s2";

const pctX = (px: number) => `${(px / W) * 100}%`;
const pctY = (px: number) => `${(px / H) * 100}%`;
const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 260, damping: 22, mass: 0.9 } as const;
const pop = { type: "spring", stiffness: 340, damping: 18, mass: 0.7 } as const;
const out = (delay = 0) => ({ duration: 0.3, ease, delay });

// [left, top, width, height] of each bitmap on the canvas. The lock-screen phone runs off the top
// of the Figma frame and the app screen off its bottom, so their bitmaps extend past the canvas
// (the card crops them).
const BOX = {
  "a-phone": [435, -379, 571, 1236],
  "a-notif": [319, 406, 801, 262],
  "b-screen": [199, 146, 749, 1154],
  "b-card": [658, 125, 682, 242],
  "b-icons": [794, 681, 160, 46],
  "b-bookmark": [1030, 683, 34, 44],
  "b-shoe": [1070, 510, 108, 107],
  "b-bag": [1172, 592, 96, 95],
  "c-badge": [1065, 658, 36, 36],
} as const satisfies Record<string, readonly [number, number, number, number]>;
type Src = keyof typeof BOX;

const centre = (src: Src) => {
  const [l, t, w, h] = BOX[src];
  return { x: l + w / 2, y: t + h / 2 };
};

// The app screen, for the sheen.
const SCREEN = { l: 201, t: 148, w: 745, h: 1150 };

// The notification: pressed, then lifted up into the price-drop card, shrinking to its width.
const notifVariants: Variants = (() => {
  const n = centre("a-notif");
  const c = centre("b-card");
  const landed = { x: pctX(c.x - n.x), y: pctY(c.y - n.y), scale: 682 / 801 };
  return {
    s0: { x: "0%", y: "0%", scale: 1, opacity: 1, transition: { ...spring, delay: 0.1 } },
    s1: {
      x: ["0%", "0%", landed.x],
      y: ["0%", "0%", landed.y],
      scale: [1, 0.95, landed.scale],
      opacity: [1, 1, 1, 0],
      transition: {
        duration: 0.8,
        times: [0, 0.18, 1],
        ease,
        opacity: { duration: 0.85, times: [0, 0.2, 0.8, 1] },
      },
    },
    s2: { ...landed, opacity: 0, transition: { duration: 0 } },
  };
})();

// The lock screen steps back as the app opens.
const lockVariants: Variants = {
  s0: { scale: 1, opacity: 1, transition: { duration: 0.4, ease, delay: 0.05 } },
  s1: { scale: 1.04, opacity: 0, transition: { duration: 0.4, ease, delay: 0.15 } },
  s2: { scale: 1.04, opacity: 0, transition: { duration: 0 } },
};

// The "Your saved" screen rises in and stays for beats 1 and 2.
const screenVariants: Variants = {
  s0: { y: pctY(70), scale: 0.94, opacity: 0, transition: out() },
  s1: { y: "0%", scale: 1, opacity: 1, transition: { ...spring, delay: 0.25, opacity: { duration: 0.3, delay: 0.25 } } },
  s2: { y: "0%", scale: 1, opacity: 1, transition: out() },
};

// The price-drop card takes over from the flying notification as it lands.
const cardVariants: Variants = {
  s0: { scale: 0.96, opacity: 0, transition: { duration: 0.2, ease } },
  s1: { scale: [0.96, 1.02, 1], opacity: 1, transition: { duration: 0.45, ease, delay: 0.62, opacity: { duration: 0.12, delay: 0.62 } } },
  s2: { scale: 1, opacity: 1, transition: out() },
};

// The tab bar is a frosted-glass pill in Figma: a background blur (radius ~145) over a 4% black fill,
// which an SVG export can't carry, so it's rebuilt here with a CSS backdrop blur. Figma's blur radius
// is about twice CSS's, so ~72 canvas px, given in cqw (the card is the container): the canvas is
// the full card width on phones and 61.6% of it in the side layout.
const NAV = { x: 732, y: 650, w: 398.538, h: 108.692 };

function Glass({ variants, side }: { variants: Variants; side: boolean }) {
  return (
    <motion.div
      variants={variants}
      className={`pointer-events-none absolute rounded-full bg-black/[0.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] [backdrop-filter:blur(5cqw)] ${side ? "md:[backdrop-filter:blur(3.1cqw)]" : ""}`}
      style={{ left: pctX(NAV.x), top: pctY(NAV.y), width: pctX(NAV.w), height: pctY(NAV.h), zIndex: 4 }}
    />
  );
}

// Tab bar slides up after the screen.
const navVariants: Variants = {
  s0: { y: pctY(40), opacity: 0, transition: out() },
  s1: { y: "0%", opacity: 1, transition: { ...spring, delay: 0.55, opacity: { duration: 0.25, delay: 0.55 } } },
  s2: { y: "0%", opacity: 1, transition: out() },
};

// The Saved tab icon: arrives with the bar, then bumps as the bubbles land in it.
const bookmarkVariants: Variants = {
  s0: { y: pctY(40), rotate: 0, scale: 1, opacity: 0, transition: out() },
  s1: { y: "0%", rotate: 0, scale: 1, opacity: 1, transition: { ...spring, delay: 0.55, opacity: { duration: 0.25, delay: 0.55 } } },
  s2: {
    y: "0%",
    rotate: [0, -14, 9, 0],
    scale: [1, 1.18, 0.96, 1],
    opacity: 1,
    transition: { duration: 0.42, ease: "easeOut", delay: 0.36 },
  },
};

// Saved products: pop out beside the tab bar, then (beat 2) dive into the Saved tab and vanish,
// like the reference recording.
const BOOKMARK = centre("b-bookmark");
function bubbleVariants(src: Src, i: number): Variants {
  const c = centre(src);
  const into = { x: pctX(BOOKMARK.x - c.x), y: pctY(BOOKMARK.y - c.y) };
  return {
    s0: { x: "0%", y: pctY(30), scale: 0, opacity: 0, transition: { duration: 0.2, ease } },
    s1: {
      x: "0%",
      y: "0%",
      scale: [0, 1.14, 1],
      opacity: 1,
      transition: { duration: 0.5, ease, delay: 0.95 + i * 0.12, opacity: { duration: 0.12, delay: 0.95 + i * 0.12 } },
    },
    s2: {
      x: ["0%", pctX(4), into.x],
      y: ["0%", pctY(-14), into.y],
      scale: [1, 1.05, 0.15],
      opacity: [1, 1, 1, 0],
      transition: {
        duration: 0.42,
        times: [0, 0.25, 1],
        ease: [0.5, 0, 0.75, 0],
        delay: i * 0.07,
        opacity: { duration: 0.42, times: [0, 0.25, 0.85, 1], delay: i * 0.07 },
      },
    },
  };
}

// The "9" badge on the Saved tab.
const badgeVariants: Variants = {
  s0: { scale: 0, opacity: 0, transition: { duration: 0.15 } },
  s1: { scale: 0, opacity: 0, transition: { duration: 0.15 } },
  s2: { scale: 1, opacity: 1, transition: { ...pop, delay: 0.46, opacity: { duration: 0.1, delay: 0.46 } } },
};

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

// The lock screen's glass (Wireframe 9's phone rect), filled with a faint dot grid that fades out
// toward the edges. Drawn in canvas units so it scales with everything else.
const LOCK = { x: 437.5, y: -376.5, w: 565.664, h: 1231, r: 72.79 };
const DOT_GAP = 18;

function LockDots({ variants }: { variants: Variants }) {
  return (
    <motion.div variants={variants} className="pointer-events-none absolute inset-0" style={{ originX: (LOCK.x + LOCK.w / 2) / W, originY: 0.5, zIndex: 1 }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <pattern id="alerts-dots" width={DOT_GAP} height={DOT_GAP} patternUnits="userSpaceOnUse" x={LOCK.x + 7} y={LOCK.y + 7}>
            <circle cx={DOT_GAP / 2} cy={DOT_GAP / 2} r={1.5} fill="#fff" />
          </pattern>
          <radialGradient id="alerts-dots-fade" cx="0.5" cy="0.62" r="0.6">
            <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="0.65" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="alerts-dots-mask" maskContentUnits="userSpaceOnUse">
            <rect x={LOCK.x} y={LOCK.y} width={LOCK.w} height={LOCK.h} rx={LOCK.r} fill="url(#alerts-dots-fade)" />
          </mask>
        </defs>
        <rect x={LOCK.x} y={LOCK.y} width={LOCK.w} height={LOCK.h} rx={LOCK.r} fill="url(#alerts-dots)" mask="url(#alerts-dots-mask)" />
      </svg>
    </motion.div>
  );
}

/** A soft diagonal light band that crosses the app screen once as it opens. */
function Sheen({ step }: { step: Step }) {
  return (
    <div
      className="pointer-events-none absolute overflow-hidden rounded-tl-[6%]"
      style={{ left: pctX(SCREEN.l), top: pctY(SCREEN.t), width: pctX(SCREEN.w), height: pctY(SCREEN.h), zIndex: 3 }}
    >
      <AnimatePresence>
        {step === "s1" && (
          <motion.div
            key={step}
            className="absolute inset-y-[-20%] w-[45%] -skew-x-[18deg]"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.32) 45%, rgba(255,255,255,0.5) 50%, rgba(255,255,255,0.32) 55%, transparent)" }}
            initial={{ left: "-55%", opacity: 0 }}
            animate={{ left: "120%", opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.9, ease: [0.45, 0, 0.25, 1], delay: 0.45 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Side layout panel (md up): 6% from the top and bottom, 4% from its own edge and 40% from the
// text side of the card, borderless.
// The artwork inside is drawn 10% wider than the panel (the canvas edges are mostly empty).
const SIDE_PANEL = {
  right: "md:inset-[6%_4%_6%_40%] md:overflow-visible md:bg-transparent",
  left: "md:inset-[6%_40%_6%_4%] md:overflow-visible md:bg-transparent",
};
const SIDE_CANVAS = "md:mx-[-5%] md:w-[110%]";

export function AlertsHoverCover({
  selfHover = true,
  fill = false,
  stage,
  side,
  className = "",
}: {
  /** true: reacts to hovering the cover itself. false: follows a parent motion element's "rest" / "hover" variants (e.g. the whole work card). */
  selfHover?: boolean;
  /** Fill a positioned parent of any shape: the canvas spans the full width, centred, with the overflow cropped. */
  fill?: boolean;
  /** With fill, from md up: the canvas's width (fraction of the parent) and its top offset (fraction of
   *  the parent's width), centred horizontally, so text can sit above it. */
  stage?: { width: number; top: number };
  /** With fill, from md up: the canvas sits in a panel on that ~half of the parent, leaving the other
   *  side for a text column. Phones: full width, centred vertically. */
  side?: "left" | "right";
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
      aria-label="Alerts Center: a price-drop notification opens the saved items screen, and saved products drop into the Saved tab"
      className={`overflow-hidden bg-[#1D1D1D] outline-none ${fill ? `absolute inset-0 flex items-center ${stage ? "md:items-start" : ""}` : "relative"} ${side ? SIDE_PANEL[side] : ""} ${className}`}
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
        {/* Beats 1–2: the app. */}
        <Layer src="b-screen" variants={v(screenVariants)} z={1} />
        {(!reduce || step === "s0") && <Sheen step={step} />}
        {/* The glass must not sit inside a fading wrapper, or its blur would only see that wrapper. */}
        <Glass variants={v(navVariants)} side={!!side} />
        <Layer src="b-icons" variants={v(navVariants)} z={5} />
        <Layer src="b-bookmark" variants={v(bookmarkVariants)} z={5} />
        <Layer src="c-badge" variants={v(badgeVariants)} z={7} />
        <Layer src="b-shoe" variants={v(bubbleVariants("b-shoe", 0))} z={6} />
        <Layer src="b-bag" variants={v(bubbleVariants("b-bag", 1))} z={6} />
        <Layer src="b-card" variants={v(cardVariants)} z={8} />

        {/* Beat 0: the lock screen; its notification flies up into the card. */}
        <LockDots variants={v(lockVariants)} />
        <Layer src="a-phone" variants={v(lockVariants)} z={2} />
        <Layer src="a-notif" variants={v(notifVariants)} z={9} />
      </motion.div>
    </div>
  );
}
