"use client";
import { motion, useReducedMotion, type Variants } from "framer-motion";

/**
 * Capybara.AI cover: a row of tilted feature cards across the middle (Wireframe 1 cards) that, on hover, lift, collapse into
 * the middle and hand off to the assembled phone layout (Wireframe 2). The hero phone grows out of the
 * card stack, then the supporting pieces spring out from behind it one after another.
 *
 * Every layer is a full-canvas (1440 × 1024) SVG cut from the Figma export, so all layers share one
 * coordinate space: transforms below are in % of the canvas and origins sit on each layer's centre.
 */

const W = 1440;
const H = 1024;
const DIR = "/images/capy-hover";

// Where the fan collapses to and the hero phone sits.
const HUB = { x: 520, y: 512 };

const pctX = (px: number) => `${(px / W) * 100}%`;
const pctY = (px: number) => `${(px / H) * 100}%`;
const origin = (cx: number, cy: number) => ({ originX: cx / W, originY: cy / H });

const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 260, damping: 20, mass: 0.9 } as const;

// Wireframe 1 cards. cx / cy / tilt: where each sits in the Figma export (tilt is baked into its SVG).
// rx / ry / rt: the resting layout, a loose overlapping row across the middle.
// z: stacking at rest, the Capy Trends card on top in the middle.
const FAN = [
  { src: "a-chart", cx: 320, cy: 539, tilt: -15, rx: 215, ry: 545, rt: -5, z: 11, spread: -30 },
  { src: "a-impacted", cx: 702, cy: 346, tilt: -8.6, rx: 470, ry: 480, rt: -13, z: 12, spread: -15 },
  { src: "a-trends", cx: 564, cy: 563, tilt: -1.7, rx: 735, ry: 555, rt: -4, z: 15, spread: 0 },
  { src: "a-expect", cx: 871, cy: 570, tilt: 17, rx: 1000, ry: 560, rt: 4, z: 14, spread: 15 },
  { src: "a-right", cx: 1158, cy: 570, tilt: 6.7, rx: 1255, ry: 545, rt: -7, z: 13, spread: 30 },
];

// Wireframe 2: everything except the hero phone, in the order they pop out.
const SATELLITES = [
  // z follows the Figma stacking order; the hero phone is z 3.
  { src: "b-phone2", cx: 920, cy: 512, spin: 6, z: 4 },
  { src: "b-type", cx: 254, cy: 638, spin: -8, z: 2 },
  { src: "b-mascot", cx: 221, cy: 313, spin: -24, z: 5 },
  { src: "b-pill", cx: 162, cy: 363, spin: 0, z: 7 },
  { src: "b-tooltip", cx: 1140, cy: 190, spin: 6, z: 6 },
  { src: "b-chip", cx: 1303, cy: 512, spin: 4, z: 1 },
];

function fanRest(c: (typeof FAN)[number]) {
  return { x: pctX(c.rx - c.cx), y: pctY(c.ry - c.cy), rotate: c.rt - c.tilt, scale: 1, opacity: 1 };
}

function fanVariants(c: (typeof FAN)[number], i: number): Variants {
  const rest = fanRest(c);
  return {
    rest: { ...rest, transition: { ...spring, delay: 0.18 + Math.abs(2 - i) * 0.04 } },
    // Lift and fan open, then sweep into the hub, straighten and fade under the phone.
    hover: {
      x: [rest.x, pctX(c.rx + c.spread - c.cx), pctX(HUB.x - c.cx)],
      y: [rest.y, pctY(c.ry - 60 - c.cy), pctY(HUB.y - c.cy)],
      rotate: [rest.rotate, rest.rotate * 1.25, -c.tilt],
      scale: [1, 1.03, 0.62],
      opacity: [1, 1, 0.9, 0],
      transition: {
        duration: 0.68,
        times: [0, 0.38, 1],
        ease,
        delay: Math.abs(2 - i) * 0.025,
        opacity: { duration: 0.68, times: [0, 0.38, 0.65, 1], delay: Math.abs(2 - i) * 0.025 },
      },
    },
  };
}

// The phone starts where the Capy Trends card collapses: smaller, slightly tilted, a bit lower.
const phoneVariants: Variants = {
  rest: {
    x: pctX(564 - HUB.x),
    y: pctY(563 - HUB.y + 20),
    scale: 0.52,
    rotate: -1.7,
    opacity: 0,
    transition: { duration: 0.32, ease, delay: 0.1 },
  },
  hover: {
    x: "0%",
    y: "0%",
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: { ...spring, stiffness: 220, damping: 18, delay: 0.24, opacity: { duration: 0.2, delay: 0.24 } },
  },
};

function satelliteVariants(s: (typeof SATELLITES)[number], i: number): Variants {
  // Tucked behind the hero phone, small and turned.
  const hidden = { x: pctX(HUB.x - s.cx), y: pctY(HUB.y - s.cy), scale: 0.35, rotate: s.spin, opacity: 0 };
  return {
    rest: { ...hidden, transition: { duration: 0.28, ease, delay: (SATELLITES.length - 1 - i) * 0.02 } },
    hover: {
      x: "0%",
      y: "0%",
      scale: 1,
      rotate: 0,
      opacity: 1,
      transition: { ...spring, delay: 0.46 + i * 0.065, opacity: { duration: 0.2, delay: 0.46 + i * 0.065 } },
    },
  };
}

// Reduced motion: plain crossfade between the two layouts.
const fade = (show: "rest" | "hover"): Variants => ({
  rest: { opacity: show === "rest" ? 1 : 0, transition: { duration: 0.3 } },
  hover: { opacity: show === "hover" ? 1 : 0, transition: { duration: 0.3 } },
});

// Each layer is pre-rendered at 2x and cropped to its content, so the browser only moves small,
// already-painted bitmaps (the source SVGs carry blur filters that are far too costly to redraw
// every frame). Box: [left, top, width, height] on the 1440 × 1024 canvas.
const BOX: Record<string, [number, number, number, number]> = {
  "a-chart": [109, 313, 422, 452],
  "a-expect": [649, 346, 428, 448],
  "a-impacted": [519, 239, 366, 214],
  "a-right": [962, 347, 376, 446],
  "a-trends": [370, 355, 372, 415],
  "b-chip": [1093, 431, 347, 170],
  "b-mascot": [167, 203, 161, 159],
  "b-phone": [339, 145, 363, 735],
  "b-phone2": [739, 145, 363, 735],
  "b-pill": [83, 337, 158, 51],
  "b-tooltip": [926, 112, 411, 161],
  "b-type": [72, 486, 354, 312],
};

function Layer({ src, variants, style }: { src: string; variants: Variants; style?: React.ComponentProps<typeof motion.div>["style"] }) {
  const [l, t, w, h] = BOX[src];
  return (
    // The moving element spans the whole canvas so % offsets and origins stay in canvas space.
    <motion.div variants={variants} className="pointer-events-none absolute inset-0" style={style}>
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

export function CapyHoverCover({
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
  const control = selfHover ? { initial: "rest", animate: "rest", whileHover: "hover", whileFocus: "hover" } : {};

  return (
    <motion.div
      {...control}
      role="img"
      aria-label="Capybara.AI: feature cards that assemble into the app's phone screens"
      tabIndex={selfHover ? 0 : undefined}
      className={`overflow-hidden bg-[#1D1D1D] outline-none ${fill ? `absolute inset-0 flex items-center ${stage ? "md:items-start" : ""}` : "relative"} ${className}`}
      style={fill ? undefined : { aspectRatio: `${W} / ${H}` }}
    >
      <div
        className={`relative mx-auto w-full shrink-0 ${stage ? "md:mt-[var(--stage-top)] md:w-[var(--stage-w)]" : ""}`}
        // % margins resolve against the parent's width.
        style={{ aspectRatio: `${W} / ${H}`, ...(stage ? { "--stage-w": `${stage.width * 100}%`, "--stage-top": `${stage.top * 100}%` } : {}) } as React.CSSProperties}
      >
      {/* Wireframe 2 sits underneath the fan. */}
      {SATELLITES.map((s, i) => (
        <Layer
          key={s.src}
          src={s.src}
          variants={reduce ? fade("hover") : satelliteVariants(s, i)}
          style={{ ...origin(s.cx, s.cy), zIndex: s.z }}
        />
      ))}
      <Layer src="b-phone" variants={reduce ? fade("hover") : phoneVariants} style={{ ...origin(HUB.x, HUB.y), zIndex: 3 }} />

      {/* Wireframe 1 on top: the fan collapses away into the hub. */}
      {FAN.map((c, i) => (
        <Layer
          key={c.src}
          src={c.src}
          variants={reduce ? fade("rest") : fanVariants(c, i)}
          style={{ ...origin(c.cx, c.cy), zIndex: c.z, ...(reduce ? fanRest(c) : {}) }}
        />
      ))}
      </div>
    </motion.div>
  );
}
