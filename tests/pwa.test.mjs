import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'

const root = path.resolve(import.meta.dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

function pngSize(file) {
  const data = readFileSync(path.join(root, file))
  assert.deepEqual([...data.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `${file} must be a PNG`)
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
}

test('PWA manifest declares an installable Quarto app and required icon sizes', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'))
  assert.equal(manifest.name, 'Quarto Tournament')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.start_url, './')
  assert.equal(manifest.scope, './')
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(item => item.sizes === `${size}x${size}`)
    assert.ok(icon, `missing ${size}x${size} manifest icon`)
    assert.deepEqual(pngSize(path.join('public', icon.src.replace(/^\.\//, ''))), { width: size, height: size })
  }
})

test('iOS Home Screen metadata and touch icon are linked from the document', () => {
  const html = read('index.html')
  assert.match(html, /rel=["']manifest["']/)
  assert.match(html, /rel=["']apple-touch-icon["']/)
  assert.match(html, /name=["']apple-mobile-web-app-capable["'][^>]*content=["']yes["']/i)
  assert.match(html, /name=["']apple-mobile-web-app-title["']/)
  assert.deepEqual(pngSize('public/apple-touch-icon.png'), { width: 180, height: 180 })
})

test('the app registers a production service worker and offers waiting-worker updates', () => {
  const main = read('src/main.ts')
  const app = read('src/App.svelte')
  assert.match(main, /registerPwa/)
  assert.match(app, /applyPwaUpdate/)
  assert.match(app, /updateAvailable/)
})

test('the production build emits a versioned worker that precaches its built shell', t => {
  const workerPath = path.join(root, 'dist/sw.js')
  if (!existsSync(workerPath)) return t.skip('run npm run build first')
  const worker = readFileSync(workerPath, 'utf8')
  const distAssets = path.join(root, 'dist/assets')
  assert.match(worker, /quarto-pwa-/)
  assert.match(worker, /skipWaiting/)
  assert.match(worker, /clients\.claim/)
  assert.match(worker, /index\.html/)
  assert.ok(existsSync(distAssets), 'Vite bundle assets must exist')
  assert.match(worker, /assets\//, 'built JS/CSS must be precached')
})
