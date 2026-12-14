// Анатомическая фигура для анимаций техники. Единицы — сантиметры, ось y вверх.
//
// Каждая мышца задана «сечениями» вдоль кости: [кость, u, v1, v2].
// u — доля длины кости от ближнего сустава (0) до дальнего (1), v — отступ поперёк в см.
// Сечение может лежать на двух костях: [кость, u, v, кость, u, v]. Так мышца тянется через сустав.
// Сбоку +v смотрит вперёд (у таза и спины тоже), спереди и сзади +v смотрит наружу от середины тела.
// Кости: T — туловище, A — плечо, F — предплечье, L — бедро, S — голень.

export const LEN = { torso: 48, arm: 30, fore: 25, thigh: 42, shank: 41 };

const SIDE_BODY = {
  T: [['T', -0.14, -8, 5], ['T', -0.02, -12, 8], ['T', 0.12, -11.5, 9], ['T', 0.28, -8.8, 9], ['T', 0.45, -9.6, 10], ['T', 0.65, -11.6, 11.8],
    ['T', 0.8, -12, 12], ['T', 0.94, -10.5, 9.5], ['T', 1.06, -7.5, 5], ['T', 1.2, -5.2, 4]],
  A: [['A', -0.14, -4, 4], ['A', 0.06, -5.8, 5.4], ['A', 0.3, -5.6, 5], ['A', 0.6, -5, 5], ['A', 0.85, -4, 4], ['A', 1.04, -3.6, 3.4]],
  F: [['F', -0.08, -3.2, 3], ['F', 0.08, -4.3, 4.2], ['F', 0.25, -4.7, 4.5], ['F', 0.5, -3.8, 3.7], ['F', 0.8, -2.6, 2.5], ['F', 1.02, -2.4, 2.3]],
  L: [['L', -0.1, -8, 7], ['L', 0.05, -10, 8.6], ['L', 0.25, -9.7, 9.2], ['L', 0.45, -8.8, 9], ['L', 0.65, -7.2, 8], ['L', 0.85, -5.8, 6.8], ['L', 1.05, -4.8, 5.6]],
  S: [['S', -0.06, -4.6, 5.2], ['S', 0.1, -6, 5], ['S', 0.26, -7.4, 4.8], ['S', 0.42, -6.5, 4.3], ['S', 0.62, -4.3, 3.6], ['S', 0.82, -3, 3], ['S', 1.04, -3, 3.2]],
};
const HEAD_SIDE = [[-5, 0], [-5.3, 6], [-8.6, 11], [-10, 17], [-8, 23], [-2.5, 26.3], [3.5, 25.5], [7.6, 21.8], [8.9, 18.4], [8.3, 16.6], [10.8, 13.4], [8.8, 12.2], [9.2, 10.4], [8.3, 9.2], [8.6, 7.2], [5.4, 5.4], [3.8, 3], [4, 0]];
const SHOE = [[-5.6, -7.4], [-6.6, -3], [-4.2, 3], [3.8, 3.4], [9, -0.8], [16, -3.2], [19, -5.6], [17.5, -7.6], [6, -7.2]];

// Порядок внутри списков — порядок рисования
const SIDE_MUSCLES = {
  torso: [
    ['erector', [['T', -0.02, -11.8, -8], ['T', 0.14, -11.3, -6], ['T', 0.3, -8.6, -4.4], ['T', 0.46, -9.5, -5.5], ['T', 0.6, -11, -8.5]]],
    ['abs', [['T', -0.06, 4, 6.5], ['T', 0.1, 5, 9], ['T', 0.28, 5.4, 9], ['T', 0.44, 6.2, 10], ['T', 0.58, 8, 11.4]], { crease: [0.35, 0.55, 0.74] }],
    ['obliques', [['T', 0.05, -3.5, 4.6], ['T', 0.2, -4.6, 5.3], ['T', 0.35, -4, 5.9], ['T', 0.5, -1.5, 7.6], ['T', 0.6, 2.5, 8]]],
    ['rear', [['T', 0.97, -9, -5], ['T', 0.86, -11, -3], ['T', 0.74, -11.4, -1.5], ['T', 0.66, -10.5, -3]]],
    ['serratus', [['T', 0.5, 2, 7.4], ['T', 0.62, 1.2, 8], ['T', 0.74, 0.5, 6.5]]],
    ['lats', [['T', 0.16, -9.5, -7.5], ['T', 0.32, -8.8, -3], ['T', 0.48, -9.8, 0.4], ['T', 0.64, -11.2, 1.8], ['T', 0.78, -8, 2], ['T', 0.9, -4, 1]]],
    ['traps', [['T', 1.24, -5.2, -3.2], ['T', 1.1, -7, -1.5], ['T', 0.99, -9.8, -3], ['T', 0.82, -12, -8], ['T', 0.64, -11.7, -10]]],
    ['pecs', [['T', 0.6, 11.4, 'T', 0.95, 8.8], ['T', 0.62, 9.2, 'T', 0.97, 6.4], ['T', 0.69, 5, 'T', 0.97, 3.4], ['T', 0.8, 1.5, 'T', 0.95, 0.5]]],
  ],
  leg: [
    ['gmed', [['T', 0.17, -5, 2.5], ['T', 0.08, -5, 3.6], ['T', -0.02, -2, 2.6]]],
    ['quads', [['L', 0.1, -1, 4.6], ['L', 0.3, -2.4, 5.2], ['L', 0.52, -2.7, 5.2], ['L', 0.72, -2.4, 4.6], ['L', 0.9, -0.5, 3.4]]],
    ['quads', [['L', -0.02, 4, 6.6], ['L', 0.2, 5, 9.2], ['L', 0.45, 5, 9.1], ['L', 0.68, 4.6, 8], ['L', 0.88, 3.4, 6.4], ['L', 0.98, 3.2, 5]]],
    ['hams', [['L', 0.12, -9, -3.4], ['L', 0.3, -9.6, -2.8], ['L', 0.5, -8.7, -3], ['L', 0.7, -7, -2.8], ['L', 0.9, -5.7, -2.8], ['S', 0.05, -4, -2.4]], { crease2: 0.45 }],
    ['calves', [['S', 0.28, -2.4, -0.4], ['S', 0.48, -5.2, -0.8], ['S', 0.64, -4.2, -1], ['S', 0.84, -3, -1.8]]],
    ['calves', [['L', 0.95, -4.6, -2.4], ['S', 0.08, -6, -1.6], ['S', 0.25, -7.8, -1.7], ['S', 0.4, -6.9, -2.2], ['S', 0.54, -4.8, -3]]],
    ['peroneus', [['S', 0.1, -0.9, 1], ['S', 0.32, -1.5, 0.9], ['S', 0.58, -0.8, 0.9], ['S', 0.82, -1.4, -0.4]]],
    ['tibialis', [['S', 0.07, 1.6, 4], ['S', 0.25, 1, 4.9], ['S', 0.5, 1, 4], ['S', 0.8, 1.4, 2.8]]],
    ['glutes', [['T', 0.15, -11.2, -4.4], ['T', 0.04, -13.4, -1.8], ['L', 0.02, -12.6, 0.6], ['L', 0.16, -10, 1], ['L', 0.3, -3.4, 0.4]]],
  ],
  arm: [
    ['triceps', [['A', 0.1, -4.6, -1.6], ['A', 0.3, -6.3, -0.9], ['A', 0.5, -6.2, -0.9], ['A', 0.7, -5.1, -1.1], ['A', 0.88, -4, -1.8], ['A', 1, -3.4, -2.2]], { crease2: 0.5 }],
    ['brachialis', [['A', 0.46, -0.8, 0.8], ['A', 0.64, -1, 1.2], ['A', 0.82, -1, 1.4], ['A', 0.96, -0.4, 1.4]]],
    ['biceps', [['A', 0.16, 0.8, 2.6], ['A', 0.36, 0.5, 5.4], ['A', 0.56, 0.6, 5.8], ['A', 0.76, 1, 4.6], ['F', 0.02, 1.2, 2.8], ['F', 0.12, 1, 2]]],
    ['forearm', [['F', 0.02, -3.4, 0], ['F', 0.22, -4.7, 0.6], ['F', 0.48, -3.8, 0.4], ['F', 0.84, -2, -0.2]], { crease2: 0.5 }],
    ['forearm', [['A', 0.82, 0.8, 2.8], ['F', 0.06, 0.6, 4.2], ['F', 0.26, 0.8, 4.4], ['F', 0.5, 0.7, 3.4], ['F', 0.84, 0.4, 1.8]]],
    ['rdelt', [['A', -0.16, -3, -0.8], ['A', -0.02, -6.4, -1.6], ['A', 0.16, -6.2, -1.8], ['A', 0.34, -4, -1], ['A', 0.5, -0.6, 0]]],
    ['mdelt', [['A', -0.2, -1.4, 1.4], ['A', -0.04, -2, 1.8], ['A', 0.16, -2, 1.8], ['A', 0.36, -1.2, 1.2], ['A', 0.53, -0.3, 0.5]]],
    ['fdelt', [['A', -0.16, 0.8, 3], ['A', -0.02, 1.6, 6], ['A', 0.16, 1.7, 5.9], ['A', 0.34, 1, 3.8], ['A', 0.5, 0.1, 0.8]]],
  ],
};

const FRONT_BODY = {
  T: [['T', -0.16, 0, 9], ['T', -0.06, 0, 17], ['T', 0.06, 0, 16.6], ['T', 0.28, 0, 13.6], ['T', 0.45, 0, 14.6], ['T', 0.65, 0, 17.2], ['T', 0.8, 0, 18.4], ['T', 0.93, 0, 17.8], ['T', 1.01, 0, 14], ['T', 1.07, 0, 8.6], ['T', 1.14, 0, 6], ['T', 1.28, 0, 5.8]],
  A: [['A', -0.14, -3.5, 4], ['A', 0.04, -5, 6.2], ['A', 0.25, -4.8, 5.8], ['A', 0.55, -4.6, 5], ['A', 0.85, -3.8, 4.2], ['A', 1.04, -3.4, 3.6]],
  F: [['F', -0.08, -3, 3], ['F', 0.08, -4.5, 4.6], ['F', 0.25, -5, 5], ['F', 0.5, -3.8, 3.8], ['F', 0.8, -2.6, 2.6], ['F', 1.02, -2.5, 2.5]],
  L: [['L', -0.1, -7, 7], ['L', 0.05, -8.4, 8.2], ['L', 0.25, -8.2, 8.8], ['L', 0.5, -7.2, 8.2], ['L', 0.75, -6.4, 6.6], ['L', 1.05, -5, 5]],
  S: [['S', -0.06, -4.6, 4.8], ['S', 0.12, -5.4, 5.4], ['S', 0.28, -6, 5.8], ['S', 0.5, -4.6, 4.6], ['S', 0.8, -3, 3], ['S', 1.04, -3.2, 3.2]],
};
const HEAD_FRONT = [[0, 2.2], [3.4, 2.8], [6.6, 6.6], [8.2, 12], [8.9, 17.5], [7.2, 22.6], [0, 25.4]];
const EAR_FRONT = [[8, 11], [9.8, 12.6], [10, 15.6], [8.6, 15.6]];
const SHOE_FRONT = [[-3.6, 3], [-4.6, -3], [-4.6, -7.4], [5.2, -7.4], [5.4, -3], [3.6, 3]];

const LIMBS_FRONT = {
  leg: [
    ['adductors', [['L', -0.02, -7, -1.6], ['L', 0.18, -8, -2.6], ['L', 0.36, -6.6, -2.8], ['L', 0.5, -4.4, -2.8]]],
    ['quads', [['L', 0.08, 3.6, 7.2], ['L', 0.32, 3.8, 8.6], ['L', 0.58, 3.6, 7.6], ['L', 0.84, 2.4, 5.2]]],
    ['quads', [['L', 0.44, -4.6, -2.2], ['L', 0.64, -6.8, -2], ['L', 0.82, -6.6, -1.8], ['L', 0.96, -4, -2]]],
    ['quads', [['L', 0, -1.2, 3.4], ['L', 0.25, -2.6, 4], ['L', 0.55, -2.3, 3.7], ['L', 0.8, -1.8, 2.4], ['L', 0.93, -1.2, 1.4]]],
    ['calves', [['S', 0.08, -4.6, -1.8], ['S', 0.26, -6.2, -1.4], ['S', 0.46, -4.8, -1.4], ['S', 0.66, -2.8, -1.4]]],
    ['peroneus', [['S', 0.1, 3.2, 4.8], ['S', 0.3, 3.6, 5.8], ['S', 0.54, 2.6, 4.2], ['S', 0.8, 1.6, 2.6]]],
    ['tibialis', [['S', 0.08, 0.4, 3], ['S', 0.28, -0.4, 3.4], ['S', 0.54, -0.6, 2.4], ['S', 0.84, -1.2, 0.8]]],
  ],
  arm: [
    ['brachialis', [['A', 0.42, 2.4, 4.4], ['A', 0.62, 2.6, 5], ['A', 0.84, 1.4, 4]]],
    ['biceps', [['A', 0.16, -2, 1], ['A', 0.38, -4.2, 2.8], ['A', 0.6, -4.4, 3], ['A', 0.8, -3, 1.8], ['F', 0.04, -0.8, 1]], { crease2: 0.5 }],
    ['forearm', [['F', 0.02, -3.8, 0], ['F', 0.22, -5, 0], ['F', 0.5, -3.6, -0.2], ['F', 0.86, -2, -0.4]], { crease2: 0.5 }],
    ['forearm', [['A', 0.84, 1.6, 3.6], ['F', 0.1, 0.4, 4.8], ['F', 0.28, 0.3, 4.8], ['F', 0.55, 0.2, 3.2], ['F', 0.86, 0, 1.8]]],
    ['fdelt', [['A', -0.18, -2.6, 0.6], ['A', -0.02, -5.4, 1.4], ['A', 0.18, -4.6, 1.6], ['A', 0.36, -1.8, 1.6], ['A', 0.52, 0.4, 1.4]]],
    ['mdelt', [['A', -0.2, 0.2, 3], ['A', -0.02, 1.2, 6.6], ['A', 0.18, 1.4, 6.6], ['A', 0.36, 1.4, 5], ['A', 0.54, 1.2, 2.2]]],
  ],
};
const FRONT_MUSCLES = {
  torso: [
    ['obliques', [['T', 0.04, 5, 14], ['T', 0.2, 5.8, 13.8], ['T', 0.38, 6.4, 13.8], ['T', 0.56, 7, 14.8]]],
    ['serratus', [['T', 0.5, 9, 14.6], ['T', 0.6, 10.5, 16.2], ['T', 0.72, 13, 17]]],
    ['abs', [['T', -0.04, 0.4, 2.6], ['T', 0.12, 0.4, 5], ['T', 0.3, 0.4, 5.8], ['T', 0.48, 0.4, 6.6], ['T', 0.62, 0.4, 5.6]], { crease: [0.42, 0.6, 0.78], mid: true }],
    ['traps', [['T', 1.2, 4.6, 5.6], ['T', 1.11, 4.4, 6.8], ['T', 1.05, 5.6, 9.6], ['T', 1, 10, 14.4]]],
    ['pecs', [['T', 0.64, 0.5, 'T', 0.97, 0.5], ['T', 0.59, 5, 'T', 0.99, 5.5], ['T', 0.62, 10.5, 'T', 0.99, 11], ['T', 0.74, 15.6, 'T', 0.96, 15.4], ['A', 0.3, -2.2, 'A', 0.1, -1]]],
  ],
  ...LIMBS_FRONT,
};
const BACK_MUSCLES = {
  torso: [
    ['lats', [['T', 0.1, 0.5, 2.4], ['T', 0.26, 0.6, 9], ['T', 0.42, 0.6, 13.6], ['T', 0.56, 0.8, 16.4], ['T', 0.68, 5, 17.6], ['T', 0.8, 12, 17.8], ['A', 0.2, -3.6, 'A', 0.08, -2]]],
    ['erector', [['T', -0.02, 0.5, 2.6], ['T', 0.12, 0.5, 3.8], ['T', 0.28, 0.5, 3.6], ['T', 0.46, 0.5, 2.4]]],
    ['rear', [['T', 0.66, 6.5, 'T', 0.72, 5.8], ['T', 0.65, 11, 'T', 0.82, 10], ['T', 0.73, 15.5, 'T', 0.88, 14.5], ['A', 0.2, -2.6, 'A', 0.08, -1]]],
    ['rear', [['T', 0.74, 5.4, 'T', 0.91, 5.8], ['T', 0.82, 10.4, 'T', 0.95, 10.4], ['T', 0.89, 15, 'T', 0.97, 14.6]]],
    ['traps', [['T', 1.26, 0.3, 4.4], ['T', 1.1, 0.3, 6.8], ['T', 1.01, 0.3, 14.6], ['T', 0.93, 0.3, 10.6], ['T', 0.76, 0.3, 5], ['T', 0.5, 0.3, 0.9]]],
    ['glutes', [['T', 0.1, 0.5, 11], ['T', 0, 0.6, 15.6], ['T', -0.1, 0.7, 16.4], ['T', -0.2, 1.4, 12]]],
  ],
  leg: [],
  arm: [
    ['forearm', [['F', 0.02, -3.8, 0.2], ['F', 0.22, -5, 0.2], ['F', 0.5, -3.6, 0], ['F', 0.86, -2, 0]], { crease2: 0.5 }],
    ['forearm', [['A', 0.86, 1.4, 3.4], ['F', 0.1, 0.4, 4.8], ['F', 0.28, 0.4, 4.8], ['F', 0.55, 0.2, 3.2], ['F', 0.86, 0.2, 1.8]], { crease2: 0.5 }],
    ['triceps', [['A', 0.14, -3, 2], ['A', 0.36, -4.8, 4.8], ['A', 0.56, -4.6, 4.8], ['A', 0.74, -3, 3.2], ['A', 0.97, -1.4, 1.4]], { crease2: 0.5 }],
    ['mdelt', [['A', -0.2, 0.4, 3], ['A', -0.02, 1.6, 6.6], ['A', 0.18, 1.8, 6.6], ['A', 0.36, 1.6, 5], ['A', 0.54, 1.2, 2.2]]],
    ['rdelt', [['A', -0.18, -2.8, 0.8], ['A', -0.02, -5.2, 1.8], ['A', 0.18, -4.6, 2], ['A', 0.36, -1.8, 1.8], ['A', 0.52, 0.4, 1.4]]],
  ],
};

// ---------- геометрия ----------
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const mix = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
export const polar = (deg, r = 1) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Средний сустав по двум крайним. side: +1 — сгиб влево от направления a→b, −1 — вправо
export function joint(a, b, l1, l2, side) {
  const d = Math.min(dist(a, b), (l1 + l2) * 0.9995), dir = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [a[0] + dir[0] * x - dir[1] * h * side, a[1] + dir[1] * x + dir[0] * h * side];
}

function bone(p, q, turn) {
  const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1;
  return { o: p, d, n: [(-d[1] / l) * turn, (d[0] / l) * turn] };
}
const at = (b, u, v) => [b.o[0] + b.d[0] * u + b.n[0] * v, b.o[1] + b.d[1] * u + b.n[1] * v];
const local = (b, [x, y]) => { const l = Math.hypot(...b.d) || 1; return at(b, x / l, y); };

// ---------- рисование ----------
export const PALETTES = {
  light: { body: ['#aeb5bc', '#d9dde1', '#b7bec5'], rest: ['#98a1a9', '#c3c9cf', '#9fa8b0'], line: '#6c757e', far: '#b9c0c6', skin: ['#b3bac1', '#e0e4e7', '#bcc3c9'], shoe: '#4c555e', gear: '#89939c', gearDark: '#5d6770', pad: '#3a434b', floor: '#cbd2d7' },
  dark: { body: ['#59636c', '#8b959e', '#5f6972'], rest: ['#5f6972', '#929ca5', '#66707a'], line: '#2c343b', far: '#3d464e', skin: ['#626c75', '#99a3ab', '#69737c'], shoe: '#48535d', gear: '#77828c', gearDark: '#56606a', pad: '#414c56', floor: '#343d45' },
};
const PRIMARY = { soft: [[205, 72, 66], [244, 128, 116], [200, 66, 62]], hard: [[176, 16, 26], [247, 62, 54], [168, 12, 24]], line: '#7d0c15' };
const SECONDARY = { soft: [[205, 128, 112], [238, 178, 162], [202, 124, 110]], hard: [[206, 110, 92], [246, 166, 144], [200, 104, 88]], line: '#95503f' };
const mixColor = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(' ')})`;

function curve(ctx, pts, closed) {
  const n = pts.length, p = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  ctx.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) ctx.closePath();
}

function volume(ctx, a, b, colors) {
  const g = ctx.createLinearGradient(...a, ...(dist(a, b) < 0.1 ? add(b, [0.1, 0]) : b));
  g.addColorStop(0, colors[0]);
  g.addColorStop(0.5, colors[1]);
  g.addColorStop(1, colors[2]);
  return g;
}

function sections(bones, stations) {
  const lo = [], hi = [];
  for (const s of stations) {
    const [b, u, v] = s, second = s.length === 4 ? [b, u, s[3]] : s.slice(3);
    lo.push(at(bones[b], u, v));
    hi.push(at(bones[second[0]], second[1], second[2]));
  }
  return { lo, hi };
}

function limb(ctx, bones, stations, colors) {
  const { lo, hi } = sections(bones, stations), m = Math.floor(lo.length / 2);
  return { path() { ctx.beginPath(); curve(ctx, [...lo, ...hi.toReversed()], true); }, fill: () => volume(ctx, lo[m], hi[m], colors) };
}

// Силуэт из нескольких частей с общим контуром: сначала обводка всех, потом заливка
function silhouette(ctx, parts, line) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.1;
  for (const p of parts) { p.path(); ctx.stroke(); }
  for (const p of parts) { p.path(); ctx.fillStyle = typeof p.fill === 'function' ? p.fill() : p.fill; ctx.fill(); }
}
const blob = (ctx, pts, fill) => ({ path() { ctx.beginPath(); curve(ctx, pts, true); }, fill });
const ball = (ctx, c, r, fill) => ({ path() { ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 7); }, fill });

function muscle(ctx, bones, [id, stations, opt = {}], work, pal, alpha = 1) {
  const { lo, hi } = sections(bones, stations), n = lo.length;
  const role = work.primary.includes(id) ? PRIMARY : work.secondary.includes(id) ? SECONDARY : null;
  if (role) {
    // Сокращённая мышца становится толще в середине
    for (let i = 0; i < n; i++) {
      const c = mix(lo[i], hi[i], 0.5), k = 1 + 0.16 * work.tension * Math.sin((Math.PI * i) / (n - 1));
      lo[i] = add(c, add(lo[i], c, -1), k);
      hi[i] = add(c, add(hi[i], c, -1), k);
    }
  }
  const m = Math.floor(n / 2);
  const colors = role ? role.soft.map((c, i) => mixColor(c, role.hard[i], work.tension)) : pal.rest;
  const line = role ? role.line : pal.line;
  ctx.beginPath();
  curve(ctx, [...lo, ...hi.toReversed()], true);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = volume(ctx, lo[m], hi[m], colors);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.globalAlpha = 0.28 * alpha;
  ctx.lineWidth = 0.28;
  for (const f of [0.17, 0.34, 0.5, 0.66, 0.83]) {
    ctx.beginPath();
    curve(ctx, lo.map((p, i) => mix(p, hi[i], f)), false);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.75 * alpha;
  ctx.lineWidth = 0.5;
  if (opt.crease2) { ctx.beginPath(); curve(ctx, lo.map((p, i) => mix(p, hi[i], opt.crease2)).slice(1), false); ctx.stroke(); }
  for (const c of opt.crease || []) {
    const i = Math.min(n - 2, Math.floor(c * (n - 1))), k = c * (n - 1) - i;
    ctx.beginPath();
    ctx.moveTo(...mix(lo[i], lo[i + 1], k));
    ctx.lineTo(...mix(hi[i], hi[i + 1], k));
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  curve(ctx, [...lo, ...hi.toReversed()], true);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

const fist = (F) => [[1, -2.4], [1.1, -3.6], [1.24, -4], [1.36, -2.8], [1.38, 1.6], [1.26, 3.4], [1.1, 3.2], [1, 2.4]].map(([u, v]) => at(F, u, v));
export const gripOf = (elbow, wrist) => add(wrist, [(wrist[0] - elbow[0]) / dist(elbow, wrist), (wrist[1] - elbow[1]) / dist(elbow, wrist)], 5.4);

// J: hip, shoulder, elbow, wrist, knee, ankle, toe (угол стопы), look (угол головы); far — свои суставы дальних руки и ноги
export function drawSide(ctx, J, work, pal, held = () => {}) {
  const build = (P) => ({
    T: bone(J.hip, J.shoulder, -1), A: bone(P.shoulder, P.elbow, 1), F: bone(P.elbow, P.wrist, 1), L: bone(P.hip, P.knee, 1), S: bone(P.knee, P.ankle, 1),
  });
  const near = build(J), shift = J.depth || [2.5, 1.5];
  const moved = Object.fromEntries(['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'].map((k) => [k, J.far?.[k] || add(J[k], shift)]));
  const far = build(moved);
  const shoe = (ankle, toe, fill) => {
    // Носок сгибается в подушечке стопы, когда пятка поднята
    const f = bone(ankle, add(ankle, polar(toe)), 1), c = polar(J.toeBend || 0);
    return blob(ctx, SHOE.map(([x, y]) => local(f, x > 11 ? [11 + (x - 11) * c[0] - (y + 7.4) * c[1], -7.4 + (x - 11) * c[1] + (y + 7.4) * c[0]] : [x, y])), fill);
  };
  const farFill = [pal.far, pal.far, pal.far];

  silhouette(ctx, [shoe(moved.ankle, J.far?.toe ?? J.toe, pal.shoe), limb(ctx, far, SIDE_BODY.S, farFill), ball(ctx, moved.knee, 5, pal.far), limb(ctx, far, SIDE_BODY.L, farFill)], pal.line);
  silhouette(ctx, [limb(ctx, far, SIDE_BODY.A, farFill), ball(ctx, moved.elbow, 3.6, pal.far), limb(ctx, far, SIDE_BODY.F, farFill), blob(ctx, fist(far.F), pal.far)], pal.line);

  const base = at(near.T, 1.1, -0.6), up = Math.atan2(near.T.d[1], near.T.d[0]) * (180 / Math.PI);
  const H = bone(base, add(base, polar(J.look ?? up)), -1);
  const skull = HEAD_SIDE.map(([f, h]) => local(H, [h, f]));
  const body = [
    blob(ctx, skull, () => volume(ctx, local(H, [16, -10]), local(H, [16, 9]), pal.skin)),
    limb(ctx, near, SIDE_BODY.T, pal.body),
    shoe(J.ankle, J.toe, pal.shoe), limb(ctx, near, SIDE_BODY.S, pal.body), ball(ctx, J.knee, 5.1, pal.body[1]), limb(ctx, near, SIDE_BODY.L, pal.body),
  ];
  silhouette(ctx, body, pal.line);
  // ухо и линия челюсти, чтобы голова читалась в профиль
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  curve(ctx, [[13.2, -1.6], [16.2, -2.4], [16.6, -0.2], [14, 0.4], [12.8, -0.8]].map((p) => local(H, p)), true);
  ctx.moveTo(...local(H, [11.5, 0.2]));
  ctx.quadraticCurveTo(...local(H, [6.5, 1.5]), ...local(H, [6, 5]));
  ctx.stroke();

  for (const m of SIDE_MUSCLES.torso) muscle(ctx, near, m, work, pal);
  for (const m of SIDE_MUSCLES.leg) muscle(ctx, near, m, work, pal);
  ctx.beginPath();
  ctx.ellipse(...at(near.L, 1, 4.2), 2.1, 2.9, Math.atan2(near.L.d[1] + near.S.d[1], near.L.d[0] + near.S.d[0]) + Math.PI / 2, 0, 7);
  ctx.fillStyle = pal.skin[1];
  ctx.fill();
  ctx.lineWidth = 0.5;
  ctx.strokeStyle = pal.line;
  ctx.stroke();

  silhouette(ctx, [limb(ctx, near, SIDE_BODY.A, pal.body), ball(ctx, J.elbow, 3.8, pal.body[1]), limb(ctx, near, SIDE_BODY.F, pal.body)], pal.line);
  for (const m of SIDE_MUSCLES.arm) muscle(ctx, near, m, work, pal);
  // Рука закрывает грудь и спину, поэтому главная мышца просвечивает сквозь неё
  for (const m of SIDE_MUSCLES.torso) if (work.primary.includes(m[0])) muscle(ctx, near, m, work, pal, 0.5);
  held();
  hand(ctx, near.F, pal);
}

function hand(ctx, F, pal) {
  silhouette(ctx, [blob(ctx, fist(F), () => volume(ctx, at(F, 1.2, -4), at(F, 1.2, 3.6), pal.skin))], pal.line);
  ctx.lineWidth = 0.4;
  ctx.strokeStyle = pal.line;
  for (const v of [-1.9, -0.1, 1.6]) { ctx.beginPath(); ctx.moveTo(...at(F, 1.18, v)); ctx.lineTo(...at(F, 1.36, v * 0.9)); ctx.stroke(); }
}

// Спереди и сзади фигура симметрична: J описывает сторону x > 0
export function drawFacing(ctx, J, work, pal, { back = false, held = () => {} } = {}) {
  const set = back ? BACK_MUSCLES : FRONT_MUSCLES;
  const flip = (p, s) => [p[0] * s, p[1]];
  const top = add(J.pelvis, [0, 50]);
  const sides = [-1, 1].map((s) => {
    const T = { o: J.pelvis, d: [0, 50], n: [s, 0] };
    const b = { T, A: bone(flip(J.shoulder, s), flip(J.elbow, s), s), F: bone(flip(J.elbow, s), flip(J.wrist, s), s) };
    if (J.knee) { b.L = bone(flip(J.hip, s), flip(J.knee, s), s); b.S = bone(flip(J.knee, s), flip(J.ankle, s), s); }
    return b;
  });
  const headBase = add(top, [0, 8.5 + (J.nod || 0)]);
  const head = [...HEAD_FRONT, ...HEAD_FRONT.slice(1, -1).toReversed().map(([x, y]) => [-x, y])].map((p) => add(headBase, p));
  const trunk = sides.map((b) => sections(b, FRONT_BODY.T).hi);
  const torso = blob(ctx, [...trunk[1], ...trunk[0].toReversed()], () => {
    const g = ctx.createLinearGradient(-18, 0, 18, 0);
    g.addColorStop(0, pal.body[0]); g.addColorStop(0.5, pal.body[1]); g.addColorStop(1, pal.body[2]);
    return g;
  });
  const legs = J.knee ? sides.flatMap((b, i) => [
    blob(ctx, SHOE_FRONT.map(([x, y]) => add(flip(J.ankle, i ? 1 : -1), [x * (i ? 1 : -1), y])), pal.shoe),
    limb(ctx, b, FRONT_BODY.S, pal.body), limb(ctx, b, FRONT_BODY.L, pal.body)]) : [];
  const ears = [-1, 1].map((s) => blob(ctx, EAR_FRONT.map(([x, y]) => add(headBase, [x * s, y])), pal.skin[0]));
  silhouette(ctx, [...legs, torso, ...ears, blob(ctx, head, () => volume(ctx, add(headBase, [-8, 14]), add(headBase, [8, 14]), pal.skin))], pal.line);
  if (!back) {
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (const s of [-1, 1]) { ctx.moveTo(headBase[0] + s * 1.8, headBase[1] + 15.4); ctx.lineTo(headBase[0] + s * 5, headBase[1] + 15.6); }
    ctx.moveTo(headBase[0] - 0.4, headBase[1] + 14); ctx.lineTo(headBase[0] - 1.2, headBase[1] + 9.8); ctx.lineTo(headBase[0] + 1, headBase[1] + 9.6);
    ctx.moveTo(headBase[0] - 2.4, headBase[1] + 6.8); ctx.lineTo(headBase[0] + 2.4, headBase[1] + 6.8);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const m of set.torso.filter(([id]) => id !== 'pecs')) for (const b of sides) muscle(ctx, b, m, work, pal);
  if (J.knee) for (const m of set.leg) for (const b of sides) muscle(ctx, b, m, work, pal);
  for (const b of sides) silhouette(ctx, [limb(ctx, b, FRONT_BODY.A, pal.body), ball(ctx, at(b.F, 0, 0), 3.8, pal.body[1]), limb(ctx, b, FRONT_BODY.F, pal.body)], pal.line);
  const [arms, over] = [set.arm.filter(([id]) => !id.endsWith('delt')), set.arm.filter(([id]) => id.endsWith('delt'))];
  for (const b of sides) for (const m of arms) muscle(ctx, b, m, work, pal);
  for (const m of set.torso.filter(([id]) => id === 'pecs')) for (const b of sides) muscle(ctx, b, m, work, pal);
  for (const b of sides) for (const m of over) muscle(ctx, b, m, work, pal);
  held();
  for (const b of sides) hand(ctx, b.F, pal);
}
