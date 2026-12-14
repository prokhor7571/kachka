import { GROUPS } from './exercises.js';
import { fmt, fmtDuration, lastSets, parseNum, parseReps, plateText, platesFor, readyForMore, recordsIn, repsText, suggest } from './logic.js';
import { allExercises, exercise, kindOf, newId, save, store, targetOf } from './store.js';
import { ask, esc, icon, sheet, toast } from './ui.js';
import { hasDemo, openDemo } from './demo-view.js';

export const newSet = () => ({ w: null, r: null, warm: false, done: false, doneAt: null });
const show = (n) => (n == null ? '' : fmt(n).replace(/\s/g, ''));

export const setText = (s, kind) => {
  if (kind === 'time') return `${fmt(s.r)} с`;
  if (kind === 'body') return s.w ? `${fmt(s.r)} (+${fmt(s.w)} кг)` : fmt(s.r);
  return `${fmt(s.w || 0)} × ${fmt(s.r)}`;
};

// ---- блины на грифе ----
const PLATE_CLASS = { 25: 'p25', 20: 'p20', 15: 'p15', 10: 'p10', 5: 'p5', 2.5: 'p2', 1.25: 'p1' };
function platesHtml(kg) {
  const bar = store.data.settings.barKg;
  const load = kg == null ? null : platesFor(kg, bar);
  if (!load) return '';
  const drawn = load.plates.map((p) => `<i class="${PLATE_CLASS[p]}"></i>`).join('');
  return `<span class="bar" aria-hidden="true">${drawn}</span><span>${esc(plateText(load, bar))}</span>`;
}

// Редактор тренировки: и для текущей, и для правки старой.
// opts: { get, changed, render, onCheck, live }
export function workoutEditor({ get, changed, render, onCheck, live }) {
  const previous = (wk, exId) => lastSets(store.data.workouts.filter((w) => w.id !== wk.id), exId, wk.startedAt);
  const at = (el) => {
    const wk = get(), i = Number(el.closest('[data-item]').dataset.item);
    const row = el.closest('[data-set]');
    const s = row ? Number(row.dataset.set) : -1;
    return { wk, i, s, item: wk.items[i], set: wk.items[i].sets[s] };
  };
  const update = () => { changed(); render(); };
  const currentWeight = (item, prev) => {
    const i = item.sets.findIndex((s) => !s.done);
    if (i < 0) return item.sets.at(-1)?.w ?? null;
    return item.sets[i].w ?? suggest(item, i, prev).w;
  };

  const itemHtml = (wk, item, i, records) => {
    const ex = exercise(item.exId), prev = previous(wk, item.exId);
    const note = store.data.notes[item.exId], target = targetOf(wk, item.exId);
    const goal = [target?.reps && `${target.sets} × ${repsText(target.reps)}${ex.kind === 'time' ? ' с' : ''}`, target?.rest && `отдых ${fmtDuration(target.rest * 1000)}`].filter(Boolean).join(', ');
    const second = ex.kind === 'time' ? 'Секунды' : 'Повторы';
    const first = ex.kind === 'weight' ? 'Вес, кг' : '+ Вес, кг';
    let n = 0;
    return `<section class="card exercise ${ex.kind}" data-item="${i}">
      <header><h3>${esc(ex.name)}</h3>
        <button class="round" data-act="itemMenu" data-key="m${i}" aria-label="Действия: ${esc(ex.name)}">${icon('more')}</button></header>
      ${goal || hasDemo(ex.id) ? `<div class="goal"><span>${goal}</span>${hasDemo(ex.id) ? `<button class="demo-link" data-act="demo" data-key="v${i}" aria-label="Техника: ${esc(ex.name)}">${icon('play')} Техника</button>` : ''}</div>` : ''}
      ${live && ex.kind === 'weight' && readyForMore(target, prev) ? '<p class="more">В прошлый раз взят верх диапазона во всех подходах. Добавь 1–2,5 кг.</p>' : ''}
      ${note ? `<p class="note">${esc(note)}</p>` : ''}
      ${ex.bar ? `<div class="plates">${platesHtml(currentWeight(item, prev))}</div>` : ''}
      <div class="set head" aria-hidden="true"><span></span><span>Было</span>${ex.kind === 'time' ? '' : `<span>${first}</span>`}<span>${second}</span><span></span></div>
      ${item.sets.map((s, j) => {
        const name = s.warm ? 'Р' : String(++n);
        const hint = suggest(item, j, prev);
        const same = prev.filter((p) => p.warm === s.warm)[item.sets.slice(0, j).filter((x) => x.warm === s.warm).length];
        const rec = records.get(s);
        return `<div class="set ${s.done ? 'done' : ''}" data-set="${j}">
          <button class="idx ${s.warm ? 'warm' : ''}" data-act="setMenu" data-key="i${i}-${j}" aria-label="Подход ${j + 1}: действия">${name}</button>
          <span class="prev">${rec ? `<em>${{ w: 'Рекорд веса', e1: 'Рекорд 1ПМ', r: 'Рекорд' }[rec]}</em>` : same ? esc(setText(same, ex.kind)) : '—'}</span>
          ${ex.kind === 'time' ? '' : `<input class="num" inputmode="decimal" autocomplete="off" data-input="w" data-key="w${i}-${j}" aria-label="${first}, подход ${j + 1}" value="${show(s.w)}" placeholder="${show(hint.w) || (ex.kind === 'body' ? '0' : '')}">`}
          <input class="num" inputmode="numeric" autocomplete="off" data-input="r" data-key="r${i}-${j}" aria-label="${second}, подход ${j + 1}" value="${show(s.r)}" placeholder="${show(hint.r)}">
          <button class="check" data-act="check" data-key="c${i}-${j}" aria-pressed="${s.done}" aria-label="Подход ${j + 1} выполнен">${icon('check')}</button>
        </div>`;
      }).join('')}
      <button class="btn quiet" data-act="addSet" data-key="a${i}">${icon('plus')} Подход</button>
    </section>`;
  };

  const html = () => {
    const wk = get(), records = recordsIn(wk, store.data.workouts, kindOf);
    return wk.items.map((item, i) => itemHtml(wk, item, i, records)).join('')
      + `<button class="btn" data-act="addExercise">${icon('plus')} Добавить упражнение</button>`;
  };

  const typed = (field) => (el) => {
    const { wk, item, set } = at(el);
    set[field] = parseNum(el.value);
    if (field === 'r' && set.r != null) set.r = Math.round(set.r);
    el.classList.remove('bad');
    if (set.done && !set.r) { set.done = false; set.doneAt = null; el.closest('.set').classList.remove('done'); }
    const plates = el.closest('.exercise').querySelector('.plates');
    if (plates && field === 'w') plates.innerHTML = platesHtml(set.w ?? currentWeight(item, previous(wk, item.exId)));
    changed();
  };

  const handlers = {
    w: typed('w'),
    r: typed('r'),
    check(el) {
      const { wk, item, set, s } = at(el);
      if (set.done) { set.done = false; set.doneAt = null; return update(); }
      const hint = suggest(item, s, previous(wk, item.exId)), kind = kindOf(item.exId);
      const w = set.w ?? hint.w, r = set.r || hint.r;
      const missing = kind === 'weight' && w == null ? 'w' : !r ? 'r' : null;
      if (missing) {
        const input = el.closest('.set').querySelector(`[data-input="${missing}"]`);
        input.classList.add('bad');
        input.focus();
        return toast(missing === 'w' ? 'Впиши вес' : kind === 'time' ? 'Впиши секунды' : 'Впиши повторы');
      }
      Object.assign(set, { w: kind === 'time' ? null : w, r, done: true, doneAt: live ? Date.now() : wk.finishedAt });
      if (document.activeElement?.matches('input')) document.activeElement.blur(); // убрать клавиатуру
      onCheck?.(targetOf(wk, item.exId)?.rest);
      update();
    },
    demo(el) { openDemo(at(el).item.exId); },
    addSet(el) { at(el).item.sets.push(newSet()); update(); },
    setMenu(el) {
      const { item, set, s } = at(el);
      const menu = sheet(`Подход ${s + 1}`, () => `<div class="stack">
          <button class="btn" data-act="warm">${set.warm ? 'Сделать рабочим' : 'Сделать разминочным'}</button>
          <button class="btn danger" data-act="del">Удалить подход</button></div>
          <p class="hint">Разминочные подходы не идут в рекорды и графики.</p>`, {
        warm() { set.warm = !set.warm; menu.close(); update(); },
        del() { item.sets.splice(s, 1); menu.close(); update(); },
      }, { small: true });
    },
    itemMenu(el) {
      const { wk, item, i } = at(el), ex = exercise(item.exId);
      const move = (d) => () => { wk.items.splice(i, 1); wk.items.splice(i + d, 0, item); menu.close(); update(); };
      const menu = sheet(ex.name, () => `<label class="field">Заметка к упражнению
            <textarea data-input="note" rows="2" maxlength="600" placeholder="Например: сиденье на 4, хват узкий">${esc(store.data.notes[ex.id])}</textarea></label>
          <div class="stack">
          ${i > 0 ? `<button class="btn" data-act="up">${icon('up')} Выше</button>` : ''}
          ${i < wk.items.length - 1 ? `<button class="btn" data-act="down">${icon('down')} Ниже</button>` : ''}
          <button class="btn danger" data-act="del">Убрать из тренировки</button></div>`, {
        note(t) { const v = t.value.trim(); if (v) store.data.notes[ex.id] = v; else delete store.data.notes[ex.id]; save(); },
        up: move(-1), down: move(1),
        async del() {
          if (item.sets.some((s) => s.done) && !(await ask('Убрать упражнение?', 'Отмеченные подходы тоже удалятся.', 'Убрать', { danger: true }))) return;
          wk.items.splice(i, 1); menu.close(); update();
        },
      }, { small: true, onClose: () => render() });
    },
    addExercise() {
      pickExercises((ids) => {
        for (const exId of ids) {
          const n = lastSets(store.data.workouts, exId).filter((s) => !s.warm).length || 3;
          get().items.push({ exId, sets: Array.from({ length: n }, newSet) });
        }
        update();
      });
    },
  };
  return { html, handlers };
}

// ---- выбор упражнений ----
export function pickExercises(done) {
  const picked = new Set();
  let query = '', group = '';
  const label = () => (picked.size ? `Добавить: ${picked.size}` : 'Выбери упражнения');
  const rows = () => {
    const q = query.trim().toLowerCase().replaceAll('ё', 'е');
    const found = allExercises().filter((e) => (!group || e.group === group) && e.name.toLowerCase().replaceAll('ё', 'е').includes(q));
    return found.length
      ? found.map((e) => `<button class="pick" data-act="toggle" data-id="${esc(e.id)}" aria-pressed="${picked.has(e.id)}">
          <span>${esc(e.name)}<small>${GROUPS[e.group]}</small></span>${icon('check')}</button>`).join('')
      : '<p class="empty">Такого упражнения нет. Создай своё кнопкой ниже.</p>';
  };
  const refresh = () => { s.dlg.querySelector('.picks').innerHTML = rows(); };
  const s = sheet('Упражнения', () => `
    <input class="search" type="search" data-input="search" placeholder="Поиск" aria-label="Поиск упражнения" value="${esc(query)}">
    <div class="chips">${[['', 'Все'], ...Object.entries(GROUPS)].map(([id, n]) =>
      `<button class="chip" data-act="group" data-id="${id}" data-key="g${id}" aria-pressed="${group === id}">${n}</button>`).join('')}</div>
    <div class="picks">${rows()}</div>
    <button class="btn quiet" data-act="create">${icon('plus')} Создать своё</button>
    <div class="sticky"><button class="btn primary" data-act="add" ${picked.size ? '' : 'disabled'}>${label()}</button></div>`, {
    search(el) { query = el.value; refresh(); },
    group(el) { group = el.dataset.id; s.render(); },
    toggle(el) {
      const id = el.dataset.id;
      if (!picked.delete(id)) picked.add(id);
      el.setAttribute('aria-pressed', picked.has(id));
      const b = s.dlg.querySelector('[data-act="add"]');
      b.disabled = !picked.size;
      b.textContent = label();
    },
    create() { createExercise(query, group, (id) => { picked.add(id); query = ''; group = ''; s.render(); }); },
    add() { s.close(); done([...picked]); },
  });
}

function createExercise(name, group, done) {
  const s = sheet('Своё упражнение', () => `<form class="stack" data-submit="create">
    <label class="field">Название<input name="name" required maxlength="80" value="${esc(name)}" autocomplete="off"></label>
    <label class="field">Группа мышц<select name="group">${Object.entries(GROUPS).map(([id, n]) => `<option value="${id}" ${id === group ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="field">Что записывать<select name="kind">
      <option value="weight">Вес и повторы</option><option value="bar">Штанга: вес, повторы и блины</option>
      <option value="body">Повторы со своим весом</option><option value="time">Время</option></select></label>
    <button class="btn primary">Создать</button></form>`, {
    create(form) {
      const f = new FormData(form), title = f.get('name').trim();
      if (!title) return toast('Впиши название');
      const kind = f.get('kind'), id = 'my-' + newId();
      store.data.custom.push({ id, name: title, group: f.get('group'), kind: kind === 'bar' ? 'weight' : kind, bar: kind === 'bar' });
      save(); s.close(); done(id);
    },
  }, { small: true });
}

// ---- программа ----
export function editProgram(source, done) {
  const p = source ? structuredClone(source) : { id: newId(), name: '', note: '', items: [] };
  const exists = store.data.programs.some((x) => x.id === p.id);
  const idx = (el) => Number(el.closest('[data-item]').dataset.item);
  const s = sheet(exists ? 'Программа' : 'Новая программа', () => `
    <label class="field">Название<input data-input="name" data-key="name" maxlength="60" value="${esc(p.name)}" placeholder="Например: День ног" autocomplete="off"></label>
    <div class="rows">${p.items.map((it, i) => `<div class="prow" data-item="${i}">
      <span class="grow">${esc(exercise(it.exId).name)}</span>
      ${hasDemo(it.exId) ? `<button class="round" data-act="demo" data-key="v${i}" aria-label="Техника: ${esc(exercise(it.exId).name)}">${icon('play')}</button>` : ''}
      <button class="round" data-act="up" data-key="u${i}" aria-label="Выше" ${i ? '' : 'disabled'}>${icon('up')}</button>
      <button class="round" data-act="del" data-key="d${i}" aria-label="Убрать">${icon('close')}</button>
      <div class="stepper"><button class="round" data-act="less" data-key="l${i}" aria-label="Меньше подходов" ${it.sets > 1 ? '' : 'disabled'}>${icon('minus')}</button>
        <span>Подходов: <b>${it.sets}</b></span>
        <button class="round" data-act="plus" data-key="p${i}" aria-label="Больше подходов" ${it.sets < 20 ? '' : 'disabled'}>${icon('plus')}</button></div>
      <div class="goals"><label class="field">${exercise(it.exId).kind === 'time' ? 'Секунды' : 'Повторы'}<input data-change="reps" data-key="r${i}" value="${repsText(it.reps)}" placeholder="8–10" maxlength="9" autocomplete="off"></label>
        <label class="field">Отдых<select data-change="rest" data-key="t${i}"><option value="">Как в настройках</option>${[...new Set([45, 60, 90, 120, 150, 180, 240, 300, ...(it.rest ? [it.rest] : [])])].sort((a, b) => a - b).map((v) => `<option value="${v}" ${v === it.rest ? 'selected' : ''}>${fmtDuration(v * 1000)}</option>`).join('')}</select></label></div>
    </div>`).join('') || '<p class="empty">Добавь упражнения, и программа будет готова.</p>'}</div>
    <button class="btn" data-act="add">${icon('plus')} Добавить упражнение</button>
    <label class="field">Памятка<textarea data-input="note" data-key="note" rows="3" maxlength="1500" placeholder="Покажется во время тренировки">${esc(p.note)}</textarea></label>
    ${exists ? '<button class="btn danger" data-act="remove">Удалить программу</button>' : ''}
    <div class="sticky"><button class="btn primary" data-act="save">Сохранить</button></div>`, {
    name(el) { p.name = el.value; },
    note(el) { p.note = el.value; },
    demo(el) { openDemo(p.items[idx(el)].exId); },
    reps(el) {
      const reps = parseReps(el.value);
      if (el.value.trim() && !reps) toast('Повторы пиши так: 8–10 или 10');
      else p.items[idx(el)].reps = reps;
      el.value = repsText(p.items[idx(el)].reps); // без перерисовки: иначе пропадёт нажатие на «Сохранить»
    },
    rest(el) { p.items[idx(el)].rest = Number(el.value) || null; },
    up(el) { const i = idx(el); p.items.splice(i - 1, 0, ...p.items.splice(i, 1)); s.render(); },
    del(el) { p.items.splice(idx(el), 1); s.render(); },
    less(el) { p.items[idx(el)].sets--; s.render(); },
    plus(el) { p.items[idx(el)].sets++; s.render(); },
    add() { pickExercises((ids) => { p.items.push(...ids.map((exId) => ({ exId, sets: 3, reps: null, rest: null }))); s.render(); }); },
    async remove() {
      if (!(await ask('Удалить программу?', 'Записанные тренировки останутся в истории.', 'Удалить', { danger: true }))) return;
      store.data.programs = store.data.programs.filter((x) => x.id !== p.id);
      save(); s.close(); done();
    },
    save() {
      p.name = p.name.trim();
      p.note = p.note.trim();
      if (!p.name) return toast('Впиши название программы');
      if (!p.items.length) return toast('Добавь хотя бы одно упражнение');
      const i = store.data.programs.findIndex((x) => x.id === p.id);
      if (i < 0) store.data.programs.push(p); else store.data.programs[i] = p;
      save(); s.close(); done();
    },
  });
}
