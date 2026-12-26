// Run on a clean, public static output folder after building all assets.
// node tools/offline.mjs ./publish/wwwroot "My game"
import {readFile, writeFile, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join, resolve} from 'node:path';

const [, , directory, title] = process.argv;
if (!directory || !title) throw new Error('Usage: node tools/offline.mjs <published directory> <title>');
const root = resolve(directory);
const write = (file, content) => writeFile(join(root, file), content);
const html = await readFile(join(root, 'index.html'), 'utf8');
const tags = '<link rel="manifest" href="./playkit.webmanifest"><script defer src="./playkit-register.js"></script>';
if (!html.includes(tags)) {
  if (!/<\/title>/i.test(html)) throw new Error('Expected <title> in index.html');
  await write('index.html', html.replace(/<\/title>/i, match => match+tags));
}

const letter = title.trim().match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? '▶';
await write('playkit-icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#121622"/><text text-anchor="middle" x="256" y="346" font-family="sans-serif" font-weight="bold" font-size="256" fill="#d7faff">${letter}</text></svg>`);
await write('playkit.webmanifest', JSON.stringify({
  name:title, short_name:title, display:'standalone', id:'./', start_url:'./', scope:'./',
  background_color:'#121622', theme_color:'#121622',
  icons:[{src:'./playkit-icon.svg', sizes:'any', type:'image/svg+xml', purpose:'any maskable'}]
}, null, 2));
await write('playkit-register.js', `if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./playkit-sw.js', {updateViaCache:'none'})
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      window.playkitOfflineReady = true;
      window.dispatchEvent(new Event('playkit-offline-ready'));
    }).catch(error => console.warn('Offline registration failed',error));
}
`);

async function files(dir='') {
  const paths = [];
  for (const entry of await readdir(join(root, dir), {withFileTypes:true})) {
    const file = dir+entry.name;
    if (entry.name.startsWith('.') || file === 'playkit-sw.js' || /\.(br|gz|map|pdb)$/.test(file)) continue;
    if (entry.isDirectory()) paths.push(...await files(file+'/'));
    else if (entry.isFile()) paths.push(file);
  }
  return paths;
}
const version = createHash('sha256');
version.update(await readFile(new URL(import.meta.url)));
const paths = (await files()).sort();
for (const file of paths) {
  version.update(JSON.stringify(file));
  version.update(createHash('sha256').update(await readFile(join(root,file))).digest());
}
const names = paths.map(p => p.split('/').map(encodeURIComponent).join('/'));
await write('playkit-sw.js', `const scope = self.registration.scope;
const prefix = 'playkit:' + encodeURIComponent(scope) + ':';
const key = prefix + '${version.digest('hex')}';
const files = ${JSON.stringify(names)};
const paths = new Set(files.map(path => new URL(path, scope).href));

// Let the old worker serve existing tabs until the new bundle is complete.
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(key);
  await cache.addAll([...paths].map(url => new Request(url, {cache:'reload'})));
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && name !== key) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  if (!paths.has(url.href)) return;
  event.respondWith(caches.open(key).then(cache => cache.match(url.href))
    .then(hit => hit || fetch(request)));
});
`);
console.log(`${title}: ${paths.length} offline files`);
