// Чистые функции без DOM и хранилища: их проверяет test/logic.test.mjs

export function parseNum(text) {
  const s = String(text ?? '').trim().replace(',', '.');
  if (!/^(\d{1,4}(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  return Number(s);
}

export const fmt = (n, digits = 2) =>
  Number(n).toLocaleString('ru-RU', { maximumFractionDigits: digits });

export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  return b > 1 && b < 5 ? few : many;
}

export function fmtDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60;
  const pad = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function localDate(t = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dateToTime(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 12).getTime();
}

export function weekStart(t) {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}

// Формула Эпли
export const e1rm = (w, r) => (r <= 1 ? w * r : w * (1 + r / 30));

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

// Блины на одну сторону. rest — сколько кг на сторону набрать не вышло
export function platesFor(total, bar) {
  let side = (total - bar) / 2;
  if (!(side >= 0)) return null;
  const plates = [];
  for (const p of PLATES) while (side >= p - 1e-9) { plates.push(p); side -= p; }
  return { plates, rest: Math.round(side * 100) / 100 };
}

export const workSets = (item) => item.sets.filter((s) => s.done && !s.warm);

export function sessionStats(sets) {
  const out = { w: 0, e1: 0, vol: 0, r: 0, reps: 0 };
  for (const s of sets) {
    const w = s.w || 0;
    out.w = Math.max(out.w, w);
    out.e1 = Math.max(out.e1, e1rm(w, s.r));
    out.vol += w * s.r;
    out.r = Math.max(out.r, s.r);
    out.reps += s.r;
  }
  return out;
}

const setsOf = (workout, exId) => workout.items.filter((i) => i.exId === exId).flatMap((i) => i.sets);

// Все тренировки с этим упражнением, от старых к новым
export function sessionsOf(workouts, exId) {
  return workouts
    .map((wk) => ({ workout: wk, t: wk.startedAt, sets: setsOf(wk, exId).filter((s) => s.done && !s.warm) }))
    .filter((s) => s.sets.length)
    .sort((a, b) => a.t - b.t)
    .map((s) => ({ ...s, stats: sessionStats(s.sets) }));
}

export function lastSets(workouts, exId, before = Infinity) {
  let best = null;
  for (const wk of workouts) {
    if (wk.startedAt >= before || (best && wk.startedAt <= best.startedAt)) continue;
    if (setsOf(wk, exId).some((s) => s.done)) best = wk;
  }
  return best ? setsOf(best, exId).filter((s) => s.done) : [];
}

// Что подставить в пустой подход: прошлая тренировка, но с учётом уже изменённого сегодня веса
export function suggest(item, index, previous) {
  const set = item.sets[index];
  const peers = item.sets.slice(0, index).filter((s) => !!s.warm === !!set.warm);
  const prev = previous.filter((s) => !!s.warm === !!set.warm);
  const pos = peers.length;
  const from = peers.findLastIndex((s) => s.r != null); // ближайший заполненный подход выше
  const earlier = peers[from];
  const p = prev[pos];
  if (!p) {
    const src = earlier || prev[prev.length - 1];
    return src ? { w: src.w ?? null, r: src.r } : { w: null, r: null };
  }
  const straight = earlier?.w != null && prev[from].w === p.w;
  return { w: straight ? earlier.w : p.w ?? null, r: p.r };
}

// Рекорды внутри тренировки относительно всего, что было раньше.
// Возвращает Map: подход -> 'w' | 'e1' | 'r'. Первая тренировка с упражнением рекордом не считается.
export function recordsIn(workout, workouts, kindOf) {
  const found = new Map();
  const past = workouts.filter((w) => w.id !== workout.id && w.startedAt < workout.startedAt);
  for (const exId of new Set(workout.items.map((i) => i.exId))) {
    const before = sessionsOf(past, exId);
    if (!before.length) continue;
    const best = { w: 0, e1: 0, r: 0 };
    for (const { stats } of before) for (const k in best) best[k] = Math.max(best[k], stats[k]);
    const kind = kindOf(exId);
    for (const s of setsOf(workout, exId)) {
      if (!s.done || s.warm) continue;
      const now = sessionStats([s]);
      const keys = kind === 'weight' ? ['w', 'e1'] : kind === 'body' ? ['w', 'r'] : ['r'];
      const hit = keys.find((k) => now[k] > best[k] + 1e-9);
      if (hit) found.set(s, hit);
      for (const k in best) best[k] = Math.max(best[k], now[k]);
    }
  }
  return found;
}

export const workoutVolume = (wk, kindOf) =>
  wk.items.reduce((sum, i) => sum + (kindOf(i.exId) === 'weight' ? sessionStats(workSets(i)).vol : 0), 0);

// Готовит тренировку к сохранению: только отмеченные подходы, честная длительность
export function finishWorkout(active, now = Date.now()) {
  const items = active.items
    .map((i) => ({ exId: i.exId, sets: i.sets.filter((s) => s.done) }))
    .filter((i) => i.sets.length);
  const last = Math.max(0, ...items.flatMap((i) => i.sets.map((s) => s.doneAt || 0)));
  const forgotten = last && now - last > 30 * 60e3;
  return {
    id: active.id, name: active.name, programId: active.programId ?? null,
    startedAt: active.startedAt, finishedAt: forgotten ? last : now, items,
  };
}

// «8–10», «8-10» или «10» -> [мин, макс]; пусто или мусор -> null
export function parseReps(text) {
  const m = /^(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/.exec(String(text ?? '').trim());
  if (!m) return null;
  const min = Number(m[1]), max = Number(m[2] ?? m[1]);
  return min >= 1 && min <= max ? [min, max] : null;
}
export const repsText = (reps) => (!reps ? '' : reps[0] === reps[1] ? String(reps[0]) : `${reps[0]}–${reps[1]}`);

// Пора прибавлять вес: в прошлый раз во всех рабочих подходах взята верхняя граница
export function readyForMore(target, previous) {
  const work = previous.filter((s) => !s.warm);
  return !!target?.reps && work.length >= Math.min(2, target.sets) && work.every((s) => s.r >= target.reps[1]);
}

// Добавляет наборы программ, которых на этом телефоне ещё не было. true, если что-то изменилось
export function applySeeds(data, seeds) {
  let changed = false;
  for (const seed of seeds) {
    if (data.seeds.includes(seed.id)) continue;
    const fresh = seed.programs.filter((p) => !data.programs.some((x) => x.id === p.id));
    data.programs = [...structuredClone(fresh), ...data.programs];
    for (const [exId, tip] of Object.entries(seed.tips)) {
      const own = data.notes[exId];
      if (!own?.includes(tip)) data.notes[exId] = own ? `${own}\n${tip}` : tip;
    }
    data.seeds.push(seed.id);
    changed = true;
  }
  return changed;
}

// ---- проверка данных из хранилища и из файла копии ----
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const num = (x, min = 0, max = 1e15) => typeof x === 'number' && x >= min && x <= max;
const str = (x, max = 200) => typeof x === 'string' && x.length > 0 && x.length <= max;
const arr = (x) => (Array.isArray(x) ? x.filter(isObj) : []);

function cleanSet(s) {
  return {
    w: num(s.w, 0, 9999) ? s.w : null, r: num(s.r, 0, 9999) ? s.r : null,
    warm: !!s.warm, done: !!s.done, doneAt: num(s.doneAt) ? s.doneAt : null,
  };
}

export function cleanWorkout(w) {
  if (!isObj(w) || !str(w.id) || !num(w.startedAt, 1)) return null;
  return {
    id: w.id, name: str(w.name) ? w.name : 'Тренировка', programId: str(w.programId) ? w.programId : null,
    startedAt: w.startedAt, finishedAt: num(w.finishedAt, w.startedAt) ? w.finishedAt : w.startedAt,
    items: arr(w.items).filter((i) => str(i.exId)).map((i) => ({ exId: i.exId, sets: arr(i.sets).map(cleanSet) })),
  };
}

const isToken = (x) => typeof x === 'string' && /^[A-Za-z0-9+/]{64}$/.test(x);
function cleanMe(me) {
  if (!isObj(me) || !str(me.id, 60) || !str(me.name, 24)) return null;
  const { sync } = me;
  return { id: me.id, name: me.name, auto: me.auto !== false, sync: isObj(sync) && isToken(sync.token) && str(sync.pass, 32) ? { token: sync.token, pass: sync.pass } : null };
}

// Статистика друга: приходит от другого человека, поэтому проверяем каждое поле
export function cleanFriend(f) {
  if (!isObj(f) || !str(f.id, 60) || !str(f.name, 24) || !num(f.at, 1) || !Array.isArray(f.ex)) return null;
  const n = (x, max = 9999) => (num(x, 0, max) ? x : 0);
  return {
    id: f.id, name: f.name, at: f.at, sync: isToken(f.sync) ? f.sync : '', month: { n: Math.round(n(f.month?.n)), vol: n(f.month?.vol, 1e8) },
    ex: arr(f.ex).slice(0, 300).filter((e) => str(e.id, 60)).map((e) => ({
      id: e.id, name: str(e.name) ? e.name : '', kind: ['weight', 'body', 'time'].includes(e.kind) ? e.kind : 'weight',
      sessions: arr(e.sessions).slice(-2000).filter((s) => num(s.t, 1)).map((s) => ({
        t: s.t, w: n(s.w), wr: n(s.wr), e1: n(s.e1, 1e6), vol: n(s.vol, 1e8), r: n(s.r), reps: n(s.reps, 1e6),
      })).sort((a, b) => a.t - b.t),
    })).filter((e) => e.sessions.length),
    // null — у друга старая версия, которая тренировки ещё не присылала
    log: Array.isArray(f.log) ? arr(f.log).slice(0, 60).filter((w) => num(w.t, 1)).map((w) => ({
      t: w.t, name: str(w.name) ? w.name : 'Тренировка',
      items: arr(w.items).slice(0, 60).filter((i) => str(i.id, 60)).map((i) => ({ id: i.id, sets: arr(i.sets).slice(0, 60).map((s) => ({ w: n(s.w), r: n(s.r) })) })),
    })) : null,
  };
}

export const DEFAULT_SETTINGS = { rest: 120, barKg: 20, sound: true, awake: true };

export function cleanData(raw, groups) {
  if (!isObj(raw) || !Array.isArray(raw.workouts) || !Array.isArray(raw.programs)) return null;
  const s = isObj(raw.settings) ? raw.settings : {};
  const body = new Map();
  for (const b of arr(raw.body)) if (/^\d{4}-\d\d-\d\d$/.test(b.date) && num(b.kg, 1, 999)) body.set(b.date, b.kg);
  return {
    v: 1,
    workouts: raw.workouts.map(cleanWorkout).filter(Boolean).sort((a, b) => a.startedAt - b.startedAt),
    programs: arr(raw.programs).filter((p) => str(p.id) && str(p.name)).map((p) => ({
      id: p.id, name: p.name, note: str(p.note, 2000) ? p.note : '',
      items: arr(p.items).filter((i) => str(i.exId)).map((i) => ({
        exId: i.exId, sets: num(i.sets, 1, 20) ? Math.round(i.sets) : 3,
        reps: Array.isArray(i.reps) ? parseReps(i.reps.join('-')) : null,
        rest: num(i.rest, 1, 900) ? i.rest : null,
      })),
    })),
    custom: arr(raw.custom).filter((c) => str(c.id) && str(c.name)).map((c) => ({
      id: c.id, name: c.name, group: Object.hasOwn(groups, c.group) ? c.group : 'core',
      kind: ['weight', 'body', 'time'].includes(c.kind) ? c.kind : 'weight', bar: !!c.bar,
    })),
    notes: Object.fromEntries(Object.entries(isObj(raw.notes) ? raw.notes : {}).filter(([, v]) => str(v, 1000))),
    body: [...body].map(([date, kg]) => ({ date, kg })).sort((a, b) => (a.date < b.date ? -1 : 1)),
    settings: {
      rest: num(s.rest, 0, 900) ? s.rest : DEFAULT_SETTINGS.rest,
      barKg: num(s.barKg, 0, 50) ? s.barKg : DEFAULT_SETTINGS.barKg,
      sound: s.sound !== false, awake: s.awake !== false,
    },
    seeds: Array.isArray(raw.seeds) ? raw.seeds.filter((x) => str(x)) : [],
    me: cleanMe(raw.me),
    friends: arr(raw.friends).map(cleanFriend).filter(Boolean),
    lastBackup: num(raw.lastBackup) ? raw.lastBackup : 0,
  };
}

export function plateText(load, bar) {
  if (!load.plates.length) return load.rest ? `Не набрать: не хватает ${fmt(load.rest)} кг на сторону` : `Пустой гриф ${fmt(bar)} кг`;
  const text = `На сторону ${load.plates.map((p) => fmt(p)).join(' + ')}`;
  return load.rest ? `${text}, не хватает ${fmt(load.rest)} кг` : text;
}
