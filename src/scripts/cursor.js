// The custom cursor (2026-12-03), desktop with a mouse only; touch screens keep theirs. It replaces the "View"
// pill that used to follow the pointer over a cover: over a cover the cursor itself says what you would open.
// Three versions to compare on the localhost dev bar (?cur=a|b|c); the looks are in reel.css.
//   a, dot: a small ink dot that trails a touch, swells over links and opens into "View Moober" over a cover
//   b, ring: an exact dot with a thin ring that follows lazily; over a cover the ring fills into a dark "View" disc
//   c, invert: a white disc in difference mode, so it inverts what is under it; it grows over links and covers

const spring = (s, key, target, k, damp) => { s['v' + key] += (target - s[key]) * k; s['v' + key] *= damp; s[key] += s['v' + key]; };

export const startCursor = ({ root, signal }) => {
  const el = document.querySelector('[data-cur]'), ring = document.querySelector('[data-cur-ring]');
  if (!el || !ring) return null;
  const nameEl = el.querySelector('[data-cur-name]');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const on = { signal };
  const use = () => root.classList.toggle('has-cur', fine.matches);
  use(); fine.addEventListener('change', use, on);

  // dev bar (localhost only): which version
  try { const v = new URLSearchParams(location.search).get('cur'); if (['a', 'b', 'c'].includes(v)) root.dataset.cur = v; } catch (e) {}
  if (!root.dataset.cur) root.dataset.cur = 'a';
  const devs = [...document.querySelectorAll('[data-dev-cur]')];
  const showDev = () => devs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.devCur === root.dataset.cur)));
  showDev();
  devs.forEach((b) => b.addEventListener('click', () => { root.dataset.cur = b.dataset.devCur; showDev(); history.replaceState(null, '', `?cur=${b.dataset.devCur}`); }, on));

  const dot = { x: -99, vx: 0, y: -99, vy: 0 }, lazy = { x: -99, vx: 0, y: -99, vy: 0 };
  let m = null, first = true, card = false, link = false, down = false;
  addEventListener('mousemove', (e) => {
    m = { x: e.clientX, y: e.clientY };
    if (first) { dot.x = lazy.x = m.x; dot.y = lazy.y = m.y; first = false; }
  }, on);
  document.addEventListener('mouseleave', () => { m = null; }, on);
  document.addEventListener('mouseover', (e) => {
    const t = e.target instanceof Element ? e.target : null, c = t?.closest('.card');
    card = !!c; link = !c && !!t?.closest('a, button');
    if (c) nameEl.textContent = c.dataset.name;
  }, on);
  addEventListener('mousedown', () => { down = true; }, on);
  addEventListener('mouseup', () => { down = false; }, on);

  const state = (x) => { x.classList.toggle('is-out', !m); x.classList.toggle('is-card', card); x.classList.toggle('is-link', link); x.classList.toggle('is-down', down); };
  const draw = () => {
    if (!fine.matches) return;
    if (m) {
      const v = root.dataset.cur;
      if (v === 'b') { dot.x = m.x; dot.y = m.y; }
      else { const k = v === 'a' ? 0.3 : 0.4; spring(dot, 'x', m.x, k, 0.55); spring(dot, 'y', m.y, k, 0.55); }
      spring(lazy, 'x', m.x, 0.13, 0.62); spring(lazy, 'y', m.y, 0.13, 0.62);
    }
    state(el); state(ring);
    el.style.transform = `translate(${dot.x.toFixed(1)}px, ${dot.y.toFixed(1)}px)`;
    ring.style.transform = `translate(${lazy.x.toFixed(1)}px, ${lazy.y.toFixed(1)}px)`;
  };
  return { draw };
};
