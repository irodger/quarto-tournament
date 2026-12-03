<script lang="ts">
  import { onDestroy } from 'svelte'
  import { applyPwaUpdate, updateAvailable } from './pwa'
  import Piece from './components/Piece.svelte'
  import { createAudio } from './game/audio'
  import { chooseBotMove } from './game/bot'
  import { attemptLineLevel, campaignMageContext, campaignRank, campaignSecondsRemaining, campaignTimedOut, chapters, completeOpeningLevel, currentChapter, finishCampaignRound, initialCampaign, lessonOrder, lessonPosition, lessons, losingGifts, practiceTitles, readCampaign, recordBonusPuzzle, saveCampaign, unsafeGifts, winningPlacements,
    type CampaignExercise, type CampaignProgress, type Chapter } from './game/campaign'
  import { applyMove, createMatch, opponent, type Match, type Move, type Player } from './game/match'
  import { roomRequest, type Seat, type Snapshot } from './game/online'
  import { describePiece, PIECES, PROPERTIES, type PieceId } from './game/pieces'
  import { cellCoordinate, openingMessages, recordMove, type Entry } from './game/session'

  const players = [1, 2] as const
  const audio = createAudio()
  const onlineAvailable = import.meta.env.VITE_STATIC_HOST !== 'true'
  let muted = $state(readMuted())

  function readMuted() {
    try { return localStorage.getItem('quarto-muted') === 'true' } catch { return false }
  }

  function playSound(sound: Parameters<typeof audio.play>[0]) {
    if (!muted) audio.play(sound)
  }

  function toggleSound() {
    muted = !muted
    if (muted) audio.silence()
    try { localStorage.setItem('quarto-muted', String(muted)) } catch { /* storage is optional */ }
  }
  const stars = Array.from({ length: 80 }, () => ({
    x: Math.random() * 100, y: Math.random() * 100,
    size: Math.random() > 0.7 ? 3 : 2, delay: Math.random() * 5,
  }))
  const seatKey = 'quarto-seat'
  const namesKey = 'quarto-player-names'

  function restoreNames(): Record<Player, string> {
    const defaults = { 1: 'Рыцарь', 2: 'Маг' }
    try {
      const saved = JSON.parse(localStorage.getItem(namesKey) ?? 'null')
      return {
        1: typeof saved?.[1] === 'string' ? saved[1].slice(0, 12) : defaults[1],
        2: typeof saved?.[2] === 'string' ? saved[2].slice(0, 12) : defaults[2],
      }
    } catch {
      return defaults
    }
  }
  const invite = onlineAvailable ? new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '' : ''

  function restoreSeat(): Seat | null {
    try {
      const saved = JSON.parse(sessionStorage.getItem(seatKey) ?? 'null') as Seat | null
      return saved && (!invite || saved.code === invite) ? saved : null
    } catch {
      return null
    }
  }

  const savedSeat = onlineAvailable ? restoreSeat() : null
  let seat = $state.raw<Seat | null>(savedSeat)
  let screen = $state<'title' | 'modes' | 'setup' | 'campaign'>(invite || savedSeat ? 'setup' : 'title')
  let mode = $state<'local' | 'bot' | 'online' | 'campaign'>(invite || savedSeat ? 'online' : 'local')
  let names = $state(restoreNames())
  let code = $state(invite)
  let match = $state.raw<Match | null>(null)
  let progress = $state.raw(readCampaign())
  let encounter = $derived(currentChapter(progress))
  let campaignChapter = $state.raw<Chapter | null>(null)
  let exercise = $state<CampaignExercise | null>(null)
  let campaignDialogue = $state('')
  let displayedDialogue = $state('')
  let exerciseDone = $state(false)
  let shortResultReady = $state(false)
  let exerciseAttempts = $state(0)
  type LessonCheckpoint = { match: Match; log: Entry[]; mageWinSkipped: boolean }
  let lessonRetry = $state.raw<LessonCheckpoint | null>(null)
  let giftCheckpoint: LessonCheckpoint | null = null
  let placementCheckpoint: LessonCheckpoint | null = null
  let lessonTitle = $derived(exercise === 'puzzle' ? 'Бонусная головоломка'
    : exercise === 'escape' || exercise === 'guided' ? practiceTitles[exercise]
    : exercise ? lessons[lessonOrder.indexOf(exercise)] : '')
  let campaignAdvanced = $state(false)
  let activeCampaignLevel = $derived(exercise === 'puzzle' || exercise === 'escape' || exercise === 'guided' ? null
    : exercise ? lessonOrder.indexOf(exercise) + 1
    : campaignChapter && progress.chapter - Number(campaignAdvanced) < chapters.length
      ? lessons.length + progress.chapter + 1 - Number(campaignAdvanced) : null)
  let activeCampaignTitle = $derived(exercise && activeCampaignLevel === null ? lessonTitle
    : exercise ? `Уровень ${activeCampaignLevel} — ${lessonTitle}`
    : activeCampaignLevel !== null ? `Уровень ${activeCampaignLevel} — ${campaignChapter?.opponent}`
    : `Защита башни — ${campaignChapter?.opponent ?? ''}`)
  let campaignObjective = $derived(exercise === 'line' ? 'Победить за 1 ход'
    : exercise === 'gift' ? 'Передать фигуру, которой Маг не выиграет за 1 ход'
    : exercise === 'puzzle' ? 'Победить за 1 ход'
    : exercise === 'escape' ? 'Поставить фигуру и выбрать безопасную передачу'
    : exercise === 'guided' ? 'Выиграть партию с Магом' : campaignChapter?.rule ?? '')
  let expired = $state(false)
  let clarityAvailable = $derived(mode === 'campaign' && !exercise && progress.puzzle === 'won'
    && !expired && match?.turn.phase === 'gift' && match.turn.player === 1)
  let clarity = $state(false)
  let blockedGifts = $derived(match && clarity && match.turn.phase === 'gift' && match.turn.player === 1
    ? losingGifts(match) : [])
  let roundSeconds = $state<number | null>(null)
  let mageFirstImmediateWinSkipped = $state(false)
  let placedCells = $state.raw<ReadonlySet<number>>(new Set())
  let result = $derived(match?.turn.phase === 'finished' ? match.turn.result : null)
  let shortCampaignResult = $derived(Boolean(mode === 'campaign' && exercise && exerciseDone))
  const confettiColors = ['#ff8906', '#e53170', '#2cb67d', '#ffd700', '#7f5af0', '#fffffe']
  const confetti = Array.from({ length: 50 }, (_, index) => ({
    x: Math.random() * 100, size: 4 + Math.random() * 8,
    color: confettiColors[index % confettiColors.length],
    duration: 2 + Math.random() * 3, delay: index * 40,
  }))
  let rules = $state<HTMLDialogElement>()
  let outcome = $state<HTMLDialogElement>()
  let author = $state<Player>(1)
  let message = $state('')
  let messages = $state.raw<Entry[]>([])
  const logClock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })
  const matchTabs = [{ id: 'log', label: '📜 Лог' }, { id: 'chat', label: '💬 Чат' }] as const
  let activeTab = $state<'log' | 'chat'>('log')
  let visibleMessages = $derived(messages.filter(entry => (entry.author === undefined) === (activeTab === 'log')))
  let hoveredPiece = $state<PieceId | null>(null)
  let focusedPiece = $state<PieceId | null>(null)
  let logCell = $state<number | null>(null)
  let focusedLogCell = $state<number | null>(null)
  let tray = $state<HTMLDivElement>()
  let giftFigure = $state<HTMLSpanElement>()
  const legendIcons = [['red', 'green'], ['high', 'low'], ['round', 'square'], ['hollow', 'solid']]
  const winProperties: Record<string, string> = {
    Красный: 'Четыре красные', Зелёный: 'Четыре зелёные',
    Высокая: 'Четыре высокие', Низкая: 'Четыре низкие',
    Круглая: 'Четыре круглые', Квадратная: 'Четыре квадратные',
    'С отверстием': 'Четыре с отверстием', 'Без отверстия': 'Четыре без отверстия',
  }
  let inspectedPiece = $derived(hoveredPiece ?? focusedPiece ?? (match?.turn.phase === 'place' ? match.turn.piece : null))

  $effect(() => {
    const turn = match?.turn
    if (!tray || !giftFigure || turn?.phase !== 'place' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const source = tray.children[turn.piece]?.getBoundingClientRect()
    const target = giftFigure.getBoundingClientRect()
    if (!source || !target.width) return
    const x = source.left + source.width / 2 - target.left - target.width / 2
    const y = source.top + source.height / 2 - target.top - target.height / 2
    const flight = giftFigure.animate([
      { transform: 'translate(' + x + 'px,' + y + 'px) scale(.65)', opacity: .55 },
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
    ], { duration: 240, easing: 'cubic-bezier(.2,.65,.3,1)' })
    return () => flight.cancel()
  })

  let messageList = $state<HTMLDivElement>()
  let error = $state('')
  let busy = $state(false)
  let revision = 0
  let requestVersion = 0
  let againstBot = $derived(mode === 'bot' || mode === 'campaign')
  let myTurn = $derived(Boolean(match && !expired && !exerciseDone &&
    (mode === 'local' || match.turn.player === (againstBot ? 1 : seat?.player))))
  let showOutcome = $derived(Boolean(result && !exercise || expired))

  $effect(() => {
    const serialized = JSON.stringify({ 1: names[1], 2: names[2] })
    try { localStorage.setItem(namesKey, serialized) } catch { /* storage is optional */ }
  })

  $effect(() => {
    if (visibleMessages.length && messageList) messageList.scrollTop = messageList.scrollHeight
  })

  $effect(() => {
    const text = campaignDialogue
    const glyphs = Array.from(text)
    if (!text) {
      displayedDialogue = ''
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      displayedDialogue = text
      return
    }
    displayedDialogue = ''
    let index = 0
    const timer = window.setInterval(() => {
      displayedDialogue += glyphs[index] ?? ''
      index += 1
      if (index >= glyphs.length) window.clearInterval(timer)
    }, 22)
    return () => window.clearInterval(timer)
  })

  $effect(() => {
    if (!shortCampaignResult) {
      shortResultReady = false
      return
    }
    const timer = window.setTimeout(() => { shortResultReady = true }, 3000)
    return () => window.clearTimeout(timer)
  })

  $effect(() => {
    if (!outcome) return
    if (shortCampaignResult) {
      if (shortResultReady && !outcome.open) outcome.showModal()
      else if (!shortResultReady) outcome.close()
      return
    }
    if (showOutcome) {
      const dialog = outcome
      const timer = setTimeout(() => { if (!dialog.open) dialog.showModal() }, result?.kind === 'win' ? 1400 : 400)
      return () => clearTimeout(timer)
    }
    outcome.close()
  })

  $effect(() => {
    if (!againstBot || exercise === 'puzzle' || exerciseDone || expired || !match || match.turn.player !== 2 ||
      match.turn.phase === 'finished') return
    const current = match
    const campaignMage = exercise === 'guided' && current.board.filter(piece => piece !== null).length >= 5
      ? { firstImmediateWinSkipped: mageFirstImmediateWinSkipped }
      : campaignMageContext(mode, progress, campaignChapter, exercise, mageFirstImmediateWinSkipped)
    const immediateWins = campaignMage && !campaignMage.firstImmediateWinSkipped && current.turn.phase === 'place'
      ? winningPlacements(current) : []
    const timer = setTimeout(() => {
      if (match !== current || checkCampaignDeadline()) return
      const command = chooseBotMove(current, campaignChapter?.skill, false, campaignMage)
      if (!command) return
      if (campaignMage && immediateWins.length &&
        !immediateWins.some(({ cell }) => command.type === 'place' && cell === command.cell)) {
        mageFirstImmediateWinSkipped = true
      }
      const next = commit(current, command)
      if (exercise && next) respondToLessonMove(next)
    }, 350)
    return () => clearTimeout(timer)
  })

  $effect(() => {
    const startedAt = match?.roundStartedAt
    if (startedAt === undefined || !campaignChapter?.seconds || exercise || showOutcome) return
    const timer = setInterval(checkCampaignDeadline, 200)
    return () => clearInterval(timer)
  })

  $effect(() => {
    if (!seat) return
    const current = seat
    let active = true
    async function poll() {
      if (!active) return
      if (!busy) {
        const version = requestVersion
        try {
          const data = await roomRequest<Snapshot>({ ...current, action: 'state' })
          if (active && seat === current && version === requestVersion) {
            accept(data)
            if (error === 'Нет связи с сервером. Переподключаемся…') error = ''
          }
        } catch (cause) {
          if (active && seat === current && version === requestVersion) {
            if (cause instanceof Error && ['Комната не найдена.', 'Нет доступа к комнате.'].includes(cause.message)) {
              leaveRoom()
              error = cause.message
            } else {
              error = 'Нет связи с сервером. Переподключаемся…'
            }
          }
        }
      }
      if (active) timer = setTimeout(poll, 500)
    }
    let timer = setTimeout(poll, 0)
    return () => { active = false; clearTimeout(timer) }
  })

  onDestroy(audio.dispose)

  function accept(data: Snapshot) {
    if (data.revision !== revision || Boolean(match) !== Boolean(data.match)) {
      if (match && data.match) playTransition(match, data.match)
      match = data.match
    }
    revision = data.revision
    if (messages.length !== data.messages.length ||
        messages.some((entry, index) => entry.text !== data.messages[index]?.text ||
          entry.author !== data.messages[index]?.author || entry.at !== data.messages[index]?.at)) {
      messages = data.messages
    }
  }

  function playTransition(previous: Match, next: Match) {
    if (next.round !== previous.round || next.roundStartedAt !== previous.roundStartedAt) {
      placedCells = new Set()
    } else {
      const added = next.board.flatMap((piece, cell) =>
        piece !== null && previous.board[cell] === null ? [cell] : []
      )
      if (added.length) placedCells = new Set([...placedCells, ...added])
    }
    if (next.turn.phase === 'finished') playSound(next.turn.result.kind)
    else if (next.turn.phase === 'place') playSound('gift')
    else if (previous.turn.phase === 'place' && next.board.some(piece => piece !== null)) playSound('place')
  }

  function commit(previous: Match, command: Move) {
    const { match: next, entries } = recordMove(previous, command, mode === 'campaign')
    if (previous === next) return
    match = next
    if (entries.length) messages = [...messages, ...entries]
    playTransition(previous, next)
    if (campaignChapter && !exercise && next.turn.phase === 'finished' && previous.turn.phase !== 'finished') {
      const result = next.turn.result
      const updated = finishCampaignRound(progress,
        result.kind === 'draw' ? 'draw' : result.player === 1 ? 'victory' : 'loss')
      campaignAdvanced = updated.chapter !== progress.chapter
      updateProgress(updated)
    }
    return next
  }

  function updateProgress(next: CampaignProgress) {
    progress = next
    saveCampaign(next)
  }

  function checkCampaignDeadline() {
    if (expired) return true
    if (!match || !campaignChapter?.seconds || exercise || match.turn.phase === 'finished') return false
    const timeLeft = campaignSecondsRemaining(campaignChapter, match.roundStartedAt, Date.now())
    roundSeconds = timeLeft
    if (!campaignTimedOut(campaignChapter, match.roundStartedAt, Date.now())) return false
    expired = true
    updateProgress(finishCampaignRound(progress, 'timeout'))
    playSound('draw')
    return true
  }

  function initCampaignBoard(chapter: Chapter, state: Match) {
    campaignChapter = chapter
    match = state
    placedCells = new Set()
    hoveredPiece = focusedPiece = null
    logCell = focusedLogCell = null
    roundSeconds = exercise ? null : chapter.seconds ?? null
    expired = campaignAdvanced = clarity = false
    shortResultReady = false
    mageFirstImmediateWinSkipped = false
    activeTab = 'log'
    campaignDialogue = exercise === 'line' ? 'Я передал тебе красную фигуру. Где она принесёт победу?'
      : exercise === 'gift' ? 'Теперь передай мне фигуру, которой я не выиграю.'
      : exercise === 'puzzle' ? 'Выиграй одним ходом. Попытка одна.'
      : exercise === 'escape' ? 'Прежде чем поставить фигуру, подумай, что сможешь передать мне после этого.'
      : exercise === 'guided' ? 'Ты выбираешь фигуру для меня, я ставлю её на поле. Затем поменяемся ролями.' : chapter.line
    messages = exercise ? [] : openingMessages(state, true)
    outcome?.close()
    playSound('click')
  }

  function startCampaignRound() {
    exercise = null
    lessonRetry = null
    exerciseDone = false
    exerciseAttempts = 0
    const chapter = currentChapter(progress)
    const state = createMatch('Ты', chapter.opponent)
    initCampaignBoard(chapter, chapter.squares ? { ...state, squares: true } : state)
  }

  function startExercise(kind: CampaignExercise) {
    exercise = kind
    exerciseDone = false
    shortResultReady = false
    exerciseAttempts = 0
    lessonRetry = null
    giftCheckpoint = placementCheckpoint = null
    initCampaignBoard(chapters[0], lessonPosition(kind, createMatch('Ты', chapters[0].opponent)))
  }

  function continueCampaign() {
    const lesson = lessonOrder[progress.training]
    if (lesson) startExercise(lesson)
    else startCampaignRound()
  }

  function restartCampaign() {
    if (!window.confirm('Сбросить прогресс, награду и статистику кампании?')) return
    updateProgress(initialCampaign)
    continueCampaign()
  }

  function completeLesson(feedback: string) {
    campaignDialogue = feedback
    exerciseDone = true
    if (exercise === 'line' || exercise === 'gift') updateProgress(completeOpeningLevel(progress, exercise))
  }

  function retryLesson() {
    if (!lessonRetry) return
    const { match: previous, log, mageWinSkipped } = lessonRetry
    mageFirstImmediateWinSkipped = mageWinSkipped
    match = previous
    messages = log
    lessonRetry = null
    exerciseDone = false
    shortResultReady = false
    placedCells = new Set()
    hoveredPiece = focusedPiece = null
    logCell = focusedLogCell = null
    if (exercise === 'gift') showGiftRetryHint()
    else campaignDialogue = previous.turn.phase === 'place'
      ? 'Попробуй другую клетку и проверь, останется ли безопасная передача.'
      : 'Попробуй другую фигуру. Проверь, какой ряд я могу замкнуть.'
  }

  function showGiftRetryHint() {
    campaignDialogue = exerciseAttempts > 1
      ? 'Один безопасный выбор — зелёная фигура без отверстия.'
      : 'Что объединяет фигуры в первой строке? Проверь цвет и отверстие.'
  }

  function respondToLessonMove(next: Match) {
    if (next.turn.phase === 'finished') {
      if (next.turn.result.kind === 'win' && exercise === 'gift') {
        exerciseAttempts += 1
        campaignDialogue = exerciseAttempts === 1
          ? `Опасная передача: Маг выигрывает установкой в A4. Попробуй ещё раз.`
          : `Попытка ${exerciseAttempts}: Маг выигрывает в A4. Передай зелёную фигуру без отверстия.`
        lessonRetry = giftCheckpoint
      } else {
        const gift = giftCheckpoint?.match
        const allUnsafe = gift && unsafeGifts(gift).length === gift.board.filter(piece => piece === null).length
        const rewindPlacement = allUnsafe || (next.turn.result.kind === 'draw' && next.turn.player === 1)
        lessonRetry = rewindPlacement ? placementCheckpoint ?? giftCheckpoint : giftCheckpoint ?? placementCheckpoint
        campaignDialogue = next.turn.result.kind === 'draw' ? 'Ничья. Можно переиграть ход.'
          : allUnsafe ? 'После твоей установки любая передача давала мне победу. Попробуй другую клетку.'
          : 'Этой фигурой я выиграл. Попробуй другую передачу.'
      }
      exerciseDone = true
      return
    }
    if (exercise === 'gift') {
      completeLesson('Ты снял угрозу в A4 уже выбором переданной фигуры.')
    } else if (exercise === 'escape') {
      completeLesson('Ты выбрал установку, после которой осталась безопасная передача.')
    } else if (exercise === 'guided' && next.turn.phase === 'place' && next.turn.player === 1) {
      campaignDialogue = winningPlacements(next).length ? 'Этой фигурой можно выиграть. Какое свойство замкнёт линию?'
        : 'Я выбрал фигуру для тебя. Прикинь, какую фигуру сможешь передать мне после установки.'
    }
  }

  function moveExercise(state: Match, command: Move) {
    if (command.type !== 'gift' && command.type !== 'place') return
    if (exercise === 'puzzle') {
      const next = applyMove(state, command)
      if (next === state) return
      const won = next.turn.phase === 'finished' && next.turn.result.kind === 'win'
      exerciseDone = true
      campaignDialogue = won ? '«Ясность ума» открыта. Применяй её, когда передаёшь фигуру.'
        : 'Попытка потрачена. Победный ход — D2: четыре зелёные фигуры во втором столбце.'
      updateProgress(recordBonusPuzzle(progress, won))
      commit(state, command)
      return
    }
    if (exercise === 'line') {
      if (command.type !== 'place') return
      const attempt = attemptLineLevel(state, command.cell)
      if (!attempt.legal) return
      if (!attempt.won) {
        exerciseAttempts += 1
        campaignDialogue = exerciseAttempts === 1
          ? 'Так поставить можно, но этот ход не даёт победы. Присмотрись к диагоналям.'
          : exerciseAttempts === 2
            ? `Попытка ${exerciseAttempts}. Посмотри на диагональ между D1 и B3.`
            : `Попытка ${exerciseAttempts}. Победный ход — C2, между D1 и B3.`
        return
      }
      commit(state, command)
      completeLesson('Общего свойства достаточно для победы, даже если форма и высота фигур различаются.')
      return
    }
    if (exercise === 'gift' && command.type !== 'gift') return
    const next = applyMove(state, command)
    if (next === state) return
    const checkpoint = { match: state, log: messages, mageWinSkipped: mageFirstImmediateWinSkipped }
    if (command.type === 'gift') giftCheckpoint = checkpoint
    else placementCheckpoint = checkpoint
    commit(state, command)
    if (next.turn.phase === 'finished') {
      if (next.turn.result.kind === 'win') completeLesson('Ты собрал победную комбинацию.')
      else respondToLessonMove(next)
    } else if (command.type === 'place') {
      campaignDialogue = 'Теперь выбери фигуру, которой я не смогу выиграть сразу.'
    }
  }

  function nextCampaignRound() {
    startCampaignRound()
  }

  function surrenderCampaignRound() {
    if (!match || exercise || showOutcome || checkCampaignDeadline()) return
    updateProgress(finishCampaignRound(progress, 'loss'))
    menu('campaign')
  }


  function start(event: SubmitEvent) {
    event.preventDefault()
    if (mode === 'online') {
      void connect('join')
      return
    }
    match = createMatch(names[1], mode === 'bot' ? 'Маг-бот' : names[2])
    messages = openingMessages(match)
    message = ''
    author = 1
    playSound('click')
  }

  async function connect(action: 'create' | 'join') {
    if (busy) return
    busy = true
    error = ''
    const version = ++requestVersion
    playSound('click')
    try {
      const joined = await roomRequest<Seat>({ action, code, name: names[1] })
      if (version !== requestVersion) return
      seat = joined
      revision = 0
      try { sessionStorage.setItem(seatKey, JSON.stringify(joined)) } catch { /* optional reconnection */ }
    } catch (cause) {
      if (version === requestVersion) error = cause instanceof Error ? cause.message : 'Сервер недоступен.'
    } finally {
      if (version === requestVersion) busy = false
    }
  }

  async function sendOnline(command: { action: 'move'; move: Move; revision: number }
    | { action: 'chat'; text: string }) {
    if (!seat || busy) return false
    const current = seat
    busy = true
    error = ''
    const version = ++requestVersion
    try {
      const data = await roomRequest<Snapshot>({ ...current, ...command })
      if (version !== requestVersion) return false
      accept(data)
      return true
    } catch (cause) {
      if (version === requestVersion) error = cause instanceof Error ? cause.message : 'Сервер недоступен.'
      return false
    } finally {
      if (version === requestVersion) busy = false
    }
  }

  function move(command: Move) {
    if (!match || (command.type !== 'next' && !myTurn)) return
    if (mode === 'campaign') {
      if (command.type === 'next' && showOutcome) {
        nextCampaignRound()
        return
      }
      if (checkCampaignDeadline()) return
      if (exercise) {
        moveExercise(match, command)
        return
      }
      if (command.type === 'gift' && blockedGifts.includes(command.piece)) return
      if (command.type === 'gift') clarity = false
    }
    if (seat) {
      void sendOnline({ action: 'move', move: command, revision })
      return
    }
    if (command.type === 'restart' && !window.confirm('Сбросить текущий раунд?')) return
    commit(match, command)
  }

  function logDuration(duration: number): string {
    const seconds = Math.floor(duration / 1000)
    const minutes = Math.floor(seconds / 60)
    return minutes ? minutes + ' мин ' + (seconds % 60) + ' с' : seconds + ' с'
  }

  function handleTabKey(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? 'log' : event.key === 'End' ? 'chat'
      : activeTab === 'log' ? 'chat' : 'log'
    const tabList = (event.currentTarget as HTMLButtonElement).parentElement
    activeTab = next
    tabList?.querySelector<HTMLButtonElement>('#match-tab-' + next)?.focus()
  }

  function leaveRoom() {
    activeTab = 'log'
    hoveredPiece = focusedPiece = null
    logCell = focusedLogCell = null
    placedCells = new Set()
    ++requestVersion
    seat = null
    match = null
    busy = false
    messages = []
    try { sessionStorage.removeItem(seatKey) } catch { /* storage is optional */ }
  }

  function menu(destination: 'title' | 'modes' | 'campaign' = 'title') {
    leaveRoom()
    error = ''
    message = ''
    screen = destination
    campaignChapter = null
    exercise = null
    exerciseDone = false
    shortResultReady = false
    campaignDialogue = ''
    displayedDialogue = ''
    exerciseAttempts = 0
    lessonRetry = null
    giftCheckpoint = placementCheckpoint = null
    clarity = expired = campaignAdvanced = false
    roundSeconds = null
    if (new URL(location.href).searchParams.has('room')) {
      const url = new URL(location.href)
      url.searchParams.delete('room')
      history.replaceState(history.state, '', url)
    }
  }

  function chooseMode(selected: typeof mode) {
    mode = selected
    screen = selected === 'campaign' ? 'campaign' : 'setup'
  }

  function inviteLink(roomCode: string) {
    const url = new URL(location.href)
    url.searchParams.set('room', roomCode)
    return url.href
  }

  async function send(event: SubmitEvent) {
    event.preventDefault()
    const text = message.trim()
    if (!text) return
    const draft = message
    if (seat) {
      if (!await sendOnline({ action: 'chat', text })) return
    } else {
      messages = [...messages, { author, text }]
    }
    if (message === draft) message = ''
  }
</script>

<button class="action-btn sound-toggle" type="button" aria-label="Звук" aria-pressed={!muted} onclick={toggleSound}>
  {muted ? '🔇 Звук выкл.' : '🔊 Звук вкл.'}
</button>

{#if $updateAvailable && !match && !seat && screen === 'title'}
  <aside class="pwa-update-banner" role="status" aria-live="polite">
    <span>Доступна новая версия игры.</span>
    <button type="button" onclick={applyPwaUpdate}>ОБНОВИТЬ</button>
  </aside>
{/if}

<div class="stars" aria-hidden="true">
  {#each stars as star}
    <span class="star" style:left="{star.x}%" style:top="{star.y}%"
      style:width="{star.size}px" style:height="{star.size}px"
      style:animation-delay="-{star.delay}s"></span>
  {/each}
</div>

{#if match}
  {@const turn = match.turn}
  <main class="screen game-screen" class:campaign-game={mode === 'campaign'}>
    <header class="game-header">
      {#if campaignChapter}
        <h1 class="campaign-heading">{activeCampaignTitle}</h1>
        <section class="campaign-dialogue" aria-label="Реплика соперника">
          <span class="campaign-avatar" aria-hidden="true">{campaignChapter.avatar}</span>
          <div>
            <strong>{campaignChapter.opponent}</strong>
            <p class="campaign-speech">
              <span class="campaign-speech-full" aria-live="polite" aria-atomic="true">{campaignDialogue}</span>
              <span aria-hidden="true">{displayedDialogue}</span>
            </p>
          </div>
        </section>
        {#if shortCampaignResult && result?.kind === 'win'}<p class="campaign-quarto" role="status">QUARTO!</p>{/if}
        {#if exercise === 'puzzle' && exerciseDone && result?.kind !== 'win'}<p class="campaign-quarto" role="status">Попытка завершена</p>{/if}
        {#if roundSeconds !== null}<p role="timer">Осталось {roundSeconds} с</p>{/if}
      {/if}
      {#if !shortCampaignResult}
      {#if mode !== 'campaign' || (!result && !expired)}<div class="turn-indicator turn-p{turn.player}">
        {mode === 'campaign' && turn.player === 1 ? 'ТВОЙ ХОД' : 'ХОД: ' + match.names[turn.player].toUpperCase()}
      </div>{/if}
      <p class="phase-text" aria-live="polite">
        {#if expired}Время вышло.
        {:else if result?.kind === 'win'}<strong class="winning-property">🏆 {winProperties[result.line.value] ?? result.line.value}</strong>
        {:else if result}Раунд завершён!
        {:else if mode === 'campaign' && turn.player === 1 && turn.phase === 'gift'}Выбери фигуру сопернику.
        {:else if mode === 'campaign' && turn.player === 1}Поставь фигуру на поле.
        {:else if mode === 'campaign' && turn.phase === 'gift'}{match.names[turn.player]} выбирает фигуру для тебя.
        {:else if mode === 'campaign'}{match.names[turn.player]} ставит фигуру на поле.
        {:else if turn.phase === 'gift'}{match.names[turn.player]}, выберите фигуру для {match.names[opponent(turn.player)]}
        {:else}{match.names[turn.player]}, разместите фигуру на поле{/if}
      </p>
      {/if}
      {#if seat}<p class="phase-text">Комната {seat.code} · Вы играете за {match.names[seat.player]}</p>{/if}
      {#if error}<p class="status-error" role="alert">{error}</p>{/if}
    </header>

    <div class="game-layout">
      <section class="board-area" aria-label="Игровое поле">
        <div class="board">
          {#each match.board as piece, cell}
            {@const coordinate = cellCoordinate(cell)}
            <button class="cell" class:log-cell={(logCell ?? focusedLogCell) === cell} class:win-cell={result?.kind === 'win' && result.line.cells.includes(cell)}
              aria-label={piece === null ? coordinate : coordinate + ', ' + describePiece(piece)}
              disabled={piece !== null || turn.phase !== 'place' || !myTurn || busy}
              onpointerenter={() => hoveredPiece = piece ?? (turn.phase === 'place' && myTurn && !busy ? turn.piece : null)}
              onpointerleave={() => hoveredPiece = null}
              onfocus={() => focusedPiece = piece} onblur={() => focusedPiece = null}
              onclick={() => move({ type: 'place', cell })}>
              <span class="cell-coord" aria-hidden="true">{coordinate}</span>
              {#if piece !== null}
                <span class="piece" class:piece-placed={placedCells.has(cell)}><Piece {piece} /></span>
              {:else if turn.phase === 'place' && myTurn && !busy}
                <span class="piece piece-preview" aria-hidden="true"><Piece piece={turn.piece} /></span>
              {/if}
            </button>
          {/each}
        </div>

        <div class="gift-area">
          <span class="gift-label">
            {#if turn.phase === 'place'}
              🎁 {match.names[opponent(turn.player)]} → {mode !== 'local' && myTurn ? 'тебе' : match.names[turn.player]}
            {:else if turn.phase === 'gift'}
              {myTurn ? 'Выбери фигуру для ' + match.names[opponent(turn.player)] : match.names[turn.player] + ' выбирает фигуру'}
            {:else}
              🎁 Фигура для размещения
            {/if}
          </span>
          <div class="gift-piece-display">
            {#if turn.phase === 'place'}
              {#key turn.piece}
                <span class="gift-figure" bind:this={giftFigure}
                  title={describePiece(turn.piece)} role="img" aria-label={describePiece(turn.piece)}>
                  <Piece piece={turn.piece} size={56} />
                </span>
              {/key}
            {:else}<span class="missing-piece">?</span>{/if}
          </div>
        </div>

        <section class="tray-area" aria-labelledby="tray-title">
          <h2 id="tray-title" class="tray-title">📦 ДОСТУПНЫЕ ФИГУРЫ</h2>
          <div class="tray" bind:this={tray}>
            {#each PIECES as piece}
              {@const used = match.board.includes(piece)}
              <button class="tray-slot" class:used class:campaign-blocked={blockedGifts.includes(piece)} class:selected-for-gift={turn.phase === 'place' && turn.piece === piece}
                disabled={used || blockedGifts.includes(piece) || turn.phase !== 'gift' || !myTurn || busy}
                title={describePiece(piece)} aria-label={describePiece(piece)}
                onpointerenter={() => hoveredPiece = used ? null : piece}
                onpointerleave={() => hoveredPiece = null}
                onfocus={() => focusedPiece = piece} onblur={() => focusedPiece = null}
                onclick={() => { focusedPiece = null; move({ type: 'gift', piece }) }}>
                {#if !used}<span class="piece"><Piece {piece} size={36} /></span>{/if}
              </button>
            {/each}
          </div>
        </section>

        {#if clarityAvailable && clarity}
          <p class="campaign-note" aria-live="polite">
            {blockedGifts.length ? 'Заблокированы фигуры, которыми соперник может сразу выиграть.'
              : unsafeGifts(match).length ? 'Все оставшиеся фигуры опасны. Выбор свободный.'
              : 'Соперник не может сразу выиграть ни одной из оставшихся фигур.'}
          </p>
        {/if}
        <div class="action-bar">
          {#if !exercise || exercise === 'puzzle'}<button class="action-btn" onclick={() => rules?.showModal()}>📜 Правила</button>{/if}
          {#if mode === 'campaign'}
            {#if exercise}
              {#if !exerciseDone}<button class="action-btn" onclick={() => menu('campaign')}>← К главам</button>{/if}
            {:else if !showOutcome}
              {#if clarityAvailable}
                <button class="action-btn" disabled={clarity} onclick={() => clarity = true}>Ясность ума</button>
              {/if}
              <button class="action-btn danger" onclick={surrenderCampaignRound}>Сдаться</button>
            {/if}
            {#if !exercise}<button class="action-btn" onclick={() => menu('campaign')}>К главам</button>{/if}
          {:else}
            {#if result}
              <button class="action-btn" disabled={busy} onclick={() => move({ type: 'next' })}>⚔️ Следующий раунд</button>
            {:else if !seat}
              <button class="action-btn danger" disabled={!myTurn} onclick={() => move({ type: 'restart' })}>↻ Заново</button>
            {/if}
            <button class="action-btn danger" onclick={() => menu()}>🚪 Меню</button>
          {/if}
        </div>
      </section>

      <aside class="side-panel">
        {#if mode === 'campaign'}
          <section class="campaign-objective" aria-label="Текущее задание">
            <h3>ЗАДАНИЕ</h3>
            <p>{campaignObjective}</p>
            {#if progress.chapter === chapters.length && !exercise}<p>Претендент: {encounter.opponent}</p>{/if}
          </section>
        {:else}
          <section class="score-board">
            <h3>🏆 СЧЁТ ТУРНИРА</h3>
            {#each players as player}
              <div class="score-row">
                <span class="p{player}-label player-label">{match.names[player]}</span>
                <span class="score-val">{match.scores[player]}</span>
              </div>
            {/each}
            <div class="score-row"><span>Раунд</span><span class="score-val">{match.round}</span></div>
          </section>
        {/if}
        <section class="legend">
          <h4>📋 СВОЙСТВА ФИГУР</h4>
          {#each PROPERTIES as property, bit (property.name)}
            <div class="legend-item">
              {#each property.values as value, index (value)}
                <span class:legend-active={inspectedPiece !== null && ((inspectedPiece >> bit) & 1) === index}>
                  <i class="legend-icon {legendIcons[bit][index]}" aria-hidden="true"></i>{value}
                </span>
              {/each}
            </div>
          {/each}
        </section>
        <section class="chat-box">
          {#if againstBot}
            <h3 class="chat-header" id="match-tab-log">📜 Лог</h3>
          {:else}
            <div class="chat-tabs" role="tablist" aria-label="Сообщения матча">
              {#each matchTabs as tab (tab.id)}
                <button class="chat-tab" type="button" role="tab" id="match-tab-{tab.id}"
                  aria-selected={activeTab === tab.id} aria-controls="match-messages"
                  tabindex={activeTab === tab.id ? 0 : -1}
                  onclick={() => activeTab = tab.id} onkeydown={handleTabKey}>{tab.label}</button>
              {/each}
            </div>
          {/if}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (The log panel has no controls and needs a keyboard focus target.) -->
          <div class="chat-panel" id="match-messages" role={againstBot ? 'region' : 'tabpanel'}
            aria-labelledby="match-tab-{activeTab}" tabindex="0">
            <div class="chat-messages" role="log" aria-labelledby="match-tab-{activeTab}" bind:this={messageList}>
              {#each visibleMessages as entry}
                {@const event = entry.event}
                <!-- svelte-ignore a11y_no_static_element_interactions (The coordinate button also highlights the cell on focus.) -->
                <div class="chat-msg {entry.author ? 'p' + entry.author : 'system'}"
                  onpointerenter={() => logCell = event?.kind === 'place' ? event.cell : null}
                  onpointerleave={() => logCell = null}>
                  {#if entry.author}<span class="msg-name">{match.names[entry.author]}</span>{/if}
                  {#if entry.at !== undefined}
                    <time class="log-time" datetime={new Date(entry.at).toISOString()}>[{logClock.format(entry.at)}]</time>
                  {/if}
                  {#if event?.kind === 'gift' || event?.kind === 'place'}
                    {#if mode === 'campaign' && event.player === 1}
                      {event.kind === 'gift' ? 'Ты передаёшь фигуру' : 'Ты ставишь в'}
                    {:else}
                      {match.names[event.player]}{event.kind === 'place' ? ' ставит в' : ''}
                    {/if}
                    {#if event.kind === 'gift'}
                      <span class="log-arrow" aria-label="передаёт фигуру">→</span>
                    {:else}
                      <button type="button" class="log-coordinate" aria-label={'Клетка ' + cellCoordinate(event.cell)}
                        onfocus={() => focusedLogCell = event.cell} onblur={() => focusedLogCell = null}
                        onclick={(event) => event.currentTarget.focus()}>{cellCoordinate(event.cell)}</button>
                    {/if}
                    <span class="log-piece" title={describePiece(event.piece)} role="img" aria-label={describePiece(event.piece)}>
                      <Piece piece={event.piece} />
                    </span>
                  {:else if event?.kind === 'round'}
                    <strong>Раунд {event.round}</strong>{event.restarted ? ' (заново)' : ''} ·
                    {#if mode === 'campaign' && event.player === 1}Твой ход.{:else if mode === 'campaign'}Маг выбирает первую фигуру.{:else}Первую фигуру выбирает {match.names[event.player]}{/if}
                  {:else if event?.kind === 'result'}
                    {#if event.winner}
                      {mode === 'campaign' && event.winner === 1 ? '🏆 Победа · ты ·' : mode === 'campaign' ? 'Поражение ·' : '🏆 Победа · ' + match.names[event.winner] + ' ·'}
                    {:else}
                      Ничья ·
                    {/if}
                    {logDuration(event.duration)}
                  {:else}
                    {entry.text}
                  {/if}
                </div>
              {/each}
            </div>
            {#if mode !== 'bot' && activeTab === 'chat'}
              <form class="chat-input-area" onsubmit={send}>
                {#if mode === 'local'}
                  <div class="chat-player-toggle">
                    {#each players as player}
                      <button type="button" class="chat-player-btn"
                        class:active-p1={author === 1 && player === 1} class:active-p2={author === 2 && player === 2}
                        aria-label={match.names[player]} aria-pressed={author === player}
                        onclick={() => author = player}>P{player}</button>
                    {/each}
                  </div>
                {/if}
                <input class="chat-input" aria-label="Сообщение" placeholder="Сообщение..." maxlength="100" bind:value={message} />
                <button class="chat-send" type="submit" disabled={busy} aria-label="Отправить">►</button>
              </form>
            {/if}
          </div>
        </section>
      </aside>
    </div>
  </main>
{:else if seat}
  <main class="screen">
    <section class="setup-box pixel-border">
      <h2>Комната {seat.code}</h2>
      <p class="phase-text" role="status">{seat.player === 1 ? 'Ждём второго игрока' : 'Подключаемся к матчу'}</p>
      {#if seat.player === 1}
        <div class="input-group invite">
          <label for="invite">Ссылка для второго игрока</label>
          <input id="invite" value={inviteLink(seat.code)} readonly onfocus={event => event.currentTarget.select()} />
        </div>
      {/if}
      {#if error}<p class="status-error" role="alert">{error}</p>{/if}
      <button class="menu-btn secondary" onclick={() => menu()}>← НАЗАД</button>
    </section>
  </main>
{:else if screen === 'modes'}
  <main class="screen">
    <section class="setup-box pixel-border">
      <h2>РЕЖИМ ИГРЫ</h2>
      <button class="menu-btn" onclick={() => chooseMode('campaign')}>Кампания</button>
      <button class="menu-btn" onclick={() => chooseMode('local')}>👥 На одном экране</button>
      <button class="menu-btn" onclick={() => chooseMode('bot')}>🎮 Против ИИ</button>
      {#if onlineAvailable}
        <button class="menu-btn" onclick={() => chooseMode('online')}>⚔️ По сети</button>
      {/if}
      <button class="menu-btn secondary" onclick={() => menu()}>← НАЗАД</button>
    </section>
  </main>
{:else if screen === 'campaign'}
  {@const cleared = progress.training + progress.chapter}
  <main class="screen campaign-screen">
    <section class="setup-box pixel-border">
      <h2>Кампания · Шторм</h2>
      {#if progress.chapter === chapters.length}
        <p class="campaign-current-rule">Защита башни · Претендент {encounter.opponent}</p>
        <p class="campaign-current-rule">{encounter.rule}</p>
        <p class="campaign-current-rule">Серия {progress.defense} · Рекорд {progress.record}</p>
      {:else}
        <ol class="campaign-chapters" aria-label="Уровни кампании">
          {#each [...lessons, ...chapters.map(chapter => chapter.opponent)] as title, index}
            <li class:cleared={index < cleared} aria-current={index === cleared ? 'step' : undefined}>
              <span class="campaign-level-number">{index + 1}</span>
              <span>{title}</span>
              {#if index < cleared}<span aria-label="Пройден">✓</span>{/if}
            </li>
          {/each}
        </ol>
        {#if progress.training === lessons.length && encounter.wins > 1}
          <p class="campaign-current-rule">Побед подряд {progress.streak}/{encounter.wins}</p>
        {/if}
      {/if}
      <button class="menu-btn" onclick={continueCampaign}>
        {progress.chapter === chapters.length ? 'Защищать башню' : cleared === 0 ? 'Начать' : 'Продолжить'}
      </button>
      {#if progress.chapter > 0 && progress.puzzle === 'open'}
        <button class="menu-btn secondary" onclick={() => startExercise('puzzle')}>Бонусная головоломка</button>
      {/if}
      {#if progress.training === lessons.length}
        <details class="campaign-details">
          <summary>Практика</summary>
          <button class="action-btn" onclick={() => startExercise('escape')}>{practiceTitles.escape}</button>
          <button class="action-btn" onclick={() => startExercise('guided')}>{practiceTitles.guided}</button>
        </details>
      {/if}
      {#if cleared || progress.losses || progress.draws}
        <details class="campaign-details">
          <summary>Статистика</summary>
          <p>{campaignRank(progress)} · Победы {progress.victories} · Поражения {progress.losses} · Ничьи {progress.draws}</p>
          {#if progress.puzzle === 'won'}<p>Ясность ума открыта</p>{/if}
          {#if progress.puzzle === 'missed'}<p>Попытка решить головоломку потрачена</p>{/if}
          <button class="action-btn" onclick={restartCampaign}>Начать заново</button>
        </details>
      {/if}
      <button class="action-btn campaign-back" onclick={() => menu('modes')}>← Назад</button>
    </section>
  </main>
{:else if screen === 'setup'}
  <main class="screen">
    <form class="setup-box pixel-border" onsubmit={start}>
      <h2>{mode === 'bot' ? '🎮 ИГРА С ИИ' : mode === 'online' ? '⚔️ ИГРА ПО СЕТИ' : '⚔️ НАСТРОЙКА МАТЧА'}</h2>
      {#each players as player}
        {#if player === 1 || mode === 'local'}
          <div class="input-group">
            <label class="player-label p{player}-label" for="player-{player}">ИГРОК {player}</label>
            <input id="player-{player}" bind:value={names[player]} maxlength="12" />
          </div>
        {/if}
      {/each}

      {#if mode === 'online'}
        <div class="input-group">
          <label for="room">Код комнаты</label>
          <input id="room" bind:value={code} maxlength="8" autocomplete="off" />
        </div>
        {#if error}<p class="status-error" role="alert">{error}</p>{/if}
        <button class="menu-btn" type="submit" disabled={busy || !code.trim()}>Войти в комнату</button>
        <button class="menu-btn" type="button" disabled={busy} onclick={() => connect('create')}>Создать комнату</button>
      {:else}
        <button class="menu-btn" type="submit">⚔️ НАЧАТЬ БОЙ</button>
      {/if}
      <button class="menu-btn secondary" type="button" onclick={() => menu('modes')}>← НАЗАД</button>
    </form>
  </main>
{:else}
  <main class="screen">
    <h1 class="title-logo">⚔️ QUARTO<br />TOURNAMENT</h1>
    <p class="title-sub">— PIXEL EDITION —</p>
    <button class="menu-btn" onclick={() => screen = 'modes'}>🎮 Новая игра</button>
    <button class="menu-btn secondary" onclick={() => rules?.showModal()}>📜 Правила</button>
  </main>
{/if}

<dialog class="overlay" class:campaign-short-result={shortCampaignResult} aria-labelledby="outcome-title" bind:this={outcome}
  oncancel={(event) => { if (shortCampaignResult) event.preventDefault() }}>
  {#if match && shortCampaignResult && shortResultReady}
    {#if exercise === 'puzzle'}
      <h2 id="outcome-title" class="win-title">{result?.kind === 'win' ? 'Ясность ума' : 'Попытка завершена'}</h2>
      <p class="win-sub">{campaignDialogue}</p>
      <button class="menu-btn" onclick={() => menu('campaign')}>Дальше</button>
    {:else if lessonRetry}
      <h2 id="outcome-title" class="win-title">{exercise === 'gift' ? 'Передача опасна' : lessonTitle}</h2>
      <p class="win-sub">{campaignDialogue}</p>
      <button class="menu-btn" onclick={retryLesson}>Переиграть ход</button>
    {:else}
      <h2 id="outcome-title" class="win-title">{activeCampaignTitle}</h2>
      <p class="win-sub">{campaignDialogue}</p>
      <button class="menu-btn" onclick={() => activeCampaignLevel === null ? menu('campaign') : continueCampaign()}>Дальше</button>
    {/if}
  {:else if match && showOutcome}
    <h2 id="outcome-title" class="win-title" class:campaign-defeat={mode === 'campaign' && result?.kind === 'win' && result.player === 2}>{expired ? 'Время вышло' : result?.kind === 'win' ?
      mode === 'campaign' && result.player === 2 ? 'Поражение' : '🏆 ПОБЕДА!' : 'НИЧЬЯ!'}</h2>
    {#if result?.kind === 'win'}
      {#if mode === 'campaign' && result.player === 2}
        <p class="win-sub">{match.names[result.player]} собрал победную комбинацию.</p>
      {:else}
        <p class="win-sub">{mode === 'campaign' ? 'Ты' : match.names[result.player]}</p>
        <p class="win-line-info">{result.line.property} — {result.line.value}</p>
      {/if}
      {#each mode === 'campaign' && result.player === 2 ? [] : confetti as particle}
        <span class="confetti-piece" aria-hidden="true" style:left="{particle.x}%"
          style:width="{particle.size}px" style:height="{particle.size}px" style:background={particle.color}
          style:animation-duration="{particle.duration}s" style:animation-delay="{particle.delay}ms"></span>
      {/each}
    {/if}
    {#if error}<p class="status-error" role="alert">{error}</p>{/if}
    {#if mode === 'campaign'}
      {#if campaignAdvanced}
        <p class="campaign-note">Глава пройдена · {campaignRank(progress)}</p>
      {:else if progress.chapter < chapters.length && encounter.wins > 1 && result?.kind === 'win' && result.player === 1}
        <p class="campaign-note">Побед подряд {progress.streak}/{encounter.wins}</p>
      {/if}
      <button class="menu-btn" onclick={nextCampaignRound}>
        {progress.chapter === chapters.length && campaignAdvanced ? 'Защищать башню'
          : result?.kind === 'win' && result.player === 1 ? 'Дальше' : 'Попробовать ещё'}
      </button>
      <button class="menu-btn secondary" onclick={() => menu('campaign')}>К главам</button>
    {:else}
      <button class="menu-btn" disabled={busy} onclick={() => move({ type: 'next' })}>⚔️ СЛЕДУЮЩИЙ РАУНД</button>
      <button class="menu-btn secondary" onclick={() => menu()}>🚪 В МЕНЮ</button>
    {/if}
  {/if}
</dialog>

<dialog class="overlay" aria-labelledby="rules-title" bind:this={rules}>
  <div class="rules-content">
    <h2 id="rules-title">📜 ПРАВИЛА QUARTO</h2>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (The scrollable rules need a keyboard focus target.) -->
    <div class="rules-body" tabindex="0" role="region" aria-label="Текст правил">
      <h3>Цель игры</h3>
      <p>Собрать линию из 4 фигур (горизонталь, вертикаль или диагональ), у которых есть хотя бы одно ОБЩЕЕ свойство.</p>
      {#if campaignChapter?.squares}
        <p>В этой партии четыре фигуры с общим свойством в квадрате 2×2 тоже дают победу.</p>
      {/if}
      <h3>4 свойства фигур (каждое бинарное)</h3>
      <ul>
        <li>🎨 <b>Цвет:</b> Красный или Зелёный</li>
        <li>📏 <b>Высота:</b> Высокая или Низкая</li>
        <li>🔷 <b>Форма:</b> Круглая или Квадратная</li>
        <li>⭕ <b>Отверстие:</b> Есть или Нет</li>
      </ul>
      <p>Всего 16 уникальных фигур (2⁴ = 16 комбинаций).</p>
      <h3>Ход игры</h3>
      <ol>
        <li>Игрок A выбирает любую оставшуюся фигуру и передаёт её противнику.</li>
        <li>Игрок B ОБЯЗАН разместить эту фигуру на любую свободную клетку поля 4×4.</li>
        <li>Если после размещения собралась линия с общим свойством — Игрок B побеждает!</li>
        <li>Затем Игрок B выбирает фигуру для Игрока A, и цикл повторяется.</li>
        <li>Если все 16 фигур размещены и никто не собрал линию — ничья.</li>
      </ol>
      <h3>💡 Стратегия</h3>
      <p>Не дайте противнику возможность завершить линию! Выбирайте для него фигуру, которая нигде не создаёт выигрышную комбинацию.</p>
    </div>
    <footer class="rules-footer">
      <button class="menu-btn" onclick={() => rules?.close()}>✖ Закрыть</button>
    </footer>
  </div>
</dialog>