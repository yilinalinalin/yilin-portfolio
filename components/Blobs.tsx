"use client";
import { useEffect, useRef } from "react";

/**
 * Raymarched metaballs: a grainy grey sphere that pinches off small blobs when hovered.
 * They spring back and melt into it again. Volume is conserved, so the sphere shrinks
 * while a blob is out. Four blobs merge into the sphere the first time it scrolls into
 * view. The canvas is transparent, so it sits on whatever background its parent has.
 */

// ---------------------------------------------------------------------------
// Tunables
// ---------------------------------------------------------------------------
const CFG = {
  maxBlobs: 8, // shader array size (main + children)
  totalRadius: 1.0, // radius of the sphere when everything is merged
  childFrac: 0.4, // child radius as a fraction of totalRadius
  maxChildren: 4,
  smoothK: 0.55, // smin blend: larger = gooier necks
  launchSpeed: 3.2, // initial velocity of a pinched-off blob
  childSpring: 2.6, // pull of child back to main
  childDamp: 0.8,
  mainSpring: 12.0, // pull of main back to center
  mainDamp: 3.2,
  recoil: 0.7, // how much main is pushed opposite on launch
  hoverCooldown: 1.1, // seconds between launches while moving over the sphere
  enterCooldown: 0.5, // seconds before re-entering the sphere can launch again
  hoverMinMove: 0.004, // cursor must be moving (world units per event) to launch
  absorbRate: 3.2, // how fast a returning child dissolves into main
  grain: 0.16,
  camZ: 7.0,
  maxDpr: 1.5,
};

const VERT = `
attribute vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
#define N ${CFG.maxBlobs}
uniform vec2  uRes;
uniform float uTime;
uniform vec4  uBlob[N];   // xyz = position, w = radius
uniform vec3  uVel[N];    // velocity, used for squash & stretch
uniform float uWobble;
uniform vec2  uMouse;     // -1..1, for a subtle light shift
uniform float uK;
uniform float uGrain;
uniform float uCamZ;
uniform float uFocal;
uniform float uCenterY;  // 0 = sphere center on the bottom edge, 0.5 = middle

float smin(float a, float b, float k){
  float h = clamp(0.5 + 0.5*(b - a)/k, 0.0, 1.0);
  return mix(b, a, h) - k*h*(1.0 - h);
}

// sphere stretched along its velocity (volume-preserving ellipsoid approx)
float blob(vec3 p, vec4 b, vec3 v){
  vec3 q = p - b.xyz;
  float sp = length(v);
  if (sp > 1e-3) {
    vec3 n = v / sp;
    float s = 1.0 + min(sp * 0.045, 0.3);
    float along = dot(q, n);
    vec3 perp = q - n * along;
    q = perp * sqrt(s) + n * (along / s);
    return (length(q) - b.w) / sqrt(s);
  }
  return length(q) - b.w;
}

float map(vec3 p){
  float d = 1e5;
  for (int i = 0; i < N; i++) {
    if (uBlob[i].w <= 0.001) continue;
    d = smin(d, blob(p, uBlob[i], uVel[i]), uK);
  }
  d += uWobble * 0.06 * sin(p.x*3.1 + uTime*7.0) * sin(p.y*2.7 - uTime*6.0) * sin(p.z*3.3 + uTime*5.0);
  return d;
}

vec3 calcNormal(vec3 p){
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(
    map(p + e.xyy) - map(p - e.xyy),
    map(p + e.yxy) - map(p - e.yxy),
    map(p + e.yyx) - map(p - e.yyx)));
}

float hash(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - vec2(0.5*uRes.x, uCenterY*uRes.y)) / uRes.y;
  vec3 ro = vec3(0.0, 0.0, uCamZ);
  vec3 rd = normalize(vec3(uv, -uFocal));

  float t = 0.0;
  bool hit = false;
  for (int i = 0; i < 96; i++) {
    vec3 p = ro + rd*t;
    float d = map(p);
    if (d < 0.0008) { hit = true; break; }
    t += d * 0.9;
    if (t > 16.0) break;
  }

  if (!hit) { gl_FragColor = vec4(0.0); return; }

  vec3 p = ro + rd*t;
  vec3 n = calcNormal(p);
  vec3 L = normalize(vec3(-0.45 + uMouse.x*0.35, 0.9 + uMouse.y*0.25, 0.45));
  float diff = max(dot(n, L), 0.0);
  float shade = pow(diff, 1.9) * 0.62 + 0.01;
  float g = hash(gl_FragCoord.xy + fract(uTime*13.0)*100.0) - 0.5;
  shade += g * uGrain * (0.08 + shade);
  vec3 col = pow(vec3(max(shade, 0.0)), vec3(0.4545));
  gl_FragColor = vec4(col, 1.0);
}`;

type Vec3 = [number, number, number];
type Body = { pos: Vec3; vel: Vec3; r: number };
type Child = Body & { age: number; absorbing: boolean; minAge: number; spring: number };

type BlobsProps = {
  className?: string;
  /** Radius of the merged sphere in CSS pixels (shrinks on narrow screens). */
  radiusPx?: number;
  /** Where the sphere's center sits, from the bottom: 0 = on the bottom edge (half sphere), 0.5 = middle. */
  centerY?: number;
  /** Called when the mouse moves onto (true) or off (false) the sphere. */
  onHoverChange?: (over: boolean) => void;
};

export function Blobs({ className = "", radiusPx = 130, centerY = 0.5, onHoverChange }: BlobsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // kept in a ref so a new callback each render doesn't restart the WebGL effect
  const hoverRef = useRef(onHoverChange);
  useEffect(() => {
    hoverRef.current = onHoverChange;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return; // no WebGL: leave the space empty

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // --- GL program -------------------------------------------------------
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: U("uRes"), time: U("uTime"), blob: U("uBlob"), vel: U("uVel"), wobble: U("uWobble"),
      mouse: U("uMouse"), k: U("uK"), grain: U("uGrain"), camZ: U("uCamZ"), focal: U("uFocal"),
      centerY: U("uCenterY"),
    };
    gl.uniform1f(u.k, CFG.smoothK);
    gl.uniform1f(u.grain, CFG.grain);
    gl.uniform1f(u.camZ, CFG.camZ);
    gl.uniform1f(u.centerY, centerY);

    // focal length is derived from the canvas size so the sphere keeps a fixed pixel radius
    let focal = 1.6;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, CFG.maxDpr);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      const rpx = Math.min(radiusPx, width * 0.32);
      focal = height > 0 ? (rpx / height) * (CFG.camZ / CFG.totalRadius) : 1.6;
      gl.uniform1f(u.focal, focal);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    // --- Physics: main radius = cbrt(R^3 - sum(child r^3)) -----------------
    const R3 = CFG.totalRadius ** 3;
    const main: Body = { pos: [0, 0, 0], vel: [0, 0, 0], r: CFG.totalRadius };
    let children: Child[] = [];
    let wobble = 0;
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

    const newChild = (pos: Vec3, vel: Vec3, r: number, minAge = 1.4, spring = CFG.childSpring): Child => ({
      pos: [...pos] as Vec3, vel: [...vel] as Vec3, r, age: 0, absorbing: false, minAge, spring,
    });

    let introPlayed = false;
    const playIntro = () => {
      introPlayed = true;
      if (reducedMotion) return;
      const r = Math.cbrt(R3 / 4) * 0.999;
      const spots: Vec3[] =
        centerY < 0.25
          ? [[-2.8, 1.0, -0.5], [2.6, 1.3, 0.3], [1.5, 1.8, -0.2], [-1.5, 1.7, 0.4]]
          : [[-2.2, 1.0, -0.5], [2.0, 1.4, 0.3], [1.6, -1.6, -0.2], [-1.4, -1.5, 0.4]];
      // a gentle swirl in; slower when anchored low so they don't drift out of the top
      const swirl = centerY < 0.25 ? 0.25 : 0.8;
      children = spots.map((s) => newChild(s, [s[1] * swirl, -s[0] * swirl, 0], r, 0.6, 4.0));
    };

    const mainRadius = () => {
      let v = R3;
      for (const c of children) v -= c.r ** 3;
      return Math.cbrt(Math.max(v, 0));
    };

    const screenToWorld = (clientX: number, clientY: number): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      const x = (clientX - rect.left - rect.width / 2) / rect.height;
      const y = (rect.bottom - clientY - centerY * rect.height) / rect.height;
      const s = CFG.camZ / focal; // projection onto the z = 0 plane
      return [x * s, y * s];
    };

    const overSphere = (clientX: number, clientY: number) => {
      const [wx, wy] = screenToWorld(clientX, clientY);
      return Math.hypot(wx - main.pos[0], wy - main.pos[1]) <= main.r * 1.05;
    };

    // moveX/moveY: cursor motion in world units, used to flick the blob along the gesture
    const launch = (clientX: number, clientY: number, moveX = 0, moveY = 0) => {
      if (reducedMotion) return false;
      const [wx, wy] = screenToWorld(clientX, clientY);
      const dx = wx - main.pos[0], dy = wy - main.pos[1];
      const dist = Math.hypot(dx, dy);
      if (dist > main.r * 1.08) return false;
      if (children.filter((c) => !c.absorbing).length >= CFG.maxChildren) return false;
      const rc = CFG.totalRadius * CFG.childFrac;
      if (main.r ** 3 - rc ** 3 < (0.35 * CFG.totalRadius) ** 3) return false;

      let nx = dist > 1e-3 ? dx / dist : Math.cos(Math.random() * 6.28);
      let ny = dist > 1e-3 ? dy / dist : Math.sin(Math.random() * 6.28);
      const ml = Math.hypot(moveX, moveY);
      if (ml > 1e-4) {
        nx = nx * 0.45 + (moveX / ml) * 0.55;
        ny = ny * 0.45 + (moveY / ml) * 0.55;
        const l = Math.hypot(nx, ny) || 1;
        nx /= l; ny /= l;
      }
      const a = (Math.random() - 0.5) * 0.4;
      [nx, ny] = [nx * Math.cos(a) - ny * Math.sin(a), nx * Math.sin(a) + ny * Math.cos(a)];
      if (centerY < 0.25 && ny < 0.35) {
        // anchored to the bottom: anything below would be cut off, so send it up and out instead
        ny = 0.35 + Math.random() * 0.25;
        const l = Math.hypot(nx, ny) || 1;
        nx /= l; ny /= l;
      }
      const nz = (Math.random() - 0.3) * 0.5;

      const start: Vec3 = [main.pos[0] + nx * main.r * 0.55, main.pos[1] + ny * main.r * 0.55, main.pos[2] + nz * 0.3];
      const sp = CFG.launchSpeed * (0.85 + Math.random() * 0.3);
      children.push(newChild(start, [nx * sp, ny * sp, nz * sp], rc));
      main.vel[0] -= nx * CFG.recoil;
      main.vel[1] -= ny * CFG.recoil;
      wobble = Math.min(wobble + 0.4, 0.7);
      return true;
    };

    // --- Input: hover launches; touch screens tap instead ------------------
    let lastLaunch = -Infinity, wasOver = false;
    let prevWorld: [number, number] | null = null;
    // Listeners live on the window and the canvas ignores the pointer, so the canvas can overflow
    // onto neighbouring content (blobs fly over it) without blocking its hovers and clicks.
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!inside) {
        if (wasOver || prevWorld) onLeave();
        return;
      }
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      if (e.pointerType !== "mouse") return;

      const w = screenToWorld(e.clientX, e.clientY);
      const mv = prevWorld ? [w[0] - prevWorld[0], w[1] - prevWorld[1]] : [0, 0];
      prevWorld = w;
      const over = overSphere(e.clientX, e.clientY);
      const now = performance.now();
      const entering = over && !wasOver;
      const moving = Math.hypot(mv[0], mv[1]) > CFG.hoverMinMove;
      const cooldown = entering ? CFG.enterCooldown : CFG.hoverCooldown;
      if (over && (entering || moving) && now - lastLaunch > cooldown * 1000) {
        if (launch(e.clientX, e.clientY, mv[0], mv[1])) lastLaunch = now;
      }
      if (over !== wasOver) hoverRef.current?.(over);
      wasOver = over;
    };
    const onLeave = () => {
      if (wasOver) hoverRef.current?.(false);
      wasOver = false; prevWorld = null; mouse.x = 0; mouse.y = 0;
    };
    const onDown = (e: PointerEvent) => { if (e.pointerType !== "mouse") launch(e.clientX, e.clientY); };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    const step = (dt: number) => {
      const target = [mouse.sx * 0.12, mouse.sy * 0.08, 0];
      for (let i = 0; i < 3; i++) {
        const a = -CFG.mainSpring * (main.pos[i] - target[i]) - CFG.mainDamp * main.vel[i];
        main.vel[i] += a * dt;
        main.pos[i] += main.vel[i] * dt;
      }
      for (const c of children) {
        c.age += dt;
        for (let i = 0; i < 3; i++) {
          const a = -c.spring * (c.pos[i] - main.pos[i]) - CFG.childDamp * c.vel[i];
          c.vel[i] += a * dt;
          c.pos[i] += c.vel[i] * dt;
        }
        const d = Math.hypot(c.pos[0] - main.pos[0], c.pos[1] - main.pos[1], c.pos[2] - main.pos[2]);
        if (!c.absorbing && c.age > c.minAge && d < (main.r + c.r) * 0.75) {
          c.absorbing = true;
          for (let i = 0; i < 3; i++) main.vel[i] += c.vel[i] * 0.15;
          wobble = Math.min(wobble + 0.15, 0.7);
        }
        if (c.absorbing) {
          c.r *= Math.exp(-CFG.absorbRate * dt);
          for (let i = 0; i < 3; i++) c.pos[i] += (main.pos[i] - c.pos[i]) * Math.min(1, 4 * dt);
        }
      }
      children = children.filter((c) => c.r > 0.02);
      main.r = mainRadius();
      wobble *= Math.exp(-1.8 * dt);
      mouse.sx += (mouse.x - mouse.sx) * Math.min(1, 3 * dt);
      mouse.sy += (mouse.y - mouse.sy) * Math.min(1, 3 * dt);
    };

    // --- Loop: runs only while on screen ----------------------------------
    const blobData = new Float32Array(CFG.maxBlobs * 4);
    const velData = new Float32Array(CFG.maxBlobs * 3);
    const t0 = performance.now();
    let last = t0;
    let raf = 0;
    let running = false;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (let i = 0; i < 3; i++) step(dt / 3); // substeps keep springs stable

      blobData.fill(0);
      velData.fill(0);
      [main, ...children].slice(0, CFG.maxBlobs).forEach((b, i) => {
        blobData.set([b.pos[0], b.pos[1], b.pos[2], b.r], i * 4);
        velData.set(b.vel, i * 3);
      });
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, (now - t0) / 1000);
      gl.uniform4fv(u.blob, blobData);
      gl.uniform3fv(u.vel, velData);
      gl.uniform1f(u.wobble, wobble);
      gl.uniform2f(u.mouse, mouse.sx, mouse.sy);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !running) {
          if (!introPlayed) playIntro();
          running = true;
          last = performance.now();
          raf = requestAnimationFrame(frame);
        } else if (!entry.isIntersecting && running) {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0.15 },
    );
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [radiusPx, centerY]);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none block h-full w-full ${className}`} />;
}
