"use client";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { hobbyPhotos } from "@/content/menu";
import { recognitions } from "@/content/site";

/**
 * The "::" menu: a blurred veil over the page with a few cards on it.
 * Left: a hobby photo slideshow, a turning globe with Shanghai marked, and a New York clock.
 * Right: recognitions (Red Dot and others).
 * Content lives in content/menu.ts and content/site.ts (recognitions).
 */

const ease = [0.22, 1, 0.36, 1] as const;
const card = "overflow-hidden rounded-[6px] bg-[#141414]";

// ---------- Hobbies slideshow ----------

const SLIDE_MS = 3800;

function Hobbies() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % hobbyPhotos.length), SLIDE_MS);
    return () => window.clearInterval(id);
  }, []);
  const ph = hobbyPhotos[i];
  // Progress bars for a window of up to 8 photos around the current one.
  const count = Math.min(8, hobbyPhotos.length);
  const start = Math.min(Math.max(0, i - 3), hobbyPhotos.length - count);
  return (
    <div className={`${card} relative aspect-[5/3]`}>
      <AnimatePresence initial={false}>
        <motion.div key={ph.src} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease }}>
          <Image src={ph.src} alt={ph.caption} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
        </motion.div>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
      <p className="absolute bottom-6 left-4 font-mono text-[11px] uppercase tracking-[0.06em] text-white">
        {ph.caption}
        {ph.city && <span className="text-white/55"> · {ph.city}</span>}
      </p>
      <div className="absolute inset-x-4 bottom-3 flex gap-1.5">
        {Array.from({ length: count }).map((_, k) => {
          const n = start + k;
          return (
            <span key={n} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/25">
              {n < i && <span className="block h-full w-full bg-white" />}
              {n === i && (
                <motion.span key={i} className="block h-full bg-white" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: SLIDE_MS / 1000, ease: "linear" }} />
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Globe ----------

/** Cities marked on the globe: [latitude, longitude]. Shanghai glows; New York is a small dot. */
const SHANGHAI: [number, number] = [31.23, 121.47];
const NEW_YORK: [number, number] = [40.71, -74.0];

/** A slowly turning wireframe globe (orthographic, drawn on a canvas), with Shanghai marked. */
function Globe() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tilt = (-18 * Math.PI) / 180;
    let raf = 0;
    // Start with Shanghai facing the viewer.
    let spin = (-SHANGHAI[1] * Math.PI) / 180;
    let last = performance.now();

    const project = (lat: number, lon: number, r: number, c: number) => {
      const φ = (lat * Math.PI) / 180;
      const λ = (lon * Math.PI) / 180 + spin;
      const x = Math.cos(φ) * Math.sin(λ);
      let y = Math.sin(φ);
      let z = Math.cos(φ) * Math.cos(λ);
      // Tilt toward the viewer so the north pole leans back a little.
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
      z = y * Math.sin(tilt) + z * Math.cos(tilt);
      y = y2;
      return { x: c + x * r, y: c - y * r, z };
    };

    const draw = (now: number) => {
      const dpr = window.devicePixelRatio || 1;
      const size = canvas.clientWidth;
      if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const c = size / 2;
      const r = size * 0.46;
      if (!reduce) spin += ((now - last) / 1000) * 0.18;
      last = now;

      // Sphere
      const g = ctx.createRadialGradient(c - r * 0.35, c - r * 0.35, r * 0.1, c, c, r);
      g.addColorStop(0, "#2a2a2a");
      g.addColorStop(1, "#151515");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fill();

      // Graticule: front lines brighter, back lines faint.
      const line = (pts: { x: number; y: number; z: number }[]) => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          ctx.strokeStyle = a.z > 0 && b.z > 0 ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.06)";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      };
      ctx.lineWidth = 0.7;
      for (let lon = -180; lon < 180; lon += 20) {
        const pts = [];
        for (let lat = -90; lat <= 90; lat += 5) pts.push(project(lat, lon, r, c));
        line(pts);
      }
      for (let lat = -60; lat <= 60; lat += 20) {
        const pts = [];
        for (let lon = -180; lon <= 180; lon += 5) pts.push(project(lat, lon, r, c));
        line(pts);
      }

      // Rim
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();

      // Cities
      const ny = project(...NEW_YORK, r, c);
      if (ny.z > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.beginPath();
        ctx.arc(ny.x, ny.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      const sh = project(...SHANGHAI, r, c);
      if (sh.z > 0) {
        const pulse = reduce ? 0.5 : (Math.sin(now / 450) + 1) / 2;
        ctx.fillStyle = `rgba(255,255,255,${0.12 + 0.18 * (1 - pulse)})`;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 4 + pulse * 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`${card} relative flex aspect-square items-center justify-center`}>
      <canvas ref={ref} aria-hidden className="aspect-square w-[86%]" />
      <p className="absolute bottom-3 left-3 rounded-[3px] bg-black/60 px-2 py-1 font-mono text-[11px] uppercase leading-[1.15] tracking-[0.06em] text-white backdrop-blur-sm">
        From
        <br />
        Shanghai
      </p>
      <span className="sr-only">A turning globe with Shanghai marked</span>
    </div>
  );
}

// ---------- Clock ----------

function nyParts() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZoneName: "short" }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { h: Number(get("hour")) % 24, m: Number(get("minute")), s: Number(get("second")), zone: get("timeZoneName") };
}

function Clock() {
  const [t, setT] = useState<ReturnType<typeof nyParts> | null>(null);
  useEffect(() => {
    setT(nyParts());
    const id = window.setInterval(() => setT(nyParts()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const hourDeg = t ? ((t.h % 12) + t.m / 60) * 30 : 0;
  const minDeg = t ? (t.m + t.s / 60) * 6 : 0;
  return (
    <div className={`${card} relative flex aspect-square items-center justify-center`}>
      <svg viewBox="0 0 100 100" className="w-[86%]" aria-hidden>
        <circle cx="50" cy="50" r="48" fill="#202020" />
        <line x1="50" y1="50" x2="50" y2="22" stroke="#9a9a9a" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${hourDeg} 50 50)`} />
        <line x1="50" y1="50" x2="50" y2="10" stroke="#d6d6d6" strokeWidth="0.9" strokeLinecap="round" transform={`rotate(${minDeg} 50 50)`} />
        <circle cx="50" cy="50" r="1.8" fill="none" stroke="#bdbdbd" strokeWidth="0.8" />
      </svg>
      <p className="absolute left-3 top-1/2 -translate-y-1/2 rounded-[3px] bg-[#262626] px-2 py-1 font-mono text-[11px] uppercase leading-[1.15] tracking-[0.06em] text-white tabular-nums" suppressHydrationWarning>
        {t ? `${String(t.h).padStart(2, "0")}:${String(t.m).padStart(2, "0")}` : "--:--"}
        <br />
        {t?.zone ?? ""}
      </p>
      <span className="sr-only">Time in New York</span>
    </div>
  );
}

// ---------- Recognitions ----------

function Recognitions() {
  return (
    <div className={`${card} px-6 pb-2 pt-5`}>
      <p className="eyebrow text-white/60">Recognitions</p>
      <ul className="mt-3">
        {recognitions.map((r) => {
          const body = (
            <div className="flex items-center gap-5 border-t border-white/10 py-5 first:border-t-0">
              <div className="min-w-0 flex-1">
                <p className="subheading text-balance text-white">{r.title}</p>
                <p className="reading mt-1 text-white/55">{r.honor}</p>
              </div>
              <div className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[3px]" style={{ backgroundColor: r.coverBackground ?? "#222" }}>
                {r.cover && <Image src={r.cover} alt="" fill sizes="84px" className={r.coverBackground ? "object-contain" : "object-cover"} />}
              </div>
            </div>
          );
          return (
            <li key={r.title}>
              {r.href ? (
                <a href={r.href} target={r.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="block transition-opacity hover:opacity-80">
                  {body}
                </a>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- Panel ----------

export function MenuPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Hold the page still underneath while the menu is open.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="menu"
          id="site-menu"
          className="fixed inset-0 z-[85] overflow-y-auto bg-black/45 backdrop-blur-2xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease }}
          // A click on the veil itself (not a card) closes the menu.
          onClick={(e) => {
            if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.veil !== undefined) onClose();
          }}
        >
          <div data-veil className="grid grid-cols-1 gap-4 px-[14px] pb-10 pt-[76px] md:ml-auto md:max-w-[1280px] md:grid-cols-[minmax(0,0.74fr)_minmax(0,1fr)] md:gap-8 md:pl-[5vw]">
            {/* Left column */}
            <motion.div data-veil className="flex flex-col gap-4 md:gap-8" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.08 }}>
              <Hobbies />
              <div className="grid grid-cols-2 gap-4 md:gap-8">
                <Globe />
                <Clock />
              </div>
            </motion.div>
            {/* Right column */}
            <motion.div data-veil className="flex flex-col gap-4 md:gap-8" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.16 }}>
              <Recognitions />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
