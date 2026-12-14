// Автообмен с другом через Firebase Realtime Database. Правила базы лежат в tools/firebase-rules.json.
// В облако уходит только шифротекст: ключ есть лишь в сообщении, которым друзья обменялись.
// Репозиторий открытый, поэтому адрес базы виден всем. Без номера ячейки и ключа он ничего не даёт.
export const CLOUD = 'https://kachka-7b3d7-default-rtdb.europe-west1.firebasedatabase.app';

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=+$/, '');
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const random = (n) => crypto.getRandomValues(new Uint8Array(n));

// Канал: 16 байт номера ячейки + 32 байта ключа. pass даёт право писать и другу не передаётся
// Целиком ячейку меняет только владелец pass, но одно поле d правила дают записать всем, кто знает номер, то есть друзьям
export const newChannel = () => ({ token: toBase64(random(48)), pass: hex(random(16)) });

const MARK = 'KACHKASYNC:';
export const channelLine = (token) => `${MARK}${token}`;
export const channelIn = (text) => /KACHKASYNC:([A-Za-z0-9+/]{64})(?![A-Za-z0-9+/])/.exec(text)?.[1] ?? '';

const cell = (token) => hex(fromBase64(token).slice(0, 16));
const keyOf = (token, use) => crypto.subtle.importKey('raw', fromBase64(token).slice(16), 'AES-GCM', false, [use]);

export async function seal(token, text) {
  const iv = random(12), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(token, 'encrypt'), new TextEncoder().encode(text));
  return toBase64(new Uint8Array([...iv, ...new Uint8Array(data)]));
}
export async function unseal(token, sealed) {
  const bytes = fromBase64(sealed);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, await keyOf(token, 'decrypt'), bytes.slice(12)));
}

const call = async (path, options) => {
  const res = await fetch(`${CLOUD}/s/${path}.json`, { cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15e3), ...options });
  if (!res.ok) throw new Error(`cloud ${res.status}`);
  return res.json();
};

// Пустой текст стирает статистику из облака
export async function upload({ token, pass }, text) {
  await call(cell(token), { method: 'PUT', body: JSON.stringify({ k: pass, d: text && await seal(token, text) }) });
}
// null — в ячейке пусто
export async function download(token) {
  const sealed = await call(`${cell(token)}/d`);
  return typeof sealed === 'string' && sealed ? unseal(token, sealed) : null;
}
