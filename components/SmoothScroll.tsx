"use client";
import { useEffect } from "react";

/**
 * Adds a little weight to page scrolling with a mouse wheel or trackpad: instead of jumping by each
 * wheel step, the page eases toward where the wheel says it should be, so it starts a touch slower
 * and glides to a stop.
 *
 * Left alone: touch scrolling (phones keep their native feel), pinch-zoom (ctrl + wheel), sideways
 * scrolling, anything inside its own scrollable box or the map, keyboard / scrollbar / anchor
 * scrolling (picked up as they happen), and visitors who ask for reduced motion.
 */

/** Share of the remaining distance covered each frame (at 60 fps): lower feels heavier. */
const EASE = 0.085;
/** Distance per wheel step relative to the browser's own. */
const WHEEL = 0.9;

/** Does the wheel belong to a scrollable box (or the map) between the target and the page? */
function handledInside(target: EventTarget | null, dy: number) {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.classList.contains("leaflet-container")) return true;
    const oy = getComputedStyle(el).overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((dy < 0 && !atTop) || (dy > 0 && !atBottom)) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let target = window.scrollY;
    let current = window.scrollY;
    let frame = 0;
    let last = 0;

    const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

    const step = (now: number) => {
      if (document.documentElement.hasAttribute("data-passage-locked") || document.querySelector("dialog[open]")) {
        current = target = window.scrollY;
        frame = 0;
        return;
      }
      // Frame-rate independent easing: the same feel on 60 Hz and 120 Hz screens.
      const dt = last ? Math.min((now - last) / (1000 / 60), 3) : 1;
      last = now;
      target = Math.max(0, Math.min(target, maxScroll()));
      current += (target - current) * (1 - Math.pow(1 - EASE, dt));
      if (Math.abs(target - current) < 0.5) current = target;
      window.scrollTo({ top: current, behavior: "instant" });
      frame = current === target ? 0 : requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (document.documentElement.hasAttribute("data-passage-locked")) {
        e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (handledInside(e.target, e.deltaY)) return;
      e.preventDefault();
      // deltaMode 1 = lines, 2 = pages (some mice / Firefox); 0 = pixels.
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (!frame) {
        // Starting fresh: pick up from wherever the page actually is.
        current = target = window.scrollY;
        last = 0;
        frame = requestAnimationFrame(step);
      }
      target += e.deltaY * unit * WHEEL;
    };

    // Scrolling from anything else (keys, scrollbar, links, page changes) wins: stop easing and
    // take the page's position as the new starting point.
    const onScroll = () => {
      if (Math.abs(window.scrollY - current) > 2) {
        cancelAnimationFrame(frame);
        frame = 0;
        current = target = window.scrollY;
      }
    };

    // Let a chapter jump take over immediately, even mid-glide.
    const stopGlide = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href^="#"]')) stopGlide();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", stopGlide);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", stopGlide);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return null;
}
