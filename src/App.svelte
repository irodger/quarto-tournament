<script lang="ts">
  import { onDestroy } from 'svelte'
  import Piece from './components/Piece.svelte'
  import { createAudio } from './game/audio'
  import { playBotTurn } from './game/bot'
  import { createMatch, opponent, type Match, type Player } from './game/match'
  import { roomRequest, type Seat, type Snapshot } from './game/online'
  import { describePiece, PIECES } from './game/pieces'
  import { applyMove, moveMessage, openingMessages, type Entry, type Move } from './game/session'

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
  let setup = $state(Boolean(invite || savedSeat))
  let mode = $state<'local' | 'bot' | 'online'>(invite || savedSeat ? 'online' : 'local')
  let names = $state({ 1: 'Рыцарь', 2: 'Маг' })
  let code = $state(invite)
  let match = $state.raw<Match | null>(null)
  let result = $derived(match?.turn.phase === 'finished' ? match.turn.result : null)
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
  let chatLog = $state<HTMLDivElement>()
  let error = $state('')
  let busy = $state(false)
  let revision = 0
  let requestVersion = 0
  let myTurn = $derived(Boolean(match && (mode === 'local' ||
    match.turn.player === (mode === 'bot' ? 1 : seat?.player))))

  $effect(() => {
    if (messages.length && chatLog) chatLog.scrollTop = chatLog.scrollHeight
  })

  $effect(() => {
    if (!outcome) return
    if (result) {
      const dialog = outcome
      const timer = setTimeout(() => { if (!dialog.open) dialog.showModal() }, 600)
      return () => clearTimeout(timer)
    }
    outcome.close()
  })

  $effect(() => {
    if (mode !== 'bot' || !match || match.turn.player !== 2 || match.turn.phase === 'finished') return
    const current = match
    const timer = setTimeout(() => {
      if (match === current) commit(current, playBotTurn(current))
    }, 350)
    return () => clearTimeout(timer)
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
          entry.author !== data.messages[index]?.author)) {
      messages = data.messages
    }
  }

  function playTransition(previous: Match, next: Match) {
    if (next.turn.phase === 'finished') playSound(next.turn.result.kind)
    else if (next.turn.phase === 'place') playSound('gift')
    else if (previous.turn.phase === 'place' && next.board.some(piece => piece !== null)) playSound('place')
  }

  function commit(previous: Match, next: Match, entry = moveMessage(previous, next)) {
    if (previous === next) return
    match = next
    if (entry) messages = [...messages, entry]
    playTransition(previous, next)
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
    if (seat) {
      void sendOnline({ action: 'move', move: command, revision })
      return
    }
    if (command.type === 'restart' && !window.confirm('Сбросить текущий раунд?')) return
    commit(match, applyMove(match, command), command.type === 'restart' ? { text: '🔄 Раунд перезапущен' } : undefined)
  }

  function leaveRoom() {
    ++requestVersion
    seat = null
    match = null
    busy = false
    messages = []
    try { sessionStorage.removeItem(seatKey) } catch { /* storage is optional */ }
  }

  function menu() {
    leaveRoom()
    error = ''
    message = ''
    setup = false
    if (new URL(location.href).searchParams.has('room')) {
      const url = new URL(location.href)
      url.searchParams.delete('room')
      history.replaceState(history.state, '', url)
    }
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

<div class="stars" aria-hidden="true">
  {#each stars as star}
    <span class="star" style:left="{star.x}%" style:top="{star.y}%"
      style:width="{star.size}px" style:height="{star.size}px"
      style:animation-delay="-{star.delay}s"></span>
  {/each}
</div>

{#if match}
  {@const turn = match.turn}
  <main class="screen game-screen">
    <header class="game-header" aria-live="polite">
      <div class="turn-indicator turn-p{turn.player}">ХОД: {match.names[turn.player].toUpperCase()}</div>
      <p class="phase-text">
        {#if result}Раунд завершён!
        {:else if turn.phase === 'gift'}{match.names[turn.player]}, выберите фигуру для {match.names[opponent(turn.player)]}
        {:else}{match.names[turn.player]}, разместите фигуру на поле{/if}
      </p>
      {#if seat}<p class="phase-text">Комната {seat.code} · Вы играете за {match.names[seat.player]}</p>{/if}
      {#if error}<p class="status-error" role="alert">{error}</p>{/if}
    </header>

    <div class="game-layout">
      <section class="board-area" aria-label="Игровое поле">
        <div class="board">
          {#each match.board as piece, cell}
            {@const coordinate = 'ABCD'[Math.floor(cell / 4)] + (cell % 4 + 1)}
            <button class="cell" class:win-cell={result?.kind === 'win' && result.line.cells.includes(cell)}
              aria-label={piece === null ? coordinate : coordinate + ', ' + describePiece(piece)}
              disabled={piece !== null || turn.phase !== 'place' || !myTurn || busy}
              onclick={() => move({ type: 'place', cell })}>
              <span class="cell-coord">{coordinate}</span>
              {#if piece !== null}<span class="piece"><Piece {piece} /></span>{/if}
            </button>
          {/each}
        </div>

        <div class="gift-area">
          <span class="gift-label">
            {turn.phase === 'place' ? '🎁 ' + match.names[turn.player] + ' размещает:' : '🎁 ФИГУРА ДЛЯ РАЗМЕЩЕНИЯ'}
          </span>
          <div class="gift-piece-display">
            {#if turn.phase === 'place'}
              <span title={describePiece(turn.piece)} role="img" aria-label={describePiece(turn.piece)}>
                <Piece piece={turn.piece} size={56} />
              </span>
            {:else}<span class="missing-piece">?</span>{/if}
          </div>
        </div>

        <section class="tray-area" aria-labelledby="tray-title">
          <h2 id="tray-title" class="tray-title">📦 ДОСТУПНЫЕ ФИГУРЫ</h2>
          <div class="tray">
            {#each PIECES as piece}
              {@const used = match.board.includes(piece)}
              <button class="tray-slot" class:used class:selected-for-gift={turn.phase === 'place' && turn.piece === piece}
                disabled={used || turn.phase !== 'gift' || !myTurn || busy}
                title={describePiece(piece)} aria-label={describePiece(piece)}
                onclick={() => move({ type: 'gift', piece })}>
                {#if !used}<span class="piece"><Piece {piece} size={36} /></span>{/if}
              </button>
            {/each}
          </div>
        </section>

        <div class="action-bar">
          <button class="action-btn" onclick={() => rules?.showModal()}>📜 Правила</button>
          {#if result}
            <button class="action-btn" disabled={busy} onclick={() => move({ type: 'next' })}>⚔️ Следующий раунд</button>
          {:else if !seat}
            <button class="action-btn danger" disabled={!myTurn} onclick={() => move({ type: 'restart' })}>↻ Заново</button>
          {/if}
          <button class="action-btn danger" onclick={menu}>🚪 Меню</button>
        </div>
      </section>

      <aside class="side-panel">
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
        <section class="legend">
          <h4>📋 СВОЙСТВА ФИГУР</h4>
          <div class="legend-item"><span class="legend-dot p1-label"></span> Красный / <span class="legend-dot p2-label"></span> Зелёный</div>
          <div class="legend-item">▲ Высокая / ▼ Низкая</div>
          <div class="legend-item">● Круглая / ■ Квадратная</div>
          <div class="legend-item">◉ С отверстием / ◎ Без отверстия</div>
        </section>
        <section class="chat-box">
          <h3 class="chat-header">💬 ЧАТ</h3>
          <div class="chat-messages" role="log" bind:this={chatLog}>
            {#each messages as entry}
              <div class="chat-msg {entry.author ? 'p' + entry.author : 'system'}">
                {#if entry.author}<span class="msg-name">{match.names[entry.author]}</span>{/if}
                {entry.text}
              </div>
            {/each}
          </div>
          {#if mode !== 'bot'}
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
      <button class="menu-btn secondary" onclick={menu}>← НАЗАД</button>
    </section>
  </main>
{:else if setup}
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
      <button class="menu-btn secondary" type="button" onclick={menu}>← НАЗАД</button>
      {#if mode === 'local'}
        <div class="mode-options" aria-label="Другие режимы">
          <button type="button" class="action-btn" onclick={() => mode = 'bot'}>Игра с ИИ</button>
          {#if onlineAvailable}<button type="button" class="action-btn" onclick={() => mode = 'online'}>По сети</button>{/if}
        </div>
      {:else}
        <div class="mode-options">
          <button type="button" class="action-btn" disabled={busy} onclick={() => { mode = 'local'; error = '' }}>На одном экране</button>
          {#if mode === 'online'}
            <button type="button" class="action-btn" disabled={busy} onclick={() => { mode = 'bot'; error = '' }}>Игра с ИИ</button>
          {:else}
            {#if onlineAvailable}<button type="button" class="action-btn" onclick={() => mode = 'online'}>По сети</button>{/if}
          {/if}
        </div>
      {/if}
    </form>
  </main>
{:else}
  <main class="screen">
    <h1 class="title-logo">⚔️ QUARTO<br />TOURNAMENT</h1>
    <p class="title-sub">— PIXEL EDITION —</p>
    <button class="menu-btn" onclick={() => { mode = 'local'; setup = true }}>🎮 Новая игра</button>
    <button class="menu-btn secondary" onclick={() => rules?.showModal()}>📜 Правила</button>
  </main>
{/if}

<dialog class="overlay" aria-labelledby="outcome-title" bind:this={outcome}>
  {#if match && result}
    <h2 id="outcome-title" class="win-title">{result.kind === 'win' ? '🏆 ПОБЕДА!' : 'НИЧЬЯ!'}</h2>
    {#if result.kind === 'win'}
      <p class="win-sub">{match.names[result.player]}</p>
      <p class="win-line-info">{result.line.property} — {result.line.value}</p>
      {#each confetti as particle}
        <span class="confetti-piece" aria-hidden="true" style:left="{particle.x}%"
          style:width="{particle.size}px" style:height="{particle.size}px" style:background={particle.color}
          style:animation-duration="{particle.duration}s" style:animation-delay="{particle.delay}ms"></span>
      {/each}
    {/if}
    {#if error}<p class="status-error" role="alert">{error}</p>{/if}
    <button class="menu-btn" disabled={busy} onclick={() => move({ type: 'next' })}>⚔️ СЛЕДУЮЩИЙ РАУНД</button>
    <button class="menu-btn secondary" onclick={menu}>🚪 В МЕНЮ</button>
  {/if}
</dialog>

<dialog class="overlay" aria-labelledby="rules-title" bind:this={rules}>
  <div class="rules-content">
    <h2 id="rules-title">📜 ПРАВИЛА QUARTO</h2>
    <h3>Цель игры</h3>
    <p>Собрать линию из 4 фигур (горизонталь, вертикаль или диагональ), у которых есть хотя бы одно ОБЩЕЕ свойство.</p>
    <h3>4 свойства фигур (каждое бинарное)</h3>
    <ul>
      <li>🎨 <b>Цвет:</b> Красный или Зелёный</li>
      <li>📏 <b>Высота:</b> Высокая или Низкая</li>
      <li>🔷 <b>Форма:</b> Круглая или Квадратная</li>
      <li>⭕ <b>Отверстие:</b> Есть или Нет</li>
    </ul>
    <p>Всего 16 уникальных фигур (2⁴ = 16 комбинаций).</p>
    <h3>Ход игры</h3>
    <ul>
      <li>1. Игрок A выбирает любую оставшуюся фигуру и передаёт её противнику.</li>
      <li>2. Игрок B ОБЯЗАН разместить эту фигуру на любую свободную клетку поля 4×4.</li>
      <li>3. Если после размещения собралась линия с общим свойством — Игрок B побеждает!</li>
      <li>4. Затем Игрок B выбирает фигуру для Игрока A, и цикл повторяется.</li>
      <li>5. Если все 16 фигур размещены и никто не собрал линию — ничья.</li>
    </ul>
    <h3>💡 Стратегия</h3>
    <p>Не дайте противнику возможность завершить линию! Выбирайте для него фигуру, которая нигде не создаёт выигрышную комбинацию.</p>
    <br>
    <button class="menu-btn" onclick={() => rules?.close()}>✖ ЗАКРЫТЬ</button>
  </div>
</dialog>