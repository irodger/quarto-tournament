import { giftPiece, nextRound, placePiece, restartRound, type Match, type Player } from './match.ts'
import { describePiece, PIECES, type PieceId } from './pieces.ts'

export type Move = { type: 'gift'; piece: PieceId } | { type: 'place'; cell: number }
  | { type: 'next' } | { type: 'restart' }
type LogEvent =
  | { kind: 'round'; player: Player; round: number; restarted: boolean }
  | { kind: 'gift'; player: Player; piece: PieceId }
  | { kind: 'place'; player: Player; piece: PieceId; cell: number }
  | { kind: 'result'; winner?: Player; duration: number }

export type Entry = { author?: Player; text: string; at?: number; event?: LogEvent }

export function cellCoordinate(cell: number): string {
  return 'ABCD'[Math.floor(cell / 4)] + (cell % 4 + 1)
}

export function openingMessages(match: Match): Entry[] {
  return [
    { text: `⚔️ Турнир начался! ${match.names[1]} vs ${match.names[2]}`, at: match.roundStartedAt },
    roundMessage(match),
  ]
}

function roundMessage(match: Match, restarted = false): Entry {
  const player = match.turn.player
  return {
    text: `Раунд ${match.round}. ${match.names[player]} выбирает первую фигуру.`,
    at: match.roundStartedAt,
    event: { kind: 'round', player, round: match.round, restarted },
  }
}

export function applyMove(match: Match, move: Move): Match {
  switch (move.type) {
    case 'gift': return PIECES.includes(move.piece) ? giftPiece(match, move.piece) : match
    case 'place': return Number.isInteger(move.cell) ? placePiece(match, move.cell) : match
    case 'next': return nextRound(match)
    case 'restart': return restartRound(match)
    default: return match
  }
}

export function moveMessages(previous: Match, next: Match, restarted = false, at = Date.now()): Entry[] {
  if (previous === next) return []
  if (restarted || next.round !== previous.round) return [roundMessage(next, restarted)]

  const player = previous.turn.player
  if (next.turn.phase === 'place') {
    const piece = next.turn.piece
    return [{
      text: `${previous.names[player]} передаёт фигуру: ${describePiece(piece)}`,
      at,
      event: { kind: 'gift', player, piece },
    }]
  }

  if (previous.turn.phase !== 'place') return []
  const piece = previous.turn.piece
  const cell = next.board.indexOf(piece)
  if (cell === -1) return []
  const entries: Entry[] = [{
    text: `${previous.names[player]} ставит в ${cellCoordinate(cell)}: ${describePiece(piece)}`,
    at,
    event: { kind: 'place', player, piece, cell },
  }]
  if (next.turn.phase === 'finished') {
    const result = next.turn.result
    const winner = result.kind === 'win' ? result.player : undefined
    entries.push({
      text: winner ? `🏆 Победа! ${next.names[winner]}` : 'Ничья!',
      at,
      event: { kind: 'result', winner, duration: Math.max(0, at - (previous.roundStartedAt ?? at)) },
    })
  }
  return entries
}
