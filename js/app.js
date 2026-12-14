import { GROUPS, SEEDS } from './exercises.js';
import * as L from './logic.js';
import { cleanData, fmt, plural } from './logic.js';
import { exercise, isOurKey, kindOf, load, newId, onSaveError, save, saveActive, store, targetOf } from './store.js';
import { ask, esc, icon, mount, sheet, toast } from './ui.js';
import { editProgram, newSet, setText, workoutEditor } from './editor.js';
import { keepAwake, shiftRest, startRest, stopRest, tick, unlockAudio } from './rest.js';
import { lineChart } from './chart.js';

const main = document.getElementById('main');
const tabs = document.getElementById('tabs');
const restBox = document.getElementById('rest');
const DAY = 864e5;
let tab = 'gym';
let memoOpen = false;

onSaveError(() => toast('Не удалось сохранить: на телефоне нет места. Сделай резервную копию.'));
load();

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const day = (t, opts = { weekday: 'short', day: 'numeric', month: 'long' }) => {
  const year = new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' };
  return new Date(t).toLocaleDateString('ru-RU', { ...opts, ...year });
};
const DM = { day: 'numeric', month: 'long' };
const ago = (t) => {
  const n = Math.round((L.dateToTime(L.localDate()) - L.dateToTime(L.localDate(t))) / DAY);
  return n <= 0 ? 'сегодня' : n === 1 ? 'вчера' : `${n} ${plural(n, 'день', 'дня', 'дней')} назад`;
};
const minutes = (wk) => Math.max(1, Math.round((wk.finishedAt - wk.startedAt) / 60e3));
const setCount = (wk) => wk.items.reduce((n, i) => n + i.sets.filter((s) => s.done).length, 0);
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), 1)}`;

// ---------- Тренировка ----------
const editor = workoutEditor({
  get: () => store.active,
  changed: saveActive,
  render: () => render(),
  live: true,
  onCheck(rest) { unlockAudio(); startRest(rest); tick(restBox); },
});

function startWorkout(name, items, programId = null) {
  store.active = { id: newId(), name, programId, startedAt: Date.now(), finishedAt: Date.now(), items, rest: null };
  saveActive();
  navigator.storage?.persist?.();
  keepAwake(true);
  go('gym');
}

async function canStart() {
  if (!store.active) return true;
  if (await ask('Тренировка уже идёт', `Сначала заверши «${store.active.name}».`, 'Перейти к ней')) go('gym');
  return false;
}

function weekStrip() {
  const start = L.weekStart(Date.now()), today = L.localDate(), d0 = new Date(start);
  const days = new Set(store.data.workouts.map((w) => L.localDate(w.startedAt)));
  const cells = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((name, i) => {
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), key = L.localDate(d);
    return `<li class="${days.has(key) ? 'on' : ''} ${key === today ? 'today' : ''}"><span>${name}</span><b>${d.getDate()}</b>${days.has(key) ? '<span class="sr">была тренировка</span>' : ''}</li>`;
  }).join('');
  const n = store.data.workouts.filter((w) => w.startedAt >= start).length;
  return `<section class="week"><p>${n ? `На этой неделе <b>${n} ${plural(n, 'тренировка', 'тренировки', 'тренировок')}</b>` : 'На этой неделе тренировок ещё не было'}</p><ol>${cells}</ol></section>`;
}

function notices() {
  if (store.problem) return `<div class="notice bad"><p>${esc(store.problem)}</p></div>`;
  if (isIos && !standalone) return '<div class="notice"><p><b>Сначала установи на телефон.</b> В Safari нажми «Поделиться», затем «На экран „Домой“». Записи из Safari в установленное приложение не переносятся.</p></div>';
  const since = store.data.workouts.filter((w) => w.finishedAt > store.data.lastBackup).length;
  if (since >= 8) return `<div class="notice"><p>${since} ${plural(since, 'тренировка', 'тренировки', 'тренировок')} без резервной копии.</p><button class="btn small" data-act="backup">Сохранить копию</button></div>`;
  return '';
}

const stat = (label, value, small) => `<div><span>${label}</span><b>${value}</b>${small ? `<small>${small}</small>` : ''}</div>`;

const screens = {
  gym() {
    const wk = store.active;
    if (wk) {
      const note = store.data.programs.find((p) => p.id === wk.programId)?.note;
      return `<header class="top live"><div><h1>${esc(wk.name)}</h1><p><time id="elapsed"></time></p></div>
          <button class="btn primary small" data-act="finish">Завершить</button></header>
        ${note ? `<details class="card memo" ${memoOpen ? 'open' : ''}><summary>Как заниматься</summary><p>${esc(note)}</p></details>` : ''}
        ${editor.html()}<button class="btn danger quiet" data-act="discard">Отменить тренировку</button>`;
    }
    const programs = store.data.programs.map((p) => {
      const last = store.data.workouts.findLast((w) => w.programId === p.id);
      return `<article class="card program"><button class="open" data-act="editProgram" data-id="${esc(p.id)}" aria-label="Изменить программу ${esc(p.name)}">
          <h3>${esc(p.name)}</h3><p>${p.items.map((i) => esc(exercise(i.exId).name)).join(', ')}</p>
          <p class="when">${last ? `Последний раз ${ago(last.startedAt)}` : 'Ещё не было'}</p></button>
        <button class="btn primary small" data-act="start" data-id="${esc(p.id)}" aria-label="Начать: ${esc(p.name)}">Начать</button></article>`;
    }).join('');
    return `<header class="top"><h1>Качка</h1><button class="round" data-act="settings" aria-label="Настройки">${icon('gear')}</button></header>
      ${notices()}${weekStrip()}
      <div class="h2row"><h2>Программы</h2><button class="btn quiet small" data-act="newProgram">${icon('plus')} Новая</button></div>
      ${programs || '<p class="empty">Собери программу из упражнений, которые делаешь постоянно.</p>'}
      <button class="btn" data-act="free">Тренировка без программы</button>`;
  },

  history() {
    let month = '';
    const rows = store.data.workouts.toReversed().map((wk) => {
      const m = new Date(wk.startedAt).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', '');
      const head = m === month ? '' : `<h2 class="month">${m}</h2>`;
      month = m;
      const vol = L.workoutVolume(wk, kindOf), records = L.recordsIn(wk, store.data.workouts, kindOf).size;
      return `${head}<button class="card hist" data-act="workout" data-id="${esc(wk.id)}">
        <span class="hist-head"><b>${esc(wk.name)}</b>${records ? `<em>${records} ${plural(records, 'рекорд', 'рекорда', 'рекордов')}</em>` : ''}</span>
        <span>${day(wk.startedAt)}, ${minutes(wk)} мин${vol ? `, ${fmt(vol, 0)} кг` : ''}</span>
        <span class="dim">${wk.items.map((i) => esc(exercise(i.exId).name)).join(', ')}</span></button>`;
    }).join('');
    return `<header class="top"><h1>История</h1></header>${rows || '<p class="empty">Заверши первую тренировку, и она появится здесь.</p>'}`;
  },

  progress() {
    const ids = trainedIds();
    if (!ids.length) return '<header class="top"><h1>Прогресс</h1></header><p class="empty">После первой тренировки здесь появятся графики и рекорды по каждому упражнению.</p>';
    const { ex, metric, metrics, points, sessions } = progressData(ids);
    const best = points.reduce((a, b) => (b.v > a.v ? b : a), points[0]);
    const diff = points.length > 1 ? points.at(-1).v - points[0].v : null;
    return `<header class="top"><h1>Прогресс</h1></header>
      <label class="field">Упражнение<select data-change="exercise" data-key="ex">${ids.map((id) => `<option value="${esc(id)}" ${id === ex.id ? 'selected' : ''}>${esc(exercise(id).name)}</option>`).join('')}</select></label>
      <div class="seg" role="group" aria-label="Показатель">${metrics.map((m) => `<button data-act="metric" data-id="${m.id}" data-key="me${m.id}" aria-pressed="${m.id === metric.id}">${m.name}</button>`).join('')}</div>
      <section class="card">
        ${points.length ? `<div class="stats">${stat('Лучший результат', metric.format(best.v), day(best.t, DM))}
          ${stat('Изменение', diff == null ? '—' : metric.format(diff, true), diff == null ? 'нужна вторая тренировка' : `с ${day(points[0].t, DM)}`)}</div>
          <div class="chart" id="chart"></div>` : '<p class="empty">За этот период записей нет.</p>'}
        ${rangeButtons('range')}</section>
      ${metric.hint ? `<p class="hint">${metric.hint}</p>` : ''}
      ${sessions.length ? `<h2>Подходы</h2><section class="card list">${sessions.toReversed().map((s) => `<button data-act="workout" data-id="${esc(s.workout.id)}">
        <span>${day(s.t, { day: 'numeric', month: 'short' })}</span><b>${s.sets.map((x) => esc(setText(x, ex.kind))).join(', ')}</b></button>`).join('')}</section>` : ''}`;
  },

  body() {
    const all = store.data.body, last = all.at(-1), points = bodyPoints();
    const diff = points.length > 1 ? points.at(-1).v - points[0].v : null;
    return `<header class="top"><h1>Вес тела</h1></header>
      <form class="card weigh" data-submit="weigh"><label class="field">Вес, кг<input class="num" name="kg" inputmode="decimal" autocomplete="off" placeholder="${last ? fmt(last.kg) : '75'}"></label>
        <label class="field">Дата<input type="date" name="date" required value="${L.localDate()}" max="${L.localDate()}"></label>
        <button class="btn primary">Записать</button></form>
      ${last ? `<section class="card">${points.length ? `<div class="stats">${stat('Сейчас', `${fmt(last.kg)} кг`, day(L.dateToTime(last.date), DM))}
          ${stat('Изменение', diff == null ? '—' : `${signed(diff)} кг`, diff == null ? 'нужна вторая запись' : `с ${day(points[0].t, DM)}`)}</div>
        <div class="chart" id="chart"></div>` : '<p class="empty">За этот период записей нет.</p>'}${rangeButtons('bodyRange')}</section>
        <h2>Записи</h2><section class="card list">${all.toReversed().map((b) => `<div><span>${day(L.dateToTime(b.date), DM)}</span><b>${fmt(b.kg)} кг</b>
          <button class="round" data-act="delWeight" data-id="${b.date}" aria-label="Удалить запись за ${day(L.dateToTime(b.date), DM)}">${icon('close')}</button></div>`).join('')}</section>`
        : '<p class="empty">Взвешивайся в одно и то же время, например утром: так график будет честнее.</p>'}`;
  },
};

// ---------- Прогресс ----------
const prefs = { exId: null, metric: null, range: 'all', bodyRange: 'all' };
const RANGES = { 90: '3 месяца', 365: 'Год', all: 'Всё время' };
const inRange = (points, range) => (range === 'all' ? points : points.filter((p) => p.t >= Date.now() - range * DAY));
const bodyPoints = () => inRange(store.data.body.map((b) => ({ t: L.dateToTime(b.date), v: b.kg })), prefs.bodyRange);
const rangeButtons = (key) => `<div class="seg" role="group" aria-label="Период">${['90', '365', 'all'].map((id) =>
  `<button data-act="range" data-for="${key}" data-id="${id}" data-key="ra${id}" aria-pressed="${prefs[key] === id}">${RANGES[id]}</button>`).join('')}</div>`;

const kg = (v, delta) => `${delta ? signed(v) : fmt(v, 1)} кг`;
const times = (v, delta) => (delta ? signed(v) : fmt(v, 0));
const seconds = (v, delta) => `${times(v, delta)} с`;
const METRICS = {
  weight: [
    { id: 'w', name: 'Вес', format: kg },
    { id: 'e1', name: '1ПМ', format: kg, hint: '1ПМ — примерный максимум на один раз. Считается по формуле Эпли из веса и повторов, точнее всего до 10 повторов.' },
    { id: 'vol', name: 'Объём', format: (v, d) => `${d ? signed(Math.round(v)) : fmt(v, 0)} кг`, hint: 'Объём — сумма «вес × повторы» по всем рабочим подходам за тренировку.' },
  ],
  body: [
    { id: 'r', name: 'За подход', format: times },
    { id: 'reps', name: 'За тренировку', format: times },
    { id: 'w', name: 'Доп. вес', format: kg },
  ],
  time: [{ id: 'r', name: 'За подход', format: seconds }, { id: 'reps', name: 'За тренировку', format: seconds }],
};

function trainedIds() {
  const ids = new Set();
  for (const wk of store.data.workouts.toReversed()) for (const i of wk.items) if (L.workSets(i).length) ids.add(i.exId);
  return [...ids];
}
function progressData(ids) {
  const ex = exercise(ids.includes(prefs.exId) ? prefs.exId : ids[0]);
  const metrics = METRICS[ex.kind], metric = metrics.find((m) => m.id === prefs.metric) || metrics[0];
  const sessions = inRange(L.sessionsOf(store.data.workouts, ex.id), prefs.range);
  return { ex, metrics, metric, sessions, points: sessions.map((s) => ({ t: s.t, v: s.stats[metric.id] })) };
}

function drawChart() {
  const host = document.getElementById('chart');
  if (!host) return;
  if (tab === 'body') return lineChart(host, bodyPoints(), { label: 'Вес тела', format: kg });
  const { ex, metric, points } = progressData(trainedIds());
  lineChart(host, points, { label: `${ex.name}, ${metric.name}`, format: metric.format });
}

// ---------- Просмотр и правка старой тренировки ----------
const summary = (wk) => `<p class="when">${day(wk.startedAt, { weekday: 'long', ...DM })}</p>
  <div class="stats three">${stat('Время', `${minutes(wk)} мин`)}${stat('Подходы', setCount(wk))}${stat('Объём', `${fmt(L.workoutVolume(wk, kindOf), 0)} кг`)}</div>`;

function openWorkout(id) {
  const find = () => store.data.workouts.find((w) => w.id === id);
  const s = sheet(find().name, () => {
    const wk = find(), records = L.recordsIn(wk, store.data.workouts, kindOf);
    return `${summary(wk)}
      ${wk.items.map((i) => `<section class="done-ex"><h3>${esc(exercise(i.exId).name)}</h3><ul>${i.sets.map((x) =>
        `<li class="${x.warm ? 'dim' : ''}">${esc(setText(x, kindOf(i.exId)))}${x.warm ? ' разминка' : ''}${records.has(x) ? ' <em>рекорд</em>' : ''}</li>`).join('')}</ul></section>`).join('')}
      <div class="stack"><button class="btn primary" data-act="repeat">Повторить</button>
        <button class="btn" data-act="edit">Изменить</button>
        <button class="btn" data-act="toProgram">Сделать программой</button>
        <button class="btn danger" data-act="del">Удалить</button></div>`;
  }, {
    async repeat() {
      const wk = find();
      s.close();
      if (!(await canStart())) return;
      startWorkout(wk.name, wk.items.map((i) => ({ exId: i.exId, sets: i.sets.map((x) => ({ ...newSet(), warm: x.warm })) })), wk.programId);
    },
    edit() { s.close(); editWorkout(find(), () => { render(); openWorkout(id); }); },
    toProgram() {
      const wk = find();
      s.close();
      editProgram({ id: newId(), name: wk.name, note: '', items: wk.items.map((i) => ({ exId: i.exId, sets: Math.min(20, L.workSets(i).length || 1), reps: targetOf(wk, i.exId)?.reps ?? null, rest: targetOf(wk, i.exId)?.rest ?? null })) },
        () => { go('gym'); toast('Программа сохранена'); });
    },
    async del() {
      if (!(await ask('Удалить тренировку?', 'Её подходы пропадут из графиков и рекордов. Вернуть не получится.', 'Удалить', { danger: true }))) return;
      store.data.workouts = store.data.workouts.filter((w) => w.id !== id);
      save(); s.close(); render();
    },
  });
}

function editWorkout(source, done) {
  const wk = structuredClone(source);
  const ed = workoutEditor({ get: () => wk, changed() {}, render: () => s.render(), live: false });
  const s = sheet('Правка тренировки', () => `<label class="field">Название<input data-input="name" data-key="name" maxlength="60" value="${esc(wk.name)}" autocomplete="off"></label>
    <label class="field">Дата<input type="date" data-change="date" value="${L.localDate(wk.startedAt)}" max="${L.localDate()}"></label>
    ${ed.html()}<div class="sticky"><button class="btn primary" data-act="save">Сохранить</button></div>`, {
    ...ed.handlers,
    name(el) { wk.name = el.value; },
    date(el) {
      if (!el.value || el.value > L.localDate()) return;
      const shift = L.dateToTime(el.value) - L.dateToTime(L.localDate(wk.startedAt));
      wk.startedAt += shift;
      wk.finishedAt += shift;
      s.render();
    },
    save() {
      const clean = L.finishWorkout(wk, wk.finishedAt);
      if (!clean.items.length) return toast('Отметь хотя бы один подход галочкой');
      clean.name = wk.name.trim() || source.name;
      clean.finishedAt = wk.finishedAt;
      store.data.workouts = store.data.workouts.map((w) => (w.id === wk.id ? clean : w)).sort((a, b) => a.startedAt - b.startedAt);
      save(); s.close(); done();
    },
  });
}

// ---------- Настройки и резервная копия ----------
async function backup() {
  const stamp = Date.now(), name = `kachka-${L.localDate()}.json`;
  const file = new File([JSON.stringify({ app: 'kachka', ...store.data, lastBackup: stamp })], name, { type: 'application/json' });
  if (isIos && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (e) { if (e.name !== 'AbortError') toast('Не удалось сохранить копию'); return; }
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  }
  store.data.lastBackup = stamp;
  save();
  toast('Копия готова');
  render();
}

async function restore(file, close) {
  let data = null;
  try { data = cleanData(JSON.parse(await file.text()), GROUPS); } catch {}
  if (!data) return toast('Это не копия «Качки». Нужен файл kachka-….json');
  L.applySeeds(data, SEEDS);
  const word = (x) => `${x} ${plural(x, 'тренировка', 'тренировки', 'тренировок')}`;
  const now = store.data.workouts.length;
  if (!(await ask('Заменить данные?', `В копии ${word(data.workouts.length)}, сейчас на телефоне ${word(now)}. Всё, что есть сейчас, заменится данными из копии.`, 'Заменить', { danger: now > 0 }))) return;
  const old = store.data;
  store.data = data;
  if (!save()) { store.data = old; return; }
  store.problem = null;
  close();
  render();
  toast('Данные восстановлены');
}

function settings() {
  const set = store.data.settings;
  const option = (v, cur, text) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${text}</option>`;
  const choices = (list, cur) => [...new Set([...list, cur])].sort((a, b) => a - b);
  const s = sheet('Настройки', () => `
    <label class="line">Отдых между подходами<select data-change="rest">${choices([0, 45, 60, 90, 120, 150, 180, 240, 300], set.rest).map((v) => option(v, set.rest, v ? L.fmtDuration(v * 1000) : 'Выключен')).join('')}</select></label>
    <label class="line">Вес грифа<select data-change="barKg">${choices([7, 10, 15, 20], set.barKg).map((v) => option(v, set.barKg, `${fmt(v)} кг`)).join('')}</select></label>
    <label class="line">Звук после отдыха<input type="checkbox" class="switch" data-change="sound" ${set.sound ? 'checked' : ''}></label>
    <label class="line">Не гасить экран на тренировке<input type="checkbox" class="switch" data-change="awake" ${set.awake ? 'checked' : ''}></label>
    <h3>Резервная копия</h3>
    <p class="hint">Все записи хранятся только на этом телефоне. Если удалить приложение, они пропадут. ${store.data.lastBackup ? `Последняя копия: ${ago(store.data.lastBackup)}.` : 'Копий ещё не было.'}</p>
    <div class="stack"><button class="btn primary" data-act="backup">Сохранить копию</button>
      <label class="btn">Восстановить из копии<input type="file" class="sr" accept=".json,application/json" data-change="file"></label></div>`, {
    rest(el) { set.rest = Number(el.value); save(); },
    barKg(el) { set.barKg = Number(el.value); save(); },
    sound(el) { set.sound = el.checked; save(); },
    awake(el) { set.awake = el.checked; save(); keepAwake(); },
    backup,
    file(el) { const f = el.files[0]; el.value = ''; if (f) restore(f, s.close); },
  }, { onClose: () => render() });
}

// ---------- Общие обработчики ----------
const render = mount(main, () => screens[tab](), {
  ...editor.handlers,
  settings, backup,
  newProgram: () => editProgram(null, render),
  editProgram: (el) => editProgram(store.data.programs.find((p) => p.id === el.dataset.id), render),
  start(el) {
    const p = store.data.programs.find((x) => x.id === el.dataset.id);
    startWorkout(p.name, p.items.map((i) => ({ exId: i.exId, sets: Array.from({ length: i.sets }, newSet) })), p.id);
  },
  free() { startWorkout('Тренировка', []); editor.handlers.addExercise(); },
  async finish() {
    const wk = store.active, done = setCount(wk), left = wk.items.reduce((n, i) => n + i.sets.length, 0) - done;
    if (!done) return toast('Отметь галочкой хотя бы один подход');
    if (left && !(await ask('Завершить тренировку?', `Не отмечено галочкой подходов: ${left}. Они не сохранятся.`, 'Завершить', { no: 'Продолжить' }))) return;
    const result = L.finishWorkout(wk);
    store.data.workouts.push(result);
    if (!save()) { store.data.workouts.pop(); return; }
    endActive();
    const records = L.recordsIn(result, store.data.workouts, kindOf);
    const names = [...new Set(result.items.filter((i) => i.sets.some((x) => records.has(x))).map((i) => exercise(i.exId).name))];
    const s = sheet('Тренировка записана', () => `${summary(result)}
      ${names.length ? `<div class="records"><h3>Новые рекорды</h3><ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
      <div class="stack"><button class="btn primary" data-act="ok">Готово</button></div>`, { ok: () => s.close() }, { small: true });
  },
  async discard() {
    if (setCount(store.active) && !(await ask('Отменить тренировку?', 'Отмеченные подходы не сохранятся.', 'Отменить тренировку', { danger: true, no: 'Продолжить' }))) return;
    endActive();
  },
  workout: (el) => openWorkout(el.dataset.id),
  exercise(el) { prefs.exId = el.value; render(); },
  metric(el) { prefs.metric = el.dataset.id; render(); },
  range(el) { prefs[el.dataset.for] = el.dataset.id; render(); },
  weigh(form) {
    const f = new FormData(form), value = L.parseNum(f.get('kg')), date = f.get('date');
    if (!value || value < 20 || value > 400) return toast('Впиши вес числом, например 75,4');
    if (date > L.localDate()) return toast('Эта дата ещё не наступила');
    store.data.body = [...store.data.body.filter((b) => b.date !== date), { date, kg: value }].sort((a, b) => (a.date < b.date ? -1 : 1));
    save(); render(); toast('Записано');
  },
  async delWeight(el) {
    const { id } = el.dataset;
    if (!(await ask('Удалить запись?', `Вес за ${day(L.dateToTime(id), DM)}.`, 'Удалить', { danger: true }))) return;
    store.data.body = store.data.body.filter((b) => b.date !== id);
    save(); render();
  },
  rendered() { drawChart(); elapsed(); },
});

function endActive() {
  store.active = null;
  saveActive();
  keepAwake(false);
  tick(restBox);
  go('gym');
}

function go(next) {
  tab = next;
  for (const b of tabs.children) {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  render();
  scrollTo(0, 0);
}

function elapsed() {
  const el = document.getElementById('elapsed');
  if (el && store.active) el.textContent = L.fmtDuration(Date.now() - store.active.startedAt);
}

for (const b of tabs.children) {
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.tab));
  b.onclick = () => go(b.dataset.tab);
}
restBox.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  if (b.dataset.add) shiftRest(Number(b.dataset.add)); else stopRest();
  tick(restBox);
});
setInterval(() => { elapsed(); tick(restBox); }, 500);
document.addEventListener('visibilitychange', () => { keepAwake(); elapsed(); tick(restBox); });
addEventListener('resize', drawChart);
main.addEventListener('toggle', (ev) => { if (ev.target.matches('.memo')) memoOpen = ev.target.open; }, true);
addEventListener('storage', (ev) => { if (isOurKey(ev.key)) { load(); render(); } });

keepAwake(!!store.active);
tick(restBox);
go('gym');

// ---------- Офлайн и обновления ----------
// На localhost офлайн-кэш выключен, чтобы видеть свежий код. Проверить его можно с ?sw в адресе
const dev = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('sw');
if ('serviceWorker' in navigator && !dev) {
  const container = navigator.serviceWorker, had = !!container.controller;
  if (had) container.addEventListener('controllerchange', () => location.reload(), { once: true });
  const reg = await container.register('sw.js').catch(() => null);
  if (reg) {
    const offer = (worker) => toast('Вышло обновление', { label: 'Обновить', run: () => worker.postMessage('activate') });
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && container.controller) offer(w); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }
}
