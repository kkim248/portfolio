// The custom cursor (2026-12-03), desktop with a mouse only; touch screens keep theirs. A small ink dot that trails
// the pointer a touch, swells softly over links and opens into "View Moober" over a cover (it replaces the "View"
// pill that used to follow the pointer). Its looks are in reel.css; it is drawn from reel.js's one loop.

const spring = (s, key, target, k, damp) => { s['v' + key] += (target - s[key]) * k; s['v' + key] *= damp; s[key] += s['v' + key]; };

export const startCursor = ({ root, signal }) => {
  const el = document.querySelector('[data-cur]');
  if (!el) return null;
  const nameEl = el.querySelector('[data-cur-name]');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const on = { signal };
  const use = () => root.classList.toggle('has-cur', fine.matches);
  use(); fine.addEventListener('change', use, on);

  const dot = { x: -99, vx: 0, y: -99, vy: 0 };
  let m = null, first = true, card = false, link = false, down = false;
  addEventListener('mousemove', (e) => {
    m = { x: e.clientX, y: e.clientY };
    if (first) { dot.x = m.x; dot.y = m.y; first = false; }
  }, on);
  document.addEventListener('mouseleave', () => { m = null; }, on);
  document.addEventListener('mouseover', (e) => {
    const t = e.target instanceof Element ? e.target : null, c = t?.closest('.card');
    card = !!c; link = !c && !!t?.closest('a, button, [data-pk]');   // the margin characters can be grabbed
    if (c) nameEl.textContent = c.dataset.name;
  }, on);
  addEventListener('mousedown', () => { down = true; }, on);
  addEventListener('mouseup', () => { down = false; }, on);

  const draw = () => {
    if (!fine.matches) return;
    if (m) { spring(dot, 'x', m.x, 0.3, 0.55); spring(dot, 'y', m.y, 0.3, 0.55); }
    el.classList.toggle('is-out', !m); el.classList.toggle('is-card', card); el.classList.toggle('is-link', link); el.classList.toggle('is-down', down);
    el.style.transform = `translate(${dot.x.toFixed(1)}px, ${dot.y.toFixed(1)}px)`;
  };
  return { draw };
};
