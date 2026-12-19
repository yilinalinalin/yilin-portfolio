"use client";

import { cubicBezier } from "framer-motion";

/** The mask starts closed in the server markup, before the first canvas is painted. */
export function Opening() {
  return (
    <div aria-hidden="true" className="opening-overlay">
      <span className="opening-name">Yilin Wang</span>
      <span className="opening-beam" />
    </div>
  );
}

// Measured from the recording, relative to the first black frame. The shutters
// finish at 1550 ms. Leave a pinpoint in their wake before opening the glass.
const GROW_AT = 1800;
const GROW_FOR = 2750;
const focus = cubicBezier(0.627, 0.176, 0.38, 0.905);

export function playOpening(paint: (progress: number) => void, reduced: MediaQueryList) {
  const root = document.documentElement;
  let frame = 0;
  let start = 0;
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("keydown", skip);
    window.removeEventListener("pointerdown", skip, true);
    reduced.removeEventListener("change", skip);
    root.dataset.opening = "done";
  }

  function skip() {
    finish();
    paint(1);
  }

  function onScroll() {
    if (window.scrollY > 0) skip();
  }

  function tick(now: number) {
    if (!start) {
      start = now;
      root.dataset.opening = "reveal";
    }
    const elapsed = now - start;
    if (elapsed >= GROW_AT + GROW_FOR) {
      finish();
      paint(1);
      return;
    }
    if (elapsed >= GROW_AT) paint(focus((elapsed - GROW_AT) / GROW_FOR));
    frame = requestAnimationFrame(tick);
  }

  // Do not trap visitors behind the animation. A scroll, keyboard action or
  // tap immediately hands control to the normal hero and its project transition.
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("keydown", skip);
  window.addEventListener("pointerdown", skip, true);
  reduced.addEventListener("change", skip);
  frame = requestAnimationFrame(tick);
  return finish;
}
