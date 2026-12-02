import { applyMove, type Match } from './match.ts'
import { PIECES } from './pieces.ts'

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
  puzzle: 'open' | 'won' | 'missed'
  defense: number
  record: number
}

const key = 'quarto-campaign-v1'
export const initialCampaign: CampaignProgress = {
  chapter: 0, streak: 0, victories: 0, losses: 0, draws: 0,
  training: 0, puzzle: 'open', defense: 0, record: 0,
}

export function readCampaign(): CampaignProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!saved) return initialCampaign
    function count(value: unknown) {
      return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
    }
    return {
      chapter: Math.min(chapters.length, count(saved.chapter)),
      streak: Math.min(1, count(saved.streak)),
      victories: count(saved.victories),
      losses: count(saved.losses),
      draws: count(saved.draws),
      training: count(saved.chapter) > 0 ? lessons.length
        : Math.max(saved.trained === true || count(saved.openingLevels) >= 2 ? 1 : 0,
          Math.min(lessons.length, count(saved.training))),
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

export const lessons = ['Передай безопасно', 'Оставь себе выход', 'Первая партия с Магом'] as const
export type Lesson = 'gift' | 'escape' | 'guided'
export const lessonOrder: readonly Lesson[] = ['gift', 'escape', 'guided']

export function lessonPosition(kind: Lesson | 'puzzle', state: Match): Match {
  if (kind === 'guided') return state
  if (kind === 'gift') {
    return { ...state, board: [0, 2, 4, null, ...state.board.slice(4)] }
  }
  if (kind === 'escape') {
    return {
      ...state,
      board: [null, 8, 3, null, 2, 7, null, null, null, null, 9, 11, 1, 4, null, 12],
      turn: { phase: 'place', player: 1, piece: 10 },
    }
  }
  return {
    ...state,
    board: [null, 1, null, null, null, 3, null, null, null, 11, null, null, null, null, null, null],
    turn: { phase: 'place', player: 1, piece: 9 },
  }
}
