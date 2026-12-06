"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Text that changes by typing: when `text` changes, it backspaces to the part both strings share
 * ("Yilin is a "), then types the rest, behind a blinking caret. A change mid-animation just
 * retargets from wherever it is. The first render shows the text as is (no typing on load), and
 * reduced motion swaps instantly. Screen readers get the whole text, never the partial one.
 */
export function TypeSwap({
  text,
  typeMs = 20,
  deleteMs = 10,
  caretClassName = "",
}: {
  text: string;
  /** ms per character typed. */
  typeMs?: number;
  /** ms per character deleted (faster, like holding backspace). */
  deleteMs?: number;
  caretClassName?: string;
}) {
  const [shown, setShown] = useState(text);
  const [caret, setCaret] = useState(false);
  const shownRef = useRef(text);

  useEffect(() => {
    if (shownRef.current === text) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shownRef.current = text;
      setShown(text);
      return;
    }
    setCaret(true);
    let t: ReturnType<typeof setTimeout>;
    let deleting = false;
    const tick = () => {
      const cur = shownRef.current;
      let next: string;
      let wait: number;
      if (!text.startsWith(cur)) {
        next = cur.slice(0, -1); // backspace until what's left is a prefix of the new text
        wait = deleteMs;
        deleting = true;
      } else if (cur.length < text.length) {
        if (deleting) {
          // a short beat at the turn from deleting to typing
          deleting = false;
          t = setTimeout(tick, 220);
          return;
        }
        next = text.slice(0, cur.length + 1);
        wait = typeMs;
      } else {
        t = setTimeout(() => setCaret(false), 900); // caret lingers a moment after the last letter
        return;
      }
      shownRef.current = next;
      setShown(next);
      t = setTimeout(tick, wait);
    };
    t = setTimeout(tick, deleteMs);
    return () => clearTimeout(t);
  }, [text, typeMs, deleteMs]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {shown}
        {caret && (
          <span
            className={`ml-[0.04em] inline-block h-[0.95em] w-[0.06em] min-w-[1.5px] translate-y-[0.12em] animate-[caret_0.9s_steps(1)_infinite] bg-current ${caretClassName}`}
          />
        )}
      </span>
    </>
  );
}
