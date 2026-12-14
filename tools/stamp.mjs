// Записывает в sw.js список файлов и версию по их содержимому, чтобы телефоны получили обновление
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const dir = (d) => readdirSync(new URL(d, root)).sort().map((f) => d + f);
const files = ['index.html', 'manifest.webmanifest', ...dir('css/'), ...dir('js/'), ...dir('icons/')];

export function stamped() {
  const hash = createHash('sha256');
  for (const f of files) {
    const data = readFileSync(new URL(f, root));
    hash.update(f).update(f.endsWith('.png') ? data : data.toString('utf8').replaceAll('\r\n', '\n'));
  }
  const list = files.map((f) => (f === 'index.html' ? './' : f));
  return readFileSync(new URL('sw.js', root), 'utf8')
    .replace(/const VERSION = .*;/, `const VERSION = '${hash.digest('hex').slice(0, 10)}';`)
    .replace(/const FILES = .*;/, `const FILES = ${JSON.stringify(list)};`);
}

if (process.argv[1]?.endsWith('stamp.mjs')) {
  writeFileSync(new URL('sw.js', root), stamped());
  console.log('sw.js обновлён, файлов:', files.length);
}
