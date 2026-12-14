import { fmtDuration } from './logic.js';
import { saveActive, store } from './store.js';

// Таймер хранит время окончания, поэтому после разблокировки телефона показывает верное значение
let audio, wakeLock, wanted = false;

export function unlockAudio() {
  if (!store.data.settings.sound) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // не глушить музыку
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume();
  } catch {}
}

function signal() {
  navigator.vibrate?.([200, 100, 200]);
  if (!store.data.settings.sound || audio?.state !== 'running') return;
  [0, 0.25, 0.5].forEach((delay, i) => {
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + delay;
    osc.frequency.value = i === 2 ? 1175 : 880;
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  });
}

// own — отдых из программы; выключенный в настройках таймер он не включает
export function startRest(own) {
  const sec = store.data.settings.rest && (own || store.data.settings.rest);
  store.active.rest = sec ? Date.now() + sec * 1000 : null;
}
export function shiftRest(sec) {
  if (!store.active?.rest) return;
  store.active.rest = Math.max(Date.now(), store.active.rest) + sec * 1000;
  saveActive();
}
export function stopRest() { if (store.active) { store.active.rest = null; saveActive(); } }

export function tick(box) {
  const end = store.active?.rest;
  box.hidden = !end;
  document.body.classList.toggle('resting', !!end);
  if (!end) return;
  const left = end - Date.now();
  box.classList.toggle('over', left <= 0);
  box.querySelector('.rest-time').textContent = left > 0 ? fmtDuration(left + 999) : 'Пора!';
  box.querySelector('.rest-label').textContent = left > 0 ? 'Отдых' : 'Отдых окончен';
  if (left <= 0 && !box.dataset.rung) { box.dataset.rung = '1'; if (left > -3000) signal(); }
  if (left > 0) delete box.dataset.rung;
  if (left < -60e3) stopRest();
}

// Не гасить экран во время тренировки
export async function keepAwake(on = wanted) {
  wanted = on;
  const need = wanted && store.data.settings.awake && document.visibilityState === 'visible';
  if (!need) { const old = wakeLock; wakeLock = null; await old?.release().catch(() => {}); return; }
  if (wakeLock && !wakeLock.released) return;
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
}
