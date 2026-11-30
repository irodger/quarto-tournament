import { randomBytes } from 'node:crypto'
import { createMatch } from '../src/game/match.ts'
import { applyMove, moveMessage, openingMessages } from '../src/game/session.ts'

const rooms = new Map()
const roomLifetime = 12 * 60 * 60 * 1000

function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(data))
}

async function readBody(req) {
  let body = ''
  req.setEncoding('utf8')
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    body += chunk
    if (body.length > 4096) {
      req.resume()
      return null
    }
  }
  try {
    return JSON.parse(body)
  } catch {
    return null
  }
}

function snapshot(room) {
  return { match: room.match, messages: room.messages, revision: room.revision }
}

function addMessage(room, entry) {
  room.messages.push(entry)
  if (room.messages.length > 100) room.messages.shift()
}

export async function roomsMiddleware(req, res, next) {
  if (req.url?.split('?')[0] !== '/api/room') return next()
  if (req.method !== 'POST') return reply(res, 405, { error: 'Ожидается POST.' })
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return reply(res, 415, { error: 'Ожидается JSON.' })
  }
  const data = await readBody(req).catch(() => null)
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return reply(res, 400, { error: 'Некорректный запрос.' })
  }

  const now = Date.now()
  const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : ''
  const name = typeof data.name === 'string' ? data.name.trim().slice(0, 12) : ''
  if (data.action === 'create') {
    for (const [key, room] of rooms) {
      if (now - room.touched > roomLifetime) rooms.delete(key)
    }
    if (rooms.size >= 1000) return reply(res, 503, { error: 'Сервер заполнен.' })
    let key
    do { key = randomBytes(4).toString('hex').toUpperCase() } while (rooms.has(key))
    const token = randomBytes(24).toString('hex')
    rooms.set(key, { name, tokens: { 1: token }, match: null, revision: 0, messages: [], touched: now })
    return reply(res, 200, { code: key, player: 1, token })
  }

  const room = rooms.get(code)
  if (!room || now - room.touched > roomLifetime) return reply(res, 404, { error: 'Комната не найдена.' })

  if (data.action === 'join') {
    if (room.tokens[2]) return reply(res, 409, { error: 'В комнате уже два игрока.' })
    const token = randomBytes(24).toString('hex')
    room.tokens[2] = token
    room.touched = now
    room.match = createMatch(room.name, name)
    room.messages = openingMessages(room.match)
    return reply(res, 200, { code, player: 2, token })
  }

  const player = typeof data.token === 'string' && [1, 2].find(seat => room.tokens[seat] === data.token)
  if (!player) return reply(res, 403, { error: 'Нет доступа к комнате.' })
  room.touched = now
  if (data.action === 'state') return reply(res, 200, snapshot(room))
  if (!room.match) return reply(res, 409, { error: 'Дождитесь второго игрока.' })

  if (data.action === 'chat' && typeof data.text === 'string' && data.text.trim()) {
    addMessage(room, { author: player, text: data.text.trim().slice(0, 100) })
    return reply(res, 200, snapshot(room))
  }

  if (data.action !== 'move' || !data.move || typeof data.move !== 'object') {
    return reply(res, 400, { error: 'Некорректное действие.' })
  }

  const previous = room.match
  if (data.revision !== room.revision || (data.move.type !== 'next' && previous.turn.player !== player)) {
    return reply(res, 409, { error: 'Ход уже изменился.' })
  }
  if (data.move.type === 'restart') return reply(res, 400, { error: 'Сетевой раунд играется до результата.' })

  const updated = applyMove(previous, data.move)
  if (updated === previous) return reply(res, 400, { error: 'Недопустимый ход.' })
  room.match = updated
  room.revision++
  const entry = moveMessage(previous, updated)
  if (entry) addMessage(room, entry)
  return reply(res, 200, snapshot(room))
}