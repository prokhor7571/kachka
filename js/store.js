import { EXERCISES, GROUPS, SEEDS, STARTER_PROGRAMS } from './exercises.js';
import { applySeeds, cleanData, cleanWorkout } from './logic.js';

const DATA = 'kachka.data';
const ACTIVE = 'kachka.active';

const fresh = () => cleanData({ workouts: [], programs: structuredClone(STARTER_PROGRAMS) }, GROUPS);

export const store = { data: fresh(), active: null, problem: null };

const read = (key) => {
  const text = localStorage.getItem(key);
  return text ? JSON.parse(text) : null;
};

export function load() {
  try {
    const raw = read(DATA);
    const data = raw && cleanData(raw, GROUPS);
    if (raw && !data) throw new Error('bad shape');
    store.data = data || fresh();
  } catch {
    // Повреждённые данные не затираем: откладываем копию в сторону
    try { localStorage.setItem(DATA + '.broken', localStorage.getItem(DATA) || ''); } catch {}
    store.data = fresh();
    store.problem = 'Не удалось прочитать данные. Восстанови их из резервной копии в настройках.';
  }
  if (applySeeds(store.data, SEEDS)) save();
  try {
    const raw = read(ACTIVE);
    const wk = cleanWorkout(raw);
    store.active = wk && { ...wk, rest: raw.rest > 0 ? raw.rest : null };
  } catch { store.active = null; }
}

const write = (key, value) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
};

let onError = () => {};
export const onSaveError = (fn) => { onError = fn; };
export function save() { const ok = write(DATA, store.data); if (!ok) onError(); return ok; }
export function saveActive() { const ok = write(ACTIVE, store.active); if (!ok) onError(); return ok; }

export const isOurKey = (key) => key === DATA || key === ACTIVE || key === null;

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const allExercises = () => [...EXERCISES, ...store.data.custom];
export const exercise = (id) => allExercises().find((e) => e.id === id)
  || { id, name: 'Неизвестное упражнение', group: 'core', kind: 'weight', bar: false };
// Цель по упражнению из программы, по которой идёт тренировка
export const targetOf = (wk, exId) =>
  store.data.programs.find((p) => p.id === wk.programId)?.items.find((i) => i.exId === exId);
export const builtIn = (id) => EXERCISES.some((e) => e.id === id);
export const kindOf = (id) => exercise(id).kind;
