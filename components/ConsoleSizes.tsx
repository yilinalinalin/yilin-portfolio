"use client";

import Image from "next/image";
import { useState } from "react";

const screens = [
  { width: 1280, height: 680, file: "min", note: "At the smallest size, products, video and chat stay side by side." },
  { width: 1440, height: 780, file: "design-2", note: "At the design size, the product list and chat have room for more items." },
  { width: 1920, height: 1080, file: "max", note: "On a larger display, the preview grows and more products fit above the fold." },
];

export function ConsoleSizes() {
  const [index, setIndex] = useState(1);
  const current = screens[index];
  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-[#151618]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <span className="eyebrow text-muted">Compare screen sizes</span>
        <div role="group" aria-label="Console size" className="flex w-full rounded-lg bg-black/60 p-1 sm:w-auto">
          {screens.map(({ width, height }, i) => (
            <button key={width} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}
              className="min-h-10 flex-1 cursor-pointer whitespace-nowrap rounded-md px-1 font-mono text-[clamp(10px,2.7vw,12px)] text-muted transition-colors hover:text-ink aria-pressed:bg-[#31343a] aria-pressed:text-white sm:px-3">
              {width} × {height}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mx-3 grid aspect-video place-items-center sm:mx-6">
        {screens.map(({ width, height, file }, i) => (
          <Image key={file} src={`/images/responsive/${file}.webp`} width={width} height={height}
            unoptimized alt={i === index ? `TikTok Shop LIVE console at ${width} by ${height} pixels` : ""}
            className="absolute w-full rounded-[4px] shadow-xl motion-safe:transition-[transform,opacity] motion-safe:duration-500"
            style={{ transform: `scale(${current.width / 1920})`, opacity: i === index ? 1 : 0 }} />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm sm:px-6">
        <p aria-live="polite" className="max-w-[60ch] text-[#c1c2c6]">{current.note}</p>
        <a className="text-ink hover:text-accent" href={`/images/responsive/${current.file}.webp`} target="_blank" rel="noreferrer">Full size ↗</a>
      </div>
    </div>
  );
}

export function ContainerRule() {
  const [width, setWidth] = useState(1440);
  const content = width - 220 - 48;
  return (
    <div className="rounded-xl border border-rule bg-[#101521] p-5 sm:p-8">
      <label htmlFor="desktop-width" className="flex items-center justify-between gap-4 text-sm">
        Browser width
        <output className="font-mono text-[#96bcff]">{width} px</output>
      </label>
      <input id="desktop-width" type="range" min={1280} max={1920} step={10} value={width}
        onChange={e => setWidth(Number(e.target.value))} aria-label="Browser width in pixels"
        aria-valuetext={`${width} pixels, ${content} pixels for content`}
        className="my-3 h-7 w-full cursor-ew-resize accent-accent" />
      <div className="flex h-36 flex-col overflow-hidden rounded-md border border-white/20 bg-[#080c14]" style={{ width: `${width / 1920 * 100}%` }}>
        <div className="border-b border-white/15 bg-white/5 py-2 text-center font-mono text-xs text-muted">60 px</div>
        <div className="flex flex-1">
          <div className="grid place-items-center bg-[#273144] font-mono text-xs text-ink" style={{ width: `${220 / width * 100}%` }}><span className="[writing-mode:vertical-rl]">220 px</span></div>
          <div className="my-2 grid flex-1 place-items-center rounded border border-[#4d8bff] bg-[#163368] text-center text-sm text-white" style={{ marginInline: `${24 / width * 100}%` }}>
            <div>Content<br /><strong className="font-mono">{content} px</strong></div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-[#bbc4d7]">Width calculation · {width} − 220 − (2 × 24) = {content} px</p>
    </div>
  );
}
