import { cycle, DEMOS, drawDemo, moment, MUSCLES } from './demos.js';
import { exercise } from './store.js';
import { icon, sheet } from './ui.js';

export const hasDemo = (id) => Object.hasOwn(DEMOS, id);

const list = (title, rows) => `<section class="tech"><h3>${title}</h3><ul>${rows.map((r) => `<li>${r}</li>`).join('')}</ul></section>`;
const names = (ids) => ids.map((m) => MUSCLES[m]).join(', ');

export function openDemo(id) {
  const demo = DEMOS[id], dark = matchMedia('(prefers-color-scheme: dark)');
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0, last = 0, frame = 0, shown = -1;

  const s = sheet(exercise(id).name, () => `
    <button class="stage" data-act="toggle" aria-label="Анимация: остановить или продолжить">
      <canvas></canvas><span class="play" hidden>${icon('play')}</span></button>
    <ol class="steps">${(demo.still ? demo.phases.slice(0, 1) : demo.phases).map(([, text]) => `<li>${text}</li>`).join('')}</ol>
    <dl class="worked"><div><dt class="main">Работают</dt><dd>${names(demo.primary)}</dd></div>
      ${demo.secondary.length ? `<div><dt>Помогают</dt><dd>${names(demo.secondary)}</dd></div>` : ''}</dl>
    ${list('Как делать', demo.cues)}${list('Частые ошибки', demo.mistakes)}
    ${demo.note ? `<p class="hint">${demo.note}</p>` : ''}
    <p class="hint">Если чувствуешь боль в суставе, остановись и уменьши вес.</p>`, {
    toggle() { playing = !playing; last = 0; update(); },
  }, { onClose() { cancelAnimationFrame(frame); removeEventListener('resize', fit); dark.removeEventListener('change', paint); } });

  const canvas = s.dlg.querySelector('canvas'), play = s.dlg.querySelector('.play'), steps = [...s.dlg.querySelectorAll('.steps li')];
  function paint() {
    const { k, phase } = moment(demo, time);
    drawDemo(canvas, demo, k, dark.matches);
    if (phase !== shown) { shown = phase; steps.forEach((li, i) => li.classList.toggle('now', steps.length === 1 || i === phase)); }
  }
  function fit() {
    const [, , w, h] = demo.box, ratio = Math.min(3, devicePixelRatio || 1);
    const width = Math.min(canvas.parentElement.clientWidth, (Math.min(innerHeight * 0.46, 400) * w) / h);
    if (!width) return;
    canvas.style.width = `${width}px`;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round((width * ratio * h) / w);
    paint();
  }
  function tick(now) {
    if (last) time = (time + Math.min(0.1, (now - last) / 1000)) % cycle(demo);
    last = now;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    play.hidden = playing;
    if (playing) frame = requestAnimationFrame(tick);
  }
  fit();
  addEventListener('resize', fit);
  dark.addEventListener('change', paint);
  update();
}
