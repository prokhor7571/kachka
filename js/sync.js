import { CLOUD, download, upload } from './cloud.js';
import { cleanFriend } from './logic.js';
import { decode, encode, snapshot } from './share.js';
import { builtIn, exercise, save, store } from './store.js';

const PUSHED = 'kachka.pushed', PAUSE = 60e3;
let running = null, again = false, lastRun = 0;

const pushed = () => { try { return JSON.parse(localStorage.getItem(PUSHED)) || {}; } catch { return {}; } };

// Отправляет свою статистику, если она изменилась или последняя отправка была больше суток назад
async function push(now) {
  const me = store.data.me;
  if (!me?.sync || !me.name) return;
  const snap = snapshot(store.data, exercise, now), last = pushed();
  const mark = JSON.stringify([me.sync.token, { ...snap, at: 0 }]);
  const sum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(mark)))).join('.');
  if (last.sum === sum && now - last.at < 864e5) return;
  await upload(me.sync, await encode(snap, builtIn, 12000));
  localStorage.setItem(PUSHED, JSON.stringify({ sum, at: now }));
}

// Забирает статистику друга. true, если появилось новое
async function pull(friend) {
  const text = await download(friend.sync), fresh = text && await decode(text);
  const at = store.data.friends.findIndex((f) => f.id === friend.id); // за время запроса друга могли убрать
  if (!fresh || at < 0 || fresh.id !== friend.id) return false;
  const old = store.data.friends[at];
  // То же самое берём повторно, только если старая версия «Качки» не сохранила из него тренировки
  if (fresh.at < old.at || (fresh.at === old.at && (old.log || !fresh.log))) return false;
  store.data.friends[at] = cleanFriend({ ...fresh, sync: old.sync });
  return true;
}

// Обмен идёт молча: без интернета просто остаются прежние данные
export function sync({ force = false, onFresh } = {}) {
  if (!CLOUD || navigator.onLine === false) return Promise.resolve(false);
  if (running) { again ||= force; return running; }
  if (!force && Date.now() - lastRun < PAUSE) return Promise.resolve(false);
  lastRun = Date.now();
  running = (async () => {
    const friends = store.data.friends.filter((f) => f.sync);
    const done = await Promise.allSettled([push(lastRun), ...friends.map(pull)]);
    const fresh = done.slice(1).some((r) => r.value === true);
    if (fresh) { save(); onFresh?.(); }
    return done.every((r) => r.status === 'fulfilled');
  })().finally(() => {
    running = null;
    if (again) { again = false; sync({ force: true, onFresh }); }
  });
  return running;
}

// Выключает свой канал и стирает статистику из облака
export async function stopSync() {
  const channel = store.data.me?.sync;
  if (!channel) return;
  await running?.catch(() => {});
  await upload(channel, '');
  store.data.me.sync = null;
  localStorage.removeItem(PUSHED);
  save();
}
