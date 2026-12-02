import { applyMove, type Match, type Move } from './match.ts'
import { PIECES } from './pieces.ts'

function placements(match: Match) {
  return match.board.flatMap((piece, cell) => {
    if (piece !== null) return []
    const move = { type: 'place', cell } as const
    return [{ move, match: applyMove(match, move) }]
  })
}

function safestGifts(match: Match) {
  return PIECES.filter(piece => !match.board.includes(piece)).map(piece => {
    const move = { type: 'gift', piece } as const
    const gifted = applyMove(match, move)
    const threats = placements(gifted).filter(({ match: next }) =>
      next.turn.phase === 'finished' && next.turn.result.kind === 'win'
    ).length
    return { move, threats }
  })
}

export function chooseBotMove(match: Match, skill: 'novice' | 'adept' | 'master' = 'master', teaching = false): Move | undefined {
  if (match.turn.phase === 'finished') return
  const mistake = skill !== 'master' && Math.random() < (skill === 'novice' ? 0.45 : 0.15)
  if (match.turn.phase === 'gift') {
    const choices = safestGifts(match)
    const offered = teaching && choices.find(choice => choice.threats > 0)
    if (offered) return offered.move
    if (mistake) return choices[Math.floor(Math.random() * choices.length)]?.move
    const best = Math.min(...choices.map(choice => choice.threats))
    const safe = choices.filter(choice => choice.threats === best)
    return safe[Math.floor(Math.random() * safe.length)]?.move
  }

  const choices = placements(match)
  const finished = choices.find(choice => choice.match.turn.phase === 'finished')
  if (finished) return finished.move
  if (mistake && !teaching) return choices[Math.floor(Math.random() * choices.length)]?.move

  const ranked = choices.map(({ move, match }) => {
    const gifts = safestGifts(match)
    const safe = gifts.filter(gift => gift.threats === 0).length
    return { move, safe, offersWin: safe < gifts.length }
  })
  const teachingPlacement = teaching && ranked.find(entry => entry.offersWin)
  if (teachingPlacement) return teachingPlacement.move
  const best = Math.max(...ranked.map(entry => entry.safe))
  const safe = ranked.filter(entry => entry.safe === best)
  return safe[Math.floor(Math.random() * safe.length)]?.move
}