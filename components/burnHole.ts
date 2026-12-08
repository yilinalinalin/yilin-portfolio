/**
 * The ragged, glittering hole that burns through a dark sheet: used by the homepage opening
 * (components/Opening.tsx) and by every page transition (components/PageTransition.tsx).
 *
 * `draw(t, time)` paints one frame: t = 0 is the sheet fully dark, t = 1 the hole has swallowed the
 * screen; `time` (seconds) keeps the outline wobbling. Play t backwards to close the hole in.
 */

export const BURN_BG = "#000000";

export function createBurnHole(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let W = 0;
  let H = 0;
  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  resize();

  // Random phases give the hole's outline a different wobble every time.
  const ph = Array.from({ length: 4 }, () => Math.random() * Math.PI * 2);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  const draw = (t: number, time: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = BURN_BG;
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H * 0.47;
    // Slow to start (the glitter gathers first), then sweeps out past the corners.
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const R = e * Math.hypot(W, H) * 0.78;
    const rad = (a: number) =>
      R *
      (1 +
        0.17 * Math.sin(3 * a + ph[0] + time * 1.1) +
        0.09 * Math.sin(5 * a + ph[1] - time * 1.6) +
        0.05 * Math.sin(9 * a + ph[2] + time * 2.2) +
        0.03 * Math.sin(14 * a + ph[3] - time * 3));
    const band = 14 + R * 0.09;

    // The hole itself.
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2;
      const r = rad(a);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.fill();

    // A grainy rim: specks eaten out of the dark just beyond the hole...
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = rad(a) + Math.abs(gauss()) * band;
      const s = 1.5 + Math.random() * 3.5;
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, s, s);
    }
    // ...and specks of dark left behind just inside it.
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = BURN_BG;
    for (let i = 0; i < 500; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = rad(a) - Math.abs(gauss()) * band * 0.6;
      if (r <= 0) continue;
      const s = 1.5 + Math.random() * 3;
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, s, s);
    }

    // Glitter along the rim; it's redrawn at random every frame, which is what makes it shimmer.
    ctx.globalCompositeOperation = "lighter";
    const fade = t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1;
    for (let i = 0; i < 520; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.max(0, rad(a) + gauss() * band * 0.55);
      const k = Math.random();
      const s = 0.8 + k * k * 2.4;
      ctx.fillStyle = `rgba(255,255,255,${(0.25 + 0.75 * Math.random() * Math.random()) * fade})`;
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, s, s);
    }
  };

  return { draw, resize };
}
