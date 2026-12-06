"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "framer-motion";
import { site } from "@/content/site";

/*
 * Homepage hero, built from project_layout/Desktop - 3.svg (pose A) and Desktop - 4.svg (pose B).
 * It switches between the two on its own: the headline rewrites itself, the photos in the card
 * trade places, and the fortune cookie cracks open to show its message (and closes again).
 *
 * Every position is in that 1440 × 1024 design frame; u() turns design pixels into container widths.
 */

type Pose = "a" | "b";

const HEADLINES: Record<Pose, string> = {
  a: "Yilin is a product designer who makes complex information clear and usable.",
  b: "Yilin is a design engineer who takes refined visuals from concept to code.",
};
const CARD_TEXT = "I like challenging myself in different systems, making small and consistent progress.";

/** How long each pose stays up before it changes (ms). */
const HOLD_MS = 4500;

/** The slice of the design frame the hero shows: y 140 to 860. */
const VIEW_TOP = 140;
/** …and from x 55, so the opened fortune cookie has room on the right. */
const VIEW_X = 55;
const VIEW_H = 720;

const u = (n: number) => `${n / 14.4}cqw`;
const ease = [0.22, 1, 0.36, 1] as const;

/** A design-frame box: x, y, width, height and rotation, as in the Figma export (rotated about its top-left). */
function frameBox(x: number, y: number, w: number, h: number, deg = 0, top = VIEW_TOP, left = VIEW_X): CSSProperties {
  return {
    position: "absolute",
    left: u(x - left),
    top: u(y - top),
    width: u(w),
    height: u(h),
    transform: deg ? `rotate(${deg}deg)` : undefined,
    transformOrigin: "0 0",
  };
}

// ---------- The photo card ----------

/** The card (its clip rect in the design): photos inside it are cut off at its edges. */
const CARD = { x: 740.67, y: 153.673, w: 425, h: 557, deg: 5.57821 };
const RAD = (CARD.deg * Math.PI) / 180;

/** A box given in the design frame, turned into the card's own (rotated) coordinates. */
function inCard([x, y, w, h, deg]: readonly number[]) {
  const dx = x - CARD.x;
  const dy = y - CARD.y;
  return {
    left: u(dx * Math.cos(RAD) + dy * Math.sin(RAD)),
    top: u(-dx * Math.sin(RAD) + dy * Math.cos(RAD)),
    width: u(w),
    height: u(h),
    rotate: deg - CARD.deg,
  };
}

/** Each photo's box (x, y, w, h, rotation), opacity and stacking in each pose. */
const PHOTOS = [
  {
    name: "Hackathon team photo",
    src: "/images/hero/hackathon.webp",
    a: { box: [658.733, 334.208, 272.594, 204.326, 3.34034], opacity: 1, z: 4 },
    b: { box: [654.573, 334.208, 177.351, 132.936, 3.34034], opacity: 0.3, z: 2 },
  },
  {
    name: "Hackathon winners post",
    src: "/images/hero/instagram.webp",
    a: { box: [854.938, 439.438, 182.438, 211.614, 23.5919], opacity: 1, z: 3 },
    b: { box: [782.226, 402.672, 118.695, 137.677, 23.5919], opacity: 0.3, z: 1 },
  },
  {
    name: "Canyoning down a waterfall",
    src: "/images/hero/waterfall.webp",
    a: { box: [905.918, 436.935, 134.243, 196.629, 4.35868], opacity: 0.3, z: 1 },
    b: { box: [842.34, 404.629, 164.752, 241.316, 4.35868], opacity: 1, z: 3 },
  },
  {
    name: "Lifting at the gym",
    src: "/images/hero/gym.webp",
    a: { box: [1075.25, 488.178, 126.078, 196.629, 28.859], opacity: 0.3, z: 2 },
    b: { box: [1050.16, 467.518, 154.731, 241.316, 28.859], opacity: 1, z: 4 },
  },
] as const;

const photoMove: Transition = { type: "spring", stiffness: 70, damping: 16, mass: 1 };

function PhotoCard({ pose }: { pose: Pose }) {
  return (
    <div style={frameBox(CARD.x, CARD.y, CARD.w, CARD.h, CARD.deg)} className="overflow-hidden bg-[#1D1D1D]">
      {PHOTOS.map((p) => {
        const s = p[pose];
        return (
          <motion.div
            key={p.name}
            className="absolute overflow-hidden"
            initial={false}
            animate={{ ...inCard(s.box), opacity: s.opacity }}
            transition={{ ...photoMove, opacity: { duration: 0.8, ease } }}
            style={{ zIndex: s.z, transformOrigin: "0 0", borderRadius: u(12) }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized photos */}
            <img src={p.src} alt={p.name} className="h-full w-full object-cover" draggable={false} />
          </motion.div>
        );
      })}
      <p
        className="absolute font-serif leading-[1.33] text-white"
        style={{ left: u(30), top: u(30), width: u(370), fontSize: u(23.5), zIndex: 5 }}
      >
        {CARD_TEXT}
      </p>
    </div>
  );
}

/** The card's outline and corner handles, drawn above the photos (as in the design). */
function CardFrame() {
  return (
    <div style={frameBox(741.119, 154.22, 424, 556, CARD.deg)} className="pointer-events-none border border-white">
      <Handles />
    </div>
  );
}

// ---------- The fortune cookie ----------

/** Closed cookie (pose A) and the cracked-open one with its slip (pose B). */
/** The design's cookie, drawn 1.3× larger, centred on the same spot for both. */
const COOKIE_SCALE = 1.3;
const COOKIE_CENTER = [1190, 425] as const;
const COOKIE = centred(236, 295, 0);
const FORTUNE = centred(441.96, 220.98, 7.75631);

/** A box of the given size (scaled up), rotated about its top-left, whose centre lands on COOKIE_CENTER. */
function centred(w: number, h: number, deg: number) {
  const W = w * COOKIE_SCALE;
  const H = h * COOKIE_SCALE;
  const r = (deg * Math.PI) / 180;
  const cx = (W / 2) * Math.cos(r) - (H / 2) * Math.sin(r);
  const cy = (W / 2) * Math.sin(r) + (H / 2) * Math.cos(r);
  return [COOKIE_CENTER[0] - cx, COOKIE_CENTER[1] - cy, W, H, deg] as const;
}
const FORTUNE_TEXT = "Good design should be as simple as water";

function Cookie({ pose }: { pose: Pose }) {
  const open = pose === "b";
  // The two halves start pushed together and slide apart; the slip widens out from between them.
  // The three pieces overlap by a sliver so no seam shows once they settle.
  const half = (dir: 1 | -1) => ({
    initial: false as const,
    animate: open
      ? { x: "0%", opacity: 1, transition: { x: { type: "spring" as const, stiffness: 120, damping: 21, delay: 0.38 }, opacity: { duration: 0.12, delay: 0.36 } } }
      : { x: `${dir * 17}%`, opacity: 0, transition: { x: { duration: 0.4, delay: 0.15, ease }, opacity: { duration: 0.12, delay: 0.5 } } },
  });
  const layer = "absolute inset-0 bg-no-repeat [background-size:100%_100%]";
  const bg = { backgroundImage: "url(/images/hero/fortune.webp)" };

  return (
    <>
      <motion.div
        aria-hidden={open}
        style={{ ...frameBox(...COOKIE), transformOrigin: "50% 60%" }}
        initial={false}
        animate={
          open
            ? { rotate: [0, -9, 8, -5, 0], scale: [1, 1.02, 1.02, 1.04, 1.1], opacity: [1, 1, 1, 1, 0], transition: { duration: 0.5, times: [0, 0.2, 0.45, 0.7, 1] } }
            : { rotate: 0, scale: 1, opacity: 1, transition: { delay: 0.5, type: "spring", stiffness: 260, damping: 16 } }
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- small pre-sized image */}
        <img src="/images/hero/cookie.webp" alt="A fortune cookie" className="h-full w-full" draggable={false} />
      </motion.div>

      <div style={frameBox(...FORTUNE)} className="pointer-events-none" role="img" aria-label={open ? `A fortune cookie, cracked open: “${FORTUNE_TEXT}”` : undefined}>
        <motion.div
          className={layer}
          style={bg}
          initial={false}
          animate={
            open
              ? { clipPath: "inset(0% 33% 0% 36%)", opacity: 1, transition: { clipPath: { duration: 0.75, delay: 0.5, ease }, opacity: { duration: 0.1, delay: 0.45 } } }
              : { clipPath: "inset(0% 50% 0% 50%)", opacity: 0, transition: { clipPath: { duration: 0.35, ease }, opacity: { duration: 0.1, delay: 0.35 } } }
          }
        />
        <motion.div className={layer} style={{ ...bg, clipPath: "inset(0 62% 0 0)" }} {...half(1)} />
        <motion.div className={layer} style={{ ...bg, clipPath: "inset(0 0 0 65%)" }} {...half(-1)} />
      </div>
    </>
  );
}

// ---------- Shared pieces ----------

/** Small square handles on each corner, like a selected frame in a design tool. */
function Handles() {
  const s = { width: u(7), height: u(7) };
  return (
    <>
      {["-left-px -top-px", "-right-px -top-px", "-left-px -bottom-px", "-right-px -bottom-px"].map((c) => (
        <span
          key={c}
          aria-hidden
          className={`absolute bg-white ${c} ${c.includes("left") ? "-translate-x-1/2" : "translate-x-1/2"} ${c.includes("top") ? "-translate-y-1/2" : "translate-y-1/2"}`}
          style={s}
        />
      ))}
    </>
  );
}

/** Text that swaps with a soft blur. */
function Swap({ k, children }: { k: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={k}
        initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        exit={{ opacity: 0, filter: "blur(6px)", y: -6 }}
        transition={{ duration: 0.45, ease }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

// ---------- The CV block ----------

/** The résumé, opened in a new tab from the "View CV" bubble. */
const CV_HREF = "/Yilin_Wang_Resume.pdf";
/** Where the block (project_layout/cv.svg, 540 × 197) sits in the hero's design frame. */
const CV_AT = [420, 650] as const;

/** The career path in the order the arrows read: YC, then TikTok; Phia, then Micron. */
const CV_LOGOS = [
  { name: "Y Combinator", src: "/images/hero/yc.webp", box: [36.9307, 56.8914, 70.04, 70.04, 9.05299] },
  { name: "TikTok", src: "/images/hero/tiktok.webp", box: [118.667, 67.319, 71.33, 70.74, -8.97899] },
  { name: "Phia", src: "/images/hero/phia.webp", box: [212.165, 62.319, 71.04, 71.04, -10.8328] },
  { name: "Micron", src: "/images/hero/micron.webp", box: [316.646, 56.319, 71.04, 71.04, 7.57181] },
] as const;

const CV_ARROWS = [
  {
    id: "cv-arrow-1",
    from: "#FB651E",
    to: "#45F8FC",
    g: [69.1724, 39.1595, 159.172, 39.1595],
    d: "M69.1724 49.9443C69.3212 48.8777 69.2467 47.7689 69.6722 46.7545C70.2825 45.2995 71.0244 43.8263 72.1149 42.512C78.949 34.275 88.9735 28.2251 102.43 25.7253C116.163 23.1745 129.139 25.2032 139.954 31.8024C145.37 35.1072 149.584 39.0638 152.738 43.5114C153.309 44.3157 153.909 45.1105 154.874 46.4252C156.087 44.586 157.013 43.183 157.938 41.7802C158.237 41.8236 158.537 41.8671 158.836 41.9105C158.954 42.345 159.219 42.7878 159.165 43.2123C158.883 45.4314 158.548 47.6479 158.174 49.861C157.934 51.2836 157.67 52.8141 155.395 53.4324C152.949 54.0971 150.895 53.1984 149.314 52.0806C147.141 50.5439 145.172 48.8677 143.287 47.1656C142.898 46.8145 143.266 46.0868 143.284 45.5327C144.106 45.5492 145.167 45.3516 145.706 45.6222C147.38 46.4631 148.857 47.4815 150.443 48.4513C150.56 48.2719 150.705 48.1594 150.669 48.09C143.352 34.2012 128.273 25.9326 106.823 27.3524C105.778 27.4215 104.724 27.5658 103.725 27.78C89.3147 30.868 78.6728 36.9073 72.1606 46.1031C71.2954 47.3248 70.9518 48.7127 70.3668 50.0236C69.9687 49.9972 69.5706 49.9707 69.1724 49.9443Z",
  },
  {
    id: "cv-arrow-2",
    from: "#295799",
    to: "#8B02B4",
    g: [283.338, 109.659, 340.706, 143.014],
    d: "M266.996 133.235C267.604 134.194 268.34 135.104 268.798 136.119C272.871 145.159 280.413 150.994 289.33 155.285C292.409 156.766 296.113 157.563 299.552 157.722C309.381 158.178 318.863 156.575 327.663 152.53C330.199 151.363 332.488 149.74 334.614 147.71C333.682 147.811 332.745 147.882 331.821 148.02C329.1 148.429 326.399 148.971 323.66 149.24C322.464 149.358 321.161 149.045 319.971 148.709C319.529 148.584 318.993 147.816 319.007 147.369C319.02 146.954 319.68 146.254 320.104 146.232C327.094 145.869 333.556 143.596 340.193 141.948C342.52 141.37 343.762 141.973 344.194 144.075C345.293 149.413 345.084 154.727 343.736 159.955C343.691 160.129 343.36 160.229 342.806 160.607C338.627 157.935 341.118 153.696 339.739 149.487C338.968 150.235 338.47 150.859 337.834 151.313C325.526 160.092 311.37 162.944 296.001 161.64C293.66 161.442 291.261 160.739 289.073 159.844C280.939 156.516 274.183 151.433 269.263 144.426C267.679 142.169 266.801 139.446 265.836 136.863C265.461 135.86 265.737 134.657 265.717 133.544C266.143 133.441 266.57 133.338 266.996 133.235Z",
  },
] as const;

/** A box inside the CV block, in cv.svg's own coordinates. */
const cvBox = (x: number, y: number, w: number, h: number, deg = 0) => frameBox(x, y, w, h, deg, 0, 0);

function CvBlock() {
  return (
    <div style={frameBox(CV_AT[0], CV_AT[1], 540, 197)}>
      <div style={cvBox(4.83838, 4.15948, 402.724, 188.711)} className="border border-white bg-[#1D1D1D]">
        <Handles />
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 540 197">
        <defs>
          {CV_ARROWS.map(({ id, from, to, g: [x1, y1, x2, y2] }) => (
            <linearGradient key={id} id={id} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">
              <stop stopColor={from} />
              <stop offset="1" stopColor={to} />
            </linearGradient>
          ))}
        </defs>
        {CV_ARROWS.map(({ id, d }) => (
          <path key={id} d={d} fill={`url(#${id})`} fillOpacity="0.6" />
        ))}
      </svg>
      <ul aria-label="Worked with">
        {CV_LOGOS.map(({ name, src, box: [x, y, w, h, r] }) => (
          <li key={name} className="overflow-hidden border border-[#404040]" style={{ ...cvBox(x, y, w, h, r), borderRadius: u(26) }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized logos */}
            <img src={src} alt={name} className="h-full w-full object-cover" />
          </li>
        ))}
      </ul>
      <span aria-hidden className="absolute rounded-full bg-white" style={cvBox(404.773, 104.602, 11, 11)} />
      <span aria-hidden className="absolute rounded-full bg-white" style={cvBox(414.43, 114.258, 23, 23)} />
      <div style={cvBox(398.099, 131.943, 137, 49, -6.673)}>
        <CvLink style={{ fontSize: u(21) }} />
      </div>
    </div>
  );
}

/** "View CV": opens the résumé PDF in a new tab. */
function CvLink({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <a
      href={CV_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex h-full w-full items-center justify-center rounded-full bg-white font-serif text-black transition-transform duration-300 hover:scale-[1.04] active:scale-[0.97] ${className ?? ""}`}
      style={style}
    >
      View CV<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** "Email me": copies the address to the clipboard and says so for a moment. */
function EmailBubble({ className, style }: { className?: string; style?: CSSProperties }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
    } catch {
      // Older browsers: fall back to a hidden text field.
      const ta = document.createElement("textarea");
      ta.value = site.email;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      onClick={copy}
      title={`Copy ${site.email}`}
      aria-label={copied ? "Email address copied" : `Copy email address ${site.email}`}
      className={`flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-white font-serif text-black transition-transform duration-300 hover:scale-[1.04] active:scale-[0.97] ${className ?? ""}`}
      style={style}
    >
      <Swap k={copied ? "copied" : "email"}>{copied ? "Copied!" : "Email me"}</Swap>
    </button>
  );
}

// ---------- Hero ----------

/** Flips between the two poses every HOLD_MS, once the opening is over, while the hero is on screen. */
function usePose(ref: React.RefObject<HTMLElement | null>) {
  const [pose, setPose] = useState<Pose>("a");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const id = setInterval(() => {
      if (!visible || document.hidden || document.documentElement.dataset.opening === "loading") return;
      setPose((p) => (p === "a" ? "b" : "a"));
    }, HOLD_MS);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [ref]);
  return pose;
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const pose = usePose(ref);
  const headline = HEADLINES[pose];

  return (
    // Most of the screen, leaving the top of the projects to peek in below.
    <MotionConfig reducedMotion="user">
      <section
        ref={ref}
        aria-label="Introduction"
        className="relative flex h-[88svh] min-h-[480px] flex-col items-center justify-center bg-[#1D1D1D] pb-14"
      >
        {/* Desktop: the composition from the design file, scaled to fit the hero's height */}
        <div
          className="relative mx-auto hidden w-full @container md:block"
          style={{ maxWidth: `min(1600px, calc((88svh - 120px) * ${1440 / VIEW_H}))` }}
        >
          <div className="relative w-full" style={{ aspectRatio: `1440 / ${VIEW_H}` }}>
            <div className="opening-right">
              <PhotoCard pose={pose} />
              <CardFrame />
            </div>

            <div className="opening-left">
              <div style={frameBox(89.4903, 563.539, 599, 172, -13.1953)} className="border border-white bg-[#1D1D1D]">
                <h1 className="font-serif leading-[1.22] text-white" style={{ fontSize: u(39.5), padding: `${u(9)} ${u(20)}` }}>
                  <Swap k={pose}>{headline}</Swap>
                </h1>
                <Handles />
              </div>
            </div>

            <div className="opening-left">
              <CvBlock />
            </div>

            <div className="opening-left">
              <div style={frameBox(86, 486.733, 144, 49, -6.673)}>
                <EmailBubble style={{ fontSize: u(21) }} />
              </div>
              <span aria-hidden className="absolute rounded-full bg-white" style={frameBox(121.47, 519.58, 23, 23)} />
              <span aria-hidden className="absolute rounded-full bg-white" style={frameBox(140.37, 541.18, 11, 11)} />
            </div>

            <div className="opening-right">
              <Cookie pose={pose} />
            </div>
          </div>
        </div>

        {/* Phones: the words, buttons and logos, stacked */}
        <div className="w-full px-5 md:hidden">
          <h1 className="min-h-[3.6em] font-serif text-[26px] leading-[1.2] text-white">
            <Swap k={pose}>{headline}</Swap>
          </h1>
          <div className="mt-6 flex items-center gap-4">
            <div className="h-10 w-[112px]">
              <EmailBubble className="text-[17px]" />
            </div>
            <div className="h-10 w-[104px]">
              <CvLink className="text-[17px]" />
            </div>
          </div>
          <div className="mt-5">
            <ul aria-label="Worked with" className="flex -space-x-2">
              {CV_LOGOS.map(({ name, src }) => (
                <li key={name} className="h-9 w-9 overflow-hidden rounded-[12px] border border-[#404040]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized logos */}
                  <img src={src} alt={name} className="h-full w-full object-cover" />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ScrollCue />
      </section>
    </MotionConfig>
  );
}

/** Bottom-centre arrow that glides down to the selected projects. */
function ScrollCue() {
  return (
    <a
      href="#work"
      aria-label="Scroll to selected projects"
      onClick={(e) => {
        const work = document.getElementById("work");
        if (!work) return;
        e.preventDefault();
        work.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }}
      className="group absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5 px-3 py-1 text-[12px] tracking-[0.04em] text-white/60 transition-colors duration-300 hover:text-white"
    >
      <span aria-hidden>Scroll</span>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" className="scroll-cue h-4 w-4">
        <path d="M8 2.5v10M3.5 8.5 8 13l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}
