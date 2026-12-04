// Homepage motion (hero D). One requestAnimationFrame loop drives the reel, the index marker, the cursor pill,
// the blob and the vibe; everything is written straight to element styles, nothing re-renders.
// Values follow Ian's prototype (HeroQuiet.dc.html), designed at 1440 x 900.

import { startLight, light } from './light.js';

// the vibe: the site's one accent. Stops and base are rgb; the swatches in reel.css use the same values.
const VIBES = [
  { name: 'Sage', acc: [127, 163, 107], c: [[190, 218, 176], [236, 228, 170], [160, 200, 180]], base: [228, 237, 220] },
  { name: 'Blush', acc: [209, 139, 126], c: [[242, 196, 186], [226, 206, 238], [246, 220, 196]], base: [244, 232, 228] },
  { name: 'Sky', acc: [110, 156, 203], c: [[188, 212, 236], [222, 230, 200], [200, 222, 214]], base: [230, 238, 242] },
  { name: 'Butter', acc: [194, 160, 74], c: [[244, 226, 168], [236, 206, 176], [214, 226, 184]], base: [244, 240, 222] },
];
// Crate's material until it has a mockup: three soft blobs drifting over a pale base
const CRATE = { base: 'rgb(240, 241, 236)', blobs: [[66, 40, '201,220,236', 48], [24, 72, '233,229,201', 46], [40, 18, '214,228,210', 40]] };

const ZONE = [44, 208];          // where the blob's centre may be, from the floor's left edge (92 to 256 on the page)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const rgb = (a) => a.map(Math.round).join(', ');
const spring = (s, key, target, k, damp) => { s['v' + key] += (target - s[key]) * k; s['v' + key] *= damp; s[key] += s['v' + key]; };
const mat = (blobs, base, t, drift, seed) => blobs.map((b, j) => {
  const ph = seed * 1.7 + j * 2.1, k = drift ? 1 : 0;
  const x = b[0] + Math.sin(t / 5200 + ph) * 7 * k, y = b[1] + Math.cos(t / 6100 + ph * 1.3) * 6 * k;
  return `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgb(${b[2]}) 0%, rgba(${b[2]}, 0) ${b[3]}%)`;
}).join(', ') + ', ' + base;

// the character's outline: a soft mochi shape (a little wider at the bottom) through 14 points that breathe slowly;
// "jit" is a small hand-drawn wobble that is re-drawn a few times a second, like a line boiling in hand animation
const N_PTS = 14;
const wobble = () => Array.from({ length: N_PTS }, () => [(Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6]);
const outline = (t, jit, live, dx = 0, dy = 0, k = 1) => {
  const pts = [];
  for (let i = 0; i < N_PTS; i++) {
    const a = (i / N_PTS) * Math.PI * 2, b = live ? 1 + 0.022 * Math.sin(t / 1300 + i * 0.9) : 1;
    const rx = 37 * (1 + 0.07 * Math.sin(a)) * b * k, ry = 33 * b * k;
    pts.push([42 + Math.cos(a) * rx + jit[i][0] + dx, Math.min(75, 41 + Math.sin(a) * ry + jit[i][1] + dy)]);
  }
  // a closed Catmull-Rom curve through the points, as cubic Beziers
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < N_PTS; i++) {
    const p0 = pts[(i - 1 + N_PTS) % N_PTS], p1 = pts[i], p2 = pts[(i + 1) % N_PTS], p3 = pts[(i + 2) % N_PTS];
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
};

const init = () => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement, body = document.body;
  const wide = matchMedia('(min-width: 1100px) and (min-height: 640px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const items = $$('[data-reel] > li'), N = items.length / 2, caps = items.map((li) => li.querySelector('.card__cap'));
  const goes = $$('[data-go]'), markEl = $('[data-mark]');
  const pillEl = $('[data-pill]'), pillName = $('[data-pill-name]');
  const lines = $$('[data-line]'), washes = $$('[data-wash]'), cheeks = $$('[data-cheek]');
  let jit = wobble(), jitW = wobble(), nextBoil = 0;
  const floor = $('[data-floor]'), blob = $('[data-blob]'), eyes = $$('[data-eye]');
  const shadow = $('[data-shadow]'), glow = $('[data-glow]'), mini = $('[data-mini]'), miniEyes = $$('[data-mini-eye]');
  const mats = $$('[data-mat]'), dapples = $$('[data-dapple]'), swatches = $$('[data-sw]'), clock = $('[data-clock]');

  // ---- vibe ----
  let vibe = Math.max(0, VIBES.findIndex((v) => v.name.toLowerCase() === root.dataset.vibe));
  const pal = { acc: VIBES[vibe].acc.slice(), c: VIBES[vibe].c.map((x) => x.slice()), base: VIBES[vibe].base.slice() };
  const paint = () => {
    root.style.setProperty('--acc', `rgb(${rgb(pal.acc)})`);
    root.style.setProperty('--acc-rgb', rgb(pal.acc));
    pal.c.forEach((c, j) => root.style.setProperty('--v' + j, rgb(c)));
    root.style.setProperty('--vbase', rgb(pal.base));
    light.tint = pal.c[0].map((v) => v / 255);   // the leaf shadows lean a little toward the vibe
  };
  const showVibe = () => swatches.forEach((s, i) => s.setAttribute('aria-pressed', String(i === vibe)));
  showVibe(); paint();

  // ---- state ----
  let mouse = null, hovCard = -1, hovBlob = false;
  let target = 0, cur = 0, vel = 0, step = 470, snapT = 0;
  const q = { x: 126, wx: 126, dir: -1, phase: 0, walking: false, hop: 0, rot: 0, vrot: 0, lx: 0, vlx: 0, ly: 0, vly: 0,
    bl: 1, vbl: 0, dil: 1, vdil: 0, sq: 0, vsq: 0, jy: 0, vjy: 0, nextBlink: 1500, blinkUntil: 0, boopUntil: 0, nextWander: 3000 };
  const ind = { y: 0, vy: 0, h: 6 }, pill = { x: 0, vx: 0, y: 0, vy: 0, o: 0, vo: 0 };
  const hop = (v) => { if (!calm.matches && q.jy === 0 && q.vjy === 0) q.vjy = v; };
  const active = () => { const k = Math.round(cur / step); return ((k % N) + N) % N; };
  const goTo = (i) => { const k = Math.round(target / step), c = ((k % N) + N) % N; target = (k + i - c) * step; };
  const snap = () => { clearTimeout(snapT); snapT = setTimeout(() => { target = Math.round(target / step) * step; }, 180); };

  // ---- layout ----
  let cardH = 424, reelRect = null;
  const measure = () => {
    body.classList.toggle('is-reel', wide.matches);
    if (!wide.matches) { items.forEach((li) => { li.style.transform = ''; li.style.opacity = ''; li.style.visibility = ''; caps.forEach((c) => { c.style.opacity = ''; }); }); return; }
    const frac = cur / step;
    cardH = items[0].offsetHeight || 424;
    step = cardH + 64;                             // 64px between cards (Caitlyn Li's list has 72)
    target = Math.round(target / (step || 1)) * step; cur = frac * step;
    reelRect = $('[data-reel]').getBoundingClientRect();
  };
  measure();
  addEventListener('resize', measure);
  // layout versions (dev bar): in a and b the cards hang from the paragraph's line instead of the middle of the screen
  const hung = () => root.dataset.lay === 'a' || root.dataset.lay === 'b';
  try { const l = new URLSearchParams(location.search).get('lay'); if (l) root.dataset.lay = l; } catch (e) {}
  $$('[data-dev-lay]').forEach((b) => {
    b.setAttribute('aria-pressed', String((root.dataset.lay || 'now') === b.dataset.devLay));
    b.addEventListener('click', () => {
      root.dataset.lay = b.dataset.devLay;
      $$('[data-dev-lay]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      history.replaceState(null, '', b.dataset.devLay === 'now' ? location.pathname : `?lay=${b.dataset.devLay}`);
      requestAnimationFrame(measure);
    });
  });
  if (root.dataset.lay) requestAnimationFrame(measure);
  wide.addEventListener('change', measure);

  // ---- input ----
  const ac = new AbortController(), on = { signal: ac.signal };
  addEventListener('wheel', (e) => { if (!wide.matches) return; e.preventDefault(); target += e.deltaY * (step / 470); snap(); }, { ...on, passive: false });
  addEventListener('keydown', (e) => {
    if (!wide.matches || e.target.closest?.('input, textarea')) return;
    const d = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
    if (d) { e.preventDefault(); target = (Math.round(target / step) + d) * step; }
  }, on);
  addEventListener('mousemove', (e) => { mouse = { x: e.clientX, y: e.clientY }; }, on);
  document.addEventListener('mouseleave', () => { mouse = null; }, on);
  items.forEach((li) => {
    const p = Number(li.dataset.p), a = li.querySelector('a');
    // the hovered cover steps out of the shade, as on the old site
    a.addEventListener('mouseenter', () => { hovCard = p; pillName.textContent = 'View ' + a.dataset.name; light.hover = a.querySelector('.card__media'); }, on);
    a.addEventListener('mouseleave', () => { if (hovCard === p) { hovCard = -1; light.hover = null; } }, on);
    a.addEventListener('focus', () => { if (wide.matches) goTo(p); }, on);
  });
  goes.forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.go)), on));
  swatches.forEach((s) => s.addEventListener('click', () => {
    const i = Number(s.dataset.sw); if (i === vibe) return;
    vibe = i; showVibe(); hop(-8); q.boopUntil = performance.now() + 350;
    root.dataset.vibe = VIBES[i].name.toLowerCase();
    try { localStorage.setItem('vibe', root.dataset.vibe); } catch (e) {}
  }, on));
  blob.addEventListener('mouseenter', () => { hovBlob = true; }, on);
  blob.addEventListener('mouseleave', () => { hovBlob = false; }, on);
  blob.addEventListener('click', () => { q.boopUntil = performance.now() + 500; if (!calm.matches && q.jy === 0 && q.vjy === 0) { q.vjy = -11; q.vsq -= 0.1; } }, on);

  // ---- clock ----
  const tick = () => { clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }) + ', SF'; };
  tick(); const clockT = setInterval(tick, 15000);

  // ---- the blob ----
  const stepBlob = (t, fl) => {
    const still = calm.matches, curious = hovCard >= 0 || Math.abs(vel) > 4 * (step / 470);
    const mx = mouse ? mouse.x - fl.left : 0, floorY = fl.bottom;
    let goal;
    if (still) goal = q.x;
    else if (hovCard >= 0) goal = ZONE[1];
    else if (mouse && mx < ZONE[1] + 60 && Math.abs(mouse.y - floorY) < 260) goal = mx + (mx > q.x ? -70 : 70);
    else {
      if (t > q.nextWander) { q.wx = ZONE[0] + Math.random() * (ZONE[1] - ZONE[0]); q.nextWander = t + 4000 + Math.random() * 5000; }
      goal = q.wx;
    }
    goal = clamp(goal, ZONE[0], ZONE[1]);
    const dist = goal - q.x;
    if (Math.abs(dist) > 6) { q.dir = dist > 0 ? 1 : -1; q.x += q.dir * Math.min(1.8, Math.abs(dist) * 0.05 + 0.6); q.phase += 0.18; q.walking = true; }
    else { q.walking = false; q.phase = 0; }
    q.hop = q.walking ? -Math.abs(Math.sin(q.phase)) * 9 : 0;
    const contact = q.walking ? Math.max(0, 1 - Math.abs(Math.sin(q.phase)) * 4) : 0;
    if (Math.abs(vel) > 6 * (step / 470) && !q.walking) hop(-4);
    if (q.jy < 0 || q.vjy < 0) { q.vjy += 0.8; q.jy += q.vjy; if (q.jy >= 0) { q.jy = 0; q.vjy = 0; q.vsq += 0.14; } }
    // where it looks: the reel while a card is hovered, else the cursor, else ahead along the floor
    const cx = fl.left + q.x, cy = floorY - 40 + q.jy + q.hop;
    let tx, ty;
    if (hovCard >= 0 && reelRect) { tx = reelRect.left + reelRect.width / 2; ty = reelRect.top + reelRect.height * 0.47; }
    else if (mouse) { tx = mouse.x; ty = mouse.y; } else { tx = cx + q.dir * 240; ty = floorY - 70; }
    const dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300);
    spring(q, 'lx', dx / d * k, 0.1, 0.72); spring(q, 'ly', dy / d * k, 0.1, 0.72);
    if (t > q.nextBlink) { q.blinkUntil = t + 130; q.nextBlink = t + 2600 + Math.random() * 3200; }
    spring(q, 'bl', (t < q.blinkUntil || t < q.boopUntil) ? 0.1 : 1, 0.4, 0.45);
    spring(q, 'dil', curious ? 1.25 : (hovBlob ? 1.15 : 1), 0.12, 0.7);
    spring(q, 'sq', hovBlob ? 0.08 : still ? 0 : contact * 0.08 + Math.sin(t / 1100) * 0.015, 0.2, 0.7);
    spring(q, 'rot', q.walking ? q.dir * 3 : 0, 0.1, 0.75);
  };

  const drawBlob = (t, fl) => {
    const drift = !calm.matches, lift = q.jy + q.hop;
    {
      // the doodle: the line boils about 8 times a second; the wash sits a little off the line, like a print
      if (drift && t > nextBoil) { jit = wobble(); jitW = wobble(); nextBoil = t + 125; }
      const line = outline(t, jit, drift), wash = outline(t, jitW, drift, -1.4, 1.2, 0.97);
      lines.forEach((l) => l.setAttribute('d', line)); washes.forEach((w) => w.setAttribute('d', wash));
      const cy = (42 + q.ly * 6).toFixed(2);
      [[22 + q.lx * 7, cy], [62 + q.lx * 7, cy]].forEach(([x, y], j) => { cheeks[j].setAttribute('cx', x.toFixed(2)); cheeks[j].setAttribute('cy', y); cheeks[j + 2].setAttribute('cx', x.toFixed(2)); cheeks[j + 2].setAttribute('cy', y); });
    }
    blob.style.transform = `translate(${(q.x - 42).toFixed(1)}px, ${lift.toFixed(1)}px) rotate(${q.rot.toFixed(2)}deg) scale(${(1 + q.sq).toFixed(3)}, ${(1 - q.sq).toFixed(3)})`;
    const eye = `scale(${q.dil.toFixed(3)}, ${q.bl.toFixed(3)})`;
    eyes[0].style.transform = `translate(${(29 + q.lx * 9).toFixed(2)}px, ${(27 + q.ly * 7).toFixed(2)}px) ${eye}`;
    eyes[1].style.transform = `translate(${(47 + q.lx * 9).toFixed(2)}px, ${(27 + q.ly * 7).toFixed(2)}px) ${eye}`;
    miniEyes[0].style.transform = `translate(${(7 + q.lx * 2).toFixed(2)}px, ${(8 + q.ly * 2).toFixed(2)}px) scaleY(${q.bl.toFixed(3)})`;
    miniEyes[1].style.transform = `translate(${(14 + q.lx * 2).toFixed(2)}px, ${(8 + q.ly * 2).toFixed(2)}px) scaleY(${q.bl.toFixed(3)})`;
    shadow.style.transform = `translateX(${(q.x - 32).toFixed(1)}px) scale(${(1 + lift / 90).toFixed(3)})`;
    shadow.style.opacity = (0.16 * (1 + lift / 60)).toFixed(3);
    const hd = glow.offsetParent.getBoundingClientRect();
    glow.style.transform = `translate(${(fl.left - hd.left + q.x).toFixed(1)}px, ${(fl.bottom - hd.top + 78).toFixed(1)}px)`;
  };

  // ---- the reel ----
  const drawReel = (t) => {
    const total = step * N * 2, far = step * (900 / 470);
    items.forEach((li, i) => {
      let y = ((i * step - cur) % total + total) % total;
      if (y > total - step * 2) y -= total;
      const dist = Math.abs(y) / far;
      li.style.transform = `translateY(${(y - (hung() ? 0 : cardH / 2)).toFixed(1)}px) scale(${(1 - Math.min(0.08, dist * 0.1)).toFixed(4)})`;
      li.style.opacity = (1 - Math.min(0.55, dist * 0.6)).toFixed(3);
      caps[i].style.opacity = Math.max(0, 1 - Math.abs(y) / (step * 0.6)).toFixed(3);   // only the centred card is captioned
      li.style.visibility = Math.abs(y) > step * 2.6 ? 'hidden' : '';
    });
    const a = active();
    goes.forEach((b, i) => b.setAttribute('aria-current', String(i === a)));
    const prevY = ind.y;
    spring(ind, 'y', goes[a].offsetTop, 0.12, 0.72);   // the active row's top (rows can open in version b)
    ind.h = 6 + Math.min(22, Math.abs(ind.y - prevY) * 4);
    markEl.style.transform = `translateY(${(ind.y + 13 - ind.h / 2).toFixed(1)}px) scaleY(${(ind.h / 6).toFixed(3)})`;
    const show = hovCard >= 0 && mouse;
    if (show) { spring(pill, 'x', mouse.x + 16, 0.25, 0.6); spring(pill, 'y', mouse.y + 18, 0.25, 0.6); }
    spring(pill, 'o', show ? 1 : 0, 0.2, 0.6);
    const o = clamp(pill.o, 0, 1);
    pillEl.style.opacity = o.toFixed(3);
    pillEl.style.transform = `translate(${pill.x.toFixed(1)}px, ${pill.y.toFixed(1)}px) scale(${(0.85 + 0.15 * o).toFixed(3)})`;
    // Crate's material and the light through leaves drift slowly
    const drift = !calm.matches;
    mats.forEach((m) => { m.style.background = mat(CRATE.blobs, CRATE.base, t, drift, 2); });
    dapples.forEach((s) => { s.style.transform = drift ? `translate(${(Math.sin((t + 1800) / 4300) * 26).toFixed(1)}px, ${(Math.cos((t + 1800) / 5100) * 18).toFixed(1)}px) rotate(-8deg)` : 'rotate(-8deg)'; });
  };

  // the leaf light as a texture: a whisper of the old site's, 25% of its strength. Thin leaf shadows over the whole
  // page, white sun (only the shadows show), no branch, no colour wash, no motes, the covers almost untouched
  light.look = { strength: 0.25, flower: 0, wash: 0, motes: 0, img: 0.75, corner: 0, sun: [1, 1, 1] };
  startLight();

  // ---- one loop ----
  let raf = 0;
  const frame = (t) => {
    const prev = cur;
    cur += (target - cur) * (calm.matches ? 0.3 : 0.085);
    vel = cur - prev;
    const V = VIBES[vibe];
    if (Math.abs(pal.base[0] - V.base[0]) + Math.abs(pal.acc[0] - V.acc[0]) + Math.abs(pal.c[1][2] - V.c[1][2]) > 0.05) {
      pal.acc = lerp3(pal.acc, V.acc, 0.06); pal.base = lerp3(pal.base, V.base, 0.06);
      pal.c = pal.c.map((c, j) => lerp3(c, V.c[j], 0.06)); paint();
    }
    const fl = floor.getBoundingClientRect();
    stepBlob(t, fl); drawBlob(t, fl);
    if (wide.matches) drawReel(t);
    else mats.forEach((m) => { m.style.background = mat(CRATE.blobs, CRATE.base, t, !calm.matches, 2); });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  addEventListener('pagehide', () => { cancelAnimationFrame(raf); clearInterval(clockT); ac.abort(); }, { once: true });
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
