import { lineChart } from './chart.js';
import { channelIn, channelLine, CLOUD, newChannel } from './cloud.js';
import { ago, day, DM, METRICS } from './format.js';
import { fmt, plural } from './logic.js';
import { best, compare, decode, encode, hasCode, leader, snapshot } from './share.js';
import { allExercises, builtIn, exercise, newId, save, store } from './store.js';
import { stopSync, sync } from './sync.js';
import { ask, esc, sheet, toast } from './ui.js';

const FEW = 4;
const view = { friend: null, metric: 'w', all: false };
const current = () => store.data.friends.find((f) => f.id === view.friend) || store.data.friends[0];

const result = (kind, metric, s) => {
  if (kind === 'time') return `${fmt(s.r)} с`;
  if (kind === 'body') return `${fmt(s.r)} ${plural(s.r, 'раз', 'раза', 'раз')}`;
  return metric === 'w' ? `${fmt(s.w)} кг × ${s.wr}` : `${fmt(s.e1, 1)} кг`;
};

function freshness(friend) {
  const when = `Данные друга: ${ago(friend.at)}.`;
  if (!CLOUD) return `${when} Сами они не меняются: после новых тренировок обменяйтесь ещё раз.`;
  if (!friend.sync) return `${when} Попроси друга ещё раз отправить статистику, и дальше она будет обновляться сама.`;
  return `${when} Обновляются сами.${store.data.me?.sync ? '' : ' Чтобы и у друга обновлялись твои, отправь ему свою статистику.'}`;
}

function rowHtml(row, friend) {
  const metric = row.kind === 'weight' ? view.metric : 'r', win = leader(row, view.metric);
  const a = best(row.me, metric), b = best(row.friend, metric), max = Math.max(a[metric], b[metric]) || 1;
  const bar = (cls, name, s, top) => `<span class="vs ${cls}"><span class="who">${esc(name)}</span>
    <span class="track"><i style="width: ${Math.max(1, (s[metric] / max) * 100).toFixed(1)}%"></i></span><span class="${top ? 'top-one' : ''}">${result(row.kind, metric, s)}</span></span>`;
  return `<button class="versus" data-act="versus" data-id="${esc(row.id)}"><b>${esc(row.name)}</b>${bar('me', 'Ты', a, win > 0)}${bar('friend', friend.name, b, win < 0)}</button>`;
}

const exerciseOf = (friend, id) => {
  const theirs = friend.ex.find((e) => e.id === id), known = exercise(id);
  return builtIn(id) ? known : { name: theirs?.name || known.name, kind: theirs?.kind || known.kind };
};
const setLine = ({ w, r }, kind) => {
  if (kind === 'time') return `${fmt(r)} с`;
  const times = `${fmt(r)} ${plural(r, 'раз', 'раза', 'раз')}`;
  if (kind === 'body') return w ? `${times} (+${fmt(w)} кг)` : times;
  return `${fmt(w)} кг × ${fmt(r)}`;
};

function logHtml(friend) {
  const head = `<div class="h2row"><h2>Тренировки: ${esc(friend.name)}</h2></div>`;
  if (!friend.log) return `${head}<p class="hint">Упражнения и веса по дням появятся, когда друг обновит «Качку»${friend.sync ? ' и откроет её' : ' и ещё раз отправит статистику'}.</p>`;
  if (!friend.log.length) return `${head}<p class="empty">Пока ни одной.</p>`;
  const list = view.all ? friend.log : friend.log.slice(0, FEW);
  return `${head}${list.map((w, i) => `<button class="card hist" data-act="friendDay" data-id="${i}" data-key="fd${i}">
      <span class="hist-head"><b>${esc(w.name)}</b></span><span>${day(w.t)}</span>
      <span class="dim">${w.items.map((x) => esc(exerciseOf(friend, x.id).name)).join(', ')}</span></button>`).join('')}
    ${friend.log.length > FEW ? `<button class="btn" data-act="moreDays" data-key="more">${view.all ? 'Свернуть' : 'Показать ещё'}</button>` : ''}`;
}

function openDay(index) {
  const friend = current(), w = friend.log[index];
  sheet(w.name, () => `<p class="when">${esc(friend.name)}, ${day(w.t, { weekday: 'long', ...DM })}</p>
    ${w.items.map((x) => {
      const { name, kind } = exerciseOf(friend, x.id);
      return `<section class="done-ex"><h3>${esc(name)}</h3><ul>${x.sets.map((s) => `<li>${setLine(s, kind)}</li>`).join('')}</ul></section>`;
    }).join('')}`);
}

const month = (name, cls, m) => `<div><span class="legend ${cls}">${esc(name)}</span><b>${m.n}</b><small>${plural(m.n, 'тренировка', 'тренировки', 'тренировок')}, ${fmt(m.vol, 0)} кг</small></div>`;

export function friendsScreen() {
  const friend = current();
  if (!friend) {
    return `<section class="card start"><h2>Сравни себя с другом</h2>
      <ol><li>Отправь другу свою статистику сообщением.</li><li>Он вставит её в своей «Качке» и пришлёт тебе свою.</li><li>Скопируй его сообщение целиком и вставь здесь.</li></ol>
      <button class="btn primary" data-act="share">Отправить мою статистику</button><button class="btn" data-act="paste">Вставить от друга</button></section>`;
  }
  const me = snapshot(store.data, exercise), { both, onlyFriend } = compare(me, friend, allExercises());
  const wins = both.map((r) => leader(r, view.metric)), mine = wins.filter((w) => w > 0).length, theirs = wins.filter((w) => w < 0).length;
  const list = store.data.friends;
  return `${list.length > 1 ? `<label class="field">Друг<select data-change="friend" data-key="friend">${list.map((f) => `<option value="${esc(f.id)}" ${f === friend ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>` : ''}
    <section class="card"><h3>Последние 30 дней</h3><div class="stats mon">${month('Ты', 'me', me.month)}${month(friend.name, 'friend', friend.month)}</div>
      <p class="hint">${freshness(friend)}</p>
      <div class="pair"><button class="btn" data-act="share">Отправить мою</button><button class="btn" data-act="paste">${friend.sync ? 'Добавить друга' : 'Обновить друга'}</button></div></section>
    ${logHtml(friend)}
    <div class="h2row"><h2>Лучшие результаты</h2></div>
    ${both.length ? `<div class="seg" role="group" aria-label="Показатель">${METRICS.weight.slice(0, 2).map((m) => `<button data-act="versusMetric" data-id="${m.id}" data-key="vm${m.id}" aria-pressed="${m.id === view.metric}">${m.name}</button>`).join('')}</div>
      <p>Впереди в упражнениях: ты — <b>${mine}</b>, ${esc(friend.name)} — <b>${theirs}</b>${both.length - mine - theirs ? `, поровну — <b>${both.length - mine - theirs}</b>` : ''}</p>
      <p class="hint">Нажми на упражнение, чтобы увидеть график.</p>
      <section class="card list">${both.map((r) => rowHtml(r, friend)).join('')}</section>
      <p class="hint">${view.metric === 'e1' ? `${METRICS.weight[1].hint} ` : ''}Тренажёры в разных залах отличаются, поэтому честнее всего сравнивать штангу и гантели.</p>`
    : '<p class="empty">Общих упражнений пока нет. Они появятся, когда вы оба запишете подходы в одном и том же упражнении.</p>'}
    ${onlyFriend.length ? `<p class="hint">Есть только у друга: ${onlyFriend.map(esc).join(', ')}.</p>` : ''}
    <button class="btn danger quiet" data-act="dropFriend">Убрать друга</button>`;
}

function openVersus(id) {
  const friend = current();
  const row = compare(snapshot(store.data, exercise), friend, allExercises()).both.find((r) => r.id === id);
  const metrics = METRICS[row.kind];
  let metric = metrics.find((m) => m.id === view.metric) || metrics[0];
  const draw = (root) => lineChart(root.querySelector('.chart'), [
    { name: 'Ты', cls: 'me', points: row.me.map((s) => ({ t: s.t, v: s[metric.id] })) },
    { name: friend.name, cls: 'friend', points: row.friend.map((s) => ({ t: s.t, v: s[metric.id] })) },
  ], { label: `${row.name}, ${metric.name}`, format: metric.format });
  const cell = (name, cls, sessions) => {
    const top = best(sessions, metric.id);
    return `<div><span class="legend ${cls}">${esc(name)}</span><b>${metric.format(top[metric.id])}</b><small>${day(top.t, DM)}</small></div>`;
  };
  const s = sheet(row.name, () => `<div class="seg" role="group" aria-label="Показатель">${metrics.map((m) => `<button data-act="pick" data-id="${m.id}" data-key="p${m.id}" aria-pressed="${m === metric}">${m.name}</button>`).join('')}</div>
    <div class="stats">${cell('Ты', 'me', row.me)}${cell(friend.name, 'friend', row.friend)}</div><div class="chart"></div>
    ${metric.hint ? `<p class="hint">${metric.hint}</p>` : ''}`, {
    pick(el) { metric = metrics.find((m) => m.id === el.dataset.id); s.render(); },
    rendered: draw,
  }, { onClose: () => removeEventListener('resize', redraw) });
  const redraw = () => draw(s.dlg);
  addEventListener('resize', redraw);
}

function openShare(after) {
  const me = structuredClone(store.data.me) ?? { id: newId(), name: '', auto: true, sync: null };
  if (CLOUD && me.auto) me.sync ??= newChannel();
  let code = '', turn = 0;
  // Код готовим заранее: айфон разрешает «Поделиться» и копирование только сразу после нажатия
  const prepare = async () => {
    const mine = ++turn;
    code = '';
    const next = await encode(snapshot({ ...store.data, me }, exercise), builtIn);
    if (mine === turn) code = next;
  };
  const message = () => `Моя статистика в «Качке». Скопируй сообщение целиком, открой в приложении «Прогресс» → «С другом» и нажми «Вставить».${CLOUD && me.sync ? ' Дальше она будет обновляться сама.' : ''}\n${location.origin}${location.pathname}\n\n${CLOUD && me.sync ? `${channelLine(me.sync.token)}\n` : ''}${code}`;
  const ready = () => {
    me.name = me.name.trim();
    if (!me.name) { toast('Напиши имя, чтобы друг понял, чья это статистика'); s.dlg.querySelector('input').focus(); return false; }
    if (!code) { toast('Секунду, готовлю сообщение'); return false; }
    store.data.me = me;
    if (!save()) return false;
    sync({ force: true, onFresh: after });
    return true;
  };
  const copy = () => navigator.clipboard.writeText(message()).then(() => { s.close(); toast('Скопировано. Вставь в чат с другом'); }, () => toast('Не удалось скопировать'));
  const s = sheet('Отправить другу', () => `<label class="field">Как тебя подписать<input data-input="name" maxlength="24" autocomplete="off" value="${esc(me.name)}" placeholder="Имя"></label>
    <p class="hint">В сообщении будут имя, результаты по упражнениям и последние тренировки с весами. Вес тела и заметки не отправляются.</p>
    ${CLOUD ? `<label class="line">Обновлять у друга автоматически<input type="checkbox" class="switch" data-change="auto" ${me.auto ? 'checked' : ''}></label>
      <p class="hint">${me.auto ? 'Копия статистики будет лежать в облаке Google в зашифрованном виде. Открыть её сможет только тот, у кого есть твоё сообщение.' : 'Друг увидит только то, что есть в этом сообщении.'}</p>` : ''}
    <div class="stack">${navigator.share ? '<button class="btn primary" data-act="send">Отправить</button>' : ''}<button class="btn ${navigator.share ? '' : 'primary'}" data-act="copy">Скопировать</button></div>`, {
    name(el) { me.name = el.value; prepare(); },
    async auto(el) {
      if (!el.checked && store.data.me?.sync) {
        try { await stopSync(); } catch { el.checked = true; return toast('Не вышло стереть копию из облака. Проверь интернет и попробуй ещё раз'); }
        toast('Автообмен выключен, копия стёрта из облака');
      }
      me.auto = el.checked;
      me.sync = me.auto ? newChannel() : null;
      if (store.data.me) { store.data.me.auto = me.auto; save(); }
      s.render();
    },
    send() { if (ready()) navigator.share({ text: message() }).then(s.close, (e) => { if (e.name !== 'AbortError') copy(); }); },
    copy() { if (ready()) copy(); },
  }, { small: true, onClose: after });
  prepare();
}

async function accept(text) {
  if (!hasCode(text)) return 'Здесь нет статистики. Скопируй сообщение друга целиком';
  const friend = await decode(text);
  if (!friend) return 'Сообщение скопировано не до конца. Попробуй ещё раз';
  if (friend.id === store.data.me?.id) return 'Это твоя статистика. Нужно сообщение от друга';
  const old = store.data.friends, known = old.find((f) => f.id === friend.id);
  if (known?.at > friend.at) return 'Это старое сообщение: у тебя уже есть данные новее';
  friend.sync = channelIn(text) || known?.sync || '';
  store.data.friends = known ? old.map((f) => (f === known ? friend : f)) : [...old, friend];
  if (!save()) { store.data.friends = old; return 'Не удалось сохранить'; }
  view.friend = friend.id;
  sync({ force: true });
  return null;
}

function openPaste(after) {
  const take = async (text) => {
    const problem = await accept(text);
    if (problem) return toast(problem);
    s.close();
    toast(`Готово: ${current().name}`);
  };
  const s = sheet('Статистика друга', () => `<p>Скопируй сообщение друга целиком и нажми кнопку.</p>
    ${navigator.clipboard?.readText ? '<button class="btn primary" data-act="clip">Вставить</button>' : ''}
    <label class="field">Или вставь сообщение сюда<textarea data-input="typed" rows="3" autocomplete="off" spellcheck="false"></textarea></label>`, {
    clip() { navigator.clipboard.readText().then(take, () => toast('Телефон не дал прочитать буфер. Вставь сообщение в поле')); },
    typed(el) { if (hasCode(el.value)) take(el.value); },
  }, { small: true, onClose: after });
}

export const friendsHandlers = (render) => ({
  share: () => openShare(render),
  paste: () => openPaste(render),
  friend(el) { view.friend = el.value; view.all = false; render(); },
  friendDay: (el) => openDay(Number(el.dataset.id)),
  moreDays() { view.all = !view.all; render(); },
  versus: (el) => openVersus(el.dataset.id),
  versusMetric(el) { view.metric = el.dataset.id; render(); },
  async dropFriend() {
    const friend = current();
    if (!(await ask('Убрать друга?', `Статистика «${friend.name}» удалится с этого телефона. Её можно будет прислать снова.${store.data.me?.sync ? ' Твоя у друга останется; выключить автообмен можно в «Отправить мою».' : ''}`, 'Убрать', { danger: true }))) return;
    store.data.friends = store.data.friends.filter((f) => f !== friend);
    save(); render();
  },
});
