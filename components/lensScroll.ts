// The live first project stays in its slot. Only its presentation moves, so the
// last frame, the hover animation and the click target all use the same artwork.
export type LensFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  reveal: number;
  level: number;
};
type Renderer = {
  origin: () => { x: number; y: number; size: number; stretchX: number; stretchY: number };
  present: (frame: LensFrame | null) => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(a: number, b: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function bindLensScroll(stage: HTMLElement, renderer: Renderer, reduce: MediaQueryList) {
  const track = stage.closest<HTMLElement>("[data-lens-track]");
  const hero = stage.closest<HTMLElement>("[data-lens-hero]");
  const work = document.getElementById("work");
  const slot = work?.querySelector<HTMLElement>("[data-lead-slot]");
  const art = slot?.querySelector<HTMLElement>("[data-lead-art]");
  if (!track || !hero || !work || !slot || !art) return () => {};

  let previous = -1;
  let frame = 0;
  const sync = () => {
    frame = 0;
    const bounds = work.getBoundingClientRect();
    const h = stage.clientHeight;
    const w = stage.clientWidth;
    const travel = track.offsetHeight - h;
    const p = reduce.matches || travel <= 0 || !w || !h || bounds.top >= travel - 1
      ? 0 : bounds.top <= 1 ? 1 : 1 - bounds.top / travel;
    if ((p === 0 || p === 1) && previous === p) return;
    previous = p;

    if (p === 0 || p === 1) {
      // Remove transforms and masks at the endpoints, including after anchor
      // navigation, restoring normal focus, hover and compositing on the grid.
      work.toggleAttribute("data-travelling", false);
      for (const name of ["--details", "--head-y", "--tail-y"]) work.style.removeProperty(name);
      art.removeAttribute("style");
      hero.style.removeProperty("--intro");
      hero.style.removeProperty("--type");
      hero.toggleAttribute("data-docked", p === 1);
      hero.toggleAttribute("data-travelling", false);
      renderer.present(null);
      return;
    }

    const target = slot.getBoundingClientRect();
    const source = renderer.origin();
    const open = smooth(0.035, 0.68, p);
    const level = smooth(0, 0.24, p);
    const dock = smooth(0.65, 1, p);
    // Let the frame clear the copy column just ahead of its vertical landing.
    const side = smooth(0.63, 0.94, p);
    const reveal = smooth(0.195, 0.47, p);
    const targetX = target.left + target.width / 2;
    const targetY = target.top - bounds.top + target.height / 2;
    const peakWidth = Math.max(target.width, Math.min(w * 0.91, h * 1.97));
    const stacked = target.width > w * 0.75;
    const peakHeight = Math.max(target.height, Math.min(h * 0.92, peakWidth * (stacked ? 0.96 : 0.73)));
    const x = mix(mix(source.x, w * 0.5, open), targetX, side);
    const y = mix(mix(source.y, h * 0.5, open), targetY, dock);
    const width = mix(mix(source.size * source.stretchX, peakWidth, open), target.width, side);
    const height = mix(mix(source.size * source.stretchY, peakHeight, open), target.height, dock);
    const corner = parseFloat(getComputedStyle(slot).borderTopLeftRadius);
    const radius = mix(mix(source.size * 0.23, Math.max(corner, peakWidth * 0.035), open), corner, dock);

    hero.removeAttribute("data-docked");
    hero.setAttribute("data-travelling", "");
    hero.style.setProperty("--intro", String(1 - smooth(0, 0.14, p)));
    hero.style.setProperty("--type", String(1 - smooth(0.36, 0.72, p)));
    // A trackpad or native anchor scroll can stop a few pixels short. The
    // cover and View case are already visible and should accept clicks here.
    work.setAttribute("data-travelling", p >= 0.94 ? "landing" : "");
    // Keep each neighbouring row at its own edge of the moving frame. In
    // particular the mobile heading must never peek out from behind the art.
    work.style.setProperty("--details", String(smooth(stacked ? 0.755 : 0.846, 0.995, p)));
    work.style.setProperty("--head-y", y - height / 2 - target.top + "px");
    work.style.setProperty("--tail-y", y + height / 2 - target.bottom + "px");

    // A uniform scale and a rounded crop let the lens change aspect without
    // flattening the UI artwork. Register it to the moving slot on every frame.
    const scale = Math.max(width / target.width, height / target.height) * (1 + 0.12 * (1 - open));
    const insetX = Math.max(0, (target.width - width / scale) / 2);
    const insetY = Math.max(0, (target.height - height / scale) / 2);
    const dx = x - targetX;
    const dy = y - target.top - target.height / 2;
    art.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${scale})`;
    art.style.clipPath = `inset(${insetY}px ${insetX}px round ${radius / scale}px)`;
    art.style.opacity = reveal === 0 ? "0" : "1";
    art.style.setProperty("--rim-light", String(1 - dock));
    art.style.setProperty("--bevel-x", insetX + "px");
    art.style.setProperty("--bevel-y", insetY + "px");
    art.style.setProperty("--bevel-r", radius / scale + "px");
    // Light enters from the lower left. Express the wave in the cropped
    // window's coordinates so it cannot shift when the cover changes aspect.
    const wave = reveal * 122 - 22;
    art.style.maskImage = reveal >= 1 ? "none" :
      `radial-gradient(ellipse ${width / scale * Math.SQRT2}px ${height / scale * Math.SQRT2}px at ${insetX}px calc(100% - ${insetY}px), black ${wave}%, transparent ${wave + 22}%)`;
    renderer.present({ x, y, width, height, radius, reveal, level });
  };

  const queue = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };
  const resize = () => {
    previous = -1;
    queue();
  };
  const focusWork = () => {
    if (work.getAttribute("data-travelling") === "") work.scrollIntoView({ behavior: "instant" });
  };
  const observer = new ResizeObserver(resize);
  observer.observe(slot);
  observer.observe(track);
  observer.observe(stage);
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("pageshow", resize);
  reduce.addEventListener("change", resize);
  work.addEventListener("focusin", focusWork);
  sync();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", queue);
    window.removeEventListener("pageshow", resize);
    reduce.removeEventListener("change", resize);
    work.removeEventListener("focusin", focusWork);
  };
}
