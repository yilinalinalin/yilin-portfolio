"use client";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { TransitionLink } from "./PageTransition";
import { projects, site } from "@/content/site";
import projectStyles from "./ProjectNavigation.module.css";
import { MenuPanel } from "./MenuPanel";

/**
 * The top bar, on every page. Left: a small dark box with the logo, the page you're on in small
 * caps, and a dot; at the top of the page it opens out into the links (Work, Resume, LinkedIn, Email).
 * Right: the time in New York, and a "::" button that opens the menu: a blurred veil with hobbies and
 * recognitions (components/MenuPanel.tsx).
 */

/** The logo mark from app/icon.svg, drawn in the current colour. */
function Logo() {
  return (
    <svg viewBox="133.5 135.0 330 330" aria-hidden className="h-[18px] w-[18px]" fill="currentColor">
      <rect x="168" y="165" width="35" height="270" />
      <rect x="168" y="400" width="149" height="35" />
      <rect x="281" y="173" width="148" height="35" />
      <rect x="281" y="173" width="35" height="185" />
      <rect x="394" y="173" width="35" height="261" />
    </svg>
  );
}

/** "HOME" on the homepage, the project's name on a case study. */
function pageLabel(path: string) {
  if (path === "/") return "Home";
  const p = projects.find((x) => path === `/work/${x.slug}`);
  if (p) return p.title.replace(" 🚧", "");
  return "Work";
}

/** New York time, "22:55 UTC-5" (UTC-4 in summer), ticking each minute. */
function useNewYorkTime() {
  const [text, setText] = useState("");
  useEffect(() => {
    const zone = "America/New_York";
    const update = () => {
      const now = new Date();
      const time = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
      const offset =
        new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" })
          .formatToParts(now)
          .find((x) => x.type === "timeZoneName")
          ?.value.replace("GMT", "UTC") ?? "";
      setText(`${time} ${offset}`);
    };
    update();
    // Line the next update up with the turn of the minute.
    let id = 0;
    const t = window.setTimeout(() => {
      update();
      id = window.setInterval(update, 60_000);
    }, 60_000 - (Date.now() % 60_000));
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, []);
  return text;
}

const linkedin = site.links.find((l) => l.label === "LinkedIn");
const LINKS: { label: string; href: string; external?: boolean; copy?: string }[] = [
  { label: "Work", href: "/#work" },
  { label: "Resume", href: "/Yilin_Wang_Resume.pdf", external: true },
  ...(linkedin ? [{ label: "LinkedIn", href: linkedin.href, external: true }] : []),
  { label: "Email", href: `mailto:${site.email}`, copy: site.email },
];

/** Near the top of the page the bar shows its links in full; once scrolled it folds into the box. */
function useAtTop() {
  const [top, setTop] = useState(true);
  useEffect(() => {
    const update = () => setTop(window.scrollY < 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return top;
}

export function TopBar() {
  const path = usePathname();
  const time = useNewYorkTime();
  const [open, setOpen] = useState(false);
  // "Email" copies the address and reads "Copied" for a moment.
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);
  const copy = (text: string) => {
    // Older browsers, or no clipboard permission: copy through a hidden text box instead.
    const fallback = () => {
      const box = document.createElement("textarea");
      box.value = text;
      box.setAttribute("readonly", "");
      box.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.append(box);
      box.select();
      document.execCommand("copy");
      box.remove();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(fallback);
    else fallback();
    setCopied(true);
  };
  // Close the menu on a page change or Escape (a click on the veil closes it too).
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const label = pageLabel(path);
  const atTop = useAtTop();
  const [hover, setHover] = useState(false);
  // Full links at the top of the page, or while hovering the folded box.
  const expanded = atTop || hover;
  const linkClass = "flex h-full items-center px-3 text-white/60 transition-colors hover:text-white";

  const projectLabel = {
    "/work/tap-product-selection-pool": "TAP",
    "/work/live-diagnosis": "LIVE Diagnosis",
    "/work/capybara-ai": "Capybara.AI",
    "/work/tiktok-responsive-design": "Responsive",
  }[path];
  const links = LINKS.map((m) =>
                m.copy ? (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => copy(m.copy!)}
                    aria-label={copied ? "Email address copied" : `Copy email address ${m.copy}`}
                    className={`${linkClass} min-w-[68px] justify-center uppercase`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={copied ? "copied" : "email"}
                        className={copied ? "text-white" : ""}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                      >
                        {copied ? "Copied" : m.label}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                ) : m.external ? (
                  <a key={m.label} href={m.href} target="_blank" rel="noreferrer" className={linkClass}>
                    {m.label}
                  </a>
                ) : (
                  <TransitionLink key={m.label} href={m.href} className={linkClass}>
                    {m.label}
                  </TransitionLink>
                )
              );

  return (
    <>
    <header className={`${projectLabel ? projectStyles.bar : ""} site-header pointer-events-none fixed inset-x-0 top-0 z-[90] flex items-start justify-between px-[14px] pt-[17px] font-mono text-[11px] uppercase leading-none tracking-[0.06em]`}>
      {/* Left. At the top of the page: the logo and the links, open on the page. Scrolled: they fold into
          a small dark box with the logo, the page you're on and a dot; hovering the box opens it again. */}
      {projectLabel ? (
        <div className={projectStyles.trail}>
          <TransitionLink href="/" aria-label="Yilin Wang, home"><Logo /></TransitionLink>
          <TransitionLink href="/#work" className="text-white/70">Work</TransitionLink>
          <a href={projectLabel === "TAP" ? "#tap-start" : "#case-start"} className="whitespace-nowrap text-white/50" aria-label={`${projectLabel}, back to top`}>{projectLabel}</a>
          <button type="button" popoverTarget="project-links" aria-label="More links" className="ml-auto grid size-11 cursor-pointer place-items-center text-white/50 hover:text-white">
            <span className="size-1 rounded-full bg-current" />
          </button>
          <nav id="project-links" popover="auto" aria-label="Main" className={projectStyles.links}
            onClick={(event) => { if ((event.target as Element).closest("a")) event.currentTarget.hidePopover(); }}>
            {links}
          </nav>
        </div>
      ) : (
      <motion.div
        layout
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className="pointer-events-auto flex h-[41px] items-center overflow-hidden rounded-[4px] pl-3"
        initial={false}
        animate={{ backgroundColor: expanded && atTop ? "rgba(20,20,20,0)" : "rgba(20,20,20,1)" }}
        transition={{ layout: { duration: 0.45, ease: [0.22, 1, 0.36, 1] }, backgroundColor: { duration: 0.3 } }}
      >
        <TransitionLink href="/" aria-label={`${site.name}, home`} className="flex h-full shrink-0 items-center pr-3 text-white">
          <motion.span layout="position">
            <Logo />
          </motion.span>
        </TransitionLink>
        <AnimatePresence mode="popLayout" initial={false}>
          {expanded ? (
            <motion.nav
              key="links"
              aria-label="Main"
              className="flex h-full items-center pl-6 pr-2"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {links}
            </motion.nav>
          ) : (
            <motion.div
              key="page"
              className="flex h-full w-[min(118px,36vw)] items-center gap-6 pl-3 pr-4 text-white/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <span aria-hidden className="h-[3px] w-[3px] shrink-0 rounded-full bg-white/40" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      )}

      {/* Right: New York time, then the menu button: a dark box like the one on the left, labelled
          "About", that lightens on hover so it reads as something to press. */}
      <div className="pointer-events-auto flex h-[41px] items-center gap-4 text-white/70">
        <time className="hidden tabular-nums sm:block" suppressHydrationWarning>
          {time}
        </time>
        <button
          type="button"
          aria-label={open ? "Close the about panel" : "Open the about panel"}
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((o) => !o)}
          className={`group flex h-[41px] items-center gap-3 rounded-[4px] pl-4 pr-3.5 uppercase transition-colors ${
            open ? "bg-[#262626] text-white" : "bg-[#141414] text-white/75 hover:bg-[#222] hover:text-white"
          }`}
        >
          <span className="relative overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "close" : "about"}
                className="block"
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "-100%", opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {open ? "Close" : "About"}
              </motion.span>
            </AnimatePresence>
          </span>
          {/* Four dots, like "::"; they spread while the panel is open */}
          <svg viewBox="0 0 10 10" aria-hidden className="h-2.5 w-2.5" fill="currentColor">
            {[
              [3, 3],
              [7, 3],
              [3, 7],
              [7, 7],
            ].map(([x, y]) => (
              <motion.circle
                key={`${x}${y}`}
                r="1"
                initial={false}
                animate={{ cx: open ? (x < 5 ? 2 : 8) : x, cy: open ? (y < 5 ? 2 : 8) : y }}
              />
            ))}
          </svg>
        </button>
      </div>
    </header>
    {/* Outside the header, so it doesn't pick up the bar's small caps */}
    <MenuPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}
