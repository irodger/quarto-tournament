import { applyMove, type Match } from './match.ts'
import { PIECES, type PieceId } from './pieces.ts'

export interface Chapter {
  opponent: string
  avatar: string
  line: string
  rule: string
  skill: 'novice' | 'adept' | 'master'
  wins: number
  seconds?: number
  squares?: boolean
}

export const chapters: readonly Chapter[] = [
  { opponent: 'Маг', avatar: '🧙', line: 'Садись. Я тут уже три века никому не проигрывал.',
    rule: 'Классическая партия. Победи один раз.', skill: 'novice', wins: 1 },
  { opponent: 'Часовой', avatar: '⏳', line: 'У меня пересменка через минуту.',
    rule: 'Победи за 60 секунд. Таймер идёт во время ходов обоих игроков.',
    skill: 'novice', wins: 1, seconds: 60 },
  { opponent: 'Дуэлянт', avatar: '♞', line: 'Один раз выиграть любой может.',
    rule: 'Победи дважды подряд. Ничья или поражение сбрасывают серию.',
    skill: 'novice', wins: 2 },
  { opponent: 'Хранитель', avatar: '♜', line: 'Тут и стены умеют играть.',
    rule: 'Хардкор. Вдобавок к линиям побеждают четыре фигуры с общим свойством в квадрате 2×2.',
    skill: 'novice', wins: 1, squares: true },
]

export interface CampaignProgress {
  chapter: number
  streak: number
  victories: number
  losses: number
  draws: number
  training: number
  openingVersion: 2
  puzzle: 'open' | 'won' | 'missed'
  defense: number
  record: number
}

const key = 'quarto-campaign-v1'
export const initialCampaign: CampaignProgress = {
  chapter: 0, streak: 0, victories: 0, losses: 0, draws: 0,
  training: 0, openingVersion: 2, puzzle: 'open', defense: 0, record: 0,
}

export function readCampaign(): CampaignProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!saved) return initialCampaign
    function count(value: unknown) {
      return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
    }
    const savedChapter = count(saved.chapter)
    const storedOpeningVersion = saved.openingVersion === 2
    return {
      chapter: Math.min(chapters.length, savedChapter),
      streak: Math.min(1, count(saved.streak)),
      victories: count(saved.victories),
      losses: count(saved.losses),
      draws: count(saved.draws),
      // Pre-restoration training did not match the recovered opening puzzles.
      // Only players already in the chapter campaign are known to have passed both.
      training: storedOpeningVersion ? Math.min(lessons.length, count(saved.training))
        : savedChapter > 0 ? lessons.length : 0,
      openingVersion: 2,
      puzzle: saved.puzzle === 'won' || saved.puzzle === 'missed' ? saved.puzzle : 'open',
      defense: count(saved.defense),
      record: count(saved.record),
    }
  } catch { return initialCampaign }
}

export function saveCampaign(progress: CampaignProgress) {
  try { localStorage.setItem(key, JSON.stringify(progress)) } catch { /* storage is optional */ }
}

export function campaignRank(progress: CampaignProgress) {
  const ranks = ['♟ Пешка', '♞ Конь', '♝ Слон', '♜ Ладья', '♚ Король']
  return ranks[progress.chapter]
}

export function currentChapter(progress: CampaignProgress): Chapter {
  if (progress.chapter < chapters.length) return chapters[progress.chapter]
  const enemy = chapters[progress.defense % chapters.length]
  return {
    ...enemy,
    line: enemy.opponent === 'Маг' ? 'Башню я ещё обсужу. А кресло верни сейчас.' : enemy.line,
    rule: 'Защита башни. Побеждай претендентов подряд.',
    wins: 1,
  }
}

export type RoundOutcome = 'victory' | 'loss' | 'draw' | 'timeout'

export function finishCampaignRound(progress: CampaignProgress, outcome: RoundOutcome): CampaignProgress {
  const won = outcome === 'victory'
  const stats = {
    ...progress,
    victories: progress.victories + Number(won),
    losses: progress.losses + Number(outcome === 'loss' || outcome === 'timeout'),
    draws: progress.draws + Number(outcome === 'draw'),
  }
  if (progress.chapter === chapters.length) {
    const defense = won ? progress.defense + 1 : 0
    return { ...stats, defense, record: Math.max(defense, progress.record) }
  }
  const streak = won ? progress.streak + 1 : 0
  if (streak < currentChapter(progress).wins) return { ...stats, streak }
  return { ...stats, chapter: progress.chapter + 1, streak: 0 }
}

export function completeOpeningLevel(progress: CampaignProgress, level: Lesson): CampaignProgress {
  const expected = lessonOrder[progress.training]
  if (level !== expected) return progress
  return { ...progress, training: Math.min(lessonOrder.length, progress.training + 1), openingVersion: 2 }
}

export function attemptLineLevel(match: Match, cell: number): { legal: boolean; won: boolean; match: Match } {
  const next = applyMove(match, { type: 'place', cell })
  if (next === match) return { legal: false, won: false, match }
  if (next.turn.phase === 'finished' && next.turn.result.kind === 'win' && next.turn.result.player === 1) {
    return { legal: true, won: true, match: next }
  }
  return { legal: true, won: false, match }
}

export function campaignSecondsRemaining(chapter: Chapter, roundStartedAt: number, now = Date.now()): number | null {
  if (!chapter.seconds) return null
  return Math.max(0, Math.ceil((roundStartedAt + chapter.seconds * 1000 - now) / 1000))
}

export function campaignTimedOut(chapter: Chapter, roundStartedAt: number, now = Date.now()): boolean {
  return campaignSecondsRemaining(chapter, roundStartedAt, now) === 0
}

export function recordBonusPuzzle(progress: CampaignProgress, won: boolean): CampaignProgress {
  return { ...progress, puzzle: won ? 'won' : 'missed' }
}

export function winningPlacements(match: Match) {
  return match.board.flatMap((piece, cell) => {
    if (piece !== null) return []
    const next = applyMove(match, { type: 'place', cell })
    return next.turn.phase === 'finished' && next.turn.result.kind === 'win' ? [{ cell, result: next.turn.result }] : []
  })
}

export function unsafeGifts(match: Match) {
  const available = PIECES.filter(piece => !match.board.includes(piece))
  return available.filter(piece => winningPlacements(applyMove(match, { type: 'gift', piece })).length > 0)
}

export function losingGifts(match: Match) {
  const unsafe = unsafeGifts(match)
  return unsafe.length === match.board.filter(piece => piece === null).length ? [] : unsafe
}

export const lessons = ['Собрать линию', 'Передать фигуру'] as const
export type Lesson = 'line' | 'gift'
export const practiceTitles = { escape: 'Оставь себе выход', guided: 'Первая партия с Магом' } as const
export type Practice = keyof typeof practiceTitles
export type CampaignExercise = Lesson | Practice | 'puzzle'
export const lessonOrder: readonly Lesson[] = ['line', 'gift']

export function campaignMageContext(
  mode: 'campaign' | 'bot' | 'local' | 'online',
  progress: CampaignProgress,
  chapter: Chapter | null,
  exercise: CampaignExercise | null,
  firstImmediateWinSkipped: boolean,
): { firstImmediateWinSkipped: boolean } | undefined {
  if (mode !== 'campaign' || progress.chapter !== 0 || exercise !== null || chapter?.opponent !== 'Маг') return undefined
  return { firstImmediateWinSkipped }
}

export function lessonPosition(kind: CampaignExercise, state: Match): Match {
  if (kind === 'guided') return state
  if (kind === 'escape') {
    return {
      ...state,
      board: [null, 8, 3, null, 2, 7, null, null, null, null, 9, 11, 1, 4, null, 12],
      turn: { phase: 'place', player: 1, piece: 10 },
    }
  }
  if (kind === 'line') {
    const board: (PieceId | null)[] = Array(16).fill(null)
    board[12] = 0 // D1
    board[6] = 2 // B3
    board[3] = 4 // A4
    return { ...state, board, turn: { phase: 'place', player: 1, piece: 0 } }
  }
  if (kind === 'gift') {
    return { ...state, board: [0, 2, 4, null, ...state.board.slice(4)], turn: { phase: 'gift', player: 1 } }
  }
  return {
    ...state,
    board: [null, 1, null, null, null, 3, null, null, null, 11, null, null, null, null, null, null],
    turn: { phase: 'place', player: 1, piece: 9 },
  }
}
