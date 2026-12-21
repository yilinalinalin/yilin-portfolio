"use client";
import { useEffect, useRef, type CSSProperties } from "react";

/**
 * A muted, looping video that plays only while it's on screen and pauses when scrolled away,
 * so a long case study doesn't download and run every video at once.
 */
export function AutoVideo({
  src,
  poster,
  controls,
  label,
  className,
  style,
}: {
  src: string;
  poster?: string;
  controls?: boolean;
  label: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let manualPause = controls && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    const onPause = () => { if (visible) manualPause = true; };
    const onPlay = () => { manualPause = false; };
    if (controls) {
      v.addEventListener("pause", onPause);
      v.addEventListener("play", onPlay);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) v.pause();
        else if (!manualPause) v.play().catch(() => {});
      },
      // Start a little before it scrolls in, so it's already moving when it appears.
      { rootMargin: controls ? "0px" : "200px 0px" }
    );
    io.observe(v);
    return () => {
      io.disconnect();
      v.removeEventListener("pause", onPause);
      v.removeEventListener("play", onPlay);
    };
  }, [controls]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      aria-label={label}
      className={className}
      style={style}
      controls={controls}
      loop
      muted
      playsInline
      preload="metadata"
    />
  );
}
