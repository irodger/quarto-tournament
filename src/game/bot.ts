import { giftPiece, placePiece, type Match } from './match.ts'
import { PIECES } from './pieces.ts'

function placements(match: Match) {
  return match.board.flatMap((piece, cell) => piece === null ? [placePiece(match, cell)] : [])
}

function safestGifts(match: Match) {
  return PIECES.filter(piece => !match.board.includes(piece)).map(piece => {
    const gifted = giftPiece(match, piece)
    const threats = placements(gifted).filter(next =>
      next.turn.phase === 'finished' && next.turn.result.kind === 'win'
    ).length
    return { gifted, threats }
  })
}

export function playBotTurn(match: Match, skill: 'novice' | 'adept' | 'master' = 'master', teaching = false): Match {
  if (match.turn.phase === 'finished') return match
  const mistake = skill !== 'master' && Math.random() < (skill === 'novice' ? 0.45 : 0.15)
  if (match.turn.phase === 'gift') {
    const choices = safestGifts(match)
    const offered = teaching && choices.find(choice => choice.threats > 0)
    if (offered) return offered.gifted
    if (mistake) return choices[Math.floor(Math.random() * choices.length)]?.gifted ?? match
    const best = Math.min(...choices.map(choice => choice.threats))
    const safe = choices.filter(choice => choice.threats === best)
    return safe[Math.floor(Math.random() * safe.length)]?.gifted ?? match
  }

  const choices = placements(match)
  const finished = choices.find(choice => choice.turn.phase === 'finished')
  if (finished) return finished
  if (mistake && !teaching) return choices[Math.floor(Math.random() * choices.length)] ?? match

  const ranked = choices.map(choice => {
    const gifts = safestGifts(choice)
    const safe = gifts.filter(gift => gift.threats === 0).length
    return { choice, safe, offersWin: safe < gifts.length }
  })
  const teachingPlacement = teaching && ranked.find(entry => entry.offersWin)
  if (teachingPlacement) return teachingPlacement.choice
  const best = Math.max(...ranked.map(entry => entry.safe))
  const safe = ranked.filter(entry => entry.safe === best)
  return safe[Math.floor(Math.random() * safe.length)]?.choice ?? match
}