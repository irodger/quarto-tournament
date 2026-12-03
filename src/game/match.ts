import { PIECES, PROPERTIES } from './pieces.ts'
import type { PieceId } from './pieces.ts'

export type Player = 1 | 2
export type Move = { type: 'gift'; piece: PieceId } | { type: 'place'; cell: number }
  | { type: 'next' } | { type: 'restart' }
type Players<T> = Readonly<Record<Player, T>>
type Board = readonly (PieceId | null)[]

interface WinningLine {
  cells: readonly number[]
  property: string
  value: string
}

export type Result = { kind: 'win'; player: Player; line: WinningLine } | { kind: 'draw' }

type Turn =
  | { phase: 'gift'; player: Player }
  | { phase: 'place'; player: Player; piece: PieceId }
  | { phase: 'finished'; player: Player; result: Result }

export interface Match {
  names: Players<string>
  scores: Players<number>
  round: number
  roundStartedAt: number
  board: Board
  squares?: true
  turn: Turn
}

const LINES = [
  [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15],
  [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15],
  [0, 5, 10, 15], [3, 6, 9, 12],
] as const

const SQUARES = Array.from({ length: 9 }, (_, index) => {
  const cell = Math.floor(index / 3) * 4 + index % 3
  return [cell, cell + 1, cell + 4, cell + 5]
})

const HARDCORE_PATTERNS = [...LINES, ...SQUARES]

export function opponent(player: Player): Player {
  return player === 1 ? 2 : 1
}

function emptyBoard(): Board {
  return PIECES.map(() => null)
}

export function createMatch(first: string, second: string): Match {
  return {
    names: { 1: first.trim() || 'Игрок 1', 2: second.trim() || 'Игрок 2' },
    scores: { 1: 0, 2: 0 },
    round: 1,
    roundStartedAt: Date.now(),
    board: emptyBoard(),
    turn: { phase: 'gift', player: 1 },
  }
}

function giftPiece(match: Match, piece: PieceId): Match {
  if (match.turn.phase !== 'gift' || !PIECES.includes(piece) || match.board.includes(piece)) return match
  return { ...match, turn: { phase: 'place', player: opponent(match.turn.player), piece } }
}

function findWinningLine(board: Board, squares = false): WinningLine | null {
  for (const cells of squares ? HARDCORE_PATTERNS : LINES) {
    const pieces = cells.map(cell => board[cell])
    if (pieces.some(piece => piece === null)) continue
    for (const [bit, property] of PROPERTIES.entries()) {
      const matches = pieces.map(piece => ((piece as PieceId) >> bit) & 1)
      if (matches.every(value => value === matches[0])) {
        return { cells, property: property.name, value: property.values[matches[0]] }
      }
    }
  }
  return null
}

function placePiece(match: Match, cell: number): Match {
  if (match.turn.phase !== 'place' || !Number.isInteger(cell) || match.board[cell] !== null) return match

  const { player, piece } = match.turn
  const board = match.board.map((existing, index) => index === cell ? piece : existing)
  const line = findWinningLine(board, match.squares)
  if (line) {
    return {
      ...match,
      board,
      scores: { ...match.scores, [player]: match.scores[player] + 1 },
      turn: { phase: 'finished', player, result: { kind: 'win', player, line } },
    }
  }
  if (board.every(existing => existing !== null)) {
    return { ...match, board, turn: { phase: 'finished', player, result: { kind: 'draw' } } }
  }
  return { ...match, board, turn: { phase: 'gift', player } }
}

function restartRound(match: Match): Match {
  if (match.turn.phase === 'finished') return match
  return { ...match, roundStartedAt: Date.now(), board: emptyBoard(), turn: { phase: 'gift', player: match.turn.player } }
}

function nextRound(match: Match): Match {
  if (match.turn.phase !== 'finished') return match
  const round = match.round + 1
  return { ...match, round, roundStartedAt: Date.now(), board: emptyBoard(), turn: { phase: 'gift', player: round % 2 ? 1 : 2 } }
}

export function applyMove(match: Match, move: Move): Match {
  switch (move.type) {
    case 'gift': return giftPiece(match, move.piece)
    case 'place': return placePiece(match, move.cell)
    case 'next': return nextRound(match)
    case 'restart': return restartRound(match)
    default: return match
  }
}
