import { applyMove, type Match, type Move, type Player } from './match.ts'
import { describePiece, type PieceId } from './pieces.ts'

type LogEvent =
  | { kind: 'round'; player: Player; round: number; restarted: boolean }
  | { kind: 'gift'; player: Player; piece: PieceId }
  | { kind: 'place'; player: Player; piece: PieceId; cell: number }
  | { kind: 'result'; winner?: Player; duration: number }

export type Entry = { author?: Player; text: string; at?: number; event?: LogEvent }

export function cellCoordinate(cell: number): string {
  return 'ABCD'[Math.floor(cell / 4)] + (cell % 4 + 1)
}

export function openingMessages(match: Match, campaign = false): Entry[] {
  return campaign ? [
    { text: 'Кампания «Шторм».', at: match.roundStartedAt },
    roundMessage(match, false, true),
  ] : [
    { text: `⚔️ Турнир начался! ${match.names[1]} vs ${match.names[2]}`, at: match.roundStartedAt },
    roundMessage(match),
  ]
}

function roundMessage(match: Match, restarted = false, campaign = false): Entry {
  const player = match.turn.player
  return {
    text: campaign && player === 1 ? `Раунд ${match.round}. Твой ход.`
      : `Раунд ${match.round}. ${match.names[player]} выбирает первую фигуру.`,
    at: match.roundStartedAt,
    event: { kind: 'round', player, round: match.round, restarted },
  }
}

export function recordMove(previous: Match, move: Move, campaign = false): { match: Match; entries: Entry[] } {
  const match = applyMove(previous, move)
  const entries = match === previous ? [] : moveMessages(previous, match, move, campaign)
  return { match, entries }
}

function moveMessages(previous: Match, next: Match, move: Move, campaign = false): Entry[] {
  if (move.type === 'restart' || move.type === 'next') return [roundMessage(next, move.type === 'restart', campaign)]

  const at = Date.now()
  const player = previous.turn.player
  if (move.type === 'gift') {
    const piece = move.piece
    return [{
      text: campaign && player === 1 ? `Ты передаёшь фигуру: ${describePiece(piece)}`
        : `${previous.names[player]} передаёт фигуру: ${describePiece(piece)}`,
      at,
      event: { kind: 'gift', player, piece },
    }]
  }

  if (previous.turn.phase !== 'place') return []
  const piece = previous.turn.piece
  const { cell } = move
  const entries: Entry[] = [{
    text: campaign && player === 1 ? `Ты ставишь в ${cellCoordinate(cell)}: ${describePiece(piece)}`
      : `${previous.names[player]} ставит в ${cellCoordinate(cell)}: ${describePiece(piece)}`,
    at,
    event: { kind: 'place', player, piece, cell },
  }]
  if (next.turn.phase === 'finished') {
    const result = next.turn.result
    const winner = result.kind === 'win' ? result.player : undefined
    entries.push({
      text: campaign ? winner === 1 ? '🏆 Ты победил!' : winner === 2 ? 'Поражение.' : 'Ничья!'
        : winner ? `🏆 Победа! ${next.names[winner]}` : 'Ничья!',
      at,
      event: { kind: 'result', winner, duration: Math.max(0, at - (previous.roundStartedAt ?? at)) },
    })
  }
  return entries
}
