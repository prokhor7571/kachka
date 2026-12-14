import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { EXERCISES, GROUPS, SEEDS, STARTER_PROGRAMS } from '../js/exercises.js';
import * as L from '../js/logic.js';
import * as S from '../js/share.js';
import * as C from '../js/cloud.js';
import { cycle, DEMOS, moment, MUSCLES } from '../js/demos.js';
import { stamped } from '../tools/stamp.mjs';

const H = 3600e3, DAY = 24 * H, T = new Date(2026, 0, 5, 18).getTime();
const set = (w, r, extra = {}) => ({ w, r, warm: false, done: true, doneAt: null, ...extra });
const open = (w = null, r = null) => ({ w, r, warm: false, done: false, doneAt: null });
const wk = (id, t, sets, exId = 'bench') => ({ id, name: id, programId: null, startedAt: t, finishedAt: t + H, items: [{ exId, sets }] });
const weight = () => 'weight';

test('числа с запятой и мусор', () => {
  assert.equal(L.parseNum('82,5'), 82.5);
  assert.equal(L.parseNum(' 100 '), 100);
  assert.equal(L.parseNum('1.25'), 1.25);
  for (const bad of ['', 'abc', '-5', '1e3', '99999', '1,2,3', null]) assert.equal(L.parseNum(bad), null);
});

test('склонения', () => {
  const f = (n) => L.plural(n, 'один', 'два', 'пять');
  assert.deepEqual([1, 2, 5, 11, 12, 21, 22, 111].map(f), ['один', 'два', 'пять', 'пять', 'пять', 'один', 'два', 'пять']);
});

test('блины на сторону', () => {
  assert.deepEqual(L.platesFor(100, 20), { plates: [25, 15], rest: 0 });
  assert.deepEqual(L.platesFor(62.5, 20), { plates: [20, 1.25], rest: 0 });
  assert.deepEqual(L.platesFor(20, 20), { plates: [], rest: 0 });
  assert.deepEqual(L.platesFor(21, 20), { plates: [], rest: 0.5 });
  assert.equal(L.platesFor(15, 20), null);
});

test('неделя начинается с понедельника', () => {
  const monday = new Date(2026, 0, 5).getTime();
  assert.equal(L.weekStart(new Date(2026, 0, 5, 0, 1)), monday);
  assert.equal(L.weekStart(new Date(2026, 0, 11, 23, 59)), monday);
});

test('подсказка берёт прошлую тренировку', () => {
  const prev = [set(80, 8), set(80, 7), set(75, 8)];
  assert.deepEqual(L.suggest({ sets: [open()] }, 0, prev), { w: 80, r: 8 });
  // вес сегодня подняли: второй подход идёт за ним, а третий, который и раньше был легче, остаётся прежним
  const today = { sets: [set(82.5, 8), open(), open()] };
  assert.deepEqual(L.suggest(today, 1, prev), { w: 82.5, r: 7 });
  assert.deepEqual(L.suggest(today, 2, prev), { w: 75, r: 8 });
  assert.deepEqual(L.suggest({ sets: [open()] }, 0, []), { w: null, r: null });
  // первая тренировка: все пустые подходы повторяют последний заполненный
  assert.deepEqual(L.suggest({ sets: [set(60, 10), open(), open()] }, 2, []), { w: 60, r: 10 });
});

test('рекорды: первая тренировка и разминка не считаются', () => {
  const a = wk('a', T, [set(80, 8)]);
  const b = wk('b', T + DAY, [set(200, 1, { warm: true }), set(80, 8), set(80, 9), set(85, 5), set(85, 5)]);
  assert.equal(L.recordsIn(a, [a, b], weight).size, 0);
  const found = L.recordsIn(b, [a, b], weight);
  assert.deepEqual(b.items[0].sets.map((s) => found.get(s)), [undefined, undefined, 'e1', 'w', undefined]);
});

test('завершение отбрасывает неотмеченное и чинит забытую тренировку', () => {
  const active = { ...wk('a', T, [set(80, 8, { doneAt: T + H }), open(80, 8)]), rest: 5 };
  active.items.push({ exId: 'squat', sets: [open()] });
  const done = L.finishWorkout(active, T + 10 * H);
  assert.equal(done.items.length, 1);
  assert.equal(done.items[0].sets.length, 1);
  assert.equal(done.finishedAt, T + H);
  assert.equal('rest' in done, false);
  assert.equal(L.finishWorkout(active, T + H + 60e3).finishedAt, T + H + 60e3);
});

test('копия переживает сохранение и загрузку, чужие файлы отклоняются', () => {
  const data = L.cleanData({ workouts: [wk('b', T + DAY, [set(80, 8)]), wk('a', T, [set(70, 8)])], programs: STARTER_PROGRAMS, notes: { bench: 'узко' }, body: [{ date: '2026-01-05', kg: 80.5 }] }, GROUPS);
  assert.deepEqual(data.workouts.map((w) => w.id), ['a', 'b']);
  assert.deepEqual(L.cleanData(JSON.parse(JSON.stringify(data)), GROUPS), data);
  for (const bad of [null, [], {}, { workouts: 1, programs: [] }, 'x']) assert.equal(L.cleanData(bad, GROUPS), null);
  const dirty = L.cleanData({
    workouts: [null, { id: 1 }, { id: 'x', startedAt: T, items: [{ exId: 'bench', sets: [{ w: '<b>', r: -1 }] }] }],
    programs: [{}], custom: [{ id: 'q', name: 'Q', group: 'constructor', kind: 'zzz' }],
  }, GROUPS);
  assert.equal(dirty.workouts.length, 1);
  assert.deepEqual(dirty.workouts[0].items[0].sets[0], { w: null, r: null, warm: false, done: false, doneAt: null });
  assert.equal(dirty.custom[0].group, 'core');
});

test('диапазон повторов', () => {
  assert.deepEqual(['8–10', '8-10', ' 30 — 45 ', '10'].map(L.parseReps), [[8, 10], [8, 10], [30, 45], [10, 10]]);
  for (const bad of ['', '10-8', '0', 'много', '8-10-12', null]) assert.equal(L.parseReps(bad), null);
  assert.equal(L.repsText([8, 10]), '8–10');
  assert.equal(L.repsText([10, 10]), '10');
});

test('пора прибавлять вес', () => {
  const target = { sets: 3, reps: [8, 10] };
  assert.equal(L.readyForMore(target, [set(40, 5, { warm: true }), set(80, 10), set(80, 11), set(80, 10)]), true);
  assert.equal(L.readyForMore(target, [set(80, 10), set(80, 10), set(80, 9)]), false);
  assert.equal(L.readyForMore(target, [set(80, 10)]), false);
  assert.equal(L.readyForMore(target, []), false);
  assert.equal(L.readyForMore(undefined, [set(80, 10), set(80, 10)]), false);
});

test('новая программа добавляется к старым данным один раз и ничего не портит', () => {
  const old = L.cleanData({ workouts: [wk('a', T, [set(80, 8)])], programs: STARTER_PROGRAMS, notes: { bench: 'узко' } }, GROUPS);
  assert.equal(L.applySeeds(old, SEEDS), true);
  assert.equal(old.workouts.length, 1);
  assert.deepEqual(old.programs.slice(0, 3).map((p) => p.id), ['fullbody-a', 'fullbody-b', 'fullbody-c']);
  assert.equal(old.programs.length, 6);
  assert.ok(old.notes.bench.startsWith('узко\nЛопатки'));
  const data = L.cleanData(JSON.parse(JSON.stringify(old)), GROUPS);
  assert.deepEqual(data, old);
  data.programs = [];
  assert.equal(L.applySeeds(data, SEEDS), false);
  assert.equal(data.programs.length, 0);
});

test('справочник упражнений цел', () => {
  const ids = EXERCISES.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of [...STARTER_PROGRAMS, ...SEEDS.flatMap((s) => s.programs)]) for (const i of p.items) assert.ok(ids.includes(i.exId), i.exId);
  for (const id of SEEDS.flatMap((s) => Object.keys(s.tips))) assert.ok(ids.includes(id), id);
});

test('анимации: есть для всей программы, мышцы названы, суставы не разрываются', () => {
  for (const s of SEEDS) for (const p of s.programs) for (const i of p.items) assert.ok(DEMOS[i.exId], i.exId);
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const [id, d] of Object.entries(DEMOS)) {
    assert.ok(EXERCISES.some((e) => e.id === id), id);
    for (const m of [...d.primary, ...d.secondary]) assert.ok(MUSCLES[m], `${id}: ${m}`);
    let before = null;
    for (let n = 0; n <= 40; n++) {
      const J = d.pose(n / 40);
      for (const [a, b, max] of [['shoulder', 'elbow', 31], ['elbow', 'wrist', 26.5], ['hip', 'knee', 43], ['knee', 'ankle', 42]]) {
        if (!J[a] || !J[b] || d.view !== 'side' && a !== 'shoulder' && a !== 'elbow') continue;
        assert.ok(gap(J[a], J[b]) <= max, `${id} k=${n / 40}: ${a}-${b} ${gap(J[a], J[b]).toFixed(1)}`);
      }
      if (before) for (const key of ['elbow', 'wrist', 'knee', 'hip']) if (J[key]) assert.ok(gap(J[key], before[key]) < 6, `${id}: рывок ${key} при k=${n / 40}`);
      before = J;
    }
    assert.ok(moment(d, 0).k === 0 && moment(d, d.phases[0][0] + 0.1).k === 1 && moment(d, cycle(d) - 0.01).k === 0, id);
  }
});

const asExercise = (custom = []) => (id) => [...EXERCISES, ...custom].find((e) => e.id === id) || { id, name: '?', kind: 'weight' };
const builtIn = (id) => EXERCISES.some((e) => e.id === id);

test('статистика доходит до друга через сообщение', async () => {
  const custom = [{ id: 'zzz', name: 'Тяга Йейтса', group: 'back', kind: 'weight', bar: true }];
  const data = { me: { id: 'me1', name: 'Лёха "х" <b>' }, workouts: [wk('a', T, [set(200, 1, { warm: true }), set(80, 8), set(80, 6), set(70, 12)]), wk('b', T + 2 * DAY, [set(60, 10)], 'zzz')] };
  const snap = S.snapshot(data, asExercise(custom), T + 3 * DAY);
  const code = await S.encode(snap, builtIn);
  assert.doesNotMatch(code, /[_*~`|]/, 'мессенджер не должен принять код за разметку');
  for (const text of [code, `Привет!\nhttps://x.y/\n\n${code}\n\nлови`, code.replace(/(.{60})/g, '$1\n')]) {
    const got = await S.decode(text);
    assert.equal(got.name, data.me.name);
    assert.deepEqual(got.month, { n: 2, vol: 80 * 8 + 80 * 6 + 70 * 12 + 600 });
    const bench = got.ex.find((e) => e.id === 'bench').sessions[0];
    assert.equal(L.localDate(bench.t), L.localDate(T));
    assert.deepEqual([bench.w, bench.wr, bench.r, bench.reps], [80, 8, 12, 26]);
    assert.equal(got.ex.find((e) => e.id === 'zzz').name, 'Тяга Йейтса');
    assert.deepEqual(got.log.map((w) => [L.localDate(w.t), w.name, w.items]), [
      [L.localDate(T + 2 * DAY), 'b', [{ id: 'zzz', sets: [{ w: 60, r: 10 }] }]],
      [L.localDate(T), 'a', [{ id: 'bench', sets: [{ w: 80, r: 8 }, { w: 80, r: 6 }, { w: 70, r: 12 }] }]],
    ]);
    assert.deepEqual(L.cleanFriend(JSON.parse(JSON.stringify(got))), got);
  }
  for (const bad of ['', 'привет', code.slice(0, -12), 'KACHKA1:zAAAA', 'KACHKA1:jbnVsbA', null]) assert.equal(await S.decode(bad), null, String(bad));
});

test('три года тренировок влезают в одно сообщение, рекорды не теряются', async () => {
  const items = SEEDS[0].programs.map((p) => p.items.map((i) => i.exId));
  let seed = 7;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  const workouts = Array.from({ length: 470 }, (_, n) => ({
    id: `w${n}`, name: 'x', startedAt: T + Math.floor(n * 7 / 3) * DAY, finishedAt: T + Math.floor(n * 7 / 3) * DAY + H,
    items: items[n % items.length].map((exId, k) => ({ exId, sets: Array.from({ length: 3 }, () => set(20 + k * 10 + Math.floor(n / 20) * 2.5 + rnd(3) * 2.5, 6 + rnd(6))) })),
  }));
  const snap = S.snapshot({ me: { id: 'm', name: 'Я' }, workouts }, asExercise(), T + 1100 * DAY);
  const code = await S.encode(snap, builtIn);
  assert.ok(code.length <= S.CODE_LIMIT, `знаков: ${code.length}`);
  const got = await S.decode(code);
  assert.ok(got.log.length >= 5, `тренировок в сообщении: ${got.log.length}`);
  const cloud = await S.encode(snap, builtIn, 12000), days = (await S.decode(cloud)).log;
  assert.ok(cloud.length <= 12000 && days.length >= 20, `тренировок в облаке: ${days.length}`);
  days.forEach((w, i) => assert.deepEqual([L.localDate(w.t), w.name, w.items], [L.localDate(snap.log[i].t), snap.log[i].name, snap.log[i].items]));
  assert.equal(got.ex.length, snap.ex.length);
  for (const e of snap.ex) {
    const other = got.ex.find((x) => x.id === e.id).sessions;
    for (const m of ['w', 'e1', 'r']) assert.equal(S.best(other, m)[m], S.best(e.sessions, m)[m]);
    assert.equal(L.localDate(other.at(-1).t), L.localDate(e.sessions.at(-1).t));
  }
});

test('облако видит только шифр, канал переживает пересылку и сохранение', async () => {
  const { token, pass } = C.newChannel(), other = C.newChannel();
  const sealed = await C.seal(token, 'Лёха жмёт 80');
  assert.notEqual(sealed, await C.seal(token, 'Лёха жмёт 80'));
  assert.equal(await C.unseal(token, sealed), 'Лёха жмёт 80');
  await assert.rejects(C.unseal(other.token, sealed));
  await assert.rejects(C.unseal(token, sealed.slice(0, 20) + (sealed[20] === 'A' ? 'B' : 'A') + sealed.slice(21)));
  const snap = S.snapshot({ me: { id: 'me1', name: 'Я' }, workouts: [wk('a', T, [set(80, 8)])] }, asExercise(), T + DAY);
  const text = `Моя статистика\n\n${C.channelLine(token)}\n${await S.encode(snap, builtIn)}`;
  assert.equal(C.channelIn(text), token);
  assert.equal((await S.decode(text)).name, 'Я');
  assert.equal(C.channelIn('KACHKASYNC:коротко'), '');
  const raw = { workouts: [], programs: [], me: { id: 'a', name: 'Я', auto: true, sync: { token, pass } }, friends: [{ ...snap, sync: token }, { ...snap, sync: '<b>' }] };
  const data = L.cleanData(raw, GROUPS);
  assert.deepEqual(data.me, raw.me);
  assert.deepEqual(data.friends.map((f) => f.sync), [token, '']);
});

test('сравнение: свои упражнения сходятся по названию, при равном весе решают повторы', () => {
  const s = (w, wr, t = T) => ({ t, w, wr, e1: L.e1rm(w, wr), vol: w * wr, r: wr, reps: wr });
  const ex = (id, name, kind, ...sessions) => ({ id, name, kind, sessions });
  const me = { ex: [ex('bench', 'Жим', 'weight', s(80, 8)), ex('mine', 'Тяга Йейтса', 'weight', s(60, 8)), ex('plank', '', 'time', s(0, 60))] };
  const friend = { ex: [ex('bench', '', 'weight', s(80, 5)), ex('his', 'тяга йейтса ', 'weight', s(70, 8)), ex('plank', '', 'time', s(0, 60)), ex('squat', '', 'weight', s(100, 5)), ex('future', '', 'weight', s(1, 1))] };
  const known = [...EXERCISES, { id: 'mine', name: 'Тяга Йейтса', kind: 'weight' }];
  const { both, onlyFriend } = S.compare(me, friend, known);
  assert.deepEqual(Object.fromEntries(both.map((r) => [r.id, S.leader(r, 'w')])), { bench: 1, mine: -1, plank: 0 });
  assert.deepEqual(onlyFriend, [EXERCISES.find((e) => e.id === 'squat').name]);
});

test('sw.js соответствует файлам (иначе запусти npm run stamp)', () => {
  assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), stamped());
});
