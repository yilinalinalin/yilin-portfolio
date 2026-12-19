"use client";

import { useEffect, useRef } from "react";
import { mountLens } from "./lensRenderer";
import styles from "./LensHero.module.css";

export function LensHero() {
  const stage = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLHeadingElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (stage.current && intro.current && foot.current) {
      return mountLens(stage.current, intro.current, foot.current);
    }
  }, []);
  return (
    <div className={styles.track} data-lens-track>
      <section className={styles.shell} data-lens-hero aria-label="Introduction">
        <h1 ref={intro} className={styles.intro}>
          I’m <strong>Yilin Wang</strong>, a product designer who turns good design into <strong>growth</strong>,
          for businesses and the people who use them.
        </h1>
        <div
          ref={stage}
          className={styles.stage}
          tabIndex={0}
          role="group"
          aria-label="Yilin. Move the lens with your pointer or arrow keys. Home resets it."
          aria-describedby="lens-message"
        />
        <span className="sr-only" id="lens-message">
          Research and strategy, product design, prototyping and motion. TikTok Shop, Phia and Capybara.AI. A good
          design worth a second look
        </span>
        <div ref={foot} className={styles.foot}>
          <a href="#work">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 2v15M3 10l7 7 7-7" />
            </svg>
            Selected work
          </a>
        </div>
      </section>
    </div>
  );
}
