// The homepage's atmosphere (2026-12-27, a trial Ian asked for; the dev bar switches it, ?bg=on|off).
// Not a flat gradient: a marbled field like silk, or ink let into water, made by warping noise through itself
// (domain-warped fbm), tinted with the case study in the middle of the reel (`atmos` colours in src/data/reel.ts)
// and crossfading to the next one's when you spin. Film grain over the top, like the covers'.
// Ian's notes, 2026-12-27: the first take's movement, but lighter; the colour on the edges, never over the covers;
// and calm when you scroll (a fast spin may bloom the colour, never move it). So the field moves in place, turning and folding on slow orbits with no direction to
// it, and the reel's speed never touches it: a spin only changes the colour.
// Reads window.reelActive (the index in the middle), set by reel.js.

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uDeep; uniform vec3 uSoft; uniform vec2 uMid; uniform float uGrainT; uniform float uBoost;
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
  vec2 p = vec2(uv.x * asp, uv.y) * 0.62;
  vec2 q = vec2(fbm(p + orbit(t, 0.031, 0.0)), fbm(p + vec2(5.2, 1.3) + orbit(t, -0.026, 1.7)));
  vec2 r = vec2(fbm(p + 3.6 * q + vec2(1.7, 9.2) + orbit(t, 0.021, 3.1)), fbm(p + 3.6 * q + vec2(8.3, 2.8) + orbit(t, -0.018, 4.4)));
  float f = smoothstep(0.18, 0.86, fbm(p + 2.6 * r));
  // the colour lives at the edges and corners; behind the covers the page stays white
  vec2 d = (uv - uMid) * vec2(asp, 1.0);
  // a fast spin blooms the colour: deeper, and a little further in (uBoost 0 to 1, eased in reel.js's speed)
  float k = smoothstep(0.3 - 0.1 * uBoost, 1.0, length(d * vec2(0.62, 1.0))) * (0.78 + 0.3 * uBoost);
  vec3 soft = mix(vec3(dot(uSoft, vec3(0.3, 0.59, 0.11))), uSoft, 1.4);
  vec3 deep = mix(vec3(dot(uDeep, vec3(0.3, 0.59, 0.11))), uDeep, 1.2);
  vec3 col = vec3(1.0);
  col = mix(col, soft, smoothstep(0.25, 0.95, f) * 0.95 * k);
  col = mix(col, deep, smoothstep(0.62, 1.0, f) * smoothstep(0.35, 0.9, length(r - q)) * 0.32 * k);
  col = mix(col, vec3(1.0, 0.99, 0.975), smoothstep(0.45, 0.0, f) * 0.3);   // a warm sheen where the folds thin out
  // film grain, refreshed about 18 times a second
  col += (grain(frag + vec2(uGrainT * 113.0, uGrainT * 71.0)) - 0.5) * 0.045;
  o = vec4(col, 1.0);
}`;

const rgb = (s) => s.split(',').map((v) => parseFloat(v) / 255);

export function startAtmos(canvas, palettes) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uTime', 'uDeep', 'uSoft', 'uMid', 'uGrainT', 'uBoost'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

  const pals = palettes.map(([deep, soft]) => ({ deep: rgb(deep).map((v) => v + (1 - v) * 0.08), soft: rgb(soft) }));
  const now = { deep: [...pals[0].deep], soft: [...pals[0].soft] };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let w = 0, hgt = 0, mx = 0.5, time = 7, boost = 0, raf = 0, last = performance.now(), running = true;
  const size = () => {
    const s = Math.min(1.25, devicePixelRatio || 1);   // the grain looks like film at about CSS-pixel size
    w = Math.round(innerWidth * s); hgt = Math.round(innerHeight * s);
    canvas.width = w; canvas.height = hgt; gl.viewport(0, 0, w, hgt);
    const r = document.querySelector('.reel')?.getBoundingClientRect();
    mx = r && r.width ? (r.left + r.width / 2) / innerWidth : 0.5;
  };
  size(); addEventListener('resize', size);

  const frame = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    const a = Math.max(0, Math.min(pals.length - 1, window.reelActive ?? 0));
    const ease = 1 - Math.pow(0.12, dt);                         // the colours fade over about a second and a half
    for (let i = 0; i < 3; i++) { now.deep[i] += (pals[a].deep[i] - now.deep[i]) * ease; now.soft[i] += (pals[a].soft[i] - now.soft[i]) * ease; }
    if (!calm.matches) time += dt * 1.4;                           // a little livelier than the first take (Ian, 2026-12-27)
    // the bloom: rises over about a quarter second as the reel speeds up, fades over about a second and a half after
    const want = Math.min(1, (window.reelSpeed || 0) / 0.08);
    boost += (want - boost) * (1 - Math.pow(want > boost ? 0.002 : 0.2, dt));
    gl.uniform2f(U.uRes, w, hgt); gl.uniform1f(U.uTime, time);
    gl.uniform3fv(U.uDeep, now.deep); gl.uniform3fv(U.uSoft, now.soft);
    gl.uniform2f(U.uMid, mx, 0.5); gl.uniform1f(U.uGrainT, calm.matches ? 0 : Math.floor(t / 55)); gl.uniform1f(U.uBoost, boost);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (running) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return {
    stop() { running = false; cancelAnimationFrame(raf); },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
  };
}
