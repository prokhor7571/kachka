// Обмен статистикой с другом через обычное сообщение. Без DOM: проверяет test/logic.test.mjs
import { cleanFriend, dateToTime, localDate, sessionsOf, workoutVolume } from './logic.js';

const DAY = 864e5;
const MARK = 'KACHKA1:';
export const CODE_LIMIT = 3600; // сообщение в Telegram — до 4096 знаков, остаток уходит на пояснение

const round = (n) => Math.round(n * 10) / 10;
const toDay = (t) => { const [y, m, d] = localDate(t).split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
const fromDay = (n) => dateToTime(new Date(n * DAY).toISOString().slice(0, 10));

// Сводка по всем упражнениям. Своя и полученная от друга имеют один и тот же вид
export function snapshot(data, exerciseOf, now = Date.now()) {
  const month = data.workouts.filter((w) => w.startedAt > now - 30 * DAY && w.startedAt <= now);
  const ids = new Set(data.workouts.flatMap((w) => w.items.map((i) => i.exId)));
  return {
    id: data.me?.id, name: data.me?.name || 'Я', at: now,
    month: { n: month.length, vol: Math.round(month.reduce((sum, w) => sum + workoutVolume(w, (id) => exerciseOf(id).kind), 0)) },
    ex: [...ids].map((id) => {
      const { name, kind } = exerciseOf(id);
      return {
        id, name, kind,
        sessions: sessionsOf(data.workouts, id).map(({ t, sets, stats }) => ({
          t, w: stats.w, wr: Math.max(...sets.filter((s) => (s.w || 0) === stats.w).map((s) => s.r || 0)),
          e1: round(stats.e1), vol: Math.round(stats.vol), r: stats.r, reps: stats.reps,
        })),
      };
    }).filter((e) => e.sessions.length),
  };
}

const better = (metric) => (a, b) => (b[metric] - a[metric] || (metric === 'w' ? b.wr - a.wr : 0));
export const best = (sessions, metric) => sessions.toSorted(better(metric))[0];

// Оставляет рекорды, последнюю тренировку и равномерную выборку остальных
export function thin(sessions, max) {
  if (sessions.length <= max) return sessions;
  const keep = new Set([sessions.at(-1), ...['w', 'e1', 'r'].map((m) => best(sessions, m))]);
  for (let i = 0; i < max; i++) keep.add(sessions[Math.floor((i * sessions.length) / max)]);
  return sessions.filter((s) => keep.has(s));
}

// Числа лежат столбцами, даты — разницей в днях: так сжимается в несколько раз лучше
const FIELDS = ['w', 'wr', 'e1', 'vol', 'r', 'reps'];
function pack(snap, builtIn, max) {
  return JSON.stringify([snap.id, snap.name, snap.at, snap.month.n, snap.month.vol, ...snap.ex.map((e) => {
    const list = thin(e.sessions, max), days = list.map((s) => toDay(s.t));
    return [e.id, builtIn(e.id) ? 0 : e.name, e.kind, days.map((d, i) => d - (days[i - 1] ?? 0)), ...FIELDS.map((f) => list.map((s) => s[f]))];
  })]);
}
function unpack(text) {
  const [id, name, at, n, vol, ...ex] = JSON.parse(text);
  return cleanFriend({
    id, name, at, month: { n, vol },
    ex: ex.map(([exId, exName, kind, days, ...cols]) => {
      let day = 0;
      return { id: exId, name: exName || '', kind, sessions: days.map((d, i) => ({ t: fromDay(day += d), ...Object.fromEntries(FIELDS.map((f, c) => [f, cols[c][i]])) })) };
    }),
  });
}

const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const base64 = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/=+$/, '');

// Первая буква кода: z — сжато, j — нет (старые телефоны без CompressionStream)
export async function encode(snap, builtIn, limit = CODE_LIMIT) {
  let code = '';
  for (const max of [Infinity, 80, 50, 30, 18, 10, 5, 1]) {
    const bytes = new TextEncoder().encode(pack(snap, builtIn, max));
    code = MARK + (globalThis.CompressionStream ? `z${base64(await through(bytes, new CompressionStream('deflate')))}` : `j${base64(bytes)}`);
    if (code.length <= limit) break;
  }
  return code;
}

export const hasCode = (text) => String(text).includes(MARK);

// Достаёт статистику из скопированного сообщения. null — код обрезан или это не он
export async function decode(text) {
  const m = /KACHKA1:([zj])([A-Za-z0-9+/\s]+)/.exec(String(text).slice(0, 1e5));
  if (!m) return null;
  // После кода может идти обычный текст, поэтому пробуем и первый кусок до пробела, и всё подряд
  for (const raw of new Set([m[2].split(/\s/)[0], m[2].replace(/\s/g, '')])) {
    try {
      const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
      const plain = m[1] === 'z' ? await through(bytes, new DecompressionStream('deflate')) : bytes;
      const friend = unpack(new TextDecoder().decode(plain));
      if (friend) return friend;
    } catch {}
  }
  return null;
}

// Сопоставляет упражнения: встроенные по id, свои — по названию
export function compare(me, friend, known) {
  const norm = (s) => s.trim().toLowerCase().replaceAll('ё', 'е');
  const both = [], onlyFriend = [];
  for (const e of friend.ex) {
    const own = known.find((x) => x.id === e.id) || known.find((x) => e.name && x.kind === e.kind && norm(x.name) === norm(e.name));
    const name = own?.name || e.name;
    if (!name) continue; // встроенное упражнение из более новой версии
    const mine = own && me.ex.find((x) => x.id === own.id);
    if (mine) both.push({ id: own.id, name, kind: own.kind, me: mine.sessions, friend: e.sessions });
    else onlyFriend.push(name);
  }
  both.sort((a, b) => b.me.at(-1).t - a.me.at(-1).t || a.name.localeCompare(b.name, 'ru'));
  return { both, onlyFriend };
}

// Кто впереди в упражнении: 1 — я, -1 — друг, 0 — поровну
export function leader(row, metric) {
  const m = row.kind === 'weight' ? metric : 'r';
  return Math.sign(better(m)(best(row.friend, m), best(row.me, m)));
}
