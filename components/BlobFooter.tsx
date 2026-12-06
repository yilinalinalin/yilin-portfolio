"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Blobs } from "./Blobs";

/** Lines the footer text alternates between; each hover on the sphere swaps to the next one. */
const LINES = ["A good design is as simple as water", "Yilin is currently based in New York"];
/** ms per character while typing. */
const TYPE_MS = 42;
/** ms per character while deleting (faster, like holding backspace). */
const DELETE_MS = 18;
/** Sphere radius in CSS px; the quote sits just above its top. */
const RADIUS = 130;

/**
 * Homepage closing band: a quote over a half sphere (Blobs) rising out of the footer.
 * Hovering the sphere deletes the current line and types the next one (LINES), letter by letter,
 * behind a blinking caret.
 *
 * The canvas is taller than the band and overflows upward into the empty space under the last
 * cover, so blobs can fly up past the quote; it ignores the pointer, so the card above still gets
 * its hovers. The footer's top rule is hidden on this page (data-blob-band, see globals.css) so the
 * sphere meets it cleanly.
 */
export function BlobFooter() {
  const [line, setLine] = useState(0);
  const [shown, setShown] = useState(LINES[0].length);
  const [typing, setTyping] = useState(false);
  const lineRef = useRef(0);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const caretTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const type = useCallback(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // no animation: just swap the line
      lineRef.current = (lineRef.current + 1) % LINES.length;
      setLine(lineRef.current);
      setShown(LINES[lineRef.current].length);
      return;
    }
    if (busy.current) return; // mid-animation: let it finish
    busy.current = true;
    if (caretTimer.current) clearTimeout(caretTimer.current);
    setTyping(true);

    // 1. backspace the current line
    let n = LINES[lineRef.current].length;
    const typeNext = () => {
      lineRef.current = (lineRef.current + 1) % LINES.length;
      setLine(lineRef.current);
      const full = LINES[lineRef.current].length;
      let m = 0;
      // 2. type the next one
      timer.current = setInterval(() => {
        m += 1;
        setShown(m);
        if (m >= full && timer.current) {
          clearInterval(timer.current);
          timer.current = null;
          busy.current = false;
          // keep the caret blinking for a moment after the last letter
          caretTimer.current = setTimeout(() => setTyping(false), 900);
        }
      }, TYPE_MS);
    };
    timer.current = setInterval(() => {
      n -= 1;
      setShown(Math.max(n, 0));
      if (n <= 0 && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
        caretTimer.current = setTimeout(typeNext, 160); // a short beat on the empty line
      }
    }, DELETE_MS);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      if (caretTimer.current) clearTimeout(caretTimer.current);
    },
    [],
  );

  return (
    <div data-blob-band className="relative h-[260px] bg-[#1D1D1D]">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[380px]">
        <Blobs centerY={0} radiusPx={RADIUS} onHoverChange={(over) => over && type()} />
      </div>
      <p
        className="pointer-events-none absolute inset-x-0 px-5 text-center text-[18px] text-ink"
        style={{ bottom: `calc(min(${RADIUS}px, 32vw) + 34px)` }}
      >
        {/* The invisible full line holds the width, so the typed text grows from its left edge
            instead of re-centering with every letter. */}
        <span className="sr-only">{LINES[line]}</span>
        <span aria-hidden className="relative inline-block">
          <span className="invisible">{LINES[line]}</span>
          <span className="absolute inset-0 text-left">
            {LINES[line].slice(0, shown)}
            {typing && (
              <span className="ml-[1px] inline-block h-[1.05em] w-[1.5px] translate-y-[0.15em] animate-[caret_0.9s_steps(1)_infinite] bg-ink" />
            )}
          </span>
        </span>
      </p>
    </div>
  );
}
