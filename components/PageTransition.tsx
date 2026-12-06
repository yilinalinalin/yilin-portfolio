"use client";
import { motion, useReducedMotion } from "framer-motion";
import { createBurnHole } from "./burnHole";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";

// Moving between pages uses the homepage opening's burn (components/burnHole.ts): the glittering
// hole closes in until the screen is dark, the route changes underneath, then the hole burns open
// again on the new page as it rises into place.
//   idle → covering (hole closes) → navigate → revealing (hole opens, page up) → idle
type Phase = "idle" | "covering" | "revealing";

const ease = [0.22, 1, 0.36, 1] as const;
/** How long the hole takes to close in, and to burn open again. */
const CLOSE_MS = 900;
const OPEN_MS = 1600;
/** The screen stays dark at least this long, however fast the next page is ready. */
const HOLD_MS = 250;
const TransitionContext = createContext<{ phase: Phase; go: (href: string) => void }>({
  phase: "idle",
  go: () => {},
});

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [closedAt, setClosedAt] = useState(0);
  const target = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hole = useRef<ReturnType<typeof createBurnHole> | null>(null);

  useEffect(() => {
    hole.current = createBurnHole(canvasRef.current!);
    const onResize = () => hole.current?.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const go = useCallback(
    (href: string) => {
      if (reduce) return router.push(href);
      router.prefetch(href); // load it while the hole closes, so the dark pause stays short
      target.current = href;
      setClosedAt(0);
      setPhase("covering");
    },
    [reduce, router]
  );

  // Play the burn for the current phase: closing (t 1 → 0) or opening (t 0 → 1).
  useEffect(() => {
    if (phase === "idle" || !hole.current) return;
    const closing = phase === "covering";
    const dur = closing ? CLOSE_MS : OPEN_MS;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / dur);
      hole.current?.draw(closing ? 1 - k : k, (now - start) / 1000);
      if (k < 1) {
        raf = requestAnimationFrame(tick);
      } else if (closing) {
        if (target.current) {
          router.push(target.current);
          window.scrollTo(0, 0);
        }
        setClosedAt(performance.now());
      } else {
        setPhase("idle");
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, router]);

  // Once the screen is dark and the new route has rendered under it, burn it open.
  useEffect(() => {
    if (phase === "covering" && closedAt && target.current && pathname === target.current.split("#")[0]) {
      const wait = Math.max(0, HOLD_MS - (performance.now() - closedAt));
      const t = window.setTimeout(() => {
        target.current = null;
        setPhase("revealing");
      }, wait);
      return () => window.clearTimeout(t);
    }
  }, [pathname, phase, closedAt]);

  return (
    <TransitionContext.Provider value={{ phase, go }}>
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden
        className="fixed inset-0 z-[100] h-full w-full"
        style={{ visibility: phase === "idle" ? "hidden" : "visible", pointerEvents: phase === "idle" ? "none" : "auto" }}
      />
      <span role="status" className="sr-only">
        {phase === "covering" ? "Loading…" : ""}
      </span>
    </TransitionContext.Provider>
  );
}

/** Wraps each page (from app/template.tsx): rises into place as the hole burns open after a page change. */
export function PageReveal({ children }: { children: ReactNode }) {
  const { phase } = useContext(TransitionContext);
  // Read once on mount: only pages arrived at through a transition slide up, not a fresh load.
  const [arrived] = useState(() => phase !== "idle");
  return (
    <motion.div
      initial={arrived ? { y: 70 } : false}
      animate={{ y: 0 }}
      transition={{ duration: 1.3, delay: HOLD_MS / 1000, ease }}
    >
      {children}
    </motion.div>
  );
}

/** A next/link that plays the page transition. New-tab clicks and same-page links behave as usual. */
export function TransitionLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const { go } = useContext(TransitionContext);
  const pathname = usePathname();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href.split("#")[0] === pathname) return;
    e.preventDefault();
    go(href);
  };
  return <Link href={href} onClick={handle} {...props} />;
}
