import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { chooseBotMove } from '../src/game/bot.ts'
import { chapters, currentChapter, finishCampaignRound, initialCampaign, lessonPosition, readCampaign, saveCampaign, unsafeGifts, winningPlacements } from '../src/game/campaign.ts'
import { applyMove, createMatch } from '../src/game/match.ts'
import { PIECES } from '../src/game/pieces.ts'

const originalStorage = globalThis.localStorage

afterEach(() => {
  if (originalStorage === undefined) delete globalThis.localStorage
  else globalThis.localStorage = originalStorage
})

function boardWith(entries) {
  const board = Array(16).fill(null)
  for (const [cell, piece] of entries) board[cell] = piece
  return board
}

test('Level 1 starts with the red piece and the exact D1/B3/A4 diagonal setup', () => {
  const state = lessonPosition('line', createMatch('Ты', 'Маг'))
  assert.deepEqual(state.board, boardWith([[12, 0], [6, 2], [3, 4]]))
  assert.deepEqual(state.turn, { phase: 'place', player: 1, piece: 0 })
})

test('Level 1 has exactly one winning placement at C2', () => {
  const state = lessonPosition('line', createMatch('Ты', 'Маг'))
  assert.deepEqual(winningPlacements(state).map(({ cell }) => cell), [9])
  for (let cell = 0; cell < 16; cell++) {
    if (state.board[cell] !== null) continue
    const next = applyMove(state, { type: 'place', cell })
    assert.equal(next.turn.phase === 'finished' && next.turn.result.kind === 'win', cell === 9)
  }
})

test('Level 2 reuses the A1-A3 threat and identifies every safe green, holeless gift', () => {
  const state = lessonPosition('gift', createMatch('Ты', 'Маг'))
  assert.deepEqual(state.board.slice(0, 4), [0, 2, 4, null])
  assert.deepEqual(state.turn, { phase: 'gift', player: 1 })
  const safe = PIECES.filter(piece => !state.board.includes(piece) && !unsafeGifts(state).includes(piece))
  assert.deepEqual(safe, [9, 11, 13, 15])
  assert.ok(safe.every(piece => (piece & 1) === 1 && ((piece >> 3) & 1) === 1))
  assert.ok(unsafeGifts(state).every(piece => {
    const afterGift = applyMove(state, { type: 'gift', piece })
    return winningPlacements(afterGift).some(({ cell }) => cell === 3)
  }))
})

test('Level 3 Mage skips its first available immediate win and seeks a winning gift', () => {
  const state = {
    ...createMatch('Ты', 'Маг'),
    board: boardWith([[12, 0], [6, 2], [3, 4]]),
    turn: { phase: 'place', player: 2, piece: 0 },
  }
  assert.deepEqual(winningPlacements(state).map(({ cell }) => cell), [9])
  const command = chooseBotMove(state, 'novice', false, { firstImmediateWinSkipped: false })
  assert.equal(command.type, 'place')
  assert.notEqual(command.cell, 9)
  const afterPlacement = applyMove(state, command)
  assert.ok(unsafeGifts(afterPlacement).length > 0)
})

test('Level 3 Mage chooses a winning gift when one exists; the ordinary bot stays safe', () => {
  const state = lessonPosition('gift', createMatch('Ты', 'Маг'))
  const ordinary = chooseBotMove({ ...state, turn: { phase: 'gift', player: 2 } }, 'master')
  assert.ok(!unsafeGifts(state).includes(ordinary.piece))
  const mage = chooseBotMove({ ...state, turn: { phase: 'gift', player: 2 } }, 'master', false, { firstImmediateWinSkipped: true })
  assert.ok(unsafeGifts(state).includes(mage.piece))
})

test('ordinary bot still takes an immediate win; Mage takes it when no alternative exists', () => {
  const board = Array(16).fill(0)
  board[9] = null
  const state = {
    ...createMatch('Ты', 'Маг'),
    board,
    turn: { phase: 'place', player: 2, piece: 0 },
  }
  const ordinary = chooseBotMove(state, 'master')
  assert.deepEqual(ordinary, { type: 'place', cell: 9 })
  const mage = chooseBotMove(state, 'master', false, { firstImmediateWinSkipped: false })
  assert.deepEqual(mage, ordinary)
})

test('Clock retains 60 seconds for the whole match and its bot skill is not stronger than Mage', () => {
  assert.equal(chapters[1].seconds, 60)
  assert.equal(chapters[1].skill, chapters[0].skill)
  assert.equal(chapters[2].skill, chapters[0].skill)
  assert.equal(chapters[3].skill, chapters[0].skill)
})

test('Level 1 rejects a legal but non-winning cell without consuming the setup', async () => {
  const { attemptLineLevel } = await import('../src/game/campaign.ts')
  const state = lessonPosition('line', createMatch('Ты', 'Маг'))
  const attempt = attemptLineLevel(state, 0)
  assert.equal(attempt.legal, true)
  assert.equal(attempt.won, false)
  assert.equal(attempt.match, state)
  assert.deepEqual(attemptLineLevel(state, 9), { legal: true, won: true, match: applyMove(state, { type: 'place', cell: 9 }) })
})

test('Level 1 rejects invalid placements without changing the state', async () => {
  const { attemptLineLevel } = await import('../src/game/campaign.ts')
  const state = lessonPosition('line', createMatch('Ты', 'Маг'))
  assert.deepEqual(attemptLineLevel(state, 12), { legal: false, won: false, match: state })
  assert.deepEqual(attemptLineLevel(state, 20), { legal: false, won: false, match: state })
})

test('opening levels advance in order and never skip directly into Mage', async () => {
  const { completeOpeningLevel } = await import('../src/game/campaign.ts')
  const first = completeOpeningLevel(initialCampaign, 'line')
  assert.equal(first.training, 1)
  assert.equal(first.chapter, 0)
  const second = completeOpeningLevel(first, 'gift')
  assert.equal(second.training, 2)
  assert.equal(second.chapter, 0)
  assert.equal(completeOpeningLevel(initialCampaign, 'gift').training, 0)
})

test('the restored timer uses one fixed deadline for both sides', async () => {
  const { campaignSecondsRemaining, campaignTimedOut } = await import('../src/game/campaign.ts')
  const clock = chapters[1]
  assert.equal(campaignSecondsRemaining(clock, 1_000, 1_000), 60)
  assert.equal(campaignSecondsRemaining(clock, 1_000, 30_001), 31)
  assert.equal(campaignSecondsRemaining(clock, 1_000, 61_000), 0)
  assert.equal(campaignTimedOut(clock, 1_000, 60_999), false)
  assert.equal(campaignTimedOut(clock, 1_000, 61_000), true)
  assert.equal(campaignSecondsRemaining(chapters[0], 1_000, 99_000), null)
})

test('bonus resolution persists either reward or spent attempt without moving chapter', async () => {
  const { recordBonusPuzzle } = await import('../src/game/campaign.ts')
  const base = { ...initialCampaign, chapter: 1 }
  const won = recordBonusPuzzle(base, true)
  assert.equal(won.puzzle, 'won')
  assert.equal(won.chapter, 1)
  assert.equal(recordBonusPuzzle(base, false).puzzle, 'missed')
})

test('legacy saves cannot skip the restored opening puzzles and keep unrelated campaign data', () => {
  const values = new Map()
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  }
  values.set('quarto-campaign-v1', JSON.stringify({ chapter: 0, training: 2, victories: 3, puzzle: 'won', record: 8 }))
  const opening = readCampaign()
  assert.equal(opening.training, 0)
  assert.equal(opening.victories, 3)
  assert.equal(opening.puzzle, 'won')
  assert.equal(opening.record, 8)
  values.set('quarto-campaign-v1', JSON.stringify({ chapter: 1, training: 0, victories: 4, puzzle: 'missed' }))
  assert.equal(readCampaign().training, 2)
})


test('Level 3 Mage prepares a winning gift while ordinary Mage and tower bots stay unchanged', async () => {
  const { campaignMageContext, currentChapter } = await import('../src/game/campaign.ts')
  const board = [null, null, null, null, 7, 9, 1, null, null, null, null, null, null, null, 8, null]
  const state = { ...createMatch('Ты', 'Маг'), board, turn: { phase: 'place', player: 2, piece: 6 } }
  assert.deepEqual(winningPlacements(state), [])

  const campaignContext = campaignMageContext('campaign', initialCampaign, chapters[0], null, true)
  const mageMove = chooseBotMove(state, 'master', false, campaignContext)
  assert.deepEqual(mageMove, { type: 'place', cell: 0 })
  assert.deepEqual(unsafeGifts(applyMove(state, mageMove)), [3, 5, 11, 13, 15])

  const ordinaryMove = chooseBotMove(state, 'master')
  assert.deepEqual(ordinaryMove, { type: 'place', cell: 7 })
  assert.deepEqual(unsafeGifts(applyMove(state, ordinaryMove)), [])
  assert.equal(campaignMageContext('bot', initialCampaign, chapters[0], null, false), undefined)

  const towerProgress = { ...initialCampaign, chapter: chapters.length, defense: 0 }
  const towerMage = currentChapter(towerProgress)
  assert.equal(towerMage.opponent, 'Маг')
  assert.equal(campaignMageContext('campaign', towerProgress, towerMage, null, false), undefined)
})

test('completed chapters progress through the two-win Duelist and unlock tower defense', () => {
  let progress = initialCampaign
  progress = finishCampaignRound(progress, 'victory')
  assert.equal(progress.chapter, 1)
  progress = finishCampaignRound(progress, 'victory')
  assert.equal(progress.chapter, 2)
  progress = finishCampaignRound(progress, 'victory')
  assert.equal(progress.chapter, 2)
  assert.equal(progress.streak, 1)
  progress = finishCampaignRound(progress, 'victory')
  assert.equal(progress.chapter, 3)
  progress = finishCampaignRound(progress, 'victory')
  assert.equal(progress.chapter, chapters.length)
  assert.equal(currentChapter(progress).rule, 'Защита башни. Побеждай претендентов подряд.')
  progress = finishCampaignRound(progress, 'victory')
  assert.equal(progress.defense, 1)
  assert.equal(progress.record, 1)
})

test('campaign results record wins, losses, draws, timeout and Duelist streak reset', () => {
  const mageWin = finishCampaignRound(initialCampaign, 'victory')
  assert.equal(mageWin.chapter, 1)
  assert.equal(mageWin.victories, 1)
  const clockTimeout = finishCampaignRound({ ...mageWin, chapter: 1 }, 'timeout')
  assert.equal(clockTimeout.chapter, 1)
  assert.equal(clockTimeout.losses, 1)
  const duelDraw = finishCampaignRound({ ...mageWin, chapter: 2, streak: 1 }, 'draw')
  assert.equal(duelDraw.chapter, 2)
  assert.equal(duelDraw.streak, 0)
  assert.equal(duelDraw.draws, 1)
})

test('campaign persistence round-trips rewards, puzzle status, progress and defense record', () => {
  const values = new Map()
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  }
  const progress = { ...initialCampaign, chapter: 1, training: 2, puzzle: 'won', victories: 3, defense: 4, record: 7 }
  saveCampaign(progress)
  assert.deepEqual(readCampaign(), progress)
})

test('Keeper wins on a shared-property 2x2 square only under hardcore rules', () => {
  const board = boardWith([[0, 0], [1, 2], [4, 4]])
  const base = { ...createMatch('Ты', 'Хранитель'), board, turn: { phase: 'place', player: 1, piece: 6 } }
  const ordinary = applyMove(base, { type: 'place', cell: 5 })
  assert.equal(ordinary.turn.phase, 'gift')

  const keeper = { ...base, squares: true }
  const result = applyMove(keeper, { type: 'place', cell: 5 })
  assert.equal(result.turn.phase, 'finished')
  assert.equal(result.turn.result.kind, 'win')
  assert.deepEqual(result.turn.result.line.cells, [0, 1, 4, 5])
  assert.equal(chapters[3].squares, true)
})
