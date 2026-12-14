// Техника упражнений: траектория суставов, снаряды, подсказки.
// pose(k): k = 0 — исходное положение, k = 1 — конец первой фазы. short — где мышца сокращена (0 или 1).
// box: [слева, снизу, ширина, высота] в сантиметрах. phases: [секунды, подпись] туда и обратно.
import { add, drawFacing, drawSide, gripOf, joint, LEN, mix, PALETTES, polar } from './anatomy.js';

const { torso, arm, fore, thigh, shank } = LEN;

export const MUSCLES = {
  quads: 'Квадрицепс', hams: 'Бицепс бедра', glutes: 'Ягодичные', calves: 'Икры', pecs: 'Грудные',
  fdelt: 'Передняя дельта', mdelt: 'Средняя дельта', rdelt: 'Задняя дельта', triceps: 'Трицепс', biceps: 'Бицепс',
  brachialis: 'Плечевая мышца', forearm: 'Предплечья', lats: 'Широчайшие', traps: 'Трапеция', rear: 'Мышцы лопатки',
  erector: 'Разгибатели спины', abs: 'Пресс', obliques: 'Косые мышцы', adductors: 'Приводящие',
};

// ---------- снаряды ----------
function tools(ctx, pal) {
  const stroke = (w, color) => { ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
  const g = {
    line(pts, w = 3, color = pal.gear) { stroke(w, color); ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); },
    // Подушка: верхняя поверхность проходит ровно через a и b, толщина уходит вправо от направления a→b
    pad(a, b, w = 6) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / l) * (w / 2), (-(b[0] - a[0]) / l) * (w / 2)];
      g.line([add(a, n), add(b, n)], w, pal.pad);
    },
    box(x, y, w, h, r) { ctx.fillStyle = pal.pad; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); },
    disc(c, r, color = pal.gear, alpha = 1) { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(...c, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; },
    ring(c, r, w = 1.4, color = pal.gearDark) { stroke(w, color); ctx.beginPath(); ctx.arc(...c, r, 0, 7); ctx.stroke(); },
    floor(y = 0) { g.line([[-400, y - 1.5], [400, y - 1.5]], 3, pal.floor); },
    // Блин виден с торца грифа: полупрозрачный, чтобы не закрывать мышцы
    plate(c, r = 21) { g.disc(c, r, '#3b78e0', 0.2); g.ring(c, r, 1.6, '#3b78e0'); g.ring(c, r * 0.62, 0.7, '#3b78e0'); g.disc(c, 3.2, pal.gearDark); g.disc(c, 1.6, pal.gear); },
    bell(c, r = 7.5) { g.disc(c, r, pal.gearDark); g.ring(c, r - 0.6, 1.2, pal.gear); g.disc(c, 2, pal.gear); },
    // Гантель вид сбоку: ручка вдоль deg
    dumbbell(c, deg = 0) {
      const d = polar(deg);
      g.line([add(c, d, -9), add(c, d, 9)], 2.6, pal.gear);
      for (const s of [-1, 1]) { ctx.lineCap = 'butt'; stroke(13, pal.gearDark); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(...add(c, d, 6 * s)); ctx.lineTo(...add(c, d, 13 * s)); ctx.stroke(); g.line([add(add(c, d, 9.5 * s), polar(deg + 90), -5), add(add(c, d, 9.5 * s), polar(deg + 90), 5)], 0.9, pal.gear); }
    },
  };
  return g;
}

// ---------- заготовки поз ----------
const down = (deg) => polar(-90 + deg); // направление вниз с отклонением вперёд
const standing = (x = 0) => ({ hip: [x, 89], knee: [x + 1.5, 47.5], ankle: [x - 1, 7.5], toe: 0 });
const trunk = (hip, deg) => add(hip, polar(deg), torso);
const arms = (J, elbow, wrist) => ({ ...J, elbow, wrist });
const legs = (J, ankle, toe, side) => ({ ...J, ankle, toe, knee: joint(J.hip, ankle, thigh, shank, side) });

export const DEMOS = {
  hack: {
    view: 'side', box: [-66, -6, 146, 176], short: 0, primary: ['quads'], secondary: ['glutes'],
    phases: [[2.4, 'Опускайся плавно. Вдох'], [1.6, 'Дави всей стопой. Выдох']],
    pose(k) {
      const r = polar(118), f = polar(28), ankle = [38, 22];
      const hip = add(add(ankle, r, mix(80, 46, k)), f, -17), J = legs({ hip, shoulder: add(hip, r, torso), look: 96 }, ankle, 28, 1);
      const wrist = add(add(J.shoulder, f, 21), r, -3);
      return arms(J, joint(J.shoulder, wrist, arm * 0.85, fore * 0.9, -1), wrist);
    },
    back(g, J) {
      const r = polar(118), f = polar(28);
      g.floor();
      g.line([add([38, 22], r, -32).map((v, i) => (i ? Math.max(v, 2) : v - 20)), add(add(J.hip, f, -20), r, 0)].map((p, i) => (i ? add(add([38, 22], f, -37), r, 168) : add(add([38, 22], f, -37), r, -8))), 4.5);
      g.line([[30, 1], [62, 1], [52, 22]], 4, g.dark);
      g.pad(add(add(J.hip, f, -12.5), r, 58), add(add(J.hip, f, -12.5), r, -12), 7);
      g.line([add(add([38, 22], f, -9), r, -9.6), add(add([38, 22], f, 24), r, -9.6)], 4);
    },
    front(g, J) { const r = polar(118), f = polar(28), p = add(add(J.shoulder, r, 7), f, 1); g.line([add(p, f, -11), add(p, f, 5)], 6, g.padColor); },
    held(g, J) { const r = polar(118), f = polar(28), p = gripOf(J.elbow, J.wrist); g.line([add(add(J.shoulder, r, 7), f, 4), p, add(p, f, 4)], 2.6); },
    cues: ['Спина и поясница прижаты к спинке всё движение', 'Колени смотрят туда же, куда носки', 'Опускайся, пока поясница не начинает отрываться'],
    mistakes: ['Колени сваливаются внутрь', 'Пятки отрываются от платформы', 'Резкий удар в колени при выпрямлении'],
  },

  bench: {
    view: 'side', box: [-88, -6, 150, 144], short: 0, primary: ['pecs'], secondary: ['triceps', 'fdelt'],
    phases: [[2.2, 'Опускай к низу груди. Вдох'], [1.4, 'Жми вверх. Выдох']],
    pose(k) {
      const J = legs({ hip: [0, 53], shoulder: [-47.8, 56], look: 180 }, [36, 7.5], 0, 1);
      const wrist = [mix(-46, -35, k), mix(107, 71, k ** 1.05)];
      return arms(J, [mix(-46.5, -37, k), mix(82.5, 46, k ** 1.05)], wrist);
    },
    back(g) { g.floor(); g.line([[-62, 1], [-62, 38]], 5); g.line([[-4, 1], [-4, 38]], 5); g.line([[-70, 1], [-54, 1]], 4); g.line([[-12, 1], [4, 1]], 4); g.pad([-82, 42.5], [6, 42.5], 7); },
    held(g, J) { g.plate(gripOf(J.elbow, J.wrist)); },
    cues: ['Сведи и опусти лопатки, не теряй это положение', 'Локти примерно под 45° к корпусу', 'Предплечья внизу вертикальны, ноги давят в пол'],
    mistakes: ['Отбивать штангу от груди', 'Разводить локти строго в стороны', 'Отрывать таз от скамьи'],
  },

  'lat-pulldown': {
    view: 'back', box: [-78, 22, 156, 176], short: 1, primary: ['lats'], secondary: ['biceps', 'rear', 'rdelt'],
    phases: [[1.4, 'Опусти плечи и тяни локти вниз. Выдох'], [2.4, 'Плавно отпускай вверх. Вдох']],
    pose(k) {
      const shoulder = [mix(16.5, 17.5, k), mix(109, 102.5, k)], wrist = [34, mix(155, 102, k)];
      return { pelvis: [0, 56], shoulder, wrist, elbow: joint(shoulder, wrist, arm, fore, -1) };
    },
    back(g, J) {
      const y = gripOf(J.elbow, J.wrist)[1];
      g.line([[0, 198], [0, y + 1]], 1.2, g.dark);
      g.line([[-56, y - 7], [-44, y], [44, y], [56, y - 7]], 3.2);
    },
    front(g) { g.pad([-21, 48], [21, 48], 9); g.line([[0, 38], [0, 10]], 7); },
    cues: ['Сначала опусти плечи, потом сгибай руки', 'Веди локти вниз к рёбрам, гриф — к верху груди', 'Вверху дай широчайшим растянуться'],
    mistakes: ['Раскачивать корпус', 'Тянуть гриф за голову', 'Тянуть одними руками, поднимая плечи к ушам'],
  },

  lateral: {
    view: 'front', box: [-92, 52, 184, 136], short: 1, primary: ['mdelt'], secondary: ['fdelt', 'traps'],
    phases: [[1.4, 'Поднимай локтями до уровня плеч. Выдох'], [2.4, 'Медленно опускай. Вдох']],
    pose(k) {
      const shoulder = [17.5, 136], a = mix(10, 84, k), elbow = add(shoulder, down(a), arm);
      return { pelvis: [0, 90], shoulder, elbow, wrist: add(elbow, down(a - mix(3, 10, k)), fore), hip: [8.5, 88], knee: [10, 47], ankle: [10, 7.5] };
    },
    held(g, J) { for (const s of [-1, 1]) { const c = gripOf(J.elbow, J.wrist); g.bell([c[0] * s, c[1]], 6.5); } },
    cues: ['Локти чуть согнуты, угол в них не меняется', 'Веди вверх локти, а не кисти', 'Остановись на уровне плеч'],
    mistakes: ['Забрасывать вес рывком корпуса', 'Поднимать плечи к ушам', 'Брать слишком тяжёлые гантели'],
  },

  'db-curl': {
    view: 'side', box: [-48, 66, 104, 118], short: 1, primary: ['biceps'], secondary: ['brachialis', 'forearm'],
    phases: [[1.4, 'Сгибай руки, локти на месте. Выдох'], [2.4, 'Медленно опускай. Вдох']],
    pose(k) {
      const J = { ...standing(), shoulder: trunk([0, 89], 90) }, elbow = add(J.shoulder, down(mix(2, 8, k)), arm);
      return arms(J, elbow, add(elbow, down(mix(10, 142, k)), fore));
    },
    held(g, J) { g.bell(gripOf(J.elbow, J.wrist), 7); },
    cues: ['Локти прижаты к бокам и не уходят вперёд', 'Ладони развёрнуты вверх', 'Опускай дольше, чем поднимаешь'],
    mistakes: ['Раскачиваться корпусом', 'Бросать гантели вниз', 'Заламывать кисти назад'],
  },

  'leg-curl': {
    view: 'side', box: [-108, -6, 196, 142], short: 1, primary: ['hams'], secondary: ['calves'],
    phases: [[1.4, 'Сгибай ноги, тяни пятки к тазу. Выдох'], [2.6, 'Медленно выпрямляй. Вдох']],
    pose(k) {
      const hip = [0, 73], shoulder = [47, 76], knee = [-41.5, 69], ankle = add(knee, polar(mix(183, 72, k)), shank);
      const J = { hip, shoulder, knee, ankle, toe: mix(183, 72, k) + 78, look: 12, depth: [3, 2] };
      return arms(J, [55, 49], [67, 30]);
    },
    back(g, J) {
      g.floor();
      g.line([[-22, 1], [-22, 56]], 5); g.line([[46, 1], [46, 58]], 5); g.line([[-36, 1], [60, 1]], 4);
      g.pad([-33, 62], [8, 64], 7); g.pad([10, 64], [64, 62], 7);
      g.line([[46, 34], [68, 25]], 3);
      const r = add(J.ankle, polar(Math.atan2(J.ankle[1] - J.knee[1], J.ankle[0] - J.knee[0]) * 57.3 - 90), 8);
      g.line([[-42, 62], r], 3.6); g.disc([-42, 62], 4);
    },
    front(g, J) { const a = Math.atan2(J.ankle[1] - J.knee[1], J.ankle[0] - J.knee[0]) * 57.3, c = add(add(J.ankle, polar(a), -5), polar(a - 90), 7.6); g.disc(c, 5.4, g.padColor); g.disc(c, 1.8); },
    cues: ['Таз прижат к скамье', 'Колени сразу за краем подушки', 'Задержись на секунду в верхней точке'],
    mistakes: ['Отрывать таз и прогибать поясницу', 'Бросать вес вниз', 'Работать рывками'],
    note: 'В твоём зале тренажёр может быть для сгибания сидя. Принцип тот же: таз прижат, пятки идут под сиденье, назад — медленно.',
  },

  'db-incline': {
    view: 'side', box: [-84, -6, 150, 156], short: 0, primary: ['pecs'], secondary: ['fdelt', 'triceps'],
    phases: [[2.2, 'Опускай к верху груди. Вдох'], [1.4, 'Жми вверх. Выдох']],
    pose(k) {
      const hip = [0, 50], shoulder = trunk(hip, 150), J = legs({ hip, shoulder, look: 146 }, [38, 7.5], 0, 1);
      const wrist = [mix(-40, -31, k), mix(125, 92, k)];
      return arms(J, [mix(-40.5, -33, k), mix(101, 67, k)], wrist);
    },
    back(g) {
      g.floor(); const r = polar(150), n = polar(60), a = add([0, 50], n, -12);
      g.line([[-38, 1], [-38, 50]], 5); g.line([[6, 1], [6, 30]], 5); g.line([[-50, 1], [16, 1]], 4);
      g.pad(add(a, r, 80), add(a, r, 2), 7); g.pad([-8, 38.5], [22, 40], 7);
    },
    held(g, J) { g.bell(gripOf(J.elbow, J.wrist), 8.5); },
    cues: ['Наклон спинки около 30°', 'Лопатки сведены и прижаты к скамье', 'Запястья прямо над локтями'],
    mistakes: ['Слишком крутой наклон: работают плечи', 'Стукать гантелями вверху', 'Прогибать поясницу дугой'],
  },

  'cable-row': {
    view: 'side', box: [-50, -6, 176, 132], short: 1, primary: ['lats', 'rear'], secondary: ['biceps', 'rdelt', 'traps'],
    phases: [[1.4, 'Тяни к животу, сведи лопатки. Выдох'], [2.4, 'Плавно отпускай вперёд. Вдох']],
    pose(k) {
      const hip = [0, 44], shoulder = add(trunk(hip, mix(84, 93, k)), [mix(3, -1.5, k), 0]), J = legs({ hip, shoulder, look: 90 }, [76, 36], 82, 1);
      const wrist = mix([59, 68], [10, 62], k);
      return arms(J, joint(shoulder, wrist, arm, fore, -1), wrist);
    },
    back(g) { g.floor(); g.pad([-20, 33], [34, 33], 7); g.line([[-8, 1], [-8, 28]], 5); g.line([[26, 1], [26, 28]], 5); g.line([[-18, 1], [118, 1]], 4); g.line([[108, 1], [108, 124]], 6); g.line([[82, 20], [88, 58]], 4); g.line([[86, 36], [106, 30]], 4); },
    held(g, J) { const p = gripOf(J.elbow, J.wrist); g.line([p, [106, 66]], 1.2, g.dark); g.disc([107, 66], 5); g.disc([107, 66], 2, g.dark); g.line([add(p, [1, -5]), add(p, [1, 5])], 3); },
    cues: ['Корпус почти неподвижен, спина прямая', 'Сначала сведи лопатки, потом сгибай руки', 'Локти идут вдоль корпуса'],
    mistakes: ['Откидываться назад всем телом', 'Круглить спину впереди', 'Поднимать плечи к ушам'],
  },

  'db-ohp': {
    view: 'front', box: [-80, 24, 160, 172], short: 1, primary: ['fdelt', 'mdelt'], secondary: ['triceps', 'traps'],
    phases: [[1.4, 'Жми вверх. Выдох'], [2.2, 'Опускай до уровня ушей. Вдох']],
    pose(k) {
      const shoulder = [mix(17.5, 16.8, k), mix(102, 106, k)], wrist = mix([43, 115], [20.5, 160.2], k);
      return { pelvis: [0, 56], shoulder, wrist, elbow: joint(shoulder, wrist, arm, fore, -1) };
    },
    back(g) { g.box(-20, 46, 40, 66, 7); },
    front(g) { g.pad([-21, 48], [21, 48], 9); g.line([[0, 38], [0, 10]], 7); },
    held(g, J) { const c = gripOf(J.elbow, J.wrist); for (const s of [-1, 1]) g.dumbbell([c[0] * s, c[1]], 0); },
    cues: ['Спина прижата к спинке, пресс напряжён', 'Предплечья вертикальны, локти чуть впереди корпуса', 'Вверху руки почти прямые'],
    mistakes: ['Прогибать поясницу', 'Опускать гантели слишком низко и расслаблять плечи', 'Вытягивать голову вперёд'],
  },

  pushdown: {
    view: 'side', box: [-50, 62, 116, 138], short: 1, primary: ['triceps'], secondary: ['forearm'],
    phases: [[1.3, 'Разгибай руки до конца. Выдох'], [2.4, 'Медленно возвращай. Вдох']],
    pose(k) {
      const J = { ...standing(-6), shoulder: trunk([-6, 89], 83), look: 86 }, elbow = add(J.shoulder, down(-6), arm);
      return arms(J, elbow, add(elbow, down(mix(112, 6, k)), fore));
    },
    back(g) { g.line([[52, 60], [52, 196]], 7); g.line([[52, 193], [28, 193]], 5); },
    held(g, J) { const p = gripOf(J.elbow, J.wrist); g.line([p, [28, 188]], 1.2, g.dark); g.disc([28, 189], 5); g.disc([28, 189], 2, g.dark); g.disc(p, 2.6); },
    cues: ['Локти прижаты к бокам и неподвижны', 'Двигаются только предплечья', 'Внизу полностью выпрями руки и задержись'],
    mistakes: ['Локти гуляют вперёд-назад', 'Наваливаться на вес корпусом', 'Отпускать рукоять рывком'],
  },

  'leg-press': {
    view: 'side', box: [-66, -6, 168, 142], short: 0, primary: ['quads'], secondary: ['glutes', 'hams'],
    phases: [[2.4, 'Опускай платформу плавно. Вдох'], [1.6, 'Жми всей стопой. Выдох']],
    pose(k) {
      const p = polar(45), up = polar(135), hip = [0, 25], shoulder = trunk(hip, 138);
      const J = legs({ hip, shoulder, look: 118 }, add(add(hip, p, mix(79, 47, k)), up, 6), 135, 1);
      return arms(J, [-21, 31], [2, 22]);
    },
    back(g, J) {
      g.floor(); const p = polar(45), up = polar(135), n = polar(48);
      const s = add(J.ankle, p, 8.6), a = add([0, 25], n, -12.5);
      g.line([[24, 4], [96, 76]], 4.5); g.line([[88, 1], [88, 66]], 5); g.line([[-34, 1], [92, 1]], 4); g.line([[-34, 1], [-34, 34]], 5);
      g.line([add(s, p, 7), add(add(s, p, 7), up, -34)], 4);
      g.pad(add(a, polar(138), 72), add(a, polar(138), -2), 7); g.pad([-12, 13], [17, 10], 7);
      g.line([add(s, up, -13), add(s, up, 27)], 5, g.dark);
      const c = add(add(s, p, 9), up, 4); g.disc(c, 17, '#3b78e0', 0.22); g.ring(c, 17, 1.6, '#3b78e0'); g.disc(c, 3);
    },
    cues: ['Поясница и таз прижаты к сиденью', 'Колени идут по направлению носков', 'Вверху оставь колени чуть согнутыми'],
    mistakes: ['Отрывать таз в нижней точке', 'Выпрямлять ноги до щелчка', 'Сводить колени внутрь'],
  },

  'chest-press': {
    view: 'side', box: [-52, -6, 142, 168], short: 1, primary: ['pecs'], secondary: ['triceps', 'fdelt'],
    phases: [[1.4, 'Жми вперёд. Выдох'], [2.4, 'Медленно возвращай. Вдох']],
    pose(k) {
      const hip = [0, 52], shoulder = trunk(hip, 95), J = legs({ hip, shoulder, look: 90 }, [45, 7.5], 0, 1);
      const y = shoulder[1];
      return arms(J, mix([-15, y - 12], [24, y - 6], k), mix([10, y - 11], [48, y - 8], k));
    },
    back(g, J) {
      g.floor(); const r = polar(95), a = [-12.5, 46], p = gripOf(J.elbow, J.wrist);
      g.line([[-26, 1], [-26, 152]], 6); g.line([[-36, 1], [44, 1]], 4); g.line([[4, 1], [4, 38]], 5); g.line([[-26, 152], [31, 152]], 5);
      g.pad(add(a, r, 66), add(a, r, 2), 7); g.pad([-12, 41], [32, 42], 7);
      g.line([[31, 152], add(p, [0, 4])], 4); g.disc([31, 152], 4.5); g.disc([31, 152], 1.8, g.dark);
    },
    held(g, J) { const p = gripOf(J.elbow, J.wrist); g.line([add(p, [0, 7]), add(p, [0, -6])], 3.4); },
    cues: ['Рукояти на уровне середины груди', 'Лопатки сведены и прижаты к спинке', 'Вперёд — выжимай без щелчка в локтях'],
    mistakes: ['Отрывать плечи от спинки', 'Задирать локти выше плеч', 'Бросать вес назад'],
  },

  'db-row': {
    view: 'side', box: [-66, -6, 168, 142], short: 1, primary: ['lats', 'rear'], secondary: ['biceps', 'rdelt'],
    phases: [[1.4, 'Тяни локоть к тазу. Выдох'], [2.4, 'Медленно опускай. Вдох']],
    pose(k) {
      const hip = [0, 88], shoulder = add(trunk(hip, 6), [0, mix(-2, 2, k)]), J = legs({ hip, shoulder, look: 14 }, [-12, 7.5], 0, 1);
      const wrist = mix([49, 39], [27, 73], k), fs = add(shoulder, [2, 1]), fw = [73, 54];
      return { ...arms(J, joint(shoulder, wrist, arm, fore, -1), wrist),
        far: { shoulder: fs, elbow: joint(fs, fw, arm, fore, -1), wrist: fw, hip: [3, 88], knee: [20, 50], ankle: [-21, 52], toe: 182 } };
    },
    back(g) { g.floor(); g.pad([-18, 45], [90, 45], 7); g.line([[-4, 1], [-4, 40]], 5); g.line([[76, 1], [76, 40]], 5); g.line([[-12, 1], [4, 1]], 4); g.line([[68, 1], [84, 1]], 4); },
    held(g, J) { g.dumbbell(gripOf(J.elbow, J.wrist), 4); },
    cues: ['Спина прямая и почти параллельна полу', 'Локоть идёт вдоль корпуса к тазу', 'Внизу дай лопатке опуститься'],
    mistakes: ['Скручивать корпус вслед за гантелью', 'Круглить спину', 'Тянуть гантель к плечу'],
  },

  calf: {
    view: 'side', box: [-58, -6, 116, 112], short: 1, primary: ['calves'], secondary: [],
    phases: [[1.3, 'Поднимись на носки. Выдох'], [2.4, 'Опусти пятки ниже ступени. Вдох']],
    pose(k) {
      const a = mix(16, -38, k), ball = [13, 21], d = polar(a), n = polar(a + 90), ankle = add(add(ball, d, -11), n, 7.6);
      const hip = add(ankle, [1.5, 82.4]), J = legs({ hip, shoulder: trunk(hip, 89), toeBend: -a }, ankle, a, 1);
      return arms(J, add(J.shoulder, down(-4), arm), add(add(J.shoulder, down(-4), arm), down(8), fore));
    },
    back(g) { g.floor(); g.box(6, 0, 46, 19, 2); g.line([[6, 19], [52, 19]], 2.6); },
    cues: ['Внизу почувствуй растяжение икры', 'Вверху задержись на 1 секунду', 'Колени почти прямые и неподвижны'],
    mistakes: ['Пружинить и отбиваться внизу', 'Делать короткую амплитуду', 'Сгибать колени, помогая бёдрами'],
  },

  plank: {
    view: 'side', box: [-106, -10, 196, 84], short: 1, still: true, primary: ['abs', 'obliques'], secondary: ['glutes', 'quads', 'fdelt'],
    phases: [[2.2, 'Держи прямую линию, дыши ровно'], [2.2, 'Держи прямую линию, дыши ровно']],
    pose(k) {
      const shoulder = [47, 34.6 + k * 0.5], ankle = [-82, 18], d = [(shoulder[0] - ankle[0]) / 131, (shoulder[1] - ankle[1]) / 131];
      const hip = add(ankle, d, thigh + shank - 0.2), J = legs({ hip, shoulder, look: 4, depth: [3, 1.5] }, ankle, -84, 1);
      return arms(J, [47.5, 5], [72.5, 5.2]);
    },
    back(g) { g.floor(); },
    cues: ['Голова, спина, таз и пятки на одной линии', 'Локти точно под плечами', 'Напряги пресс и ягодицы'],
    mistakes: ['Таз проваливается вниз', 'Таз задран вверх', 'Задерживать дыхание'],
  },
};

const ease = (x) => x * x * (3 - 2 * x);
const HOLD = 0.45;

export const cycle = (demo) => demo.phases[0][0] + demo.phases[1][0] + HOLD * 2;

// Положение и подпись в момент t секунд
export function moment(demo, t) {
  const [[a], [b]] = demo.phases, x = t % cycle(demo);
  if (x < a) return { k: ease(x / a), phase: 0 };
  if (x < a + HOLD) return { k: 1, phase: 0 };
  if (x < a + HOLD + b) return { k: 1 - ease((x - a - HOLD) / b), phase: 1 };
  return { k: 0, phase: 1 };
}

export function drawDemo(canvas, demo, k, dark) {
  const ctx = canvas.getContext('2d'), pal = PALETTES[dark ? 'dark' : 'light'], [x, y, w, h] = demo.box;
  const scale = canvas.width / w;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, -scale, -x * scale, (y + h) * scale);
  const g = Object.assign(tools(ctx, pal), { dark: pal.gearDark, padColor: pal.pad });
  const J = demo.pose(k), work = { primary: demo.primary, secondary: demo.secondary, tension: demo.still ? 0.75 + k * 0.25 : demo.short ? k : 1 - k };
  demo.back?.(g, J);
  const held = () => demo.held?.(g, J);
  if (demo.view === 'side') drawSide(ctx, J, work, pal, held);
  else drawFacing(ctx, J, work, pal, { back: demo.view === 'back', held });
  demo.front?.(g, J);
}
