import { giftPiece, nextRound, placePiece, restartRound, type Match, type Player } from './match.ts'
import { describePiece, PIECES, type PieceId } from './pieces.ts'

export type Move = { type: 'gift'; piece: PieceId } | { type: 'place'; cell: number }
  | { type: 'next' } | { type: 'restart' }
export type Entry = { author?: Player; text: string }

export function openingMessages(match: Match): Entry[] {
  return [
    { text: `⚔️ Турнир начался! ${match.names[1]} vs ${match.names[2]}` },
    roundMessage(match),
  ]
}

function roundMessage(match: Match): Entry {
  return { text: `Раунд ${match.round}. ${match.names[match.turn.player]} выбирает первую фигуру.` }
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

export function moveMessage(previous: Match, next: Match): Entry | undefined {
  if (previous === next) return
  if (next.round !== previous.round) return roundMessage(next)
  if (next.turn.phase === 'place') {
    return { text: `${previous.names[previous.turn.player]} передаёт фигуру: ${describePiece(next.turn.piece)}` }
  }
  if (next.turn.phase === 'finished') {
    return { text: next.turn.result.kind === 'win' ? `🏆 Победа! ${next.names[next.turn.player]}` : 'Ничья!' }
  }
}