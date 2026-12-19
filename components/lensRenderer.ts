import { playOpening } from "./Opening";
import { bindLensScroll, type LensFrame } from "./lensScroll";

// The stationary and refracted scenes share one layout. Only the lens redraws during pointer motion.
export function mountLens(stage: HTMLDivElement, intro: HTMLElement, foot: HTMLElement) {
  const base = document.createElement("canvas"),
    glass = document.createElement("canvas"),
    art = document.createElement("canvas");
  stage.append(base, glass);
  const bg = base.getContext("2d")!,
    ink = art.getContext("2d")!;
  let release: () => void = () => {};
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)),
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let introducing = root.dataset.opening === "loading" && !reduce.matches && !location.hash && window.scrollY < 1;
  const returning = root.hasAttribute("data-passage") && !location.hash && !reduce.matches;
  let centered = introducing || returning;
  let focusProgress = introducing ? 0 : returning ? 0.48 : 1;
  let aperture = 1, focusMix = 0;
  // Only the refractive field grows. The page-space artwork, labels and dot
  // stay at their final coordinates, even while the glass is a few pixels wide.
  function focusLens() {
    const full = small ? size : Math.min(w * 0.30, h * 0.52);
    const point = Math.max(2, full * 0.005);
    aperture = (point + (full - point) * focusProgress) / size;
  }

  // Two fixed label rows and one period caption in page coordinates. Rasterize only on resize.
  const captions = document.createElement("canvas");
  const dot = { x: 0, y: 0, r: 0 };
  let rowHeight: number, baseline: number, wordTop: number, captionSize: number;
  function prepareCaptions(fs: number) {
    const rowPixels = Math.ceil(fs * 4.5 * dpr);
    rowHeight = rowPixels / dpr;
    captions.width = base.width;
    captions.height = 3 * rowPixels;
    const c = captions.getContext("2d")!;
    c.scale(dpr, dpr);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#d1cfd2";
    const caption = "A GOOD DESIGN WORTH A SECOND LOOK";
    const compact = small ? size < 365 : size < 260;
    // Leave room for the bevel on both sides as the cursor passes the period.
    const width = size * (small ? 0.54 : 0.575);
    // Place the line halfway between the centered and edge-stretched dot states.
    const center = Math.min(dot.x + size * 0.145, w - width / 2 - Math.max(8, w * 0.014));
    const fontSize = small && compact ? clamp(size * 0.052, 9, fs) : clamp(size * 0.031, 10, fs);
    captionSize = fontSize;
    c.font = "500 " + fontSize + "px Menlo, Consolas, monospace";
    c.letterSpacing = fontSize * 0.065 + "px";
    // Reserve the caption column on ultrawide layouts, where the word is height-limited.
    const lastTag = labels[labels.length - 1];
    if (!small) {
      const halfTag = Math.min(c.measureText(lastTag[0]).width, size * 0.73) / 2;
      const factor = Math.min(1, (center - width / 2 - halfTag - fontSize * 2) / (w * lastTag[1]));
      for (const tag of labels) {
        if (tag[2] === botY) tag[1] *= factor;
      }
    }
    labels.forEach(([text, u, v]) => {
      c.fillText(text, u * w, (v === topY ? 0.5 : 1.5) * rowHeight, size * 0.73);
    });

    // Keep the top rule with the stationary text so it cannot refract across the letters.
    c.fillStyle = "#fcfcff38";
    c.fillRect(0, rowHeight / 2 + fontSize * 0.88, w, 1 / dpr);
    c.fillStyle = "#d1cfd2";
    const lines = compact
      ? ["A GOOD DESIGN", "WORTH A SECOND LOOK"]
      : [caption];
    lines.forEach((line, i) =>
      c.fillText(line, center, 2 * rowHeight + (compact ? fontSize * (1.95 + 1.32 * i) : botY - baseline), width),
    );
  }

  function lensCoverage(u: number, v: number) {
    // Signed distance to the same rounded square used by the glass shader.
    const half = size * aperture / 2;
    const px = (u - x) / stretchX, py = (v - y) / stretchY;
    const perspective = 1 + (px * leanX + py * leanY) / half;
    const dx = Math.abs((px + half * leanX) / perspective) - half * 0.54;
    const dy = Math.abs((py + half * leanY) / perspective) - half * 0.54;
    const inside = half * 0.46 - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - Math.min(Math.max(dx, dy), 0);
    const t = clamp(inside / dot.r, 0, 1);
    return t * t * (3 - 2 * t);
  }
  // Fade each fixed row just before the magnified word reaches it at the curved rim.
  function rowOpacity(distance: number, gap: number) {
    const radius = size * aperture / 2;
    const depth = Math.max(0, 1 - distance / (radius * stretchY));
    const bend = 0.235 * Math.exp(-15 * depth) + 0.055 * Math.exp(-5 * depth);
    const room = gap - distance * 0.185 - bend * radius;
    const t = clamp((room / captionSize - 0.22) / 0.42, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function paintRow(c: CanvasRenderingContext2D, row: number, left: number, top: number) {
    const pixels = captions.height / 3;
    c.drawImage(captions, 0, row * pixels, captions.width, pixels, left, top, w, rowHeight);
  }

  let w: number,
    h: number,
    dpr: number,
    size: number,
    x: number,
    y: number,
    tx: number,
    ty: number,
    raf = 0,
    topY: number,
    botY: number,
    small: boolean;
  let home: [number, number], labels: [string, number, number][];
  const word = new Path2D(
    "M0 10H92L219 222L348 10H435L258 287V450H180V287Z M456 130H532V450H456Z M607 0H684V450H607Z M750 130H826V450H750Z M887 130H961V174C984 140 1018 121 1067 121C1144 121 1187 166 1187 248V450H1110V262C1110 211 1091 186 1044 186C997 186 964 223 964 269V450H887Z",
  );
  for (let v of [494, 788]) {
    word.moveTo(v + 44, 50);
    word.arc(v, 50, 44, 0, 2 * Math.PI);
  }
  function prep(c: HTMLCanvasElement) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return g;
  }
  function layout() {
    // A hidden or resizing panel can briefly report no usable drawing area.
    if (!stage.clientWidth || !stage.clientHeight) return;
    w = stage.clientWidth;
    h = stage.clientHeight;
    dpr = Math.min(2, devicePixelRatio, 3600 / w);
    small = w / h < 1.05 || w < 780;
    prep(base);
    prep(art);
    const low = intro.offsetTop + intro.offsetHeight,
      limit = foot.offsetTop;
    const scale = Math.min(((small ? 0.91 : 0.766) * w) / 1312, (limit - low - 86) / 450, (h * 0.52) / 450);
    const mid = clamp(h * (small ? 0.54 : 0.541), low + 43 + 225 * scale, limit - 43 - 225 * scale);
    const left = (w - 1312 * scale) / 2,
      top = mid - 225 * scale;
    dot.x = left + 1268 * scale;
    dot.y = top + 406 * scale;
    dot.r = 44 * scale;
    size = small ? Math.min(0.48 * w, 0.46 * h) : Math.min(0.325 * w, 0.594 * h);
    wordTop = top;
    baseline = top + 450 * scale;
    const fs = small ? clamp(w * 0.028, 10, 14) : clamp(0.0092 * w, 12, 24);
    topY = top - (small ? 34 : clamp(h * 0.036, 22, 48));
    botY = baseline + (small ? 34 : clamp(0.039 * h, 23, 48));
    // Text, horizontal position as a fraction of the width, vertical position.
    labels = small
      ? [
          ["RESEARCH", 0.19, topY],
          ["DESIGN", 0.5, topY],
          ["MOTION", 0.8, topY],
          ["TIKTOK SHOP", 0.19, botY],
          ["PHIA", 0.5, botY],
          ["CAPYBARA.AI", 0.8, botY],
        ]
      : [
          ["RESEARCH  /  STRATEGY", 0.226, topY],
          ["PRODUCT  /  DESIGN", 0.46, topY],
          ["PROTOTYPING  /  MOTION", 0.7, topY],
          ["TIKTOK SHOP  /  LIVE", 0.17, botY],
          ["PHIA  /  SHOPPING", 0.4, botY],
          ["CAPYBARA.AI  /  FINTECH", 0.65, botY],
        ];
    prepareCaptions(fs);
    for (const g of [bg, ink]) {
      const bright = g === ink;
      // Keep the base transparent so the page background shows through outside the lens.
      if (bright) {
        const grd = g.createRadialGradient(0.4 * w, 0.31 * h, 0, 0.5 * w, 0.42 * h, w * 0.85);
        grd.addColorStop(0, "#1a1a1e");
        grd.addColorStop(1, "#0e0e10");
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
      }
      g.save();
      g.translate(left, top);
      g.scale(scale, scale);
      const graphite = "#54545c";
      g.fillStyle = bright ? "#f5f2e9" : graphite;
      g.fill(word);
      g.restore();
      g.fillStyle = bright ? (getComputedStyle(stage).getPropertyValue("--color-accent").trim() || "#4d8bff") : graphite;
      g.beginPath();
      g.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      g.fill();
      if (!bright) {
        g.save();
        g.globalAlpha = 0.08;
        paintRow(g, 0, 0, topY - rowHeight / 2);
        paintRow(g, 1, 0, botY - rowHeight / 2);
        if (!small) paintRow(g, 2, 0, baseline);
        g.restore();
      } else {
        g.fillStyle = "#fcfcff45";
        g.fillRect(0, baseline, w, 1 / dpr);
      }
    }
    const homeY = topY + Math.min(size * 0.245, (top - topY) * 2.5);
    home = [w * (small ? 0.742 : 0.7), small ? Math.min(homeY, dot.y - dot.r - size / 2 - 6) : homeY];
    focusMix = centered && !small ? 1 : 0;
    if (centered) focusLens();
    else aperture = 1;
    x = tx = centered ? w / 2 : home[0];
    y = ty = centered ? h / 2 : home[1];
    aimX = x;
    aimY = y;
    motionX = motionY = 0;
    stretchX = stretchY = 1;
    leanX = leanY = 0;
    light = centered ? 0.64 : 0;
    refresh();
    draw();
  }

  /* A rounded-box distance field drives the refraction, dispersion and edge highlights.
   The bright type is sampled in page coordinates so the labels stay anchored. */
  const context = glass.getContext("webgl", {
    alpha: true,
    antialias: false,
    // Keep the drawing buffer in the same alpha format as the browser compositor.
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  });
  let draw: () => void, refresh: () => void;
  let portal: LensFrame | null = null;
  function opticalGlass(gl: WebGLRenderingContext) {
    const vs = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
    const fs = `
precision highp float;
uniform sampler2D scene, inscription;
uniform float baseline, rowHeight;
uniform vec2 labelY;
uniform vec2 rowAlpha;
uniform vec2 lowerMix;
uniform vec2 viewport, center, stretch, motion;
uniform float halfSide,pixel;
uniform vec2 lean;
uniform float light, focusPose;
uniform vec2 opening; // corner radius in lens units, then the cover reveal
float field(vec2 p){
 // Keep the corner circular as the glass widens into a landscape frame.
 vec2 q=(abs(p)-1.)*stretch+opening.x;
 return length(max(q,0.))+min(max(q.x,q.y),0.)-opening.x;
}
float band(float x,float r){return exp(-x*x/(r*r));}
vec3 tex(vec2 v){return texture2D(scene,clamp(v/viewport,0.,1.)).rgb;}
vec4 strip(float u,float v,float index){
 return texture2D(inscription,vec2(u,(clamp(v,0.,1.)+index)/3.));
}
// Color fringes only where the rim reflects a label.
vec4 readLabel(float u,float v,float index,vec2 split){
 vec4 c=strip(u,v,index);
 if(abs(split.x)+abs(split.y)>.001){
   vec4 r=strip(u+split.x,v+split.y,index);
   vec4 b=strip(u-split.x,v-split.y,index);
   c=mix(c,vec4(r.r,c.g,b.b,max(c.a,max(r.a,b.a))),.52);
 }
 return c;
}
void main(){
 vec2 screen=vec2(gl_FragCoord.x*pixel,viewport.y-gl_FragCoord.y*pixel);
 vec2 local=(screen-center)/halfSide;
 // Perspective opens the leading face and compresses the trailing one.
 vec2 q=local/stretch;
 vec2 p=(q+lean)/(1.+dot(q,lean));
 // The highlight travels as the lens tilts, with a smaller shift from its page position.
 vec2 tilt=motion*.38+lean*25.+(center/viewport-.5)*.55;
 float speed=min(1.,length(motion));
 float sd=field(p);
 float d=-sd;
 float aa=max(pixel/halfSide,.0015);
 vec2 norm=normalize(vec2(field(p+vec2(.002,0.))-field(p-vec2(.002,0.)),field(p+vec2(0.,.002))-field(p-vec2(0.,.002)))+vec2(.00001));
 // Round off the diagonal change in normal across the flat interior.
 norm=mix(norm,normalize(p+vec2(.00001)),smoothstep(.18,.52,d));
 float angle=atan(norm.y,norm.x);
 vec3 prism=.5+.5*cos(5.*angle+2.4*p.x-3.*p.y+22.*d+2.*tilt.x-1.5*tilt.y+vec3(0.,2.1,4.2));
 float key=.5+.5*cos(3.*angle+.6+2.4*p.x-1.7*p.y+dot(tilt,vec2(1.6,-2.)));
 float gloss=pow(max(0.,.5+.5*cos(2.*angle-1.4+tilt.x-.7*tilt.y)),5.);
 if(sd>.004){
   float shadow=.55*exp(-sd*11.)*clamp(.55+.65*norm.y-.24*dot(norm,motion),0.,1.);
   // Light spilling onto the page below the glass trails its direction of motion.
   float tail=p.x+tilt.x*(.09+sd*.92)-tilt.y*.07;
   float rays=.32*band(tail+.43,.13)+.47*band(tail-.51,.095)+.14*band(tail-.02,.35);
   rays*=.57+.43*pow(abs(cos(15.*tail+3.*tilt.y+sd*7.)),2.);
   float pool=smoothstep(.88,1.03,p.y)*exp(-sd*(13.-4.*speed));
   float caustic=rays*pool*(.18+.29*light+.21*speed);
   float glow=exp(-sd*48.)*(.025+.10*key)+caustic;
   // Emit the light contribution directly. Normalizing by near-zero alpha
   // leaves bright RGB in transparent pixels on some compositing paths.
   vec3 spill=(vec3(.83,.82,.84)+.12*prism)*glow;
   // Fade before the scissor boundary, including while the lens is tilted.
   vec2 outside=abs(local)-stretch;
   float fade=1.-smoothstep(.25,.41,max(outside.x,outside.y));
   gl_FragColor=vec4(spill,min(.82,shadow+glow))*fade;
   return;
 }
 float depth=max(d,0.);
 float edge=exp(-depth*18.);
 // A clear central field with progressively stronger curved refraction around the bevel.
 // Apply one optical mapping to the letters and the period. At the rim the
 // sample direction reverses briefly, drawing a reflection of the approaching shape.
 float bend=.235*exp(-depth*15.)+.055*exp(-depth*5.);
 // Front-on, the shoulder is shallower so the two i dots stay circular.
 // Restore the full moving bevel as the viewer steers or scrolls.
 bend=mix(bend,.032*exp(-depth*11.),focusPose);
 vec2 lookup=center+halfSide*(local*mix(.815,.887,focusPose)-norm*bend-tilt*(.006+.018*edge));
 // Color separation is confined to the shoulder of the bevel.
 vec2 shift=norm*halfSide*(.00022+.018*edge+.004*band(depth-.09,.045));
 // Bend the outgoing letters along the moving boundary of the cover.
 vec2 wave=(p+vec2(1.,-1.))*.5;
 float front=length(wave)*.7071-(opening.y*1.22-.11);
 float ripple=band(front,.145)*sin(3.14159*opening.y);
 vec2 outward=normalize(wave+vec2(.0001));
 lookup-=halfSide*.34*ripple*outward;
 shift+=halfSide*.031*ripple*outward;
 vec3 col=vec3(tex(lookup+shift).r,tex(lookup).g,tex(lookup-shift).b);
 // Type stays anchored in page space. Only the bevel catches its reflected edge.
 float bevel=exp(-depth*16.);
 vec2 printPos=screen-norm*halfSide*.155*bevel;
 float u=printPos.x/viewport.x;
 vec2 rows=(printPos.y-labelY)/rowHeight+.5;
 float captionY=(printPos.y-baseline)/rowHeight;
 vec4 label=vec4(0.);
 vec2 split=norm*bevel*halfSide*.028/vec2(viewport.x,rowHeight);
 if(rows.x>0. && rows.x<1.) label=readLabel(u,rows.x,0.,split)*rowAlpha.x;
 if(rows.y>0. && rows.y<1.) label=readLabel(u,rows.y,1.,split)*rowAlpha.y*lowerMix.x;
 if(captionY>0. && captionY<1.) label+=readLabel(u,captionY,2.,split)*rowAlpha.y*lowerMix.y;
 // As the fixed row disappears below the word, its last few pixels roll
 // around the curved lip, sampled from the same plane as the letterforms.
 if(depth<.21 && rowAlpha.y<.995 && lookup.y>baseline){
   float tagRow=(lookup.y-labelY.y)/rowHeight+.5;
   float dotRow=(lookup.y-baseline)/rowHeight;
   float fade=(1.-smoothstep(.055,.21,depth))*(1.-rowAlpha.y);
   vec2 fringe=norm*halfSide*(.004+.024*edge)/vec2(viewport.x,rowHeight);
   if(tagRow>0. && tagRow<1.) label+=readLabel(u,tagRow,1.,fringe)*fade*.65*lowerMix.x;
   if(dotRow>0. && dotRow<1.)
     label+=readLabel(u,dotRow,2.,fringe)*fade*.65*lowerMix.y;
 }
 label*=smoothstep(0.,.035,depth)*(1.-.36*bevel);
 // Tight edge glints and a broad softbox reflected along the inside of the top bevel.
 float rim=band(depth-.003,.0045)+.21*band(depth-.012,.014);
 float inner=band(depth-.06,.045);
 col*=1.-inner*.18;
 col+=.009+.022*band(p.y+.36,.5);
 col+=vec3(.98,.96,.93)*(.18+.26*key+.27*gloss)*rim;
 col+=prism*(.055+.22*key)*band(depth-.009,.012);
 // A colored surface close to the rim casts a narrow glint into the glass.
 vec3 reflected=tex(center+halfSide*(local*.72-norm*.045));
 col+=max(reflected-vec3(.28),vec3(0.))*.62*band(depth-.012,.018);
 col+=vec3(.87,.91,1.)*inner*(.018+.14*gloss);
 // The long softbox reflection fades more slowly than the speed of the lens.
 // At rest it leaves a short curved glint on the upper-left shoulder.
 float arc=band(depth-.158-.009*tilt.y,.039);
 float upper=smoothstep(.61,.845,-p.y);
 float bar=arc*upper*(1.-smoothstep(.49,.72,abs(p.x-.025*tilt.x)));
 float corner=band(depth-.154,.057)*band(p.x+.745-.057*tilt.x,.109)*band(p.y+.755-.035*tilt.y,.128);
 col+=vec3(1.,.987,.97)*((.008+.39*light)*bar+(.44-.17*light)*corner);
 float stripe=p.x-.37*p.y-.13-.32*tilt.x-(center.x/viewport.x-.5)*1.25;
 col+=vec3(.89,.93,1.)*(.032*band(stripe,.089)+.015*band(stripe-.142,.036));
 col+=vec3(.82,.9,1.)*.095*band(depth-.053,.035)*band(p.y+.54-.35*tilt.y,.13)*smoothstep(.7,.92,p.x);
 col+=.095*band(depth-.042,.033)*band(p.y-.96,.13)*band(p.x-.47+.35*tilt.x,.51);
 // Keep white type below the specular highlights, with fine horizontal striations.
 col*=1.-.063*smoothstep(.58,.98,col.g);
 col=col*(1.-label.a)+label.rgb;
 col*=.975+.025*sin(screen.y*3.12);
 col+=vec3(.23,.25,.31)*ripple*band(front,.043);
 float coverage=1.-smoothstep(-aa,aa,sd);
 gl_FragColor=vec4(clamp(col,0.,1.)*coverage,coverage);
}`;
    const program = gl.createProgram()!;
    for (let [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s) ?? "Lens shader failed");
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program) ?? "Lens initialization failed");
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (let prop of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, prop, gl.CLAMP_TO_EDGE);
    for (let prop of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, prop, gl.LINEAR);
    const uni = (k: string) => gl.getUniformLocation(program, k),
      halfSide = uni("halfSide"),
      focusPose = uni("focusPose"),
      opening = uni("opening"),
      center = uni("center"),
      rowAlpha = uni("rowAlpha"),
      lowerMix = uni("lowerMix"),
      stretch = uni("stretch"),
      motion = uni("motion"),
      perspective = uni("lean"),
      highlight = uni("light");
    const labelTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, labelTexture);
    for (let prop of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, prop, gl.CLAMP_TO_EDGE);
    for (let prop of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, prop, gl.LINEAR);
    gl.uniform1i(uni("inscription"), 1);
    release = () => {
      gl.deleteTexture(texture);
      gl.deleteTexture(labelTexture);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
    refresh = () => {
      glass.width = base.width;
      glass.height = base.height;
      gl.viewport(0, 0, glass.width, glass.height);
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, captions);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      gl.uniform2f(uni("labelY"), topY, botY);
      gl.uniform1f(uni("baseline"), baseline);
      gl.uniform1f(uni("rowHeight"), rowHeight);
      gl.uniform2f(uni("viewport"), w, h);
      gl.uniform1f(uni("pixel"), 1 / dpr);
    };
    draw = () => {
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      const cx = portal?.x ?? x, cy = portal?.y ?? y;
      const side = size * aperture;
      const sx = portal ? portal.width / side : stretchX, sy = portal ? portal.height / side : stretchY;
      gl.uniform1f(halfSide, side / 2);
      const spanX = Math.ceil(side * (sx * 0.5 + 0.22) * dpr);
      const spanY = Math.ceil(side * (sy * 0.5 + 0.22) * dpr);
      gl.scissor(Math.floor(cx * dpr) - spanX, Math.floor((h - cy) * dpr) - spanY, spanX * 2, spanY * 2);
      const free = 1 - (portal?.level ?? 0);
      gl.uniform1f(focusPose, focusMix * free);
      gl.uniform2f(opening, portal ? portal.radius * 2 / side : 0.46, portal?.reveal ?? 0);
      const amount = small ? lensCoverage(dot.x, dot.y) : 0;
      const lower = rowOpacity(botY - y, botY - baseline);
      // Desktop has room for all four captions. Phones share the last label slot.
      gl.uniform2f(rowAlpha, rowOpacity(y - topY, wordTop - topY), lower);
      gl.uniform2f(lowerMix, Math.max(0, 1 - 2 * amount), small ? Math.max(0, 2 * amount - 1) : 1);
      gl.uniform2f(center, cx, cy);
      gl.uniform2f(stretch, sx, sy);
      gl.uniform2f(motion, motionX * free, motionY * free);
      gl.uniform2f(perspective, leanX * free, leanY * free);
      gl.uniform1f(highlight, light * free + (1 - free) * 0.26);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }
  function simpleGlass() {
    const cv = document.createElement("canvas");
    glass.replaceWith(cv);
    const c = cv.getContext("2d")!;
    refresh = () => prep(cv);
    draw = () => {
      c.clearRect(0, 0, w, h);
      c.save();
      const cx = portal?.x ?? x, cy = portal?.y ?? y;
      c.translate(cx, cy);
      const r = size * aperture / 2;
      const rx = portal ? portal.width / 2 : r * stretchX;
      const ry = portal ? portal.height / 2 : r * stretchY;
      c.beginPath();
      c.roundRect(-rx, -ry, 2 * rx, 2 * ry, portal?.radius ?? { x: 0.46 * rx, y: 0.46 * ry });
      c.shadowColor = "#000a";
      c.shadowBlur = 28;
      c.shadowOffsetX = -8 * motionX;
      c.shadowOffsetY = 12 - 6 * motionY;
      c.fillStyle = "#161618";
      c.fill();
      c.shadowColor = "transparent";
      c.clip();
      const coverage = lensCoverage(dot.x, dot.y);
      c.save();
      const zoom = 1 / (0.815 + 0.072 * focusMix * (1 - (portal?.level ?? 0)));
      c.scale(zoom, zoom);
      c.drawImage(art, -cx, -cy, w, h);
      c.restore();
      c.save();
      c.globalAlpha = rowOpacity(y - topY, wordTop - topY);
      paintRow(c, 0, -cx, topY - cy - rowHeight / 2);
      c.globalAlpha = (small ? Math.max(0, 1 - 2 * coverage) : 1) * rowOpacity(botY - y, botY - baseline);
      paintRow(c, 1, -cx, botY - cy - rowHeight / 2);
      c.globalAlpha = (small ? Math.max(0, 2 * coverage - 1) : 1) * rowOpacity(botY - y, botY - baseline);
      paintRow(c, 2, -cx, baseline - cy);
      c.restore();
      c.beginPath();
      c.roundRect(-rx, -ry, 2 * rx, 2 * ry, portal?.radius ?? { x: 0.46 * rx, y: 0.46 * ry });
      const grad = c.createLinearGradient(-rx + leanX * r * 26, -ry, rx, ry + leanY * r * 26);
      ["#88caff", "#fffdeb", "#ffa260", "#ecfaff", "#a3ceff", "#ffffff", "#e8a4ef", "#fff"].forEach((a, i) =>
        grad.addColorStop(i / 7, a),
      );
      c.strokeStyle = grad;
      c.lineWidth = 1.2;
      c.shadowColor = "#fff";
      c.shadowBlur = 8;
      c.stroke();
      const shine = c.createLinearGradient(-rx, 0, rx, 0);
      shine.addColorStop(0, "transparent");
      shine.addColorStop(0.15, "rgba(255,255,255,.45)");
      shine.addColorStop(0.32, "rgba(255,255,255," + light * 0.34 + ")");
      shine.addColorStop(0.82, "rgba(255,255,255," + light * 0.34 + ")");
      shine.addColorStop(0.92, "transparent");
      c.strokeStyle = shine;
      c.lineWidth = r * 0.026;
      c.beginPath();
      c.moveTo(-rx * 0.83, -ry * 0.66);
      c.quadraticCurveTo(-rx * 0.79, -ry * 0.84, -rx * 0.54, -ry * 0.84);
      c.lineTo(rx * 0.82, -ry * 0.84);
      c.stroke();
      c.restore();
    };
  }
  try {
    if (context) opticalGlass(context);
    else simpleGlass();
  } catch (e) {
    console.warn(e);
    simpleGlass();
  }
  const lost = (e: Event) => {
    e.preventDefault();
    simpleGlass();
    layout();
  };
  glass.addEventListener("webglcontextlost", lost, { once: true });
  // Two exponential responses fitted to the reference: short steering inertia, then
  // about 250 ms per halving of the remaining distance. Integrate both in real time.
  const steering = 0.026, follow = 0.364;
  let last = 0, aimX = 0, aimY = 0, motionX = 0, motionY = 0, stretchX = 1, stretchY = 1;
  let leanX = 0, leanY = 0, light = 0;
  function tick(t: number) {
    const dt = clamp(t - last, 0, 100) / 1000;
    last = t;
    const fast = Math.exp(-dt / steering);
    const slow = Math.exp(-dt / follow);
    const carry = (slow - fast) * steering / (follow - steering);
    x = tx + (x - tx) * slow + (aimX - tx) * carry;
    y = ty + (y - ty) * slow + (aimY - ty) * carry;
    aimX = tx + (aimX - tx) * fast;
    aimY = ty + (aimY - ty) * fast;
    // Ease from the centered opening size to the normal pointer-follow size.
    aperture += (1 - aperture) * (1 - Math.exp(-dt / 0.16));
    focusMix *= Math.exp(-dt / 0.22);
    const settled = Math.hypot(tx - x, ty - y) < 0.1 && Math.hypot(tx - aimX, ty - aimY) < 0.1
      && (1 - aperture) * size < 0.1;
    if (settled || reduce.matches) {
      aperture = 1;
      focusMix = 0;
      x = aimX = tx;
      y = aimY = ty;
    }
    // The lead is proportional to velocity. The frame stretches immediately, but
    // its perspective and reflections carry on for a moment after direction changes.
    const dx = (aimX - x) / size, dy = (aimY - y) / size;
    motionX = clamp(dx / 0.205, -1, 1);
    motionY = clamp(dy / 0.205, -1, 1);
    stretchX = 1 + 0.06 * Math.abs(motionX);
    stretchY = 1 + 0.06 * Math.abs(motionY);
    const turn = 1 - Math.exp(-dt / 0.095);
    leanX += (clamp(dx * 0.047, -0.017, 0.017) - leanX) * turn;
    leanY += (clamp(dy * 0.047, -0.017, 0.017) - leanY) * turn;
    const illumination = clamp((Math.hypot(dx, dy) - 0.065) / 0.28, 0, 1);
    light += (illumination - light) * (1 - Math.exp(-dt / (illumination > light ? 0.12 : 0.96)));
    if (reduce.matches || (settled && light < 0.023 && Math.abs(leanX) + Math.abs(leanY) < 0.0001)) {
      leanX = leanY = light = 0;
      raf = 0;
    } else {
      raf = requestAnimationFrame(tick);
    }
    draw();
  }
  function move(u: number, v: number) {
    if (portal || introducing) return;
    centered = false;
    // The pointer drives the center, so the lens can travel beyond the hero boundaries.
    tx = clamp(u, 0, w);
    ty = clamp(v, 0, h);
    if (!raf) {
      last = performance.now() - 4;
      raf = requestAnimationFrame(tick);
    }
  }
  function track(e: PointerEvent) {
    const r = stage.getBoundingClientRect();
    const u = e.clientX - r.left;
    // On wide screens the word is height-limited. Ease the extra right margin
    // so the period stays in the bevel at the end of the recorded sweep.
    const travel = w * 0.924 - dot.x;
    const excess = clamp(travel - size * 0.29, 0, size * 0.10);
    const progress = clamp((u - dot.x) / Math.max(1, travel), 0, 1);
    const resistance = small ? 0 : excess * progress * progress * (3 - 2 * progress);
    move(u - resistance, e.clientY - r.top);
  }
  stage.onpointermove = track;
  stage.onpointerleave = (e) => {
    if (e.pointerType === "mouse" && !e.buttons) move(...home);
  };
  stage.onpointerup = (e) => {
    if (e.pointerType === "touch") track(e);
  };

  stage.onpointerdown = (e) => {
    if (e.pointerType !== "touch") stage.setPointerCapture(e.pointerId);
    track(e);
  };
  stage.onkeydown = (e) => {
    const s = e.shiftKey ? 65 : 22;
    const dirs: Record<string, [number, number]> = {
      ArrowUp: [0, -s],
      ArrowDown: [0, s],
      ArrowLeft: [-s, 0],
      ArrowRight: [s, 0],
    };
    if (dirs[e.key]) {
      e.preventDefault();
      const [dx, dy] = dirs[e.key];
      move(tx + dx, ty + dy);
    }
    if (e.key === "Home" || e.key === "Escape") {
      e.preventDefault();
      move(...home);
    }
  };

  layout();
  // Start both layers after the first raster and shader setup, with the same clock.
  const stopOpening = introducing ? playOpening((progress) => {
    focusProgress = progress;
    introducing = progress < 1;
    if (!size || portal) return;
    focusLens();
    draw();
  }, reduce) : null;
  if (!introducing) root.dataset.opening = "done";

  // On a route reveal the glass is already half formed. Grow its actual
  // sampling window, keeping the letters registered to the stationary canvas.
  let arrivalFrame = 0;
  const arrival = returning ? new MutationObserver(() => {
    if (root.dataset.passage !== "reveal" && root.hasAttribute("data-passage")) return;
    arrival?.disconnect();
    const start = performance.now();
    function refocus(now: number) {
      if (!centered || portal) return;
      const t = root.hasAttribute("data-passage") ? clamp((now - start - 305) / 655, 0, 1) : 1;
      focusProgress = 1 - 0.52 * Math.pow(1 - t, 3);
      if (t > 0 && size) {
        focusLens();
        draw();
      }
      if (t < 1) arrivalFrame = requestAnimationFrame(refocus);
    }
    arrivalFrame = requestAnimationFrame(refocus);
  }) : null;
  arrival?.observe(root, { attributes: true, attributeFilter: ["data-passage"] });

  // The base is static between resizes. Repaint it if the browser discards its
  // backing store, even when the WebGL surface is still drawing normally.
  base.addEventListener("contextrestored", layout);
  const observer = new ResizeObserver(layout);
  observer.observe(stage);
  observer.observe(intro);
  const unbind = bindLensScroll(stage, {
    origin: () => ({ x, y, size: size * aperture, stretchX, stretchY }),
    present(next) {
      if (!next && !portal) return;
      // Freeze the current optical pose on the first scroll frame. The saved
      // pointer target takes over again once the user returns to the top.
      if (next && !portal) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      portal = next;
      const covered = next?.reveal === 1;
      const surface = stage.lastElementChild as HTMLElement;
      surface.style.visibility = covered ? "hidden" : "";
      if (!covered) draw();
      if (!next) move(tx, ty);
    },
  }, reduce);
  return () => {
    arrival?.disconnect();
    cancelAnimationFrame(arrivalFrame);
    stopOpening?.();
    unbind();
    observer.disconnect();
    base.removeEventListener("contextrestored", layout);
    cancelAnimationFrame(raf);
    glass.removeEventListener("webglcontextlost", lost);
    stage.onpointerup =
      stage.onpointermove =
      stage.onpointerdown =
      stage.onpointerleave =
      stage.onkeydown =
        null;
    release();
    stage.replaceChildren();
  };
}
