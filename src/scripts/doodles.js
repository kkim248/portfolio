// Margin characters (2026-12-22), from Ian's own margin doodle: a square head drawn in pen, googly eyes with the pupils
// on the rim, two nostrils, cheek marks, an open mouth with two teeth and the tongue hanging out past the chin.
// Each character is a list of pen strokes in a 120 x 130 box. Every stroke is drawn with a little wobble, and corners
// overshoot like a real pen line; a few strokes are traced twice, the way Ian goes over a line. The line "boils"
// (three slightly different drawings, swapped about 7 times a second, like hand-drawn animation). The pupils roll
// toward the cursor, the eyes blink now and then, the tongue wiggles. Reduced motion: one still drawing.
//   <svg data-friend="square|blob|bean" data-fill="1"></svg>

const PEN = 1.7;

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
const line = (r, [x0, y0], [x1, y1], wob = 0.7) => {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const a = -(1 + r() * 2.5), b = L + 1 + r() * 2.5, n = Math.max(3, Math.round(L / 14));
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = a + (b - a) * (i / n), o = (r() - 0.5) * 2 * wob; pts.push([x0 + ux * t + nx * o, y0 + uy * t + ny * o]); }
  return smooth(pts);
};
// a loop that goes a bit past where it started, like a pen circle
const loop = (r, cx, cy, rx, ry = rx, wob = 0.06, over = 0.12) => {
  const s = r() * Math.PI * 2, n = 14, pts = [];
  for (let i = 0; i <= n * (1 + over); i++) {
    const t = s + (i / n) * Math.PI * 2, k = 1 + (r() - 0.5) * 2 * wob;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return smooth(pts);
};
// a closed blob through rough points (for fills: mouths, tongues, heads)
const blob = (r, pts, wob = 0.8) => smooth(pts.map(([x, y]) => [x + (r() - 0.5) * 2 * wob, y + (r() - 0.5) * 2 * wob]), true);
const curve = (r, pts, wob = 0.6) => smooth(pts.map(([x, y]) => [x + (r() - 0.5) * 2 * wob, y + (r() - 0.5) * 2 * wob]));

// ---- the characters ----
// each returns { fill: d for the head's colour, lines: [[d, twice?]], solids: [[d, kind]], eyes: [{x, y, r, pr}], tongue }
const FRIENDS = {
  // Ian's own: the square head with the tongue out
  square: (r) => ({
    fill: 'M16 21L104 17L106 104L20 106Z',
    lines: [
      [line(r, [14, 22], [104, 18]), true], [line(r, [16, 25], [20, 104])], [line(r, [102, 20], [106, 102]), true],
      [line(r, [22, 106], [44, 105])], [line(r, [74, 104], [100, 103])],
      [loop(r, 50, 70, 2.6)], [loop(r, 66, 69, 2.6)],                                   // nostrils
      [curve(r, [[33, 84], [36, 88], [33, 92]], 0.3)], [curve(r, [[89, 82], [86, 86], [89, 90]], 0.3)],   // cheeks
    ],
    eyes: [{ x: 40, y: 50, r: 12.5, pr: 3.6 }, { x: 80, y: 48, r: 12.5, pr: 3.6 }],
    mouth: { d: blob(r, [[47, 82], [62, 79], [74, 84], [72, 100], [62, 106], [50, 100]], 0.6), lip: blob(r, [[44, 80], [62, 76], [77, 83], [75, 102], [62, 109], [47, 102]], 0.7), hatch: true, teeth: [[54, 83, 5, 6], [61, 82.5, 5, 6]] },
    tongue: { d: blob(r, [[55, 98], [69, 97], [73, 112], [66, 121], [57, 118], [54, 108]], 0.5), mid: curve(r, [[63, 101], [64, 109], [63, 115]], 0.3), ox: 63, oy: 98 },
  }),
  // a lumpy round one, one big eye and one small, a wide grin with a single tooth, three hairs
  blob: (r) => {
    const head = []; for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2 - 1.2, k = 1 + (r() - 0.5) * 0.16; head.push([60 + Math.cos(t) * 44 * k, 64 + Math.sin(t) * 42 * k]); }
    return {
      fill: smooth(head, true),
      lines: [[smooth([...head, head[0], head[1]].map(([x, y]) => [x + (r() - 0.5) * 1.2, y + (r() - 0.5) * 1.2])), true],
        [line(r, [54, 22], [50, 10], 0.4)], [line(r, [61, 21], [62, 8], 0.4)], [line(r, [68, 22], [74, 11], 0.4)],
        [curve(r, [[36, 82], [48, 94], [64, 95], [84, 80]], 0.5)],
        [curve(r, [[30, 74], [33, 76]], 0.2)], [curve(r, [[34, 72], [37, 74]], 0.2)], [curve(r, [[86, 70], [89, 72]], 0.2)], [curve(r, [[90, 68], [93, 70]], 0.2)]],
      eyes: [{ x: 45, y: 54, r: 14, pr: 4 }, { x: 77, y: 52, r: 8, pr: 2.8 }],
      mouth: { d: null, teeth: [[57, 92, 6, 6.5]] },
    };
  },
  // a tall bean, tiny cross eyes close together, worried brows, a little O for a mouth
  bean: (r) => {
    const pts = [[40, 14], [80, 12], [88, 40], [86, 98], [72, 120], [46, 120], [34, 96], [32, 40]];
    return {
      fill: blob(r, pts, 1.2),
      lines: [[smooth([...pts, pts[0], pts[1]].map(([x, y]) => [x + (r() - 0.5) * 2, y + (r() - 0.5) * 2])), true],
        [line(r, [46, 40], [55, 35], 0.3)], [line(r, [74, 40], [65, 35], 0.3)],
        [curve(r, [[40, 76], [44, 78]], 0.2)], [curve(r, [[76, 78], [80, 76]], 0.2)]],
      eyes: [{ x: 53, y: 52, r: 6.5, pr: 2.6, cross: 1 }, { x: 67, y: 52, r: 6.5, pr: 2.6, cross: -1 }],
      mouth: { d: loop(r, 60, 84, 6, 7.5, 0.05, 0), teeth: [] },
    };
  },
};

// the soft colours a head can be filled with (the reel's cover tones): [top, bottom]
const FILLS = { square: ['#e7dcf6', '#f8d9e3'], blob: ['#dcebd4', '#f4efc9'], bean: ['#d6e4f2', '#efdcf0'] };

let uid = 0;
const build = (svg) => {
  const kind = svg.dataset.friend, id = `fr${uid++}`, fill = svg.dataset.fill === '1', make = FRIENDS[kind];
  const seed = { square: 11, blob: 29, bean: 47 }[kind] || 7;
  const v = [0, 1, 2].map((k) => make(rng(seed * 100 + k * 7 + 1)));   // three takes of the same drawing
  const base = v[0];
  const defs = `<defs><pattern id="${id}h" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="2.6" stroke="currentColor" stroke-width="1.5"/></pattern>`;
  const head = defs + (fill ? `<linearGradient id="${id}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${FILLS[kind][0]}"/><stop offset="1" stop-color="${FILLS[kind][1]}"/></linearGradient></defs>` : '</defs>');
  const take = (f, k) => `<g class="fr__take" data-take="${k}"${k ? ' style="display:none"' : ''}>
    ${fill ? `<path d="${f.fill}" fill="url(#${id})" stroke="none" transform="translate(2.2 2.6)"/>` : ''}
    ${f.mouth?.lip ? `<path d="${f.mouth.lip}" class="fr__tooth"/>` : ''}
    ${f.mouth?.d ? `<path d="${f.mouth.d}" ${f.mouth.hatch ? `fill="url(#${id}h)"` : 'class="fr__solid"'}/>` : ''}
    ${(f.mouth?.teeth || []).map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2" class="fr__tooth"/>`).join('')}
    ${f.tongue ? `<g class="fr__tongue" style="transform-origin:${f.tongue.ox}px ${f.tongue.oy}px"><path d="${f.tongue.d}" class="fr__tongue-in"/><path d="${f.tongue.mid}"/></g>` : ''}
    ${f.lines.map(([d, twice]) => `<path d="${d}"/>${twice ? `<path d="${d}" transform="translate(0.9 1.1)" opacity="0.7"/>` : ''}`).join('')}
    <g class="fr__panic">
      <path d="${blob(rng(seed + k), [[10, 26], [14, 34], [11, 40], [6, 36]], 0.3)}" class="fr__drop"/>
      <path d="${blob(rng(seed + k + 5), [[110, 22], [115, 30], [112, 36], [107, 31]], 0.3)}" class="fr__drop"/>
      <path d="${line(rng(seed + k + 1), [-8, 52], [0, 50], 0.3)}"/><path d="${line(rng(seed + k + 2), [-9, 62], [-1, 61], 0.3)}"/>
      <path d="${line(rng(seed + k + 3), [120, 50], [128, 52], 0.3)}"/><path d="${line(rng(seed + k + 4), [121, 61], [129, 62], 0.3)}"/>
      ${kind === 'blob' ? `<path d="${loop(rng(seed + k + 6), 60, 88, 10, 12, 0.06, 0.1)}" class="fr__solid"/>` : ''}
    </g>
    ${f.eyes.map((e, i) => `<g class="fr__eye" style="transform-origin:${e.x}px ${e.y}px"><path d="${loop(rng(seed + k * 13 + i * 3), e.x, e.y, e.r, e.r, 0.05, 0.15)}" class="fr__white"/></g>`).join('')}
  </g>`;
  svg.setAttribute('viewBox', '0 0 120 130');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = head + v.map(take).join('') +
    base.eyes.map((e, i) => `<path class="fr__pupil" data-pupil="${i}" d="${loop(rng(seed + i), 0, 0, e.pr, e.pr * 0.9, 0.12, 0.1)}"/>`).join('');
  return { svg, takes: [...svg.querySelectorAll('.fr__take')], pupils: [...svg.querySelectorAll('.fr__pupil')], eyes: base.eyes, look: base.eyes.map(() => ({ a: Math.random() * 6.28, t: Math.random() * 6.28 })), blinkAt: performance.now() + 1500 + Math.random() * 3000 };
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const friends = [];
let mouse = null, panic = false;
addEventListener('pointermove', (e) => { mouse = [e.clientX, e.clientY]; }, { passive: true });
document.addEventListener('pointerleave', () => { mouse = null; });

const place = (f, now) => {
  const box = f.svg.getBoundingClientRect(), k = box.width / 120;
  f.eyes.forEach((e, i) => {
    const L = f.look[i];
    if (panic) { L.a += (i ? -0.45 : 0.5); }                            // panic: the pupils spin, each its own way
    else {
      let target;
      if (mouse && box.width) {
        // the box is rotated with its spot, so turn the angle back into the drawing's own frame
        const ex = box.left + box.width / 2, ey = box.top + box.height / 2;
        target = Math.atan2(mouse[1] - ey, mouse[0] - ex) - (f.rot || 0) * Math.PI / 180 + (e.cross ? e.cross * 0.9 : 0);
      } else target = L.t + Math.sin(now / 1700 + i * 2) * 0.6;          // idle: the eyes wander
      let d = target - L.a; d = Math.atan2(Math.sin(d), Math.cos(d));
      L.a += d * 0.12;
    }
    const rr = e.r - e.pr - 0.8;
    f.pupils[i].setAttribute('transform', `translate(${(e.x + Math.cos(L.a) * rr).toFixed(2)} ${(e.y + Math.sin(L.a) * rr).toFixed(2)})`);
  });
};

let frame = 0, lastBoil = 0;
const boil = (now) => {
  if (now - lastBoil < (panic ? 60 : 140)) return;    // the line boils, on threes; faster in a panic
  lastBoil = now; frame = (frame + 1) % 3;
  friends.forEach((f) => f.takes.forEach((t, k) => { t.style.display = k === frame ? '' : 'none'; }));
};

export const initFriends = (root = document) => {
  root.querySelectorAll('svg[data-friend]').forEach((svg) => { const f = build(svg); friends.push(f); place(f, 0); });
};
export const swapFriend = (svg, kind) => {
  const i = friends.findIndex((f) => f.svg === svg);
  svg.dataset.friend = kind; const f = build(svg);
  if (i >= 0) { f.rot = friends[i].rot; friends[i] = f; } else friends.push(f);
  place(f, performance.now());
};

// ---------------------------------------------------------------------------------------------------------------
// Hiding and peeking. The characters live off screen. Every so often one peeks in from an edge (the bottom of the
// window, the right edge, hanging down from the top) or from behind the cover in the middle (it sits under the warp
// layer, so the card hides it), looks at you for a few seconds and ducks away. Point at it and it ducks at once.
// Spin the reel hard and they all burst out in a panic: shaking, sweating, eyes spinning, until it slows down.
//   <div data-peek-layer> <i class="pk" data-pk><svg data-friend="square"></svg></i> … </div>
// ---------------------------------------------------------------------------------------------------------------
const layer = document.querySelector('[data-peek-layer]');
const wide = matchMedia('(min-width: 1100px) and (min-height: 640px)');
const rnd = (a, b) => a + Math.random() * (b - a);
const pks = layer ? [...layer.querySelectorAll('[data-pk]')] : [];
const state = new Map();   // pk -> { out, timer, spot }

// a spot gives where the character sits hidden and where it sits peeking: [x, y, rotation] for its top-left corner
const SPOTS = {
  bottom: (w) => { const x = rnd(wide.matches ? 330 : 24, innerWidth * (wide.matches ? 0.62 : 0.7)), r = rnd(-8, 8); return { hide: [x, innerHeight + 12, r], show: [x, innerHeight - w * 0.62, r], back: false }; },
  right: (w) => { const y = rnd(innerHeight * 0.5, innerHeight * 0.78); return { hide: [innerWidth + 16, y, -90], show: [innerWidth - w * 0.6, y, -90], back: false }; },
  top: (w) => { const x = rnd(innerWidth * 0.55, innerWidth - w - 140); return { hide: [x, -w * 1.2, 180], show: [x, -w * 0.5, 180], back: false }; },
  card: (w) => {
    // the cover nearest the middle of the window: peek over its top edge, from behind it
    const cards = [...document.querySelectorAll('.reel > li .card__media')].map((m) => m.getBoundingClientRect()).filter((r) => r.width && r.top > 40 && r.top < innerHeight * 0.6);
    if (!cards.length) return SPOTS.bottom(w);
    const c = cards.sort((a, b) => Math.abs(a.top + a.height / 2 - innerHeight / 2) - Math.abs(b.top + b.height / 2 - innerHeight / 2))[0];
    const x = rnd(c.left + 40, c.right - w - 40), r = rnd(-6, 6);
    return { hide: [x, c.top + 18, r], show: [x, c.top - w * 0.58, r], back: true };
  },
};

const pose = (pk, [x, y, r], ms, ease) => {
  const f = friends.find((ff) => ff.svg === pk.firstElementChild); if (f) f.rot = r;
  pk.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none';
  pk.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg)`;
};
const hideNow = (pk) => { const st = state.get(pk); if (!st?.spot) return; pose(pk, st.spot.hide, 420, 'cubic-bezier(0.5, 0, 0.9, 0.4)'); st.out = false; clearTimeout(st.timer); };
const peek = (pk, where) => {
  const st = state.get(pk); if (st.out) return;
  const w = pk.offsetWidth || 90, names = wide.matches ? ['bottom', 'right', 'top', 'card', 'card'] : ['bottom', 'right'];
  const spot = SPOTS[where || names[Math.floor(Math.random() * names.length)]](w);
  st.spot = spot; st.out = true;
  pk.classList.toggle('is-back', spot.back);
  pose(pk, spot.hide, 0);
  requestAnimationFrame(() => requestAnimationFrame(() => pose(pk, spot.show, 900, 'cubic-bezier(0.3, 1.35, 0.5, 1)')));
  st.timer = setTimeout(() => hideNow(pk), rnd(2600, 4200));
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
  energy *= Math.exp(-(now - (lastT || now)) / 150); lastT = now;
  const sp = window.reelSpeed || 0;
  if (!panic && (energy > 650 || sp > 0.25)) {
    panic = true; layer.classList.add('is-panic');
    pks.forEach((pk, i) => { const st = state.get(pk); clearTimeout(st.timer); st.out = false; peek(pk, ['bottom', 'right', 'top'][i % 3]); clearTimeout(st.timer); });
  }
  if (panic) {
    if (sp < 0.02 && energy < 150) { calmSince ||= now; if (now - calmSince > 1100) { panic = false; calmSince = 0; layer.classList.remove('is-panic'); pks.forEach((pk, i) => setTimeout(() => hideNow(pk), 300 + i * 260)); nextPeek = now + rnd(9000, 14000); } }
    else calmSince = 0;
  } else if (now > nextPeek && !document.hidden) {
    const idle = pks.filter((pk) => !state.get(pk).out);
    if (idle.length) peek(idle[Math.floor(Math.random() * idle.length)]);
    nextPeek = now + rnd(11000, 22000);
  }
};

const tick = (now) => {
  boil(now);
  if (layer && root.dataset.doodle !== 'off') loopPeek(now);
  friends.forEach((f) => {
    if (!f.svg.isConnected) return;
    place(f, now);
    if (now > f.blinkAt) { f.svg.classList.add('is-blink'); setTimeout(() => f.svg.classList.remove('is-blink'), 130); f.blinkAt = now + 2500 + Math.random() * 4500; }
  });
  requestAnimationFrame(tick);
};
const root = document.documentElement;

initFriends();
pks.forEach((pk) => {
  state.set(pk, { out: false, timer: 0, spot: SPOTS.bottom(pk.offsetWidth || 90) });
  pose(pk, state.get(pk).spot.hide, 0);
  pk.addEventListener('pointerenter', () => { if (!panic) hideNow(pk); });   // caught: duck
});
// for trying it out (dev bar): make one peek now
export const peekNow = () => { const idle = pks.filter((pk) => !state.get(pk).out); if (idle.length) peek(idle[Math.floor(Math.random() * idle.length)]); };
if (!calm.matches) requestAnimationFrame(tick);
