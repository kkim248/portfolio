// Margin characters (2026-12-22; redrawn 2026-12-26), from Ian's own margin doodles: a square head with googly eyes,
// two nostrils and the tongue hanging out; a lumpy round one with one big eye and one small; a worried bean.
// Drawn in pen: each is a list of strokes with a little wobble, corners overshooting like a real pen line. The line
// boils gently (three takes of the same drawing, swapped about four times a second, like hand-drawn animation).
// A soft colour fill sits a touch off the line, like a print (data-style="fill"), or there's no fill (data-style="ink").
// They have little stick arms and legs, drawn every frame from what they're doing: standing, walking, climbing,
// dangling from your pointer, falling, waving. Pupils roll round the rim toward what they're looking at; they blink.
//   <svg data-friend="square|blob|bean"></svg>

const INK = '#2b2a33', PEN = 2.1;
const styleNow = () => document.querySelector('[data-peek-layer]')?.dataset.style || 'fill';

// ---- a seeded random, so a character always looks like itself ----
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// a smooth path through points (Catmull-Rom as cubic Béziers)
const smooth = (pts, closed = false) => {
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + 'Z' : d;
};

// ---- pen strokes ----
// a straight-ish line that overshoots its ends a little and wanders sideways
const line = (r, [x0, y0], [x1, y1], wob = 0.6) => {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const a = -(1 + r() * 2), b = L + 1 + r() * 2, n = Math.max(3, Math.round(L / 14));
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = a + (b - a) * (i / n), o = (r() - 0.5) * 2 * wob; pts.push([x0 + ux * t + nx * o, y0 + uy * t + ny * o]); }
  return smooth(pts);
};
// a loop that goes a bit past where it started, like a pen circle
const loop = (r, cx, cy, rx, ry = rx, wob = 0.05, over = 0.1) => {
  const s = r() * Math.PI * 2, n = 14, pts = [];
  for (let i = 0; i <= n * (1 + over); i++) {
    const t = s + (i / n) * Math.PI * 2, k = 1 + (r() - 0.5) * 2 * wob;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return smooth(pts);
};
const blob = (r, pts, wob = 0.7) => smooth(pts.map(([x, y]) => [x + (r() - 0.5) * 2 * wob, y + (r() - 0.5) * 2 * wob]), true);
const curve = (r, pts, wob = 0.5) => smooth(pts.map(([x, y]) => [x + (r() - 0.5) * 2 * wob, y + (r() - 0.5) * 2 * wob]));

// ---- the characters, in a 120 x 130 drawing box ----
const FRIENDS = {
  // Ian's own: the square head with the tongue out
  square: (r) => ({
    fill: 'M16 21L104 17L106 104L20 106Z',
    lines: [line(r, [14, 22], [104, 18]), line(r, [16, 25], [20, 104]), line(r, [102, 20], [106, 102]), line(r, [22, 106], [44, 105]), line(r, [74, 104], [100, 103]),
      loop(r, 50, 70, 2.6), loop(r, 66, 69, 2.6),                                                            // nostrils
      curve(r, [[33, 84], [36, 88], [33, 92]], 0.3), curve(r, [[89, 82], [86, 86], [89, 90]], 0.3)],        // cheeks
    eyes: [{ x: 40, y: 50, r: 12.5, pr: 3.8 }, { x: 80, y: 48, r: 12.5, pr: 3.8 }],
    mouth: { d: blob(r, [[47, 82], [62, 79], [74, 84], [72, 100], [62, 106], [50, 100]], 0.5), lip: blob(r, [[44, 80], [62, 76], [77, 83], [75, 102], [62, 109], [47, 102]], 0.6), teeth: [[54, 83, 5, 6], [61, 82.5, 5, 6]] },
    tongue: { d: blob(r, [[55, 98], [69, 97], [73, 112], [66, 121], [57, 118], [54, 108]], 0.4), mid: curve(r, [[63, 101], [64, 109], [63, 115]], 0.3), ox: 63, oy: 98 },
    blush: [[33, 88], [88, 86]],
  }),
  // a lumpy round one, one big eye and one small, a wide grin with a single tooth, three hairs
  blob: (r) => {
    const head = []; for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2 - 1.2, k = 1 + (r() - 0.5) * 0.12; head.push([60 + Math.cos(t) * 44 * k, 64 + Math.sin(t) * 42 * k]); }
    return {
      fill: smooth(head, true),
      lines: [smooth([...head, head[0], head[1]].map(([x, y]) => [x + (r() - 0.5), y + (r() - 0.5)])),
        line(r, [54, 22], [50, 10], 0.3), line(r, [61, 21], [62, 8], 0.3), line(r, [68, 22], [74, 11], 0.3),
        curve(r, [[36, 82], [48, 94], [64, 95], [84, 80]], 0.4)],
      eyes: [{ x: 45, y: 54, r: 14, pr: 4.2 }, { x: 77, y: 52, r: 8, pr: 3 }],
      mouth: { teeth: [[57, 92, 6, 6.5]] },
      blush: [[32, 76], [90, 72]],
    };
  },
  // a tall bean, small eyes close together, worried brows, a little O for a mouth
  bean: (r) => {
    const pts = [[40, 14], [80, 12], [88, 40], [86, 98], [72, 120], [46, 120], [34, 96], [32, 40]];
    return {
      fill: blob(r, pts, 1),
      lines: [smooth([...pts, pts[0], pts[1]].map(([x, y]) => [x + (r() - 0.5) * 1.6, y + (r() - 0.5) * 1.6])),
        line(r, [46, 40], [55, 35], 0.3), line(r, [74, 40], [65, 35], 0.3)],
      eyes: [{ x: 53, y: 52, r: 6.5, pr: 2.7, cross: 1 }, { x: 67, y: 52, r: 6.5, pr: 2.7, cross: -1 }],
      mouth: { o: loop(r, 60, 84, 6, 7.5, 0.05, 0) },
      blush: [[42, 76], [78, 76]],
    };
  },
};
// soft fills (the reel's cover tones): [top, bottom]
const FILLS = { square: ['#e7dcf6', '#f8d9e3'], blob: ['#dcebd4', '#f4efc9'], bean: ['#d6e4f2', '#efdcf0'] };
// the drawing box sits in a 120 x 120 frame with room for legs: x' = 6 + 0.9x, y' = -7 + 0.9y. In frame units:
const ART = 'translate(6 -7) scale(.9)';
const FY = 112;                                     // where the feet stand
export const FOOT = FY / 120;
export const HEADTOP = { square: 0.07, blob: 0.105, bean: 0.05 };   // the top of each head, as a share of the frame
const BODY = {
  square: { hips: [49, 71], hy: 87, sh: [[21, 57], [101, 56]] },
  blob: { hips: [50, 70], hy: 86, sh: [[25, 62], [95, 62]] },
  bean: { hips: [51, 69], hy: 100, sh: [[36, 66], [84, 66]] },
};

let uid = 0;
const build = (svg) => {
  const kind = svg.dataset.friend in FRIENDS ? svg.dataset.friend : 'blob', id = `ch${uid++}`, fill = styleNow() !== 'ink';
  const seed = { square: 11, blob: 29, bean: 47 }[kind];
  const v = [0, 1, 2].map((k) => FRIENDS[kind](rng(seed * 100 + k * 7 + 1)));   // three takes of the same drawing
  const base = v[0];
  const stroke = `fill="none" stroke="${INK}" stroke-width="${PEN}" stroke-linecap="round" stroke-linejoin="round"`;
  const take = (f, k) => `<g data-take="${k}"${k ? ' style="display:none"' : ''}>
    ${fill ? `<path d="${f.fill}" fill="url(#${id}f)" transform="translate(2.6 3)"/>` : ''}
    ${fill ? f.blush.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#f4a9bc" opacity=".45"/>`).join('') : ''}
    ${f.mouth.lip ? `<path d="${f.mouth.lip}" fill="#fff" ${stroke}/>` : ''}
    ${f.mouth.d ? `<path d="${f.mouth.d}" fill="url(#${id}h)" stroke="none"/>` : ''}
    ${f.mouth.o ? `<path d="${f.mouth.o}" fill="${INK}"/>` : ''}
    ${(f.mouth.teeth || []).map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2" fill="#fff" stroke="${INK}" stroke-width="1.3"/>`).join('')}
    ${f.tongue ? `<g data-tongue><path d="${f.tongue.d}" fill="#f4a3b8" ${stroke.replace('fill="none" ', '')}/><path d="${f.tongue.mid}" ${stroke} stroke-width="1.4"/></g>` : ''}
    <g ${stroke}>${f.lines.map((d) => `<path d="${d}"/>`).join('')}</g>
    <g data-sweat style="display:none" ${stroke} stroke-width="1.5">
      <path d="${blob(rng(seed + k), [[10, 26], [14, 34], [11, 40], [6, 36]], 0.3)}" fill="#bcd6f4"/>
      <path d="${blob(rng(seed + k + 5), [[110, 22], [115, 30], [112, 36], [107, 31]], 0.3)}" fill="#bcd6f4"/>
      <path d="${line(rng(seed + k + 1), [-8, 52], [0, 50], 0.3)}"/><path d="${line(rng(seed + k + 2), [-9, 62], [-1, 61], 0.3)}"/>
      <path d="${line(rng(seed + k + 3), [120, 50], [128, 52], 0.3)}"/><path d="${line(rng(seed + k + 4), [121, 61], [129, 62], 0.3)}"/>
    </g>
    ${f.eyes.map((e, i) => `<g data-eye="${i}"><path d="${loop(rng(seed + k * 13 + i * 3), e.x, e.y, e.r, e.r, 0.04, 0.12)}" fill="#fff" ${stroke.replace('fill="none" ', '')}/></g>`).join('')}
  </g>`;
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('class', `ch ch--${kind}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>
      <pattern id="${id}h" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="2.6" height="2.6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="2.6" stroke="${INK}" stroke-width="1.5"/></pattern>
      <linearGradient id="${id}f" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${FILLS[kind][0]}"/><stop offset="1" stop-color="${FILLS[kind][1]}"/></linearGradient>
    </defs>
    <g ${stroke} data-limbs><path/><path/><path/><path/></g>
    <g transform="${ART}">${v.map(take).join('')}
      ${base.eyes.map((e) => `<path data-pupil d="${loop(rng(seed + e.x), 0, 0, e.pr, e.pr * 0.9, 0.1, 0.1)}" fill="${INK}"/>`).join('')}
      <path d="${base.fill}" fill="none" stroke="transparent" stroke-width="16" pointer-events="all" class="ch__hit"/>
    </g>`;
  const q = (sel) => [...svg.querySelectorAll(sel)];
  return {
    svg, kind, b: BODY[kind], takes: q('[data-take]'), pupils: q('[data-pupil]'), eyeGs: q('[data-eye]'), tongues: q('[data-tongue]'), sweat: q('[data-sweat]'), limbs: q('[data-limbs] path'),
    eyes: base.eyes, look: base.eyes.map(() => ({ a: Math.random() * 6.28, t: Math.random() * 6.28 })), tongue: base.tongue,
    p: 0, ph: Math.random() * 6, blinkT: -1e4, blinkAt: performance.now() + 1500 + Math.random() * 3000, pose: 'stand', walk: 0, face: 1,
  };
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const friends = [];
let mouse = null, panic = false;
addEventListener('pointermove', (e) => { mouse = [e.clientX, e.clientY]; }, { passive: true });
document.addEventListener('pointerleave', () => { mouse = null; });

// arms and legs, in frame units, from the pose
const pt = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const limbs = (f, now) => {
  const t = now / 1000, { hips, hy, sh } = f.b, dir = f.face || 1, ph = f.walk, pose = f.pose, wild = f.p > 0.5;
  const out = [];
  hips.forEach((hx, i) => {
    const o = i ? 1 : -1, s = Math.sin(ph + i * Math.PI);
    let fx = hx + o * 3, fy = FY, toe = o * 5;
    if (pose === 'walk') { fx = hx + s * 7 * dir; fy = FY - Math.max(0, Math.cos(ph + i * Math.PI)) * 5; toe = dir * 5.5; }
    else if (pose === 'held' || pose === 'air') { fx = hx + o * 6 + Math.sin(t * 13 + i * 2) * 4; fy = FY - 5 + Math.cos(t * 13 + i * 2) * 3; }
    else if (pose === 'climb') { fx = hx + dir * 4; fy = FY - 4 + s * 5; toe = dir * 5; }
    else if (pose === 'sit') { fx = hx + o * 9; fy = FY - 2; }
    const kx = (hx + fx) / 2 + (pose === 'walk' ? dir * 2 : o * 1.5), ky = (hy + fy) / 2;
    out.push(`M${pt(hx, hy)}Q${pt(kx, ky)} ${pt(fx, fy)}l${toe.toFixed(1)} .4`);
  });
  sh.forEach(([sx, sy], i) => {
    const o = i ? 1 : -1, s = Math.sin(f.walk + i * Math.PI + Math.PI);
    let hx = sx + o * 5, hy = sy + 15;
    if (wild || pose === 'held') { hx = sx + o * 11; hy = sy - 13 + Math.sin(t * 17 + i * 1.7) * 5; }
    else if (pose === 'walk') { hx = sx + o * 4 - s * 6 * dir; hy = sy + 14; }
    else if (pose === 'air') { hx = sx + o * 13; hy = sy - 7; }
    else if (pose === 'climb') { hx = sx + dir * 3 + o * 2; hy = sy - 15 + s * 6; }
    else if (f.wave && i === (f.waveArm ?? 1)) { hx = sx + o * 10 + Math.sin(t * 11) * 4; hy = sy - 14; }
    const mx = (sx + hx) / 2 + o * 3, my = (sy + hy) / 2;
    out.push(`M${pt(sx, sy)}Q${pt(mx, my)} ${pt(hx, hy)}M${pt(hx - 2.3, hy)}a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0`);
  });
  f.limbs.forEach((p, i) => p.setAttribute('d', out[i]));
};

let frame = 0, lastBoil = 0;
const place = (f, now) => {
  const worry = f.worry || 0;
  f.p += ((panic ? 1 : Math.max(f.fear || 0, worry)) - f.p) * 0.15;               // panic (or a fright), eased in and out
  const box = f.svg.getBoundingClientRect(), k = box.width / 120;
  const bt = (now - f.blinkT) / 150, bl = bt > 0 && bt < 1 ? 1 - Math.sin(bt * Math.PI) * 0.9 : 1;
  const big = 1 + f.p * 0.16;
  // what it looks at: a spin (panic, dizzy), where it's going, a friend in trouble, the pointer, or around
  let target = null;
  if (!panic && !f.daze) {
    if (f.gaze) target = f.gaze;
    else if (box.width) {
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const near = mouse && Math.hypot(mouse[0] - cx, mouse[1] - cy) < 280;
      const at = f.peer && !near ? f.peer : mouse;
      if (at) target = [at[0] - cx, at[1] - cy];
    }
  }
  f.eyes.forEach((e, i) => {
    const L = f.look[i];
    if (panic || f.daze) L.a += i ? -0.45 : 0.5;                                     // the pupils spin, each its own way
    else {
      const want = target ? Math.atan2(target[1], target[0]) - (f.rot || 0) * Math.PI / 180 + (e.cross ? e.cross * 0.5 : 0) : L.t + Math.sin(now / 1700 + i * 2) * 0.6;
      let d = want - L.a; d = Math.atan2(Math.sin(d), Math.cos(d)); L.a += d * 0.14;
    }
    const rr = (e.r - e.pr - 0.9) * big;
    const pp = f.pupils[i]; pp.setAttribute('transform', `translate(${(e.x + Math.cos(L.a) * rr).toFixed(2)} ${(e.y + Math.sin(L.a) * rr * bl).toFixed(2)}) scale(${big.toFixed(3)})`);
    pp.style.opacity = bl < 0.35 ? 0 : 1;
  });
  f.eyeGs.forEach((g) => { const e = f.eyes[+g.dataset.eye]; g.setAttribute('transform', `translate(${e.x} ${e.y}) scale(${big.toFixed(3)} ${(big * bl).toFixed(3)}) translate(${-e.x} ${-e.y})`); });
  if (f.tongue) { const a = Math.sin(now / 480 + f.ph) * (8 + f.p * 12); f.tongues.forEach((g) => g.setAttribute('transform', `rotate(${a.toFixed(1)} ${f.tongue.ox} ${f.tongue.oy})`)); }
  const sw = f.p > 0.45 ? '' : 'none'; f.sweat.forEach((g) => { if (g.style.display !== sw) g.style.display = sw; });
  f.takes.forEach((tk, i) => { const show = i === frame ? '' : 'none'; if (tk.style.display !== show) tk.style.display = show; });
  limbs(f, now);
  void k;
};
const boil = (now) => {
  if (now - lastBoil < (panic ? 90 : 240)) return;                                  // the line boils, on threes; faster in a panic
  lastBoil = now; frame = (frame + 1) % 3;
};

export const initFriends = (root = document) => {
  root.querySelectorAll('svg[data-friend]').forEach((svg) => { const f = build(svg); friends.push(f); place(f, performance.now()); });
};
// rebuild every character in the layer's current finish (dev bar)
export const restyle = () => friends.forEach((f, i) => {
  const g = build(f.svg); for (const key of ['rot', 'fear', 'daze', 'gaze', 'pose', 'walk', 'face', 'worry', 'peer']) g[key] = f[key]; friends[i] = g; place(g, performance.now());
});

// ---------------------------------------------------------------------------------------------------------------
// The little world (2026-12-26). The characters live off screen.
//   Peeking: every so often one peeks in from an edge (the bottom, the right, hanging from the top). Point at it and it
//   ducks a moment later, so you can still catch it.
//   Catching: press on one and pull it out. It dangles from your pointer, kicking, arms up. Let go (or fling it) and it
//   falls and lands on whatever is below: a cover, the sidebar text, the clock, the index, a friend's head, or the
//   bottom of the window. A hard landing leaves it dizzy. Then it runs for the nearest edge to hide, hopping down off
//   ledges. Fling it off the side and it's gone. Stand it on a cover and spin the reel: it rides.
//   Strolling: now and then one (sometimes two) walks in along the bottom, climbs the side of a cover in its way, sits
//   on top for a moment waving at you, and walks off. Point at it and it jumps and bolts.
//   Together: they watch a friend who's been picked up (worried), look at each other when you're not near, hop over a
//   friend standing in the way, bonk heads walking into each other, and a friend dropped on another's head rides it.
//   Panic: spin the reel hard and the hidden ones burst out; any already out shake where they stand.
//   While you drag one, the covers and links underneath ignore the pointer, and the click after a drop is swallowed,
//   so a throw never opens a case study.
//   <div data-peek-layer> <i class="pk" data-pk><svg data-friend="square"></svg></i> … </div>
// ---------------------------------------------------------------------------------------------------------------
const layer = document.querySelector('[data-peek-layer]');
const root = document.documentElement;
const wide = matchMedia('(min-width: 1100px) and (min-height: 640px)');
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pks = layer ? [...layer.querySelectorAll('[data-pk]')] : [];
const state = new Map();   // pk -> { mode: hidden|peek|held|air|ground|climb, … }
const friendOf = (pk) => friends.find((ff) => ff.svg === pk.firstElementChild);
const kindOf = (pk) => pk.firstElementChild?.dataset.friend || 'blob';
const G = 2600, WALK = 100, RUN = 280;
const LEDGES = '.reel > li .card__media, .rail p, .side dl, .index';
const inWorld = (st) => st.mode === 'held' || st.mode === 'air' || st.mode === 'ground' || st.mode === 'climb';

// a spot gives where the character sits hidden and where it sits peeking: [x, y, rotation] for its top-left corner
const SPOTS = {
  bottom: (w) => { const x = rnd(wide.matches ? 330 : 24, innerWidth * (wide.matches ? 0.62 : 0.7)), r = rnd(-8, 8); return { hide: [x, innerHeight + 12, r], show: [x, innerHeight - w * 0.6, r] }; },
  right: (w) => { const y = rnd(innerHeight * 0.5, innerHeight * 0.78); return { hide: [innerWidth + 16, y, -90], show: [innerWidth - w * 0.62, y, -90] }; },
  top: (w) => { const x = rnd(innerWidth * 0.55, innerWidth - w - 140); return { hide: [x, -w * 1.2, 180], show: [x, -w * 0.52, 180] }; },
};

const pose = (pk, [x, y, r], ms, ease) => {
  const f = friendOf(pk); if (f) f.rot = r;
  pk.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none';
  pk.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg)`;
};
const calmFace = (pk) => { const f = friendOf(pk); if (f) { f.fear = 0; f.daze = false; f.gaze = null; f.pose = 'stand'; f.wave = false; f.svg.style.transform = ''; } };
const hideNow = (pk) => {
  const st = state.get(pk); if (!st?.spot || st.mode !== 'peek') return;
  pose(pk, st.spot.hide, 420, 'cubic-bezier(0.5, 0, 0.9, 0.4)'); st.out = false; st.mode = 'hidden'; clearTimeout(st.timer); clearTimeout(st.duck);
};
const vanish = (pk) => {   // gone off an edge: park it out of sight
  const st = state.get(pk); st.mode = 'hidden'; st.out = false; st.on = null; st.spot = SPOTS.bottom(pk.offsetWidth || 90);
  calmFace(pk); pk.classList.remove('is-held'); pose(pk, st.spot.hide, 0);
};
const peek = (pk, where) => {
  const st = state.get(pk); if (st.mode !== 'hidden') return; st.stay = false;
  const w = pk.offsetWidth || 90, names = wide.matches ? ['bottom', 'bottom', 'right', 'top'] : ['bottom', 'right'];
  const spot = SPOTS[where || names[Math.floor(Math.random() * names.length)]](w);
  st.spot = spot; st.out = true; st.mode = 'peek'; calmFace(pk);
  pose(pk, spot.hide, 0);
  requestAnimationFrame(() => requestAnimationFrame(() => { pose(pk, spot.show, 900, 'cubic-bezier(0.3, 1.35, 0.5, 1)'); pk.classList.remove('is-pop'); void pk.offsetWidth; pk.classList.add('is-pop'); }));
  st.timer = setTimeout(() => hideNow(pk), rnd(2600, 4200));
};

// --- the world: ledges, falling, walking, climbing ---
// a ledge is an element's top edge, or a friend's head
const headOf = (pk) => { const o = state.get(pk); return { top: o.y + o.w * HEADTOP[kindOf(pk)], left: o.x + o.w * 0.2, right: o.x + o.w * 0.8 }; };
const ledges = (self) => {
  const list = [...document.querySelectorAll(LEDGES)].map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width > 20 && r.top > -40 && r.top < innerHeight);
  pks.forEach((pk) => { if (pk !== self && state.get(pk).mode === 'ground' && state.get(pk).on !== self) list.push({ el: pk, r: headOf(pk) }); });
  return list;
};
const rectOf = (on) => (state.has(on) ? headOf(on) : on.getBoundingClientRect());
const floorY = () => innerHeight - 3;
const topOf = (st) => {   // the y of what it stands on, or null if that's gone from under it
  if (st.on === 'floor') return floorY();
  if (!st.on?.isConnected) return null;
  if (state.has(st.on) && state.get(st.on).mode !== 'ground') return null;
  const r = rectOf(st.on), cx = st.x + st.w / 2;
  return cx > r.left - 4 && cx < r.right + 4 && r.top < innerHeight && r.top > -st.w ? r.top : null;
};
const fall = (st, vx = 0, vy = 0) => { st.mode = 'air'; st.vx = vx; st.vy = vy; st.on = null; };
const nearestEdge = (st) => (st.x + st.w / 2 < innerWidth / 2 ? -1 : 1);
const land = (pk, st, on, top, now) => {
  const f = friendOf(pk), hit = st.vy;
  st.mode = 'ground'; st.on = on; st.y = top - st.w * FOOT; st.vy = 0; st.vx = 0; st.rv = 0;
  st.sqv -= clamp(hit / 9000, 0.02, 0.16);                              // squash on impact
  if (state.has(on)) { const o = state.get(on); o.sqv -= 0.08; const g = friendOf(on); if (g) g.fear = Math.max(g.fear || 0, 0.35); }   // oof
  if (st.intent === 'flee') {
    const dizzy = hit > 1100;
    st.until = now + (dizzy ? 1300 : 380); st.dir = nearestEdge(st);
    if (f) { f.daze = dizzy; f.fear = dizzy ? 0.2 : 0.45; f.gaze = null; }
  } else st.until = now + 120;
};
const startle = (pk, st) => {   // pointed at while out walking: jump, and run for it
  const f = friendOf(pk); st.intent = 'flee'; st.dir = nearestEdge(st);
  if (f) { f.fear = 0.6; f.daze = false; f.wave = false; }
  if (st.mode === 'climb') fall(st, -st.dir * 140, -120); else fall(st, st.dir * 120, -520);
};

let lastDrop = 0;
const grab = (pk, e) => {
  const st = state.get(pk); if (st.mode === 'hidden') return;
  e.preventDefault(); e.stopPropagation();
  try { pk.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
  const b = pk.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(pk).transform);
  st.w = pk.offsetWidth; st.x = b.left + b.width / 2 - st.w / 2; st.y = b.top + b.height / 2 - st.w / 2;
  st.r = (Math.atan2(m.b, m.a) * 180) / Math.PI; st.rv = 0;
  st.gx = e.clientX - st.x; st.gy = Math.min(e.clientY - st.y, st.w * 0.4);   // held by the head, so it hangs
  st.trail = [[performance.now(), e.clientX, e.clientY]]; st.px = e.clientX; st.py = e.clientY;
  clearTimeout(st.timer); clearTimeout(st.duck);
  pks.forEach((o) => { if (state.get(o).on === pk) fall(state.get(o), 0, -200); });   // anyone riding it tumbles off
  st.mode = 'held'; st.out = true; st.on = null; st.intent = 'flee';
  pk.classList.remove('is-pop'); pk.classList.add('is-held'); pk.style.transition = 'none'; root.classList.add('ch-drag');
  const f = friendOf(pk); if (f) { f.fear = 0.75; f.daze = false; f.gaze = [0, 1]; f.wave = false; }   // wide eyes, looking down
};
const drop = (pk) => {
  const st = state.get(pk); if (st.mode !== 'held') return;
  pk.classList.remove('is-held'); root.classList.remove('ch-drag'); lastDrop = performance.now();
  const t = st.trail, a = t[0], b = t[t.length - 1], dt = Math.max(16, b[0] - a[0]) / 1000;
  fall(st, clamp((b[1] - a[1]) / dt, -2600, 2600), clamp((b[2] - a[2]) / dt, -2600, 2600));
  const f = friendOf(pk); if (f) { f.fear = 0.4; f.gaze = null; f.daze = Math.hypot(st.vx, st.vy) > 1400; }   // a good fling makes it dizzy
};
// a throw ends with a click on whatever is under the pointer: swallow it, so it never opens a case study
addEventListener('click', (e) => { if (performance.now() - lastDrop < 400) { e.preventDefault(); e.stopPropagation(); } }, true);

// two on the same ground meet: hop over one standing still, bonk heads if both are walking into each other
const meet = (now) => {
  const out = pks.filter((pk) => state.get(pk).mode === 'ground');
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const A = state.get(out[i]), B = state.get(out[j]);
    if (A.on === out[j] || B.on === out[i] || Math.abs(A.y - B.y) > 24 || Math.abs(A.x - B.x) > A.w * 0.55) continue;
    const aGo = now > A.until, bGo = now > B.until, aTo = Math.sign(B.x - A.x) === A.dir, bTo = Math.sign(A.x - B.x) === B.dir;
    if (aGo && bGo && aTo && bTo) {
      if (now - (A.bonk || 0) < 2500) { fall(A, A.dir * 200, -640); continue; }                      // bonked once already: hop over
      [[A, out[i]], [B, out[j]]].forEach(([S, pk]) => { S.bonk = now; S.sqv -= 0.1; S.until = now + 750; S.x -= S.dir * 6; const f = friendOf(pk); if (f) { f.daze = true; setTimeout(() => { f.daze = false; }, 700); } if (S.intent === 'stroll') S.dir *= -1; });
    } else if (aGo && aTo && !bGo) fall(A, A.dir * 190, -620);
    else if (bGo && bTo && !aGo) fall(B, B.dir * 190, -620);
  }
};

// one step of the world for one character
const step = (pk, st, dt, now) => {
  const f = friendOf(pk), w = st.w, cx = () => st.x + w / 2;
  let bob = 0;
  if (f) f.face = st.dir;
  if (st.mode === 'held') {
    if (f) f.pose = 'held';
    const tx = st.px - st.gx, ty = st.py - st.gy, ox = st.x;
    st.x += (tx - st.x) * 0.5; st.y += (ty - st.y) * 0.5;
    const vx = (st.x - ox) / dt;
    st.rv += (clamp(vx * 0.035, -40, 40) - st.r) * 0.12; st.rv *= 0.82; st.r += st.rv;    // swings as you drag it
  } else if (st.mode === 'air') {
    if (f) f.pose = 'air';
    const feet0 = st.y + w * FOOT;
    st.vy += G * dt; st.x += st.vx * dt; st.y += st.vy * dt;
    st.r += clamp(st.vx * 0.1, -420, 420) * dt; st.r *= 0.985;                           // tumbles when flung
    st.vx *= 0.995;
    if (st.x > innerWidth + 30 || st.x + w < -30 || st.y > innerHeight + w) return vanish(pk);
    const feet = st.y + w * FOOT;
    if (st.vy > 0) {
      if (feet >= floorY()) return land(pk, st, 'floor', floorY(), now);
      for (const { el, r } of ledges(pk)) if (feet0 <= r.top + 2 && feet >= r.top && cx() > r.left + 6 && cx() < r.right - 6) return land(pk, st, el, r.top, now);
    }
  } else if (st.mode === 'ground') {
    const top = topOf(st);
    if (top == null) return fall(st, st.dir * 60, 0);
    st.y = top - w * FOOT;                                                               // rides its ledge (spin the reel)
    const carrying = pks.some((o) => state.get(o).on === pk);
    if (now > st.until) {
      if (f) { f.daze = false; f.wave = false; if (st.intent === 'flee') f.fear = 0.45; }
      const speed = st.intent === 'flee' ? RUN : WALK;
      st.x += st.dir * speed * dt; st.hop += dt * speed / 13;
      bob = -Math.abs(Math.cos(st.hop)) * 2.5; st.r += (Math.sin(st.hop) * 2 - st.r) * 0.3;
      if (f) { f.pose = 'walk'; f.walk = st.hop; f.gaze = carrying ? [st.dir * 0.4, -1] : [st.dir, 0.15]; }
      if (st.on !== 'floor') {
        const r = rectOf(st.on);
        // strolling: sit on a cover a moment, waving at you
        if (st.intent === 'stroll' && !st.sat && !state.has(st.on) && r.height > 200 && Math.abs(cx() - (r.left + r.width / 2)) < 12) {
          st.sat = true; st.until = now + rnd(2600, 3800);
          if (f) { f.gaze = null; f.wave = true; f.waveArm = st.dir > 0 ? 1 : 0; }
        }
        if ((st.dir > 0 && cx() > r.right - 6) || (st.dir < 0 && cx() < r.left + 6)) fall(st, st.dir * speed * 0.7, -300);   // hop down off the end
      } else if (st.intent === 'stroll') {
        // a cover in the way on the bottom: climb up its side
        for (const { el, r } of ledges(pk)) {
          if (!el.classList?.contains('card__media') || st.climbed.has(el) || r.top < 80 || r.bottom < floorY() - 6 || r.top > floorY() - w * 1.4) continue;
          const edge = st.dir > 0 ? r.left : r.right;
          if (Math.abs(cx() - (edge - st.dir * w * 0.32)) < 10) { st.mode = 'climb'; st.on = el; st.climbed.add(el); break; }
        }
      }
      if ((st.dir > 0 && st.x > innerWidth + 8) || (st.dir < 0 && st.x + w < -8)) return vanish(pk);
    } else {
      st.r += (0 - st.r) * 0.2;
      if (f) { f.pose = st.sat ? 'sit' : 'stand'; if (!f.daze) f.gaze = carrying ? [0, -1] : null; }
    }
  } else if (st.mode === 'climb') {
    const r = st.on.isConnected ? st.on.getBoundingClientRect() : null;
    if (!r || r.bottom < st.y + w * 0.5) return fall(st, -st.dir * 80, 0);
    st.x = (st.dir > 0 ? r.left : r.right) - w / 2 - st.dir * w * 0.3;                   // hugs the side, rides with it
    st.y -= 110 * dt; st.hop += dt * 8;
    st.r = st.dir * 6; bob = Math.sin(st.hop * 2) * 1.2;
    if (f) { f.pose = 'climb'; f.walk = st.hop; f.gaze = [st.dir * 0.3, -1]; }
    if (st.y + w * FOOT <= r.top + 6) fall(st, st.dir * 170, -420);                       // over the top
  }
  // squash spring
  st.sqv += -st.sq * 0.28; st.sqv *= 0.72; st.sq += st.sqv;
  if (f) { f.rot = st.r; f.svg.style.transform = Math.abs(st.sq) > 0.002 ? `scale(${(1 - st.sq).toFixed(3)}, ${(1 + st.sq).toFixed(3)})` : ''; }
  pk.style.transform = `translate(${st.x.toFixed(1)}px, ${(st.y + bob).toFixed(1)}px) rotate(${st.r.toFixed(1)}deg)`;
};

// strolling: walk in from a side along the bottom
const stroll = (pk, dir = Math.random() < 0.5 ? 1 : -1) => {
  const st = state.get(pk); if (st.mode !== 'hidden') return;
  const w = (st.w = pk.offsetWidth || 90);
  Object.assign(st, { mode: 'ground', out: true, intent: 'stroll', dir, on: 'floor', x: dir > 0 ? -w : innerWidth, y: floorY() - w * FOOT, r: 0, rv: 0, until: 0, sat: false, climbed: new Set(), hop: 0 });
  pk.classList.remove('is-pop'); pk.style.transition = 'none'; calmFace(pk);
};
const strollPair = (now) => {   // one walks in, and sometimes a friend follows
  const idle = pks.filter((pk) => state.get(pk).mode === 'hidden'); if (!idle.length) return;
  const a = idle.splice(Math.floor(Math.random() * idle.length), 1)[0], dir = Math.random() < 0.5 ? 1 : -1;
  stroll(a, dir);
  if (idle.length && Math.random() < 0.4) setTimeout(() => stroll(idle[0], dir), 1100);
  nextPeek = now + rnd(16000, 26000);
};

// how hard you're scrolling: every wheel tick or page scroll adds its distance, and it drains away quickly. A normal
// scroll stays low (a mouse notch is ~200, a trackpad glide ~300-500); a frantic spin piles up past 650. It drains
// with time (150ms), not frames, so a slow machine doesn't panic sooner
let energy = 0, lastY = scrollY;
addEventListener('wheel', (e) => { energy += Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1); }, { passive: true });
addEventListener('scroll', () => { energy += Math.abs(scrollY - lastY) * 0.8; lastY = scrollY; }, { passive: true });

let nextPeek = performance.now() + rnd(5000, 8000), calmSince = 0, lastT = 0;
const loopPeek = (now) => {
  // panic when you spin hard (or the reel flies); calm down a second after it settles
  energy *= Math.exp(-(now - (lastT || now)) / 150);
  const sp = window.reelSpeed || 0;
  if (!panic && (energy > 650 || sp > 0.25)) {
    panic = true; layer.classList.add('is-panic');
    pks.forEach((pk, i) => { const st = state.get(pk); if (st.mode !== 'hidden') return; peek(pk, ['bottom', 'right', 'top'][i % 3]); clearTimeout(st.timer); });
  }
  if (panic) {
    if (sp < 0.02 && energy < 150) { calmSince ||= now; if (now - calmSince > 1100) { panic = false; calmSince = 0; layer.classList.remove('is-panic'); pks.forEach((pk, i) => setTimeout(() => hideNow(pk), 300 + i * 260)); nextPeek = now + rnd(9000, 14000); } }
    else calmSince = 0;
  } else if (now > nextPeek && !document.hidden) {
    const anyOut = pks.some((pk) => inWorld(state.get(pk)));
    if (wide.matches && !anyOut && Math.random() < 0.45) strollPair(now);
    else { const idle = pks.filter((pk) => state.get(pk).mode === 'hidden'); if (idle.length) peek(idle[Math.floor(Math.random() * idle.length)]); nextPeek = now + rnd(11000, 22000); }
  }
};

// who looks at whom: everyone out watches a friend who's been picked up (worried); otherwise the nearest friend out
const peers = () => {
  const c = new Map();
  pks.forEach((pk) => { if (state.get(pk).mode !== 'hidden') { const b = pk.getBoundingClientRect(); c.set(pk, [b.left + b.width / 2, b.top + b.height / 2]); } });
  const held = pks.find((pk) => state.get(pk).mode === 'held');
  pks.forEach((pk) => {
    const f = friendOf(pk); if (!f) return;
    f.worry = held && held !== pk && c.has(pk) ? 0.35 : 0;
    const me = c.get(pk); f.peer = null; if (!me) return;
    if (held && held !== pk) { f.peer = c.get(held); return; }
    let best = 460; c.forEach((p, o) => { if (o !== pk) { const d = Math.hypot(p[0] - me[0], p[1] - me[1]); if (d < best) { best = d; f.peer = p; } } });
  });
};

const tick = (now) => {
  const dt = Math.min(0.033, (now - (lastT || now)) / 1000) || 0.016;
  if (layer && root.dataset.doodle !== 'off') {
    loopPeek(now);
    pks.forEach((pk) => { const st = state.get(pk); if (inWorld(st)) step(pk, st, dt, now); });
    meet(now); peers();
  }
  lastT = now; boil(now);
  friends.forEach((f) => {
    if (!f.svg.isConnected) return;
    place(f, now);
    if (now > f.blinkAt) { f.blinkT = now; f.blinkAt = now + 2500 + Math.random() * 4500; }
  });
  requestAnimationFrame(tick);
};

initFriends();
pks.forEach((pk) => {
  state.set(pk, { mode: 'hidden', out: false, timer: 0, duck: 0, spot: SPOTS.bottom(pk.offsetWidth || 90), x: 0, y: 0, r: 0, rv: 0, vx: 0, vy: 0, w: 90, sq: 0, sqv: 0, hop: 0, dir: 1, on: null, intent: 'flee', until: 0, climbed: new Set(), trail: [] });
  pose(pk, state.get(pk).spot.hide, 0);
  pk.addEventListener('pointerenter', () => {
    const st = state.get(pk); if (panic || st.stay) return;
    if (st.mode === 'peek') { clearTimeout(st.duck); st.duck = setTimeout(() => hideNow(pk), 320); }   // ducks a beat later: quick, and you catch it
    else if ((st.mode === 'ground' || st.mode === 'climb') && st.intent === 'stroll') startle(pk, st);
  });
  pk.addEventListener('pointerdown', (e) => grab(pk, e));
  pk.addEventListener('pointermove', (e) => {
    const st = state.get(pk); if (st.mode !== 'held') return;
    st.px = e.clientX; st.py = e.clientY; const t = performance.now();
    st.trail.push([t, e.clientX, e.clientY]); while (st.trail.length > 2 && t - st.trail[0][0] > 90) st.trail.shift();
  });
  pk.addEventListener('pointerup', () => drop(pk));
  pk.addEventListener('pointercancel', () => drop(pk));
  pk.addEventListener('lostpointercapture', () => drop(pk));
});
// for trying it out (dev bar): line all three up along the bottom, side by side, until you point at one
export const lineup = () => {
  const w = pks[0]?.offsetWidth || 90;
  pks.forEach((pk, i) => {
    const st = state.get(pk); clearTimeout(st.timer); calmFace(pk);
    const x = innerWidth - (3 - i) * (w + 28) - 8;          // bottom right, clear of the dev bar
    st.spot = { hide: [x, innerHeight + 12, 0], show: [x, innerHeight - w * 0.98, 0] }; st.out = true; st.stay = true; st.mode = 'peek';
    pose(pk, st.spot.hide, 0);
    setTimeout(() => { pose(pk, st.spot.show, 900, 'cubic-bezier(0.3, 1.35, 0.5, 1)'); pk.classList.remove('is-pop'); void pk.offsetWidth; pk.classList.add('is-pop'); }, 40 + i * 120);
  });
  nextPeek = performance.now() + 20000;
};
// for trying it out (dev bar): make one peek now, or walk one (or two) across
export const peekNow = () => { const idle = pks.filter((pk) => state.get(pk).mode === 'hidden'); if (idle.length) peek(idle[Math.floor(Math.random() * idle.length)]); };
export const strollNow = () => strollPair(performance.now());
if (!calm.matches) requestAnimationFrame(tick);
