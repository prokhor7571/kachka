import { fmt } from './logic.js';
import { esc } from './ui.js';

const niceStep = (span, count) => {
  const raw = span / count, pow = 10 ** Math.floor(Math.log10(raw)), n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
};
const shortDate = (t) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
const fullDate = (t) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

// Линейный график одного показателя. series: [{ name, cls, points: [{ t, v }] }], точки по возрастанию времени
export function lineChart(host, series, { label, format = (v) => fmt(v, 1) }) {
  const W = host.clientWidth, H = 210;
  const points = series.flatMap((s) => s.points.map((p) => ({ ...p, s })));
  if (!W || !points.length) return;
  const min = Math.min(...points.map((p) => p.v)), max = Math.max(...points.map((p) => p.v));
  const span = max - min || Math.max(max * 0.1, 1);
  const step = niceStep(span * 1.2, 4);
  const lo = Math.max(0, Math.floor((min - span * 0.1) / step) * step);
  const hi = Math.ceil((max + span * 0.1) / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 1e6; v += step) ticks.push(v);
  const left = 12 + 7.5 * Math.max(...ticks.map((v) => fmt(v, 2).length)), right = 14, top = 12, bottom = 26;
  const t0 = Math.min(...points.map((p) => p.t)), t1 = Math.max(...points.map((p) => p.t));
  const x = (t) => (t1 === t0 ? (left + W - right) / 2 : left + ((t - t0) / (t1 - t0)) * (W - left - right));
  const y = (v) => top + (1 - (v - lo) / (hi - lo)) * (H - top - bottom);
  const base = y(lo);
  const draw = ({ cls = '', points: list }) => `${list.length > 1 ? `<path class="line ${cls}" d="${list.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('')}"/>` : ''}
      ${(list.length <= 20 ? list : list.slice(-1)).map((p) => `<circle class="dot ${cls}" cx="${x(p.t)}" cy="${y(p.v)}" r="4"/>`).join('')}`;
  const about = ({ name, points: list }) => `${name ? `${name} ` : ''}от ${format(list[0].v)} до ${format(list.at(-1).v)}, записей: ${list.length}`;

  host.innerHTML = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
      aria-label="${esc(`${label}: ${series.filter((s) => s.points.length).map(about).join('; ')}`)}">
      ${ticks.map((v) => `<line class="grid" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/>
        <text class="tick" x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v, 2)}</text>`).join('')}
      ${series.toReversed().map(draw).join('')}
      ${t1 === t0
        ? `<text class="tick" x="${x(t0)}" y="${H - 6}" text-anchor="middle">${shortDate(t0)}</text>`
        : `<text class="tick" x="${left}" y="${H - 6}">${shortDate(t0)}</text>
           <text class="tick" x="${W - right}" y="${H - 6}" text-anchor="end">${shortDate(t1)}</text>`}
      <g class="cursor" hidden><line y1="${top}" y2="${base}"/><circle class="dot" r="6"/></g>
    </svg>
    <div class="tip" hidden><b></b><span></span></div>`;

  const cursor = host.querySelector('.cursor'), tip = host.querySelector('.tip');
  cursor.style.display = 'none';
  const show = (ev) => {
    const rect = host.getBoundingClientRect(), px = ev.clientX - rect.left, py = ev.clientY - rect.top;
    // Высота важна, только когда линий несколько: по ней видно, какую хотели нажать
    const far = (p) => Math.abs(x(p.t) - px) + (series.length > 1 ? Math.abs(y(p.v) - py) * 0.5 : 0);
    const p = points.reduce((a, b) => (far(b) < far(a) ? b : a));
    const cx = x(p.t), cy = y(p.v);
    cursor.style.display = '';
    cursor.firstElementChild.setAttribute('x1', cx);
    cursor.firstElementChild.setAttribute('x2', cx);
    cursor.lastElementChild.setAttribute('class', `dot ${p.s.cls || ''}`);
    cursor.lastElementChild.setAttribute('cx', cx);
    cursor.lastElementChild.setAttribute('cy', cy);
    tip.hidden = false;
    tip.firstElementChild.textContent = format(p.v);
    tip.lastElementChild.textContent = p.s.name ? `${p.s.name}, ${fullDate(p.t)}` : fullDate(p.t);
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(0, Math.min(W - w, cx - w / 2))}px`;
    tip.style.top = `${cy - h - 14 > 0 ? cy - h - 14 : cy + 14}px`;
  };
  const hide = () => { cursor.style.display = 'none'; tip.hidden = true; };
  const svg = host.querySelector('svg');
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
}
