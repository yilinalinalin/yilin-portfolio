"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CvLink, EmailBubble } from "./Hero";
/** The headline is set in Nokie (public/fonts/Nokie.otf, see globals.css). */
const HEADLINE_FONT = `"Nokie", "Inter Variable", system-ui, sans-serif`;

/*
 * Homepage hero: glass balls with things inside them, arranged around the headline.
 *
 * - Intro: the headline types itself out (then backspaces and types the next line), while the balls fly in
 *   from the edges to their places. It waits for the opening (components/Opening.tsx) to finish.
 * - Hover: a ball spins in place, faster in the direction the cursor moves. Picture balls then turn
 *   back to face the front, so what's on them stays readable.
 * - Scroll (after the Shopify Editions video): the hero holds still while the balls line up into the
 *   second layout mockup (Desktop 8), a diagonal, and then run along it off the bottom-left corner. The
 *   headline stays put and dims, and the projects slide up over it. Scrolling back brings them home.
 *
 * Positions come from the two layout mockups (a 1440 × 1024 frame); balls and text scale together.
 * The ball pictures (public/hero) are cut from the mockups.
 * Prototype: ../ball-hero-prototype/index.html
 */

/** The headline takes turns between these: typed out, held, backspaced, and the next one typed.
 *  `\n` marks the line break. */
const HEADLINES = [
  "Yilin is a product designer who makes\ncomplex information clear and usable.",
  "Yilin is a design engineer who takes\nrefined visuals from concept to code.",
];
/** How long each headline stays up (ms). */
const HEADLINE_HOLD_MS = 4200;
/** Typing: ms per character typed (a little uneven, like a person), and per character deleted. */
const TYPE_MS = 42;
const DELETE_MS = 16;

/** Frosted glass for the bubbles: see-through white, blurring whatever passes behind, with a thin
 *  bright rim. (`!` overrides the solid white the shared buttons in Hero.tsx come with.) */
const GLASS = [
  "bg-white/12! text-white! border border-white/30 backdrop-blur-xl backdrop-saturate-150",
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_24px_rgba(0,0,0,0.25)]",
  // Hover: blue light blooms inside the glass (the glow layer behind it, see BubbleGlow, softened by
  // the glass's own blur) and the rim catches it.
  "relative hover:bg-[rgba(10,12,24,0.25)]! hover:border-[rgba(160,190,255,0.75)]",
  "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_0_12px_rgba(120,170,255,0.35),0_0_18px_rgba(70,120,255,0.25)]",
  "transition-[transform,background-color,border-color,box-shadow]! duration-300",
].join(" ");

/** The "Email me" and "View CV" bubbles: centre (mockup px from the middle, y up), tilt, and size. */
const BUBBLES = {
  desktop: { email: [505, 262, 5], cv: [-470, -228, -6], size: [150, 54, 20] },
  phone: { email: [100, 240, 5], cv: [-105, -240, -6], size: [112, 42, 15] },
} as const;

/** The mockup's frame: everything is laid out in these pixels and scaled to the viewport. */
const FRAME_W = 1440;
const FRAME_H = 1024;
/** Headline size in mockup pixels. */
const HEADLINE_PX = 69;

/** Phones (narrower than Tailwind's `sm`) use their own layout, drawn on a 390 × 844 screen:
 *  the headline wraps on its own in a narrow column, and the balls sit above and below it. */
const PHONE_MAX_W = 640;
const PHONE_W = 390;
const PHONE_H = 844;
const PHONE_HEADLINE_PX = 30;
const PHONE_TEXT_W = 330;

const PHYS = {
  attract: 7.0, // spring pull back to each ball's home (1/s²)
  overlap: 0.72, // balls may overlap: min distance = (rA + rB) * overlap
  damping: 2.6, // velocity damping (1/s)
  restitution: 0.25, // bounciness between balls
  hoverSpin: 0.012, // how much cursor movement spins a hovered ball
  hoverTurn: 5, // hovered balls turn this many times faster than idle
  idleSpin: 0.25, // rad/s idle rotation
  maxAccel: 9000,
  faceFront: 1.6, // how quickly picture balls turn back to face the front (1/s)
  introTime: 1.5, // seconds each ball takes to swirl in at the start
};

/** Screens of scrolling the hero stays pinned while the balls line up and run off, before the projects
 *  start to slide up over it. */
const PIN_SCREENS = 0.75;
/** The way the lined-up balls run off: down-left along the Desktop 8 diagonal. */
const EXIT_DIR = new THREE.Vector2(-1, -0.42).normalize();

type Phase = "wait" | "done";

export function BallHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backCanvasRef = useRef<HTMLCanvasElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("wait");
  const [line, setLine] = useState(0);
  /** How many characters of the current line are typed (spaces and the line break count). */
  const [typed, setTyped] = useState(0);
  const [typing, setTyping] = useState(false);

  // Headline: hold while the opening plays, then type it out; later backspace and type the next line.
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = (ms: number, then: () => void) => (timer = setTimeout(then, ms));
    let started = false;
    const start = () => {
      if (started || root.dataset.opening === "loading") return;
      started = true;
      setPhase("done");
      if (reduce) return setTyped(HEADLINES[0].length);
      let idx = 0, n = 0;
      const type = () => {
        setTyping(true);
        const full = HEADLINES[idx].length;
        if (n < full) {
          setTyped(++n);
          return wait(TYPE_MS * (0.6 + Math.random() * 0.8), type);
        }
        setTyping(false);
        wait(HEADLINE_HOLD_MS, erase);
      };
      const erase = () => {
        setTyping(true);
        if (n > 0) {
          setTyped(--n);
          return wait(DELETE_MS, erase);
        }
        setTyping(false);
        idx = (idx + 1) % HEADLINES.length;
        setLine(idx);
        wait(350, type);
      };
      wait(400, type);
    };
    start();
    const mo = new MutationObserver(start);
    mo.observe(root, { attributes: true, attributeFilter: ["data-opening"] });
    return () => {
      mo.disconnect();
      clearTimeout(timer);
    };
  }, []);

  // The 3D scene and physics.
  useEffect(() => {
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const backCanvas = backCanvasRef.current!;
    const headline = headlineRef.current!;
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-1, 1.2, 2);
    scene.add(key);

    // A second layer drawn underneath the headline, for things that sit behind the text (the starburst).
    // It has its own renderer and plain lights.
    const backRenderer = new THREE.WebGLRenderer({ canvas: backCanvas, antialias: true, alpha: true });
    backRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    backRenderer.setClearColor(0x000000, 0);
    backRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    const backScene = new THREE.Scene();
    backScene.add(new THREE.AmbientLight(0xffffff, 0.9), new THREE.HemisphereLight(0xffffff, 0x333333, 0.8));
    const backKey = new THREE.DirectionalLight(0xffffff, 2.2);
    backKey.position.set(-1, 1.2, 2);
    backScene.add(backKey);

    // Orthographic: one unit = one CSS pixel, origin in the middle, y up.
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
    camera.position.z = 1000;

    const disposables: { dispose(): void }[] = [envTex, pmrem];

    // ---------- ball pictures (cut from the layout mockups) ----------
    const loader = new THREE.TextureLoader();
    const picture = (name: string) => {
      const t = loader.load(`/hero/${name}`);
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      disposables.push(t);
      return t;
    };

    // ---------- shared geometry / materials (unit radius; each ball's group is scaled to its radius) ----------
    const sphereGeo = new THREE.SphereGeometry(1, 64, 48);
    disposables.push(sphereGeo);

    // Glass shell: clear in the middle, dark toward the edge, a faint rim light.
    const glassMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 vN;
        void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `
        varying vec3 vN;
        void main(){
          vec3 n = normalize(vN);
          float edge = 1.0 - clamp(n.z, 0.0, 1.0);
          // Clear glass: barely tinted in the middle so the contents read cleanly, darkening toward the
          // edge (like looking through more glass), with only a thin, soft rim light and no hard highlight.
          float body = 0.06 + smoothstep(0.35, 1.0, edge) * 0.6;
          float rim = pow(edge, 6.0);
          float side = smoothstep(-0.3, 0.9, dot(n.xy, normalize(vec2(0.55, -0.6)))); // lit from lower right
          float light = rim * (0.12 + 0.5 * side);
          float a = clamp(body + light, 0.0, 1.0);
          gl_FragColor = vec4(vec3(light / max(a, 0.001)), a);
        }`,
    });
    disposables.push(glassMat);
    const shell = () => {
      const m = new THREE.Mesh(sphereGeo, glassMat);
      m.scale.setScalar(1.001);
      m.renderOrder = 10;
      return m;
    };
    const lineMat = (o: number) => new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false });

    const wireGlobe = () => {
      const pts: number[] = [];
      const seg = 64;
      for (let m = 0; m < 14; m++) {
        const a = (m / 14) * Math.PI;
        for (let i = 0; i < seg; i++) {
          const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
          pts.push(Math.cos(a) * Math.sin(t0), Math.cos(t0), Math.sin(a) * Math.sin(t0), Math.cos(a) * Math.sin(t1), Math.cos(t1), Math.sin(a) * Math.sin(t1));
        }
      }
      for (let p = 1; p < 10; p++) {
        const y = Math.cos((p / 10) * Math.PI), rr = Math.sin((p / 10) * Math.PI);
        for (let i = 0; i < seg; i++) {
          const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
          pts.push(Math.cos(t0) * rr, y, Math.sin(t0) * rr, Math.cos(t1) * rr, y, Math.sin(t1) * rr);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      return new THREE.LineSegments(g, lineMat(0.5));
    };
    // A picture ball: the mockup's ball picture wrapped on the front of a sphere, so it turns with the
    // ball (and shows a dimmed mirror of itself round the back). At rest it looks just like the mockup.
    const pictureMat = (name: string) =>
      new THREE.ShaderMaterial({
        uniforms: { map: { value: picture(name) } },
        vertexShader: `
          varying vec3 vP; varying vec3 vN;
          void main(){ vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `
          uniform sampler2D map; varying vec3 vP; varying vec3 vN;
          void main(){
            vec3 p = normalize(vP);
            bool front = p.z >= 0.0;
            vec3 c = texture2D(map, (front ? p.xy : vec2(-p.x, p.y)) * 0.5 + 0.5).rgb;
            if (!front) c *= 0.45;
            float edge = 1.0 - clamp(normalize(vN).z, 0.0, 1.0);
            c += pow(edge, 5.0) * 0.12; // a hint of rim so the edge holds while it turns
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
    const pictureBall = (name: string) => new THREE.Mesh(sphereGeo, pictureMat(name));
    // The dotted blob: rows of dots over a lumpy surface that slowly folds and breathes, as in the
    // Shopify Editions video.
    const dotBlob = () => {
      const rows = 42, cols = 74, n = rows * cols;
      const dirs = new Float32Array(n * 3), pos = new Float32Array(n * 3);
      for (let i = 0, p = 0; i < rows; i++) {
        const th = ((i + 0.5) / rows) * Math.PI;
        for (let j = 0; j < cols; j++, p += 3) {
          const ph = (j / cols) * Math.PI * 2;
          dirs[p] = Math.sin(th) * Math.cos(ph);
          dirs[p + 1] = Math.cos(th);
          dirs[p + 2] = Math.sin(th) * Math.sin(ph);
        }
      }
      const geo = new THREE.BufferGeometry();
      const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("position", attr);
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdedede, size: 1.6, sizeAttenuation: false, opacity: 0.7 }));
      let t = Math.random() * 10;
      const shape = (dt: number) => {
        t += dt * 0.6;
        for (let p = 0; p < n * 3; p += 3) {
          const x = dirs[p], y = dirs[p + 1], z = dirs[p + 2];
          // a few overlapping waves give soft folds and bulges
          const r =
            0.82 +
            0.13 * Math.sin(2.1 * x + 1.3 * y + t) * Math.cos(1.7 * z - 0.8 * t) +
            0.08 * Math.sin(3.7 * y - 2.2 * z + 1.4 * t) +
            0.05 * Math.sin(5.3 * x + 4.1 * z - 1.1 * t);
          pos[p] = x * r;
          pos[p + 1] = y * r * 1.05;
          pos[p + 2] = z * r;
        }
        attr.needsUpdate = true;
      };
      shape(0);
      pts.userData.tick = shape;
      return pts;
    };
    const withShell = (o: THREE.Object3D) => {
      const g = new THREE.Group();
      g.add(o, shell());
      return g;
    };

    // The starburst: a few hundred thin shaded sticks shooting out from a centre, like a sea urchin.
    const starburst = () => {
      const count = 900;
      const geo = new THREE.CylinderGeometry(0.034, 0.012, 1, 6, 1, true).translate(0, 0.5, 0);
      disposables.push(geo);
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.45, metalness: 0 }), count);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), dir = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        dir.randomDirection();
        q.setFromUnitVectors(Y, dir);
        const len = 0.45 + Math.pow(Math.random(), 0.6) * 0.55;
        m.compose(new THREE.Vector3(), q, new THREE.Vector3(1, len, 1));
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.setScalar(0.15 + Math.random() * 0.85)); // a spread from dark grey to white
      }
      return mesh;
    };

    // Text drawn on a canvas, for labels and the name band.
    const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      draw(c.getContext("2d")!);
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      disposables.push(t);
      return t;
    };
    /** A point on the unit sphere for a latitude/longitude, matching SphereGeometry's texture mapping. */
    const latLon = (lat: number, lon: number, r = 1) => {
      const phi = ((lon + 180) / 360) * Math.PI * 2, th = ((90 - lat) / 180) * Math.PI;
      return new THREE.Vector3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)).multiplyScalar(r);
    };

    // Little stickers pinned to the photo balls' top-left corners: a dumbbell (gym) and a mountain
    // (climbing). Size is in ball radii; each bobs gently.
    const sticker = (name: string, w: number, h: number) => () => {
      const tex = picture(name);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, toneMapped: false, depthWrite: false }));
      sprite.scale.set(w, h, 1);
      let t = Math.random() * 6;
      sprite.userData.tick = (dt: number) => {
        t += dt;
        sprite.position.y = Math.sin(t * 1.2) * 0.04;
      };
      return sprite;
    };
    const dumbbell = sticker("dumbbell.png", 0.82, 0.41);
    const mountain = sticker("mountain.png", 0.78, 0.6);

    // The code ball: lines of glowing code scroll up across the front of a dark glass ball, and turn
    // purple while the ball is hovered (as in the Shopify Editions video).
    const CODE = [
      "{%- if section.settings.autoplay -%}",
      '  aria-live="polite"',
      '  data-autoplay-speed="{{',
      "    section.settings.autoplay_speed }}\"",
      "{%- endif -%}",
      "",
      '<div class="slideshow__slides">',
      '  {%- content_for "blocks" %}',
      "</div>",
      "",
      "{%- if section.blocks.size > 1 %}",
      '  {% content_for "block", type: "dots" %}',
      "{%- endif -%}",
      "",
      "const ease = (t) => 1 - (1 - t) ** 3;",
      "function layout(items, { gap = 8 }) {",
      "  return items.map((it, i) => ({",
      "    ...it, x: i * (it.w + gap),",
      "  }));",
      "}",
      "",
      '{%- render "product-card", product -%}',
      "{{ product.title | escape }}",
      '<span class="price">{{ price | money }}</span>',
      "",
      "render(scene, camera);",
      "requestAnimationFrame(tick);",
      "",
    ];
    const codeTex = textTex(1024, 2048, (g) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, 1024, 2048);
      g.fillStyle = "#fff";
      g.shadowColor = "rgba(255,255,255,0.75)";
      g.shadowBlur = 7;
      g.textBaseline = "middle";
      const lh = 2048 / CODE.length;
      CODE.forEach((line, i) => {
        // every few lines in italic, like the mixed styles in the video
        g.font = `${i % 5 === 1 ? "italic " : ""}44px ui-monospace, "SF Mono", Menlo, monospace`;
        g.globalAlpha = 0.75 + ((i * 37) % 25) / 100;
        g.fillText(line, 120 + ((i * 53) % 4) * 26, (i + 0.5) * lh);
      });
    });
    codeTex.wrapT = THREE.RepeatWrapping;
    const codeBall = () => {
      const mat = new THREE.ShaderMaterial({
        uniforms: { map: { value: codeTex }, scroll: { value: Math.random() }, hover: { value: 0 } },
        vertexShader: `
          varying vec3 vP;
          void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `
          uniform sampler2D map; uniform float scroll; uniform float hover; varying vec3 vP;
          void main(){
            vec3 p = normalize(vP);
            bool front = p.z >= 0.0;
            vec2 q = (front ? p.xy : vec2(-p.x, p.y)) * 0.5 + 0.5;
            // the full width across the ball, a third of the page tall; the page scrolls upward
            float ink = texture2D(map, vec2(q.x, q.y * 0.34 - scroll)).r;
            vec3 tint = mix(vec3(1.0), vec3(0.62, 0.36, 1.0), hover);
            vec3 c = vec3(0.015) + tint * ink * (front ? 1.0 : 0.3);
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
      const root = new THREE.Group();
      root.add(new THREE.Mesh(sphereGeo, mat), shell());
      root.userData.tick = (dt: number, hover: number) => {
        mat.uniforms.scroll.value = (mat.uniforms.scroll.value + dt * 0.035) % 1;
        mat.uniforms.hover.value += (hover - mat.uniforms.hover.value) * (1 - Math.exp(-8 * dt));
      };
      return root;
    };

    // The globe: a dotted Earth turning on a tilted axis, with the glowing Shanghai → New York arc.
    const globeBall = () => {
      const root = new THREE.Group();
      // The Earth turns about the axis square to the Shanghai → New York great circle, so the arc always
      // lies left to right (Shanghai left, New York right). Tipped back a little so it humps upward.
      const tilt = new THREE.Group();
      tilt.rotation.x = -0.32;
      const spin = new THREE.Group();
      const earth = new THREE.Group();
      tilt.add(spin);
      spin.add(earth);
      const land = picture("land.png");
      const dots = (side: THREE.Side, color: number, order: number) => {
        const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ map: land, color, side, blending: THREE.AdditiveBlending }));
        m.scale.setScalar(0.97);
        m.renderOrder = order;
        return m;
      };
      // far side of the world, seen dimly through the glass
      earth.add(dots(THREE.BackSide, 0x3c3c3c, 0));
      const body = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0x000000, opacity: 0.45 }));
      body.scale.setScalar(0.965);
      body.renderOrder = 1;
      earth.add(body);
      earth.add(dots(THREE.FrontSide, 0xf0f0f0, 2));
      // the arc, lifted off the surface along the great circle between the two cities
      const from = latLon(31.23, 121.47), to = latLon(40.71, -74.01);
      {
        // turn the Earth so the arc's midpoint faces front and its plane is horizontal
        const mid = from.clone().add(to).normalize();
        const up = from.clone().cross(to).normalize();
        const side = up.clone().cross(mid);
        earth.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, mid)).invert();
      }
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const t = i / 64;
        const v = new THREE.Vector3().copy(from).applyQuaternion(new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), new THREE.Quaternion().setFromUnitVectors(from, to), t));
        pts.push(v.multiplyScalar(0.97 + Math.sin(Math.PI * t) * 0.12));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = (radius: number, color: number, opacity: number, order: number) => {
        const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, radius, 8), new THREE.MeshBasicMaterial({ color, opacity, blending: THREE.AdditiveBlending }));
        m.renderOrder = order;
        return m;
      };
      earth.add(tube(0.03, 0x7a3cff, 0.35, 3), tube(0.009, 0xd9c8ff, 1, 4));
      // city dots and labels; labels hide while their city is round the back
      const labels: { sprite: THREE.Sprite; at: THREE.Vector3 }[] = [];
      for (const [name, at] of [["SHANGHAI, CHINA", from], ["NEW YORK, USA", to]] as const) {
        const dot = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xe6dcff }));
        dot.scale.setScalar(0.028);
        dot.position.copy(at).multiplyScalar(0.98);
        dot.renderOrder = 5;
        earth.add(dot);
        const tex = textTex(512, 64, (g) => {
          g.font = '700 38px Inter, "Inter Variable", system-ui, sans-serif';
          g.fillStyle = "#fff";
          g.textBaseline = "middle";
          g.fillText(name, 4, 34);
        });
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
        sprite.center.set(0, 0.5);
        sprite.scale.set(0.84, 0.105, 1);
        sprite.renderOrder = 6;
        earth.add(sprite);
        labels.push({ sprite, at: at.clone() });
      }
      root.add(tilt, shell());
      const wp = new THREE.Vector3(), wc = new THREE.Vector3();
      root.userData.tick = (dt: number) => {
        spin.rotation.y += dt * 0.15;
        root.updateMatrixWorld();
        root.getWorldPosition(wc);
        for (const l of labels) {
          // sit just off the dot, a little up and to the right on screen
          l.sprite.position.copy(l.at).multiplyScalar(1.04);
          earth.localToWorld(wp.copy(l.at));
          l.sprite.visible = wp.z - wc.z > 0.25 * root.scale.x * (root.parent ? root.parent.scale.x : 1);
        }
      };
      return root;
    };

    // The name ball: the mark faces front while a "YILIN WANG" band circles the ball (its far side
    // shows through the glass, mirrored).
    const nameBall = () => {
      const root = new THREE.Group();
      const body = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0x050505, opacity: 0.82 }));
      body.renderOrder = 0;
      const tilt = new THREE.Group();
      tilt.rotation.set(0.52, 0, 0.12); // front of the band dips under the mark, as in the mockup
      const band = new THREE.Group();
      tilt.add(band);
      const tex = textTex(2048, 128, (g) => {
        g.font = '800 92px Inter, "Inter Variable", system-ui, sans-serif';
        g.fillStyle = "#fff";
        g.textBaseline = "middle";
        g.textAlign = "center";
        for (let i = 0; i < 4; i++) g.fillText("YILIN WANG", (i + 0.5) * 512, 68);
      });
      tex.wrapS = THREE.RepeatWrapping;
      const bandGeo = new THREE.SphereGeometry(0.93, 96, 2, 0, Math.PI * 2, Math.PI / 2 - 0.12, 0.24);
      disposables.push(bandGeo);
      const strip = (side: THREE.Side, color: number, order: number) => {
        const m = new THREE.Mesh(bandGeo, new THREE.MeshBasicMaterial({ map: tex, color, side }));
        m.renderOrder = order;
        return m;
      };
      band.add(strip(THREE.BackSide, 0x6a6a6a, 1), strip(THREE.FrontSide, 0xf2f2f2, 3));
      const markGeo = new THREE.PlaneGeometry(0.86, 0.86);
      disposables.push(markGeo);
      const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ map: picture("logo-mark.png") }));
      mark.position.set(0.01, 0.06, 0.2);
      mark.renderOrder = 2;
      root.add(body, tilt, mark, shell());
      root.userData.tick = (dt: number) => (band.rotation.y += dt * 0.45);
      return root;
    };

    // ---------- ball layout: from the mockup, x/y = offset from the centre (y up), r = radius ----------
    // p = [x, y, r] in the phone layout (390 × 844 screen, same conventions).
    // From the two mockups: a = Desktop 7 (start), b = Desktop 8 (after scrolling). [x, y, r] is the
    // offset from the centre (y up) and the radius, in mockup pixels. Phones use the same layouts,
    // squeezed (see PHONE_FIT). layer = stacking order in each mockup (higher is in front).
    type Kind = "picture" | "object";
    const DEFS: { kind: Kind; a: [number, number, number]; b: [number, number, number]; layer: [number, number]; tilt?: boolean; under?: boolean; make: () => THREE.Object3D;
      /** a small object pinned to the ball: where (in ball radii from its centre, y up) */
      accent?: { make: () => THREE.Object3D; at: [number, number] } }[] = [
      { kind: "picture", a: [-408.2, -120.5, 71.3], b: [-312.2, 148.5, 71.3], layer: [0, 10], make: nameBall },
      // the dotted blob
      { kind: "object", a: [-330.5, 29.4, 90], b: [34.5, 218.4, 90], layer: [1, 8], make: dotBlob },
      // "place the sphere pattern here"
      { kind: "object", a: [-302.5, -225.5, 115.5], b: [-150.5, 199.5, 115.5], layer: [2, 9], make: () => withShell(wireGlobe()) },
      // the starburst, in the mockups' "star pattern" spot next to the globe
      { kind: "object", a: [353.5, 13.5, 88.5], b: [-44.1, -143.5, 90], layer: [3, 3], under: true, make: starburst },
      { kind: "picture", a: [211.0, -150.0, 125.0], b: [-287.6, -158.3, 127.1], layer: [4, 2], make: globeBall },
      { kind: "picture", a: [427.7, 167.5, 56.7], b: [139.1, -85.4, 61.5], layer: [5, 4], make: () => pictureBall("tiktok.jpg") },
      { kind: "picture", a: [363.5, 256.7, 36.1], b: [245.8, -11.7, 45.3], layer: [6, 5], make: () => pictureBall("phia.jpg") },
      { kind: "picture", a: [260.4, 277.8, 44.1], b: [288.4, 95.8, 44.1], layer: [7, 0], make: () => pictureBall("yc.jpg") },
      { kind: "picture", a: [57.1, 243.6, 99.2], b: [309.1, 144.6, 99.2], layer: [8, 6], tilt: true, make: () => pictureBall("gym.jpg"), accent: { make: dumbbell, at: [-0.72, 0.6] } },
      { kind: "picture", a: [-78.2, -231.3, 122.3], b: [-497.7, -188.2, 106.4], layer: [9, 1], tilt: true, make: codeBall },
      { kind: "picture", a: [-152.6, 190.2, 94.6], b: [181.4, 223.2, 94.6], layer: [10, 7], tilt: true, make: () => pictureBall("climb.jpg"), accent: { make: mountain, at: [-0.72, 0.58] } },
    ];
    /** Phones: the desktop layouts squeezed onto a 390-wide screen. */
    const PHONE_FIT = { x: 0.27, y: 0.62, r: 0.42 };

    const balls = DEFS.map((d, i) => {
      const g = new THREE.Group();
      const content = d.make();
      g.add(content);
      // Balls are drawn back to front in the mockup's order (no depth test), so they overlap cleanly.
      // Things under the text keep normal depth, so they look solid.
      const own = new Map<THREE.Object3D, number>();
      g.traverse((o) => {
        own.set(o, o.renderOrder);
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!d.under) (Array.isArray(m) ? m : m ? [m] : []).forEach((mat) => {
          mat.transparent = true;
          mat.depthTest = false;
          mat.depthWrite = false;
        });
      });
      const setLayer = (layer: number) => own.forEach((r, o) => (o.renderOrder = layer * 20 + r));
      g.quaternion.random();
      g.visible = false;
      (d.under ? backScene : scene).add(g);
      // The accent follows the ball but not its turning, and is drawn on top of every ball.
      let accent: THREE.Group | undefined;
      if (d.accent) {
        accent = new THREE.Group();
        accent.add(d.accent.make());
        accent.traverse((o) => {
          o.renderOrder = 1000;
          const m = (o as THREE.Mesh).material as THREE.Material | undefined;
          if (m) m.transparent = true; // drawn in the same pass as the balls, after them
        });
        accent.visible = false;
        scene.add(accent);
      }
      const fit = (l: [number, number, number], phone: boolean) =>
        phone ? { x: l[0] * PHONE_FIT.x, y: l[1] * PHONE_FIT.y, r: l[2] * PHONE_FIT.r } : { x: l[0], y: l[1], r: l[2] };
      return {
        def: d, group: g, accent, accentTick: accent?.children[0].userData.tick as ((dt: number) => void) | undefined, setLayer, layer: -1, fit, tick: content.userData.tick as ((dt: number, hover: number) => void) | undefined,
        homeA: new THREE.Vector2(), homeB: new THREE.Vector2(), rA: d.a[2], rB: d.b[2],
        r: d.a[2], pos: new THREE.Vector2(), vel: new THREE.Vector2(), ang: new THREE.Vector3(), spinZ: 0,
        idleAxis: new THREE.Vector3().randomDirection(), hover: 0, scale: 1,
        active: false, wakeAt: 0.35 + i * 0.05 + Math.random() * 0.08, seed: Math.random() * 100,
        // the opening swirl: 0 → 1, then the ball is handed to the physics
        intro: 0, introR0: 0, introSweep: 0,
      };
    });
    const FRONT = new THREE.Quaternion();
    const tiltQ = new THREE.Quaternion(), tiltE = new THREE.Euler();

    // ---------- sizing ----------
    let W = 0, H = 0, S = 1;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      renderer.setSize(W, H, false);
      backRenderer.setSize(W, H, false);
      camera.left = -W / 2;
      camera.right = W / 2;
      camera.top = H / 2;
      camera.bottom = -H / 2;
      camera.updateProjectionMatrix();
      const phone = W < PHONE_MAX_W;
      S = phone
        ? THREE.MathUtils.clamp(Math.min(W / PHONE_W, H / PHONE_H), 0.75, 1.4)
        : THREE.MathUtils.clamp(Math.min(W / FRAME_W, H / FRAME_H), 0.3, 1.5);
      balls.forEach((b) => {
        const a = b.fit(b.def.a, phone), c = b.fit(b.def.b, phone);
        b.homeA.set(a.x, a.y);
        b.homeB.set(c.x, c.y);
        b.rA = a.r;
        b.rB = c.r;
      });
      headline.style.fontSize = `${(phone ? PHONE_HEADLINE_PX : HEADLINE_PX) * S}px`;
      headline.style.maxWidth = phone ? `${PHONE_TEXT_W * S}px` : "96vw";
      const bub = BUBBLES[phone ? "phone" : "desktop"];
      const [bw, bh, bf] = bub.size;
      for (const [el, [x, y, deg]] of [[emailRef.current, bub.email], [cvRef.current, bub.cv]] as const) {
        if (!el) continue;
        el.style.width = `${bw * S}px`;
        el.style.height = `${bh * S}px`;
        el.style.fontSize = `${bf * S}px`;
        el.style.left = `${W / 2 + x * S - (bw * S) / 2}px`;
        el.style.top = `${H / 2 - y * S - (bh * S) / 2}px`;
        el.style.transform = `rotate(${-deg}deg)`;
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // The opening, as in the Shopify Editions video: once the opening screen is over, the balls come in
    // from the bottom-left and the top-right and swirl clockwise round the middle into their places,
    // passing over one another (no collisions) — see the intro in step().
    if (reduceMotion)
      balls.forEach((b) => {
        b.wakeAt = 0;
        b.intro = 1;
        b.pos.set(b.homeA.x * S, b.homeA.y * S);
        b.vel.set(0, 0);
      });

    // ---------- input ----------
    const mouse = { pos: new THREE.Vector2(1e5, 1e5), vel: new THREE.Vector2(), last: null as null | { p: THREE.Vector2; t: number } };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const p = new THREE.Vector2(e.clientX - r.left - W / 2, -(e.clientY - r.top - H / 2));
      const now = performance.now();
      if (mouse.last) {
        const dt = Math.max(1, now - mouse.last.t) / 1000;
        mouse.vel.lerp(p.clone().sub(mouse.last.p).divideScalar(dt), 0.5);
      }
      mouse.last = { p: p.clone(), t: now };
      mouse.pos.copy(p);
    };
    const onLeave = () => {
      mouse.pos.set(1e5, 1e5);
      mouse.last = null;
    };
    // On touch screens the "cursor" is gone once the finger lifts.
    const onUp = (e: PointerEvent) => e.pointerType !== "mouse" && onLeave();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.addEventListener("pointerleave", onLeave);

    let scrollP = 0;
    let covered = false;
    const readScroll = () => {
      // The stage is pinned (sticky) for PIN_SCREENS of scrolling while the balls line up and leave
      // (scrollP 0 → 1). After that the projects, which overlap the hero's last screen, slide up over
      // it: the stage is clipped from the bottom to their top edge, so they seem to cover it.
      const vh = stage.clientHeight || window.innerHeight;
      const pin = vh * PIN_SCREENS;
      const scrolled = Math.max(0, -section.getBoundingClientRect().top);
      scrollP = THREE.MathUtils.clamp(scrolled / pin, 0, 1);
      const cover = THREE.MathUtils.clamp(scrolled - pin, 0, vh);
      covered = cover >= vh - 1;
      stage.style.clipPath = cover > 0 ? `inset(0 0 ${cover}px 0)` : "";
      // The headline holds its place and dims, from white to grey to nearly gone as it's covered.
      const dim = THREE.MathUtils.smoothstep(scrolled / vh, 0.3, PIN_SCREENS + 0.7);
      headline.style.opacity = String(1 - dim * 0.85);
      // The bubbles step aside as soon as the balls start to move.
      const gone = THREE.MathUtils.smoothstep(scrollP, 0.03, 0.3);
      for (const el of [emailRef.current, cvRef.current]) {
        if (!el) continue;
        el.style.opacity = String(1 - gone);
        el.style.pointerEvents = gone > 0.9 ? "none" : "";
      }
    };
    window.addEventListener("scroll", readScroll, { passive: true });
    readScroll();

    // ---------- simulation ----------
    const tmp = new THREE.Vector2(), n = new THREE.Vector2(), q = new THREE.Quaternion(), axis = new THREE.Vector3();
    let time = 0;

    const home = new THREE.Vector2();
    const step = (dt: number) => {
      time += dt;
      const out = THREE.MathUtils.smoothstep(scrollP, 0.02, 0.5); // 0 = Desktop 7, 1 = Desktop 8
      mouse.vel.multiplyScalar(Math.exp(-10 * dt));

      // Then the line runs down-left along its own diagonal and off the corner, like a conveyor.
      // Far enough that the top-right end clears the left edge; the top-right balls set off a beat
      // later, so the line stretches out a little as it goes.
      let exitDist = 0, pMin = Infinity, pMax = -Infinity;
      for (const b of balls) {
        exitDist = Math.max(exitDist, (W / 2 + b.homeB.x * S + b.rB * S * 1.3) / -EXIT_DIR.x);
        const pr = b.homeB.dot(EXIT_DIR);
        pMin = Math.min(pMin, pr);
        pMax = Math.max(pMax, pr);
      }

      for (const b of balls) {
        if (!b.active) {
          if (time < b.wakeAt) continue;
          b.active = b.group.visible = true;
          if (b.accent) b.accent.visible = true;
          if (b.intro < 1) {
            // Start off-screen at the bottom-left or top-right, whichever gives a clockwise sweep
            // of a sensible length to this ball's place.
            const h = b.homeA;
            const to = Math.atan2(h.y, h.x);
            const sweep = (from: number) => THREE.MathUtils.euclideanModulo(from - to, Math.PI * 2);
            const jitter = (Math.random() - 0.5) * 0.4;
            const a = sweep(Math.PI + 0.45 + jitter), c = sweep(0.45 + jitter);
            const pick = (x: number, y: number) => (x < 0.7 ? y : y < 0.7 ? x : Math.min(x, y));
            b.introSweep = pick(a, c);
            b.introR0 = Math.hypot(W, H) * 0.55 + b.rA * S;
            b.pos.set(Math.cos(to + b.introSweep) * b.introR0, Math.sin(to + b.introSweep) * b.introR0);
          }
        }
        b.r = THREE.MathUtils.lerp(b.rA, b.rB, out) * S;
        home.lerpVectors(b.homeA, b.homeB, out).multiplyScalar(S);
        const lag = (pMax - b.homeB.dot(EXIT_DIR)) / (pMax - pMin || 1); // 0 = lowest-left, 1 = top-right
        const ex = THREE.MathUtils.clamp((scrollP - 0.3 - lag * 0.12) / 0.58, 0, 1);
        if (ex > 0) home.addScaledVector(EXIT_DIR, ex * ex * exitDist);
        if (b.intro < 1) {
          // Swirl in: the angle closes clockwise on the ball's place while the radius shrinks to it.
          b.intro = Math.min(1, b.intro + dt / PHYS.introTime);
          const e = 1 - Math.pow(1 - b.intro, 3);
          const to = Math.atan2(home.y, home.x), rTo = home.length();
          const ang = to + b.introSweep * (1 - e), rad = THREE.MathUtils.lerp(b.introR0, rTo, e);
          const nx = Math.cos(ang) * rad, ny = Math.sin(ang) * rad;
          if (dt > 0) b.vel.set((nx - b.pos.x) / dt, (ny - b.pos.y) / dt);
          if (b.intro >= 1) b.vel.multiplyScalar(0.3); // settle gently into the springs
          b.pos.set(nx, ny);
          continue;
        }
        const acc = tmp.set(0, 0);
        const hx = home.x + Math.sin(time * 0.4 + b.seed) * 8 * S;
        const hy = home.y + Math.cos(time * 0.33 + b.seed) * 6 * S;
        acc.x += -(b.pos.x - hx) * PHYS.attract;
        acc.y += -(b.pos.y - hy) * PHYS.attract;

        // Hover spins the ball in place (the photo balls only lean toward the cursor; see below).
        const hovering = b.pos.distanceTo(mouse.pos) < b.r;
        if (hovering && !b.def.tilt) {
          b.ang.x += ((-mouse.vel.y * PHYS.hoverSpin * dt * 60) / b.r) * 0.6;
          b.ang.y += ((mouse.vel.x * PHYS.hoverSpin * dt * 60) / b.r) * 0.6;
          b.spinZ -= ((mouse.vel.x * PHYS.hoverSpin * dt * 60) / b.r) * 0.3;
        }
        b.hover += ((hovering ? 1 : 0) - b.hover) * (1 - Math.exp(-10 * dt));

        if (acc.length() > PHYS.maxAccel) acc.setLength(PHYS.maxAccel);
        b.vel.addScaledVector(acc, dt);
        b.vel.multiplyScalar(Math.exp(-PHYS.damping * dt));
      }

      for (const b of balls) if (b.active && b.intro >= 1) b.pos.addScaledVector(b.vel, dt);

      // Ball-ball collisions (they may overlap a little, as in the mockup). They let go as the balls
      // fly to the second layout, where some sit right on top of each other.
      const give = 1 - THREE.MathUtils.smoothstep(out, 0.3, 0.9);
      if (give > 0.01)
        for (let it = 0; it < 4; it++) {
          for (let i = 0; i < balls.length; i++) {
            const a = balls[i];
            if (!a.active || a.intro < 1) continue;
            for (let j = i + 1; j < balls.length; j++) {
              const c = balls[j];
              if (!c.active || c.intro < 1) continue;
              n.copy(c.pos).sub(a.pos);
              const dist = n.length(), min = (a.r + c.r) * PHYS.overlap * give;
              if (dist >= min || dist < 1e-4) continue;
              n.divideScalar(dist);
              const ma = a.r * a.r, mc = c.r * c.r, tot = ma + mc;
              const over = min - dist;
              a.pos.addScaledVector(n, -over * (mc / tot));
              c.pos.addScaledVector(n, over * (ma / tot));
              const rel = tmp.copy(c.vel).sub(a.vel).dot(n);
              if (rel < 0) {
                const jImp = (-(1 + PHYS.restitution) * rel) / (1 / ma + 1 / mc);
                a.vel.addScaledVector(n, -jImp / ma);
                c.vel.addScaledVector(n, jImp / mc);
              }
            }
          }
        }

      for (const b of balls) {
        if (!b.active) continue;
        const k = 1 - Math.exp(-3 * dt);
        // Rolling: a ball moving along v turns about (−vy, vx, 0)/r, so its front travels with it.
        b.ang.x += (-b.vel.y / b.r - b.ang.x) * k;
        b.ang.y += (b.vel.x / b.r - b.ang.y) * k;
        b.ang.z = b.spinZ;
        b.spinZ *= Math.exp(-2 * dt);
        axis.copy(b.ang).addScaledVector(b.idleAxis, PHYS.idleSpin * (1 + (b.def.tilt ? 0 : b.hover * PHYS.hoverTurn)));
        const w = axis.length();
        if (w > 1e-5) {
          q.setFromAxisAngle(axis.divideScalar(w), w * dt);
          b.group.quaternion.premultiply(q);
        }
        // Picture balls drift back to facing front once nothing is turning them.
        if (b.def.tilt) {
          // Photo balls: no spin on hover, just a small lean toward the cursor, settling back after.
          const lean = 0.22 * b.hover;
          const dx = THREE.MathUtils.clamp((mouse.pos.x - b.pos.x) / b.r, -1, 1);
          const dy = THREE.MathUtils.clamp((mouse.pos.y - b.pos.y) / b.r, -1, 1);
          tiltQ.setFromEuler(tiltE.set(-dy * lean, dx * lean, 0));
          b.group.quaternion.slerp(tiltQ, 1 - Math.exp(-(PHYS.faceFront + b.hover * 6) * dt));
        } else if (b.def.kind === "picture") b.group.quaternion.slerp(FRONT, 1 - Math.exp(-PHYS.faceFront * (1 - b.hover * 0.9) * dt));

        // Stacking follows whichever layout the ball is closer to.
        const layer = b.def.layer[out < 0.5 ? 0 : 1];
        if (layer !== b.layer) b.setLayer((b.layer = layer));

        b.scale += (1 + b.hover * 0.07 - b.scale) * (1 - Math.exp(-8 * dt));
        b.group.scale.setScalar(b.r * b.scale);
        b.group.position.set(b.pos.x, b.pos.y, 0);
        if (b.accent && b.def.accent) {
          const rr = b.r * b.scale;
          b.accent.position.set(b.pos.x + b.def.accent.at[0] * rr, b.pos.y + b.def.accent.at[1] * rr, 0);
          b.accent.scale.setScalar(rr);
          b.accentTick?.(dt);
        }
        b.tick?.(dt, b.hover); // balls with their own motion inside (the globe, the name band, the code)
      }
    };

    // ---------- loop ----------
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(section);
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      // Hold everything until the opening has played.
      if (root.dataset.opening !== "loading" && visible && !covered) {
        step(dt / 2);
        step(dt / 2);
      }
      if (visible && !covered) {
        backRenderer.render(backScene, camera);
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", readScroll);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry && m.geometry !== sphereGeo) m.geometry.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        mats.forEach((mat) => mat !== glassMat && mat.dispose());
      });
      disposables.forEach((d) => d.dispose());
      backScene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        mats.forEach((mat) => mat.dispose());
      });
      renderer.dispose();
      backRenderer.dispose();
    };
  }, []);

  // The headline is laid out in full from the start (so nothing reflows as it types); characters past
  // `typed` are hidden, and the caret sits right after the last one shown.
  let k = 0; // position in the full string, counting spaces and the line break
  const headlineText = HEADLINES[line];
  const lines = headlineText.split("\n");
  // Attached to a character: just after it, or just before the first one when nothing is typed yet.
  const caret = (before = false) => (
    <span
      aria-hidden
      className={`absolute top-[0.14em] h-[0.92em] w-[0.06em] bg-white ${before ? "right-full mr-[0.04em]" : "left-full ml-[0.04em]"} ${typing ? "" : "hero-caret-blink"}`}
      style={{ visibility: "visible" }}
    />
  );

  return (
    // Tall enough to stay pinned for PIN_SCREENS, then one more screen while the projects slide over
    // it; the negative bottom margin lets them overlap that last screen.
    <section
      ref={sectionRef}
      aria-label="Introduction"
      className="relative"
      style={{ height: `${200 + PIN_SCREENS * 100}svh`, marginBottom: "-100svh" }}
    >
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden bg-[#1D1D1D]">
        {/* The balls float in front of the headline, as in the mockups. */}
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0 z-[2] block h-full w-full" />
        {/* Underneath the headline: the starburst */}
        <canvas ref={backCanvasRef} aria-hidden className="absolute inset-0 z-0 block h-full w-full" />
        <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center">
          <h1
            ref={headlineRef}
            aria-label={headlineText.replace("\n", " ")}
            className="relative flex select-none flex-wrap justify-center gap-x-[0.25em] font-normal leading-[1.08] tracking-[-0.025em] text-white"
            style={{ fontFamily: HEADLINE_FONT }}
          >
            {lines.map((text, row) => {
              if (row > 0) k++; // the line break
              return (
                <span key={row} aria-hidden className="contents">
                  {row > 0 && <span className="hidden basis-full sm:block" />}
                  {text.split(" ").map((word, wi) => {
                    if (wi > 0) k++; // the space
                    return (
                      <span key={wi} className="inline-flex whitespace-nowrap">
                        {[...word].map((ch, ci) => {
                          const i = k++;
                          return (
                            <span key={ci} className="relative inline-block" style={{ visibility: i < typed ? "visible" : "hidden" }}>
                              {ch}
                              {phase !== "wait" && (i === typed - 1 ? caret() : i === 0 && typed === 0 ? caret(true) : null)}
                            </span>
                          );
                        })}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </h1>
        </div>
        {/* "Email me" and "View CV", floating among the balls (placed in the scene effect) */}
        {[
          { ref: emailRef, el: <EmailBubble className={GLASS} />, delay: 1.1 },
          { ref: cvRef, el: <CvLink className={GLASS} />, delay: 1.25 },
        ].map(({ ref, el, delay }, i) => (
          <div key={i} ref={ref} className="absolute z-[3]" style={{ transition: "opacity .3s ease" }}>
            <div
              className="group relative h-full w-full"
              // The glow drifts toward the cursor.
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
              }}
              style={{
                opacity: phase === "wait" ? 0 : 1,
                transform: `scale(${phase === "wait" ? 0.6 : 1})`,
                transition: `opacity .5s ease ${delay}s, transform .8s cubic-bezier(.34,1.56,.64,1) ${delay}s`,
              }}
            >
              <BubbleGlow />
              {el}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The light inside a glass bubble on hover: soft blue, cyan and indigo blooms behind the glass, which
 *  blurs them into one glow. It sits under the button and grows with it. */
function BubbleGlow() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-full opacity-0 transition-[opacity,transform] duration-300 group-hover:scale-[1.04] group-hover:opacity-100"
      style={{
        background: [
          "radial-gradient(ellipse 30% 75% at calc(var(--gx, 50%) - 20%) 72%, rgba(40,200,255,0.55), transparent 70%)",
          "radial-gradient(ellipse 34% 85% at var(--gx, 50%) 40%, rgba(50,105,255,0.7), transparent 70%)",
          "radial-gradient(ellipse 30% 75% at calc(var(--gx, 50%) + 22%) 78%, rgba(130,95,255,0.55), transparent 70%)",
        ].join(", "),
      }}
    />
  );
}
