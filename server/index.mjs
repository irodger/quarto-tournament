import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import { roomsMiddleware } from './rooms.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const root = resolve(dist)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' }
await readFile(resolve(root, 'index.html'))

createServer((req, res) => {
  void roomsMiddleware(req, res, async () => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
      if (!file.startsWith(root + sep) || !Object.hasOwn(types, extname(file))) {
        res.writeHead(404).end()
        return
      }
      const body = await readFile(file)
      res.writeHead(200, { 'Content-Type': types[extname(file)] }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  }).catch(() => {
    if (!res.headersSent) res.writeHead(500)
    res.end()
  })
}).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '0.0.0.0', () => {
  console.log('Quarto Tournament · port ' + (process.env.PORT ?? 3000))
})