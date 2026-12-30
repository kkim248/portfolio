// The homepage's atmosphere (2026-12-27, a trial Ian asked for; the dev bar switches it, ?bg=on|off).
// Not a flat gradient: a marbled field like silk, or ink let into water, made by warping noise through itself
// (domain-warped fbm), tinted with the case study in the middle of the reel (`atmos` colours in src/data/reel.ts)
// and crossfading to the next one's when you spin. Film grain over the top, like the covers'.
// Ian's notes, 2026-12-27: the first take's movement, but lighter; the colour on the edges, never over the covers;
// and calm when you scroll (a fast spin may bloom the colour, never move it). So the field moves in place, turning and folding on slow orbits with no direction to
// it, and the reel's speed never touches it: a spin only changes the colour.
// The cursor blows on it like wind on smoke (WIND below, homepage only): trails that curl, drift on and heal back.
// Reads window.reelActive (the index in the middle), set by reel.js. Case studies (src/components/Atmos.astro) pass one
// palette and centre the white on their column; trial, localhost only (2026-12-27).

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uDeep; uniform vec3 uSoft; uniform vec2 uMid; uniform float uGrainT; uniform float uBoost; uniform vec2 uBox; uniform sampler2D uWind; uniform float uWindOn; uniform sampler2D uGround; uniform float uCover; uniform float uAmt; uniform vec3 uWarm; uniform float uWarmOn; uniform float uShape; uniform float uFade;
out vec4 o;
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float grain(vec2 p) { uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13; return float(n) / 4294967295.0; }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.52; mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int k = 0; k < 4; k++) { v += a * n(p); p = r * p * 2.02 + 3.1; a *= 0.5; } return v; }
// a slow circle: each layer of the warp turns on its own, some one way, some the other, so nothing flows anywhere
vec2 orbit(float t, float rate, float phase) { return 0.9 * vec2(cos(t * rate + phase), sin(t * rate + phase)); }
void main() {
  vec2 frag = gl_FragCoord.xy, uv = frag / uRes;
  float asp = uRes.x / uRes.y, t = uTime;
  // the wind (WIND below): where the cursor has blown, the silk is drawn from upstream, carried along like smoke
  vec4 wnd = uWindOn > 0.5 ? texture(uWind, uv) : vec4(0.0);
  vec2 wv = uv - wnd.zw;
  vec2 p = vec2(wv.x * asp, wv.y) * 0.62;
  vec2 q = vec2(fbm(p + orbit(t, 0.031, 0.0)), fbm(p + vec2(5.2, 1.3) + orbit(t, -0.026, 1.7)));
  vec2 r = vec2(fbm(p + 3.6 * q + vec2(1.7, 9.2) + orbit(t, 0.021, 3.1)), fbm(p + 3.6 * q + vec2(8.3, 2.8) + orbit(t, -0.018, 4.4)));
  float f = smoothstep(0.18, 0.86, fbm(p + 2.6 * r));
  // where the wind has stirred it, the silk frays into smoke: fine threads, stretched the way the air went
  float stir = smoothstep(0.02, 0.16, length(wnd.zw)) + smoothstep(0.05, 0.4, length(wnd.xy));
  if (stir > 0.0) {
    float wisp = fbm(p * 4.2 + wnd.zw * 14.0 + 1.4 * r);
    float thread = 1.0 - abs(2.0 * wisp - 1.0);                 // ridges: thin bright lines where the noise crosses its middle
    f = clamp(f + (smoothstep(0.4, 1.0, thread) - 0.4) * 0.3 * min(stir, 1.0), 0.0, 1.0);
  }
  // the colour lives at the edges and corners; behind the covers the page stays white
  vec2 d = (uv - uMid) * vec2(asp, 1.0);
  // a fast spin blooms the colour: deeper, and a little further in (uBoost 0 to 1, eased in reel.js's speed)
  float k = smoothstep(0.26 - 0.1 * uBoost, 0.95, length(d * vec2(0.62, 1.0))) * (0.95 + 0.2 * uBoost) * (1.0 - 0.12 * uWarmOn);
  // phones (a tall, narrow screen): the covers fill the width, so the colour gathers at the top and bottom of the
  // screen and a little up the sides instead (Ian, 2026-12-29: no silk on the phone homepage)
  if (asp < 0.8 && uBox.y <= uBox.x) k = max(max(smoothstep(0.5, 1.02, uv.y), smoothstep(0.32, -0.02, uv.y) * 0.85),
                                            (1.0 - smoothstep(0.0, 0.12, min(uv.x, 1.0 - uv.x) * asp)) * 0.6) * (0.95 + 0.2 * uBoost);
  // a case study: none inside the reading column (uBox, its left and right in 0-1), easing in past its edges
  if (uBox.y > uBox.x) k = smoothstep(0.03, 0.3, max(uBox.x - uv.x, uv.x - uBox.y) * asp) * 0.72;
  // case-study shapes (Ian, 2026-12-29: 'tastefully'; src/components/Atmos.astro picks one), all kept light:
  //   1 margins, lighter   2 the opening: across the top, fading away as you scroll in (uFade)
  //   3 two corners: top right and bottom left   4 a thin glow round the screen's edges
  if (uShape > 0.5) {
    if (uShape < 1.5) k *= 0.6;
    else if (uShape < 2.5) k = smoothstep(0.42, 1.05, uv.y) * mix(0.55, 1.0, uv.x) * 0.8;
    else if (uShape < 3.5) k = max(1.0 - smoothstep(0.05, 0.8, length((uv - 1.0) * vec2(asp * 0.7, 1.0))),
                                   1.0 - smoothstep(0.05, 0.7, length(uv * vec2(asp * 0.7, 1.0)))) * 0.75;
    else k = (1.0 - smoothstep(0.0, 0.1, min(min(uv.x, 1.0 - uv.x) * asp, min(uv.y, 1.0 - uv.y)))) * 0.7;
    k *= uFade;
  }
  vec3 soft = mix(vec3(dot(uSoft, vec3(0.3, 0.59, 0.11))), uSoft, 1.4);
  // the homepage a shade richer and deeper, so the colour reads without the cursor near it (Ian, 2026-12-27)
  if (uBox.y <= uBox.x) soft = mix(vec3(dot(uSoft, vec3(0.3, 0.59, 0.11))), uSoft, 1.6) * 0.93;
  vec3 deep = mix(vec3(dot(uDeep, vec3(0.3, 0.59, 0.11))), uDeep, 1.2);
  // 'matched' takes the slider too: further from white as it goes up
  // and is brighter: more saturated, so it reads as colour rather than weight (Ian, 2026-12-27: lighter, more vibrant)
  if (uWarmOn > 0.0) { float m = mix(1.0, uAmt, uWarmOn);
    soft = mix(soft, mix(vec3(dot(soft, vec3(0.3, 0.59, 0.11))), soft, 1.45), uWarmOn); deep = mix(deep, mix(vec3(dot(deep, vec3(0.3, 0.59, 0.11))), deep, 1.35), uWarmOn);
    soft = clamp(1.0 - (1.0 - soft) * m, 0.0, 1.0); deep = clamp(1.0 - (1.0 - deep) * m, 0.0, 1.0); }
  // the cover's own ground instead (src/data/ground.ts): its colours where the cover has them, beige, pink, the dark corner
  if (uCover > 0.0) {
    vec3 g = texture(uGround, vec2(uv.x, 1.0 - uv.y)).rgb;
    // uAmt (the dev bar's slider, 1 as sampled): further from white, and a touch more saturated, as it goes up
    vec3 gs = mix(vec3(dot(g, vec3(0.3, 0.59, 0.11))), g, 1.0 + 0.3 * sqrt(uAmt));
    gs = clamp(1.0 - (1.0 - gs) * uAmt, 0.0, 1.0);
    soft = mix(soft, gs * 0.97, uCover); deep = mix(deep, gs * 0.78, uCover);
  }
  vec3 col = vec3(1.0);
  // 'matched': the covers' warm pink-beige first, where the silk is thin, so the page shares the covers' undertone
  col = mix(col, uWarm, smoothstep(0.05, 0.55, f) * 0.55 * k * uWarmOn);
  col = mix(col, soft, smoothstep(0.25, 0.95, f) * 0.95 * k);
  col = mix(col, deep, smoothstep(0.62, 1.0, f) * smoothstep(0.35, 0.9, length(r - q)) * 0.32 * k);
  col = mix(col, vec3(1.0, 0.99, 0.975), smoothstep(0.45, 0.0, f) * 0.3);   // a warm sheen where the folds thin out
  // film grain, refreshed about 18 times a second (a touch quieter since 2026-12-28, Ian: "a tiny too much noise")
  col += (grain(frag + vec2(uGrainT * 113.0, uGrainT * 71.0)) - 0.5) * 0.032;
  o = vec4(col, 1.0);
}`;

// The wind (Ian, 2026-12-27: "like smoke blowing when wind hits it"). A small, low-resolution field, run each frame:
// rg is the air's velocity, ba how far the silk has been carried (where each point's silk came from). The cursor
// blows into it; the air keeps going, carries itself and curls on a slowly turning noise, then dies down, and the
// carried silk drifts on and slowly heals back.
const WIND = `#version 300 es
precision highp float;
uniform sampler2D uPrev; uniform vec2 uSim; uniform vec2 uPtr; uniform vec2 uVel; uniform float uDt; uniform float uAsp; uniform float uTime; uniform vec2 uBreeze; uniform float uMidX;
out vec4 o;
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
void main() {
  vec2 uv = gl_FragCoord.xy / uSim;
  vec4 here = texture(uPrev, uv);
  vec2 back = uv - here.xy * uDt;                       // the air carries itself, and the silk with it
  vec4 a = texture(uPrev, back);
  vec2 v = a.xy, d = a.zw + (uv - back);
  vec2 asp = vec2(uAsp, 1.0);
  // turbulence: the moving air turns as it goes, one way here and the other there, so a gust breaks into curls
  // (it only turns, never speeds up, so it can't feed on itself)
  float ang = (n(uv * asp * 9.0 + vec2(0.0, uTime * 0.5)) - 0.5) * 9.0 * uDt;
  v = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * v;
  // the cursor blows: a soft round gust that pulls the air toward the cursor's own speed
  vec2 dc = (uv - uPtr) * asp;
  float g = exp(-dot(dc, dc) / 0.006) * min(1.0, length(uVel) * 4.0);
  v = mix(v, uVel * 0.5, g * min(1.0, uDt * 14.0));
  // a fast spin blows the smoke aside: out from the reel to either side, and a little along the way the reel turns
  // (Ian, 2026-12-28); uBreeze.x is how hard, .y the reel's direction, both eased in the loop
  // softer since (Ian, 2026-12-28: smoother): a gentle lean that eases in and out, no hard shove
  vec2 bz = vec2(clamp((uv.x - uMidX) * 4.0, -1.0, 1.0) * 0.18, uBreeze.y * 0.08) * uBreeze.x;
  v = mix(v, bz, min(1.0, uBreeze.x * uDt * 1.2));
  v *= pow(0.5, uDt);                                   // the gust coasts on, dying down over two or three seconds
  d *= pow(0.8, uDt);                                   // the carried silk heals back slower, over several seconds
  float m = length(d); if (m > 0.18) d *= 0.18 / m;
  o = vec4(v, d);
}`;

const rgb = (s) => s.split(',').map((v) => parseFloat(v) / 255);

export function startAtmos(canvas, palettes, opts = {}) {
  const midSel = opts.mid || '.reel';   // the element the white middle centres on (the reel; on a case study, its column)
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const link = (frag) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const prog = link(FRAG);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uTime', 'uDeep', 'uSoft', 'uMid', 'uGrainT', 'uBoost', 'uBox', 'uWind', 'uWindOn', 'uGround', 'uCover', 'uAmt', 'uWarm', 'uWarmOn', 'uShape', 'uFade'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

  // the covers' grounds (opts.grounds, one grid per palette): blended on the CPU as the reel turns, uploaded when they change
  const GW = opts.groundSize?.[0] || 0, GH = opts.groundSize?.[1] || 0, grounds = opts.grounds || null;
  let amt = opts.amt || 1, cover = opts.cover ? 1 : 0, coverNow = cover, gTex = null; const gW = palettes.map((_, i) => (i ? 0 : 1)), gPix = new Uint8Array(GW * GH * 3);
  if (grounds) { gTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gTex);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE0); }
  const mk = (list) => list.map(([deep, soft, warm]) => ({ deep: rgb(deep).map((v) => v + (1 - v) * 0.08), soft: rgb(soft), warm: rgb(warm || '255, 255, 255') }));
  const twoTone = mk(palettes), matched = opts.matched ? mk(opts.matched) : null;
  let pals = opts.useMatched && matched ? matched : twoTone, warmOn = pals === matched ? 1 : 0, warmNow = warmOn;
  const now = { deep: [...pals[0].deep], soft: [...pals[0].soft], warm: [...pals[0].warm] };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let shape = opts.shape || 0, fade = 1, w = 0, hgt = 0, mx = 0.5, box = [0, 0], time = 7, boost = 0, raf = 0, last = performance.now(), running = true;
  const size = () => {
    const s = Math.min(1.25, devicePixelRatio || 1);   // the grain looks like film at about CSS-pixel size
    w = Math.round(innerWidth * s); hgt = Math.round(innerHeight * s);
    canvas.width = w; canvas.height = hgt; gl.viewport(0, 0, w, hgt);
    const r = document.querySelector(midSel)?.getBoundingClientRect();
    mx = r && r.width ? (r.left + r.width / 2) / innerWidth : 0.5;
    // opts.box: keep the colour out of this column entirely (from its left to its widest child's right)
    const col = opts.box && document.querySelector(opts.box);
    if (col) { const kids = [...col.children].map((c) => c.getBoundingClientRect()).filter((k) => k.width); const L = Math.min(...kids.map((k) => k.left)), R = Math.max(...kids.map((k) => k.right)); box = [L / innerWidth, R / innerWidth]; }
  };
  size(); addEventListener('resize', size);
  // the wind (homepage only): two small half-float buffers, swapped each frame
  let wind = null;
  if (!opts.box && (gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'))) {
    const wp = link(WIND), WU = {};
    ['uPrev', 'uSim', 'uPtr', 'uVel', 'uDt', 'uAsp', 'uTime', 'uBreeze', 'uMidX'].forEach((k) => { WU[k] = gl.getUniformLocation(wp, k); });
    const SW = 192, SH = Math.max(64, Math.round(SW * innerHeight / innerWidth));
    const buf = () => { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SW, SH, 0, gl.RGBA, gl.HALF_FLOAT, null);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { tex, fb }; };
    const bufs = [buf(), buf()];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) wind = { wp, WU, SW, SH, bufs, i: 0 };
  }
  // the cursor, in 0-1 with y up; its speed is measured per frame from where it actually got to
  const ptr = [0.5, -2], seen = [0.5, -2], vel = [0, 0], breeze = [0, 0];
  if (wind) addEventListener('pointermove', (e) => { ptr[0] = e.clientX / innerWidth; ptr[1] = 1 - e.clientY / innerHeight; if (seen[1] < -1) { seen[0] = ptr[0]; seen[1] = ptr[1]; } }, { passive: true });

  const frame = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    const a = Math.max(0, Math.min(pals.length - 1, window.reelActive ?? 0));
    const ease = 1 - Math.pow(0.12, dt);                         // the colours fade over about a second and a half
    if (gTex) {
      let moved = false;
      gW.forEach((v, i) => { const t2 = i === a ? 1 : 0, nv = v + (t2 - v) * ease; if (Math.abs(nv - v) > 1e-4 || gTex.fresh !== true) moved = true; gW[i] = nv; });
      if (moved) { for (let j = 0; j < gPix.length; j++) { let c = 0; for (let i = 0; i < grounds.length; i++) c += grounds[i][j] * gW[i]; gPix[j] = c; }
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, GW, GH, 0, gl.RGB, gl.UNSIGNED_BYTE, gPix); gl.activeTexture(gl.TEXTURE0); gTex.fresh = true; }
      coverNow += (cover - coverNow) * ease;
    }
    for (let i = 0; i < 3; i++) { now.deep[i] += (pals[a].deep[i] - now.deep[i]) * ease; now.soft[i] += (pals[a].soft[i] - now.soft[i]) * ease; now.warm[i] += (pals[a].warm[i] - now.warm[i]) * ease; }
    warmNow += (warmOn - warmNow) * ease;
    if (!calm.matches) time += dt * 1.4;                           // a little livelier than the first take (Ian, 2026-12-27)
    // the bloom: rises over about a quarter second as the reel speeds up, fades over about a second and a half after
    const want = Math.min(1, (window.reelSpeed || 0) / 0.08);
    boost += (want - boost) * (1 - Math.pow(want > boost ? 0.002 : 0.2, dt));
    // the spin's breeze: how hard rises with the reel's speed and dies down over about a second; which way it turns
    const sp = Math.min(1, (window.reelSpeed || 0) / 0.08), rv = window.reelVel || 0;
    breeze[0] += (sp - breeze[0]) * (1 - Math.pow(sp > breeze[0] ? 0.15 : 0.35, dt));
    if (Math.abs(rv) > 1e-4) breeze[1] += (Math.sign(rv) - breeze[1]) * (1 - Math.pow(0.02, dt));
    const blowing = wind && !calm.matches && (seen[1] > -1 || breeze[0] > 0.01 || wind.live);
    if (blowing) {
      wind.live = true;
      // the cursor's speed in screen-heights a second, lightly smoothed and capped so a flick is a gust, not a gale
      let vx = (ptr[0] - seen[0]) / Math.max(dt, 1e-3), vy = (ptr[1] - seen[1]) / Math.max(dt, 1e-3);
      seen[0] = ptr[0]; seen[1] = ptr[1];
      const m = Math.hypot(vx, vy), cap = 2.5; if (m > cap) { vx *= cap / m; vy *= cap / m; }
      const ve = 1 - Math.pow(0.0005, dt); vel[0] += (vx - vel[0]) * ve; vel[1] += (vy - vel[1]) * ve;
      const { wp, WU, SW, SH, bufs } = wind, src = bufs[wind.i], dst = bufs[1 - wind.i];
      gl.useProgram(wp); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, SW, SH);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(WU.uPrev, 0);
      gl.uniform2f(WU.uSim, SW, SH); gl.uniform2f(WU.uPtr, ptr[0], ptr[1]); gl.uniform2f(WU.uVel, vel[0], vel[1]);
      gl.uniform1f(WU.uDt, dt); gl.uniform1f(WU.uAsp, w / hgt); gl.uniform1f(WU.uTime, time);
      gl.uniform2f(WU.uBreeze, breeze[0], breeze[1]); gl.uniform1f(WU.uMidX, mx);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      wind.i = 1 - wind.i;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, hgt); gl.useProgram(prog);
      gl.bindTexture(gl.TEXTURE_2D, dst.tex); gl.uniform1i(U.uWind, 0);
    }
    gl.uniform1f(U.uWindOn, blowing ? 1 : 0);
    gl.uniform1i(U.uGround, 1); gl.uniform1f(U.uCover, gTex ? coverNow : 0); gl.uniform1f(U.uAmt, amt);
    gl.uniform2f(U.uRes, w, hgt); gl.uniform1f(U.uTime, time);
    gl.uniform3fv(U.uDeep, now.deep); gl.uniform3fv(U.uSoft, now.soft); gl.uniform3fv(U.uWarm, now.warm); gl.uniform1f(U.uWarmOn, warmNow);
    gl.uniform2f(U.uMid, mx, 0.5); gl.uniform1f(U.uGrainT, calm.matches ? 0 : Math.floor(t / 55)); gl.uniform1f(U.uBoost, boost); gl.uniform2f(U.uBox, box[0], box[1]);
    // the opening fades as you scroll past the first screen; the other shapes stay
    const fw = shape === 2 ? 1 - Math.min(1, Math.max(0, scrollY / (innerHeight * 0.9))) : 1;
    fade += (fw - fade) * (1 - Math.pow(0.02, dt));
    gl.uniform1f(U.uShape, shape); gl.uniform1f(U.uFade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (running) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return {
    setCover(on) { cover = on ? 1 : 0; },
    setAmount(v) { amt = v; },
    setShape(v) { shape = v; },
    setMatched(on) { if (matched) { pals = on ? matched : twoTone; warmOn = on ? 1 : 0; } },
    stop() { running = false; cancelAnimationFrame(raf); },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
  };
}
