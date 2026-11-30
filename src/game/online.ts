import type { Match, Player } from './match'
import type { Entry, Move } from './session'

export interface Seat {
  code: string
  player: Player
  token: string
}

export interface Snapshot {
  match: Match | null
  messages: Entry[]
  revision: number
}

export async function roomRequest<T>(payload: { action: 'create' | 'join'; name: string; code?: string }
  | (Seat & ({ action: 'state' } | { action: 'move'; move: Move; revision: number } | { action: 'chat'; text: string }))
): Promise<T> {
  const response = await fetch(new URL('api/room', document.baseURI), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Сервер сетевой игры недоступен.')
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}