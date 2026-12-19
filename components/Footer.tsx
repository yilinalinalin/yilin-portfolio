"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import styles from "./Footer.module.css";

const linkedin = site.links.find((link) => link.label === "LinkedIn");

function LinkArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35">
      <path d="M2 14 14 2M2.5 2H14v11.5" />
    </svg>
  );
}

function ContactFooter() {
  const footer = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = footer.current;
    if (!el || !("IntersectionObserver" in window)) return;
    // Wait until the beam is comfortably in view. Only reset after the
    // entire footer has left, so a small scroll correction won't replay it.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) el.dataset.closing = "ready";
        else if (entry.intersectionRatio >= 0.4) el.dataset.closing = "play";
      }
    }, { threshold: [0, 0.4] });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer id="contact" ref={footer} className={styles.contact} aria-label="Contact">
      <div aria-hidden="true" className={styles.horizon}>
        <span className="closing-beam" />
        <span className={styles.point} />
      </div>
      <a className={styles.email} href={`mailto:${site.email}`}>
        {site.email}
        <LinkArrow />
      </a>
      <div className={`${styles.bottom} eyebrow`}>
        <p>© {new Date().getFullYear()} {site.name}</p>
        {linkedin && (
          <a href={linkedin.href} target="_blank" rel="noopener noreferrer">
            {linkedin.label}
            <LinkArrow />
          </a>
        )}
      </div>
    </footer>
  );
}

export function Footer() {
  const path = usePathname();
  if (path === "/") return <ContactFooter />;

  return (
    <footer className="bg-black">
      <div className="mx-auto max-w-[1200px] px-5 md:px-[30px]">
        <div className="eyebrow flex items-center justify-between gap-4 border-t border-rule py-8">
          <p className="text-muted">
            © {new Date().getFullYear()} {site.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
