"use client";

import { useEffect, useState } from "react";
import styles from "./ProjectNavigation.module.css";

type Item = { id: string; label: string };

export function ProjectSidebar({ items, title, blurb, projectMeta }: { items: Item[]; title: string; blurb: string; projectMeta: string }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items.map(({ id }) => document.getElementById(id));
    // Keep the previous chapter selected through the whitespace between sections.
    const update = () => {
      const line = Math.max(124, window.innerHeight * 0.28);
      let current = items[0]?.id;
      for (const section of sections) {
        if (section && section.getBoundingClientRect().top <= line) current = section.id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);

  return (
    <aside className={styles.sidebar}>
      <nav aria-label="Project sections" className={styles.chapters}>
        <p className="text-ink">{title}</p>
        <p className="text-muted">{blurb}</p>
        <p className="eyebrow mt-5 text-muted">{projectMeta}</p>
        <ul>
          {items.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={id === active ? "location" : undefined}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <label className={styles.picker}>
        <span aria-hidden>•</span>
        <select aria-label="Jump to project section" value={active}
          onChange={(event) => { window.location.hash = event.target.value; }}>
          {items.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
    </aside>
  );
}
