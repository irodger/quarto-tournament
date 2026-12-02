import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'
import { roomsMiddleware } from './server/rooms.mjs'

const publicAppFiles = [
  'manifest.webmanifest',
  'favicon.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
]

function pwaServiceWorker(): Plugin {
  return {
    name: 'quarto-pwa-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const builtFiles = Object.keys(bundle).filter(file => file === 'index.html' || file.startsWith('assets/'))
      const paths = [...new Set(['.', ...publicAppFiles, ...builtFiles])].map(file => file === '.' ? './' : `./${file}`)
      const hash = createHash('sha256')
      for (const [file, output] of Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b))) {
        hash.update(file)
        hash.update(output.type === 'chunk' ? output.code : output.source)
      }
      for (const file of publicAppFiles) {
        hash.update(file)
        hash.update(readFileSync(new URL(`./public/${file}`, import.meta.url)))
      }
      const version = hash.digest('hex').slice(0, 12)
      const source = `
const CACHE_NAME = 'quarto-pwa-${version}';
const PRECACHE_URLS = ${JSON.stringify(paths)}.map(path => new URL(path, self.registration.scope).href);
const INDEX_URL = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE_URLS);
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const oldCaches = (await caches.keys()).filter(key => key.startsWith('quarto-pwa-') && key !== CACHE_NAME);
    await Promise.all(oldCaches.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(INDEX_URL, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(INDEX_URL)) ?? Response.error();
      }
    })());
    return;
  }

  if (!PRECACHE_URLS.includes(request.url)) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    return cached ?? fetch(request);
  })());
});
`
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    pwaServiceWorker(),
    {
      name: 'quarto-rooms',
      configureServer(server) {
        server.middlewares.use(roomsMiddleware)
      },
      configurePreviewServer(server) {
        server.middlewares.use(roomsMiddleware)
      },
    },
  ],
})