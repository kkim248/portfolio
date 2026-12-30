// Homepage motion (hero D). One requestAnimationFrame loop drives the reel, the index marker and the cursor;
// everything is written straight to element styles, nothing re-renders.
// Values follow Ian's prototype (HeroQuiet.dc.html), designed at 1440 x 900.

import { startWarp } from './warp.js';
import { startCursor } from './cursor.js';

// Crate's material until it has a mockup: three soft blobs drifting over a pale base
const CRATE = { base: 'rgb(240, 241, 236)', blobs: [[66, 40, '201,220,236', 48], [24, 72, '233,229,201', 46], [40, 18, '214,228,210', 40]] };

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
  const mats = $$('[data-mat]'), dapples = $$('[data-dapple]');

  // ---- state ----
  let target = 0, cur = 0, vel = 0, step = 470, snapT = 0;
  const ind = { y: 0, vy: 0, h: 6 };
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
    step = cardH + ({ a: 16, b: 160 }[root.dataset.home] ?? 64);   // 64px between cards (Caitlyn Li's list has 72); a stacks them tight
    target = Math.round(target / (step || 1)) * step; cur = frac * step;
    reelRect = $('[data-reel]').getBoundingClientRect();
  };
  // the homepage options to compare (dev bar, ?home=a|b): a, one tight column (segerman.dev); b, the index beside the
  // sidebar and one project at a time (caitynli.com)
  const homes = $$('[data-dev-home]');
  const setHome = (k) => {
    root.dataset.home = k; homes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.devHome === k)));
    requestAnimationFrame(measure);
  };
  setHome(new URLSearchParams(location.search).get('home') || 'a');   // Column is the default (2026-12-04)
  measure();
  addEventListener('resize', measure);
  wide.addEventListener('change', measure);

  // ---- input ----
  const ac = new AbortController(), on = { signal: ac.signal };
  addEventListener('wheel', (e) => { if (!wide.matches) return; e.preventDefault(); target += e.deltaY * (step / 470); snap(); }, { ...on, passive: false });
  addEventListener('keydown', (e) => {
    if (!wide.matches || e.target.closest?.('input, textarea')) return;
    const d = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
    if (d) { e.preventDefault(); target = (Math.round(target / step) + d) * step; }
  }, on);
  items.forEach((li) => {
    const p = Number(li.dataset.p), a = li.querySelector('a');
    a?.addEventListener('focus', () => { if (wide.matches) goTo(p); }, on);   // About's photos are not links
  });
  goes.forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.go)), on));
  homes.forEach((b) => b.addEventListener('click', () => { setHome(b.dataset.devHome); history.replaceState(null, '', b.dataset.devHome === 'a' ? location.pathname : '?home=' + b.dataset.devHome); }, on));

  // ---- the reel ----
  const drawReel = (t) => {
    const total = step * N * 2, far = step * (900 / 470);
    items.forEach((li, i) => {
      let y = ((i * step - cur) % total + total) % total;
      if (y > total - step * 2) y -= total;
      const dist = Math.abs(y) / far, d = y / step, home = root.dataset.home;
      let ty = y - cardH / 2, sc = 1 - Math.min(0.08, dist * 0.1), op = 1 - Math.min(0.55, dist * 0.6), cap = Math.max(0, 1 - Math.abs(y) / (step * 0.6));
      if (home === 'a') { sc = 1; op = 1; }                                                   // a: every card the same, stacked tight
      if (home === 'b') { ty = y; sc = 1; op = Math.max(0, 1 - Math.abs(d) * 1.6); }          // b: hung from the paragraph's line, one at a time
      li.style.transform = `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`;
      li.style.opacity = op.toFixed(3);
      caps[i].style.opacity = cap.toFixed(3);   // only the centred card is captioned
      li.style.visibility = Math.abs(y) > step * 2.6 || op <= 0.005 ? 'hidden' : '';
    });
    const a = active();
    goes.forEach((b, i) => b.setAttribute('aria-current', String(i === a)));
    const prevY = ind.y;
    if (goes[a] && markEl) {   // About has no index
      spring(ind, 'y', goes[a].offsetTop, 0.12, 0.72);   // the active row's top
      ind.h = 6 + Math.min(22, Math.abs(ind.y - prevY) * 4);
      markEl.style.transform = `translateY(${(ind.y + 13 - ind.h / 2).toFixed(1)}px) scaleY(${(ind.h / 6).toFixed(3)})`;
    }
    // Crate's material and its dappled light drift slowly
    const drift = !calm.matches;
    mats.forEach((m) => { m.style.background = mat(CRATE.blobs, CRATE.base, t, drift, 2); });
    dapples.forEach((s) => { s.style.transform = drift ? `translate(${(Math.sin((t + 1800) / 4300) * 26).toFixed(1)}px, ${(Math.cos((t + 1800) / 5100) * 18).toFixed(1)}px) rotate(-8deg)` : 'rotate(-8deg)'; });
  };

  // the covers warp as the reel moves (src/scripts/warp.js); not with reduced motion, where the DOM cards stay
  const warpEl = $('[data-warp]');
  let warp = null;
  if (warpEl && !calm.matches) { try { warp = startWarp(warpEl, items, { mat: CRATE }); } catch (e) { warp = null; } }

  const cursor = startCursor({ root, signal: ac.signal });

  // phones: the reel is a plain list, so the silk follows the cover nearest the middle of the screen
  const nearest = () => { if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) return N - 1; let best = 0, d = Infinity; for (let i = 0; i < N; i++) { const r = items[i].getBoundingClientRect(); const c = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (c < d) { d = c; best = i; } } return best; };

  // ---- one loop ----
  let raf = 0;
  const frame = (t) => {
    const prev = cur;
    cur += (target - cur) * (calm.matches ? 0.3 : 0.085);
    vel = cur - prev;
    window.reelVel = vel / (step || 470);   // signed: which way the reel turns (atmos.js blows the silk along it)
    window.reelSpeed = Math.abs(vel) / (step || 470);   // cards per frame; the margin characters (doodles.js) panic when it's high
    window.reelActive = wide.matches ? active() : nearest();   // the homepage atmosphere (atmos.js) takes its colours from the case study in the middle
    if (wide.matches) { drawReel(t); warp?.draw(vel, step); }
    else mats.forEach((m) => { m.style.background = mat(CRATE.blobs, CRATE.base, t, !calm.matches, 2); });
    cursor?.draw();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  addEventListener('pagehide', () => { cancelAnimationFrame(raf); ac.abort(); }, { once: true });
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
