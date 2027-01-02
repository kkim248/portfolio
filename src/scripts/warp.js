// The reel's scroll warp (2026-12-03, after segerman.dev): while the reel moves, each cover stretches sideways by how
// far it is from the middle of the screen, more the faster it moves, and settles flat when it stops. Scrolling down
// flares the covers toward the top and bottom edges; scrolling up pinches them.
//
// The covers are drawn again in one WebGL layer, as finely divided planes, over the DOM cards; a card's own picture
// is hidden only once its texture is ready, so without WebGL (or with reduced motion) the page is exactly as before.
// Links, captions, focus and the hover glow stay in the DOM.

const VS = `
attribute vec2 aUv;
uniform vec4 uRect;      // the card's box on screen, css px: x, y, w, h
uniform vec2 uView;      // viewport, css px
uniform float uWarp;     // signed; 0 when the reel is still
varying vec2 vUv;
void main() {
  vUv = aUv;
  vec2 p = uRect.xy + aUv * uRect.zw;
  float d = p.y / uView.y * 2.0 - 1.0;                 // -1 at the top of the screen, 1 at the bottom
  float cx = uRect.x + uRect.z * 0.5;
  p.x = cx + (p.x - cx) * (1.0 + d * d * uWarp);
  vec2 c = p / uView * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const FS = `
precision mediump float;
uniform sampler2D uTex;
uniform vec4 uCrop;      // object-fit: cover, as a scale (xy) and an offset (zw) in texture space
uniform vec2 uSize;      // the card's size, css px, for the rounded corners
uniform float uRadius, uAlpha, uZoom, uDpr, uH;
varying vec2 vUv;
void main() {
  vec2 uv = (vUv - 0.5) / uZoom + 0.5;
  vec3 col = texture2D(uTex, uv * uCrop.xy + uCrop.zw).rgb;
  vec2 q = abs(vUv - 0.5) * uSize - (uSize * 0.5 - uRadius);
  float a = clamp(0.5 - (length(max(q, 0.0)) - uRadius), 0.0, 1.0);
  // the reel's own edge fade (its CSS mask): clear at the screen's top and bottom, solid from 14% to 86%
  float y = 1.0 - gl_FragCoord.y / (uH * uDpr);
  a *= clamp(y / 0.14, 0.0, 1.0) * clamp((1.0 - y) / 0.14, 0.0, 1.0) * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;

const GRID = 24;   // quads per side; enough for a smooth curve at 1200px wide

// the smallest file in an <img>'s srcset that is at least `need` px wide (the largest if none is), so a cover is
// drawn at about one texture pixel per screen pixel, which keeps it as sharp as the plain <img> (no mipmap blur)
const bestSrc = (img, need = Infinity) => {
  const set = (img.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(/\s+/)).filter((s) => s[0])
    .map(([u, w]) => [u, parseFloat(w)]).sort((a, b) => a[1] - b[1]);
  if (!set.length) return img.currentSrc || img.src;
  return (set.find(([, w]) => w >= need) || set[set.length - 1])[0];
};
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

// Crate has no cover yet: its card is a mat with the app's screen on it, so the same is painted once into a canvas
const crateCover = async (media, mat) => {
  const shot = await load(bestSrc(media.querySelector('.card__screen img')));
  const W = 1200, H = 780, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = mat.base; g.fillRect(0, 0, W, H);
  mat.blobs.forEach(([x, y, rgb, r]) => {
    const R = (r / 100) * Math.hypot(W, H) / Math.SQRT2;
    const grad = g.createRadialGradient(x / 100 * W, y / 100 * H, 0, x / 100 * W, y / 100 * H, R);
    grad.addColorStop(0, `rgb(${rgb})`); grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
  });
  const sx = 0.095 * W, sy = 0.191 * H, sw = 0.81 * W, sh = sw * shot.height / shot.width, r = 10 * W / 600;
  g.save(); g.shadowColor = 'rgba(31, 34, 30, 0.22)'; g.shadowBlur = 44; g.shadowOffsetY = 18;
  g.beginPath(); g.roundRect(sx, sy, sw, sh, r); g.fillStyle = '#fff'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(sx, sy, sw, sh, r); g.clip();
  const crop = Math.min(sh, sw * shot.height / shot.width);   // object-fit: cover, top
  g.drawImage(shot, 0, 0, shot.width, shot.width * crop / sw, sx, sy, sw, crop); g.restore();
  return c;
};

export const startWarp = (canvas, items, { mat }) => {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true }) || canvas.getContext('webgl', { premultipliedAlpha: true, antialias: true });
  if (!gl) return null;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); } catch (e) { return null; }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const U = {}; ['uRect', 'uView', 'uWarp', 'uTex', 'uCrop', 'uSize', 'uRadius', 'uAlpha', 'uZoom', 'uDpr', 'uH'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });

  // one grid of triangles, shared by every card
  const uvs = [], idx = [];
  for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) uvs.push(x / GRID, y / GRID);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const a = y * (GRID + 1) + x, b = a + 1, c = a + GRID + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aUv'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(U.uTex, 0);

  const texture = (src) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  // each card (both copies of the list): its box, its texture once ready, and how its picture is cropped
  const byKey = new Map();
  const cards = items.map((li) => {
    const media = li.querySelector('.card__media'), art = media.querySelector('img.card__art');
    const card = { li, a: li.querySelector('a'), media, tex: null, crop: [1, 1, 0, 0], zoom: 1 };
    const need = Math.max(800, media.offsetWidth || 800) * Math.min(2, devicePixelRatio || 1);
    const key = art ? bestSrc(art, need) : 'crate';
    if (!byKey.has(key)) byKey.set(key, (art ? load(key) : crateCover(media, mat)).then((src) => ({ src, tex: texture(src) })));
    byKey.get(key).then(({ src, tex }) => {
      card.tex = tex;
      if (art) {
        // object-fit: cover with the card's object-position (Moober 30%, Buzzit 35% from the top)
        const pos = getComputedStyle(art).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
        const box = 600 / 390, img = src.width / src.height;
        card.crop = img > box ? [box / img, 1, (1 - box / img) * pos[0], 0] : [1, img / box, 0, (1 - img / box) * pos[1]];
      }
      media.classList.add('is-gl');
    }).catch(() => {});
    return card;
  });

  let warp = 0;
  const draw = (vel, step) => {
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // the reel's speed in cards per frame, eased so the warp swells and settles rather than snapping
    const target = Math.max(-1, Math.min(1, vel / (step * 0.06))) * 0.2;   // at most 20% wider or narrower at the screen edge
    warp += (target - warp) * 0.12;
    gl.uniform2f(U.uView, W, H); gl.uniform1f(U.uWarp, warp); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uH, H);
    for (const c of cards) {
      c.zoom += ((c.a.matches(':hover') ? 1.03 : 1) - c.zoom) * 0.06;   // the hover zoom the DOM picture had
      if (!c.tex || c.li.style.visibility === 'hidden') continue;
      const alpha = Number(c.li.style.opacity || 1);
      if (alpha <= 0.01) continue;
      const r = c.media.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) continue;
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.uniform4f(U.uRect, r.left, r.top, r.width, r.height);
      gl.uniform2f(U.uSize, r.width, r.height);
      gl.uniform1f(U.uRadius, Math.max(0.5, (parseFloat(getComputedStyle(c.media).borderTopLeftRadius) || 0) * r.width / c.media.offsetWidth));   // the card's own corner (square since 2027-01-02); at least half a pixel, or the edge antialiasing halves the alpha
      gl.uniform4f(U.uCrop, ...c.crop);
      gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uZoom, c.zoom);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
  };
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  return { draw, clear };
};
