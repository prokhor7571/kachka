import { dateToTime, fmt, localDate, plural } from './logic.js';

export const DAY = 864e5;
export const DM = { day: 'numeric', month: 'long' };
export const day = (t, opts = { weekday: 'short', ...DM }) => {
  const year = new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' };
  return new Date(t).toLocaleDateString('ru-RU', { ...opts, ...year });
};
export const ago = (t) => {
  const n = Math.round((dateToTime(localDate()) - dateToTime(localDate(t))) / DAY);
  return n <= 0 ? 'сегодня' : n === 1 ? 'вчера' : `${n} ${plural(n, 'день', 'дня', 'дней')} назад`;
};
export const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), 1)}`;

export const kg = (v, delta) => `${delta ? signed(v) : fmt(v, 1)} кг`;
const times = (v, delta) => (delta ? signed(v) : fmt(v, 0));
const seconds = (v, delta) => `${times(v, delta)} с`;
export const METRICS = {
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

export const stat = (label, value, small) => `<div><span>${label}</span><b>${value}</b>${small ? `<small>${small}</small>` : ''}</div>`;
