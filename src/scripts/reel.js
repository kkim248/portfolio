// Homepage motion (hero D). One requestAnimationFrame loop drives the reel, the index marker, the cursor pill,
// and the vibe; everything is written straight to element styles, nothing re-renders.
// Values follow Ian's prototype (HeroQuiet.dc.html), designed at 1440 x 900.

// the vibe: the site's one accent. Stops and base are rgb; the swatches in reel.css use the same values.
const VIBES = [
  { name: 'Sage', acc: [127, 163, 107], c: [[190, 218, 176], [236, 228, 170], [160, 200, 180]], base: [228, 237, 220] },
  { name: 'Blush', acc: [209, 139, 126], c: [[242, 196, 186], [226, 206, 238], [246, 220, 196]], base: [244, 232, 228] },
  { name: 'Sky', acc: [110, 156, 203], c: [[188, 212, 236], [222, 230, 200], [200, 222, 214]], base: [230, 238, 242] },
  { name: 'Butter', acc: [194, 160, 74], c: [[244, 226, 168], [236, 206, 176], [214, 226, 184]], base: [244, 240, 222] },
];
// Crate's material until it has a mockup: three soft blobs drifting over a pale base
const CRATE = { base: 'rgb(240, 241, 236)', blobs: [[66, 40, '201,220,236', 48], [24, 72, '233,229,201', 46], [40, 18, '214,228,210', 40]] };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const rgb = (a) => a.map(Math.round).join(', ');
const spring = (s, key, target, k, damp) => { s['v' + key] += (target - s[key]) * k; s['v' + key] *= damp; s[key] += s['v' + key]; };
const mat = (blobs, base, t, drift, seed) => blobs.map((b, j) => {
  const ph = seed * 1.7 + j * 2.1, k = drift ? 1 : 0;
  const x = b[0] + Math.sin(t / 5200 + ph) * 7 * k, y = b[1] + Math.cos(t / 6100 + ph * 1.3) * 6 * k;
  return `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgb(${b[2]}) 0%, rgba(${b[2]}, 0) ${b[3]}%)`;
}).join(', ') + ', ' + base;


const init = () => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement, body = document.body;
  const wide = matchMedia('(min-width: 1100px) and (min-height: 640px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const items = $$('[data-reel] > li'), N = items.length / 2, caps = items.map((li) => li.querySelector('.card__cap'));
  const goes = $$('[data-go]'), markEl = $('[data-mark]');
  const pillEl = $('[data-pill]'), pillName = $('[data-pill-name]');
  const mats = $$('[data-mat]'), dapples = $$('[data-dapple]'), swatches = $$('[data-sw]'), clock = $('[data-clock]');

  // ---- vibe ----
  let vibe = Math.max(0, VIBES.findIndex((v) => v.name.toLowerCase() === root.dataset.vibe));
  const pal = { acc: VIBES[vibe].acc.slice(), c: VIBES[vibe].c.map((x) => x.slice()), base: VIBES[vibe].base.slice() };
  const paint = () => {
    root.style.setProperty('--acc', `rgb(${rgb(pal.acc)})`);
    root.style.setProperty('--acc-rgb', rgb(pal.acc));
    pal.c.forEach((c, j) => root.style.setProperty('--v' + j, rgb(c)));
    root.style.setProperty('--vbase', rgb(pal.base));
  };
  const showVibe = () => swatches.forEach((s, i) => s.setAttribute('aria-pressed', String(i === vibe)));
  showVibe(); paint();

  // ---- state ----
  let mouse = null, hovCard = -1;
  let target = 0, cur = 0, step = 470, snapT = 0;
  const ind = { y: 0, vy: 0, h: 6 }, pill = { x: 0, vx: 0, y: 0, vy: 0, o: 0, vo: 0 };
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
    a.addEventListener('mouseenter', () => { hovCard = p; pillName.textContent = 'View ' + a.dataset.name; }, on);
    a.addEventListener('mouseleave', () => { if (hovCard === p) hovCard = -1; }, on);
    a.addEventListener('focus', () => { if (wide.matches) goTo(p); }, on);
  });
  goes.forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.go)), on));
  swatches.forEach((s) => s.addEventListener('click', () => {
    const i = Number(s.dataset.sw); if (i === vibe) return;
    vibe = i; showVibe();
    root.dataset.vibe = VIBES[i].name.toLowerCase();
    try { localStorage.setItem('vibe', root.dataset.vibe); } catch (e) {}
  }, on));

  // ---- clock ----
  const tick = () => { clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }) + ', SF'; };
  tick(); const clockT = setInterval(tick, 15000);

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
    // Crate's material and its dappled light drift slowly
    const drift = !calm.matches;
    mats.forEach((m) => { m.style.background = mat(CRATE.blobs, CRATE.base, t, drift, 2); });
    dapples.forEach((s) => { s.style.transform = drift ? `translate(${(Math.sin((t + 1800) / 4300) * 26).toFixed(1)}px, ${(Math.cos((t + 1800) / 5100) * 18).toFixed(1)}px) rotate(-8deg)` : 'rotate(-8deg)'; });
  };

  // ---- one loop ----
  let raf = 0;
  const frame = (t) => {
    cur += (target - cur) * (calm.matches ? 0.3 : 0.085);
    const V = VIBES[vibe];
    if (Math.abs(pal.base[0] - V.base[0]) + Math.abs(pal.acc[0] - V.acc[0]) + Math.abs(pal.c[1][2] - V.c[1][2]) > 0.05) {
      pal.acc = lerp3(pal.acc, V.acc, 0.06); pal.base = lerp3(pal.base, V.base, 0.06);
      pal.c = pal.c.map((c, j) => lerp3(c, V.c[j], 0.06)); paint();
    }
    if (wide.matches) drawReel(t);
    else mats.forEach((m) => { m.style.background = mat(CRATE.blobs, CRATE.base, t, !calm.matches, 2); });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  addEventListener('pagehide', () => { cancelAnimationFrame(raf); clearInterval(clockT); ac.abort(); }, { once: true });
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
