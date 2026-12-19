"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import { site } from "@/content/site";
import styles from "./PageTransition.module.css";

type Phase = "cover" | "hold" | "reveal";
type Passage = { href: string; phase: Phase; started: number; history: boolean };

const TransitionContext = createContext<(href: string) => void>(() => {});
const COVER_MS = 740;
const RETURN_AT = 1170;
const REVEAL_MS = 760;
const SETTLE_MS = 470;

// A stationary displacement texture moves with the glass. At the rim the
// sample turns back into the pane, briefly reflecting the letters it crosses.
function refractionMap() {
  const map = document.createElement("canvas");
  map.width = 384;
  map.height = 96;
  const ctx = map.getContext("2d")!;
  const pixels = ctx.createImageData(map.width, map.height);
  for (let j = 0; j < map.height; j++) {
    const y = (j + 0.5) / map.height - 0.5;
    for (let i = 0; i < map.width; i++) {
      const x = (i + 0.5) / map.width;
      const d = Math.min(x, 1 - x);
      const curve = Math.exp(-d * 22);
      const dx = (x < 0.5 ? 1 : -1) * (0.42 * curve - 0.05 * Math.sin(d * Math.PI * 2));
      const dy = -y * (0.23 * curve + 0.028);
      const p = (j * map.width + i) * 4;
      pixels.data[p] = 128 + 255 * dx;
      pixels.data[p + 1] = 128 + 255 * dy;
      pixels.data[p + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return map.toDataURL();
}

let texture: string | undefined;

function GlassPassage({ phase }: { phase: Phase }) {
  const [map] = useState(() => (texture ??= refractionMap()));
  const strength = Math.min(150, window.innerWidth * 0.105);
  return (
    <>
      <div className={styles.stage} data-phase={phase} aria-hidden="true">
        <svg className={styles.filter} focusable="false">
          <defs>
            <filter id="page-refraction" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={map} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="field" />
              <feDisplacementMap in="SourceGraphic" in2="field" xChannelSelector="R" yChannelSelector="G" scale={strength} />
            </filter>
          </defs>
        </svg>
        <div className={styles.travel}>
          <div className={styles.tilt}>
            <div className={styles.curtain} />
            <div className={styles.pane} />
          </div>
        </div>
        <span className={styles.signature}>{site.name}</span>
      </div>
      <div className={styles.shield} aria-hidden="true" />
    </>
  );
}

// Back/Forward restores the new route immediately. Keep an inert copy of the
// outgoing viewport only for the first sweep, without delaying native history.
function freezeViewport() {
  const page = document.querySelector<HTMLElement>("[data-route-page]");
  if (!page) return;
  const layer = document.createElement("div");
  layer.className = styles.history;
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  const copy = page.cloneNode(true) as HTMLElement;
  layer.append(copy);
  const footer = document.querySelector("footer");
  if (footer && footer.getBoundingClientRect().top < innerHeight) layer.append(footer.cloneNode(true));
  layer.querySelectorAll("script, iframe").forEach((element) => element.remove());
  layer.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));

  // A DOM copy has empty canvas and video surfaces. Freeze only visible
  // frames, and never start a second video player inside the copy.
  const surfaces = page.querySelectorAll<HTMLCanvasElement | HTMLVideoElement>("canvas,video");
  copy.querySelectorAll("canvas,video").forEach((node, i) => {
    const source = surfaces[i];
    const canvas = document.createElement("canvas");
    const box = source.getBoundingClientRect();
    canvas.className = source.className;
    canvas.style.cssText = source.style.cssText;
    canvas.style.width = source.offsetWidth + "px";
    canvas.style.height = source.offsetHeight + "px";
    node.replaceWith(canvas);
    if (!box.width || !box.height || box.bottom <= 0 || box.top >= innerHeight) return;
    if (source instanceof HTMLVideoElement && source.readyState < 2) return;
    canvas.width = Math.ceil(box.width * Math.min(2, devicePixelRatio));
    canvas.height = Math.ceil(box.height * Math.min(2, devicePixelRatio));
    canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
  });
  const offset = window.scrollY;
  document.body.append(layer);
  layer.scrollTop = offset;
  return layer;
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [passage, setPassage] = useState<Passage | null>(null);
  const inFlight = useRef(false);
  const frozen = useRef<HTMLDivElement | undefined>(undefined);

  const finish = useCallback(() => {
    frozen.current?.remove();
    frozen.current = undefined;
    inFlight.current = false;
    setPassage(null);
  }, []);

  const go = useCallback((href: string) => {
    if (inFlight.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }
    inFlight.current = true;
    router.prefetch(href);
    setPassage({ href, phase: "cover", started: performance.now(), history: false });
  }, [router]);

  // Keep this listener in front of the router across navigations. Rebinding
  // it on each path change can let history restore before we take the copy.
  const rendered = useRef(pathname);
  useLayoutEffect(() => { rendered.current = pathname; }, [pathname]);
  useLayoutEffect(() => {
    const traverse = (event: PopStateEvent) => {
      const next = location.pathname;
      if (inFlight.current) finish();
      if (next === rendered.current || (rendered.current !== "/" && next !== "/")) return;
      const href = next + location.search + location.hash;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        if (!event.state) router.replace(href, { scroll: false });
        return;
      }
      frozen.current = freezeViewport();
      inFlight.current = true;
      setPassage({ href, phase: "cover", started: performance.now(), history: true });
    };
    window.addEventListener("popstate", traverse, true);
    return () => window.removeEventListener("popstate", traverse, true);
  }, [finish, router]);
  useEffect(() => () => frozen.current?.remove(), []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!passage) return;
    root.dataset.passage = passage.phase;
    root.dataset.passageLocked = "";
    // Reading and scrolling can resume as soon as the pane clears the screen.
    // Let the headline or homepage lens finish its entrance independently.
    const unlock = passage.phase === "reveal" ? window.setTimeout(() => {
      delete root.dataset.passageLocked;
      inFlight.current = false;
    }, REVEAL_MS) : undefined;
    return () => {
      window.clearTimeout(unlock);
      delete root.dataset.passageLocked;
      delete root.dataset.passage;
    };
  }, [passage]);

  useEffect(() => {
    if (!passage) return;
    const destination = passage.href.split(/[?#]/)[0];
    if (passage.phase === "cover") {
      const timer = window.setTimeout(() => {
        frozen.current?.remove();
        frozen.current = undefined;
        setPassage({ ...passage, phase: "hold" });
        if (!passage.history) {
          router.push(passage.href, { scroll: false });
        } else if (pathname !== destination) {
          // Native anchor visits (e.g. Selected work) can leave a history
          // entry without a router tree. Restore it without adding an entry.
          router.replace(passage.href, { scroll: false });
        }
      }, Math.max(0, COVER_MS - (performance.now() - passage.started)));
      return () => window.clearTimeout(timer);
    }
    if (passage.phase === "hold") {
      // Keep the destination covered until the router has committed it.
      if (pathname !== destination) {
        const timeout = window.setTimeout(finish, 5000);
        return () => window.clearTimeout(timeout);
      }
      if (!passage.history) {
        const hash = passage.href.split("#")[1];
        const anchor = hash && document.getElementById(hash);
        if (anchor) anchor.scrollIntoView({ behavior: "instant" });
        else window.scrollTo({ top: 0, behavior: "instant" });
      }
      const delay = Math.max(150, RETURN_AT - (performance.now() - passage.started));
      const timer = window.setTimeout(() => setPassage({ ...passage, phase: "reveal" }), delay);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(finish, REVEAL_MS + SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [passage, pathname, router, finish]);

  useEffect(() => {
    if (!passage) return;
    // Keep the live view under the traveling pane still, without removing the
    // scrollbar or shifting the layout. Native history always takes priority.
    const onKey = (e: KeyboardEvent) => {
      if (!inFlight.current || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        if (passage.phase === "cover" && !passage.history) router.push(passage.href);
        finish();
      } else if (["Tab", " ", "PageDown", "PageUp", "Home", "End", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [passage, finish, router]);

  return (
    <TransitionContext.Provider value={go}>
      {children}
      {passage && <GlassPassage phase={passage.phase} />}
      <span role="status" className="sr-only">
        {passage && passage.phase !== "reveal" ? "Loading…" : ""}
      </span>
    </TransitionContext.Provider>
  );
}

/** The page stays registered to the viewport. Only its headline rises. */
export function PageReveal({ children }: { children: ReactNode }) {
  return <div className={styles.page} data-route-page>{children}</div>;
}

export function TransitionLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const go = useContext(TransitionContext);
  const pathname = usePathname();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (props.target === "_blank" || props.download || !href.startsWith("/") || href.startsWith("//")) return;
    if (href.split("#")[0] === pathname) return;
    e.preventDefault();
    go(href);
  };
  return <Link href={href} onClick={handle} {...props} />;
}
