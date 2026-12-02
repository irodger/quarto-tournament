# «Шторм» — восстановление, аудит реализации и план

Дата обновления отчёта: 2026-12-02. Проект: `C:\iRGames\quarto-tournament`.

## Итог

- Подробный inline-документ пользователя **«Шторм — геймдизайн и история изменений»** добавлен как авторитетный источник геймдизайна по прямому указанию пользователя. Он существенно уточнил исходные уровни 1–6, три итерации поведения Мага, тексты/размеры интерфейса, окна результата, бонус и историю отклонённых решений.
- Источник не является сырым Codex export: в нём нет session UUID, message ID, временных меток отдельных реплик или Git-диффов; сам автор предупреждает о неполноте видимой истории. Поэтому продуктовые решения, которые он явно помечает принятыми/открытыми/неподтверждёнными, сохранены с этими статусами. Сведения из других чатов не добавлялись.
- Предыдущий отчёт ошибочно принял `chapters[1]` за глобальный уровень 2 и заявил, что 60-секундный таймер стоит не на уровне 4. При двух стартовых задачах Маг — глобальный уровень 3, Часовой — уровень 4. В текущем коде `chapters[1]` — Часовой; **60 секунд на всю партию соответствуют тестированной версии уровня 4**. Последний баланс остаётся открытым, а сам таймер позднее пользователь прямо потребовал сохранить.
- Код кампании не менялся. Изменены только `docs/campaign/DESIGN.md`, `DECISIONS.md` и этот `RECOVERY.md`. Merge/push не выполнялись.

## Источники и идентификаторы

### Новый источник требований

Inline-сообщение пользователя в Telegram/Hermes от 2026-12-02, заголовок `«Шторм» — геймдизайн и история изменений`; отдельный файл/путь, ID сообщения и Codex session UUID не предоставлены. В тексте названы разделы `1. Как должна игра́ться кампания` – `7. Что обсуждалось и не стало подтверждённым требованием`. Этот источник сообщён как восстановленный из видимой истории Codex и по прямой инструкции используется как первичный для этого документа, но его собственная оговорка о неполноте сохранения реплик оставлена.

### Более поздние прямые требования пользователя

Доступные сообщения Roman в той же Telegram/Hermes беседе, без message ID:

- «Я хотел обучалку прокачать дополнительными уровнями…» — добавить уровень создания ловушки и уровень выхода из ловушки.
- «Ты неверно понял требования»: таймер четвёртой главы сохранить; бот с четвёртой главы не сильнее третьего; задача создания ловушки — сформировать позицию, вынуждающую противника передать игроку выигрышную фигуру; задача выхода — распознать угрозу и найти безопасное сочетание установки/передачи; уроки короткие, игровые, допускают объясняемые ошибки, не очевидные клики.
- Запрос на этом этапе — восстановить, сравнить, составить план; не менять игру.

Эти более поздние сообщения имеют приоритет над противоречащими вариантами. «Дополнительные уровни» трактуются буквально как добавление к исходным задачам, а не их замена; точная вставка/нумерация не подтверждена.

### Git и первичный артефакт истории

- Сохранённое состояние кода: ветка `backup/quarto-pre-campaign-recovery-20261202`, якорный коммит `8bbb26e683fe2cd0577f590d0e5ac192db94517d`. Предыдущая редакция документации сохранена отдельным коммитом `99ceb07`; восстановленные игровые исходники этого якоря не менялись.
- Последний стабильный коммит до кампанийных изменений: `1ccfefa06288792ffc0fedd76531a46e2e65b50f` (`Refine Quarto match interface and event log`). `main`, `origin/main`, `origin/HEAD` остаются на нём; якорный снимок — его потомок.
- До сохранения: ветки `experiment/campaign` и worktree не было; `git cat-file -t fcb50b6` вернул `Not a valid object name`; `git fsck --full --no-reflogs --unreachable` не нашёл campaign commit (только empty tree); `git reflog` не содержит нужной истории.
- `%TEMP%` → `C:\Users\raxen\AppData\Local\Temp`; `C:\Users\raxen\AppData\Local\Temp\quarto-campaign` отсутствовал. В bounded search проекта/Temp не обнаружены её патчи или резервная копия.
- Зафиксированный локальный снимок сохраняет все изменения кода, включая untracked source/config/E2E files; зависимости, build output и временные артефакты не добавлялись. Исходный снимок проверен через Git tree/show. Текущая работа должна оставаться только на резервной ветке.

### Codex sessions, databases и Desktop logs

- `CODEX_HOME` unset; проверен `C:\Users\raxen\.codex`.
- Единственный plain rollout с 2026-11-30 и далее — `C:\Users\raxen\.codex\sessions\2026\11\30\rollout-2026-11-30T04-20-55-01a22a0a-6a6a-7d32-ad14-ab77fdca6bb1.jsonl`, session `01a22a0a-6a6a-7d32-ad14-ab77fdca6bb1`; метаданные говорят, что это не Quarto. Архивные rollout-файлы были датированы не позднее 2026-11-18.
- В `state_5.sqlite` зарегистрирован project root `Quarto Tournament` → `C:\iRGames\quarto-tournament`, но связанных thread rows нет; точного Quarto/campaign ID не найдено в `thread_history_1.sqlite`.
- Просмотрены диагностические логи `C:\Users\raxen\AppData\Local\Codex\Logs\2026\11\30\...-21992-t0-i1-001422-0.log`, `...\2026\12\01\...-21992-t0-i1-000016-0.log`, `...\2026\12\02\...-15180-t0-i1-085512-0.log` и малый `...\11\30\...-12652-t0-i1-001434-0.log`. Они дают UI/workspace routing и conversation refs, например `6b0f1637-85ac-83ea-b987-fa1acaf31595`, но не сообщения, tool invocations или patch. Это app/conversation UUID, не подтверждённый rollout ID. Попытка открыть conversation ref в браузере показала interstitial, не transcript.
- Поэтому оригинальная последовательность реплик и реальные кодовые diff’ы не восстанавливаются из локальных Codex сессий. Новый inline-документ покрывает значительную часть product history, но не делает отсутствие сырого Codex transcript недоказанным фактом.

## Текущая база и некампанийные изменения

Backup anchor сохраняет 20 изменённых/новых файлов. Очевидные некампанийные вещи: Playwright/E2E scaffolding, `package.json`/lock changes, README test instructions, AGENTS/Codex-agent configs, `.gitignore`, онлайн-комната (`server/rooms.mjs`, `src/game/online.ts`). `App.svelte`, `bot.ts`, `match.ts`, `session.ts`, `styles/game.css` — смешанные кампанийные и общие UI/правила изменения. Не сбрасывать их к `1ccfefa` и не переписывать игру целиком; перед реализацией разделять изменения точечно с сохранением некампанийной работы.

`node_modules/.quarto-campaign-check/` — старый ignored snapshot с более ранними `campaign.ts`/`App.svelte`, четырьмя главами и упражнениями `puzzle`/`gift`. Он не связан доказуемо с `fcb50b6`; не является спецификацией и не должен затирать текущую реализацию.

## Текущая реализация: фактическая структура

Проверены `src/game/campaign.ts`, `src/App.svelte`, `src/game/bot.ts`, `src/game/match.ts`, `src/game/session.ts`, `src/styles/game.css`, `src/styles/base.css`, `src/game/pieces.ts`, `e2e/`.

- `campaign.ts:15–27`: четыре записи в массиве `chapters[]`: Маг (`novice`), Часовой (`novice`, `seconds:60`), Дуэлянт (`novice`, `wins:2`), Хранитель (`novice`, `squares:true`). В общей кампанийной нумерации это главы 3–6 после двух начальных задач. Поэтому текущий Часовой — глобальный уровень 4; 60 секунд задаются на весь матч и `roundStartedAt`, включая ходы обеих сторон (`App.svelte:180–185, 268–277`).
- `campaign.ts:127–147`: очередь подготовки из трёх элементов `gift`, `escape`, `guided`, заголовки `Передай безопасно`, `Оставь себе выход`, `Первая партия с Магом`; после неё запускается Маг, то есть фактически есть лишний guided-переход и повтор полноценной партии с Магом.
- `campaign.ts:131–148`: `gift` board indices `0,1,2` contain pieces `0,2,4`, i.e. `A1,A2,A3`; `A4` (index `3`) is empty. Это уже соответствует ядру исходного уровня 2: Маг угрожает закрыть ряд установкой в `A4`. `escape` starts with 16 fixed slots, p1/place/10; `guided` is an empty match. Coordinates in `session.ts:12–14`: `0=A1`, `2=A3`, `4=B1`, `5=B2`, `6=B3`, `9=C2`, `12=D1`.
- `App.svelte:304–337`: упражнения стартуют с `campaignChapter=chapters[0]`; обучение сохраняется числом `training` в `localStorage` `quarto-campaign-v1`. После каждого `completeLesson` счётчик повышается; старые записи с `chapter>0` мигрируются сразу на `lessons.length`.
- `bot.ts:23–50`: общая логика имеет шансы случайной ошибки 45% для novice, 15% adept, 0% master; если есть немедленный выигрыш при размещении, он всегда выбирается. Иначе при случайной ошибке выбирается случайная клетка; в обычном режиме алгоритм максимизирует число безопасных подарков. При teaching флаг выбирает первый опасный подарок или первую клетку, где доступен хотя бы один опасный для следующего игрока подарок.
- `App.svelte:164–176`: teaching включён только для `exercise === 'guided'` и после пяти размещённых фигур. В обычной главе Мага `chooseBotMove` получает только skill `novice`; нет отдельного state/profile для трёх принятых уступок. Значит guided-демо частично содержит teach-heuristic, но кампания уровня 3 её не использует.
- Уровень 5/Дуэлянт и уровень 6/Хранитель представлены соответственно streak=2 с reset по не-победе и `squares` в общем движке (`match.ts:33–44, 70–81`). Подсказка правила квадрата видна на карте и в игровом header (`App.svelte:618, 887`).
- В текущем UI есть общая scoreboard панель (`App.svelte:735–744`) и активный header; нет нумерованного `Уровень N — Название`, постоянной цели на месте счёта или специальных описаний задания в sidebar. Карта помечает «Уроки Мага»/«Главы» и показывает текущий `rule` до старта.
- Нет typewriter logic в `App.svelte`; тексты `exerciseFeedback` и `lessonHint` рендерятся как два отдельных `<p>` (`App.svelte:613–618`). `prefers-reduced-motion` учтён для полёта фигуры, не для набора реплик.
- `game.css`: подписи свойств наследуют 10px (`.legend`, строки 87–92), не требуемые 8px; `.win-cell` уже подсвечивает клетки золотой пульсацией (17–18). В `base.css`, `.win-title` 20px и modal backdrop затемняет фон; нужный компактный экран имеет 14px.
- Полные матчи после завершения открывают generic overlay. Title для поражения уже «Поражение» и confetti исключён для выигрыша бота, но winner name и line detail всё ещё показываются (`App.svelte:941–969`). Primary «Дальше» после перехода главы вызывает `menu('campaign')`, т.е. карту, а не следующий матч (`nextCampaignRound`, 438–440); это расходится с прямым переходом Маг → Часовой.
- Бонус реализован: карта открывает попытку при `progress.chapter>0`; позиция `puzzle` — клетки `A2`, `B2`, `C2` с фигурами `1,3,11`, игроку дана фигура `9`, выигрыш `D2` (`campaign.ts:143–147`, `App.svelte:417–423`). Прогресс хранит `open/won/missed`. «Ясность ума» использует `losingGifts`; неопасные фигуры серые через CSS и отключены, если нет свободных альтернатив все опасные, функция возвращает пустой список и выбор остаётся свободным (`campaign.ts:117–125`, `App.svelte:81–85, 694–699`). Кнопка снова активируется каждый матч, потому что `clarity` сбрасывается в `initCampaignBoard`; точное потребление в исключении в источнике открыто.
- На победном поле движок уже знает four-cell result и `.win-cell` подсвечивает четыре клетки. Но короткие уровни не показывают требуемую фазу `QUARTO!` → выдержка 3 секунды → центральный результат: обычная `completeLesson` лишь меняет текст/кнопку. Бонусный `<dialog>` задержан на 1,4 с при победе и 0,4 с при промахе (`App.svelte:154–162`), не на 3 с. Бонусное окно называет упражнение, выводит развернутый feedback и кнопку «К главам», а не требуемую фразу + «Дальше».
- Исходный уровень 2 частично воплощён в `gift`: стартовая доска `A1/A2/A3 = 0/2/4` создаёт угрозу в `A4`; опасные подарки вызывают победный ход Мага и дают retry checkpoint, безопасный подарок завершается после установки Мага. Требуют восстановления его глобальный номер/название, точный диалог о легальном, но опасном подарке, подсказка «зелёная фигура без отверстия», attempt-aware реакция и трёхсекундный экран результата. `escape` — другое упражнение; не считать его заменой уровня 2 или новыми trap levels.

## Подробные регрессии, отсутствующие механики и расхождения

Приоритет здесь — **степень соответствия восстановленному решению**, а не оценка качества кода. `P0` блокирует замысел/прохождение; `P1` — важное UX/поведение; `P2` — полнота/неутверждённая область.

### P0 — цели и логика уровней

1. **Нет исходного уровня 1 «Собрать линию».** Нужна позиция с Магом, передающим красную фигуру; фигуры `0,2,4` стоят соответственно в `D1`, `B3`, `A4`; единственная выигрышная установка — `C2`; неверное легальное размещение должно оставлять эту же позицию доступной для повтора. Текущая `gift` — другая стартовая позиция, но её retry при ошибке gift не заменяет повтор после неверного placement в задаче «Собрать линию».
2. **Ядро исходного уровня 2 уже есть в `gift`.** Его стартовая доска содержит фигуры `0,2,4` в `A1,A2,A3`, `A4` свободна; точный `unsafeGifts` enumerator помечает опасные передачи для ряда, завершаемого в `A4`. Уровень пока не оформлен/не включён как глобальный уровень 2 и не имеет требуемой кампанийной нумерации/обратной связи/результатного окна. `escape` — отдельная имеющаяся задача с ходом p1/place/10 и не должна подменять исходный Level 2.
3. **Две позднее запрошенные задачи не обе реализованы как цели.** Новая `gift` задача не учит создавать позицию, вынуждающую соперника передать выигрышную фигуру. `escape` использует helpers для безопасной комбинации и потому **частично близок** к выходу из ловушки, но не стартует в исходной подтверждённой `A4` позиции, не входит как отдельный проверенный новый уровень в согласованную последовательность и не имеет утверждённого проходного дерева в документации. Сохранить исходные уровни 1–2 и добавить две trap-задачи; не считать замену `gift/escape` выполнением.
4. **Уровень 3 Mag не применяет согласованный трёхшаговый AI-профиль.** Основной `chooseBotMove` сначала всегда берёт immediate winning placement; нет флага «первая победа в попытке» с обходом при альтернативе. При передаче вне teaching выбирается максимально безопасный подарок, не намеренная winning piece. При размещении вне teaching maximizes safe gifts / случайно ошибается, не выбирает позицию, позволяющую подарить игроку выигрышную фигуру. `teaching` лишь условно приблизительно реализует последние две части и включён только в лишнем упражнении `guided`, не в обычной главе Mage.
5. **Порядок содержит лишнюю тренировку и повтор Мага.** Текущая очередь — gift → escape → guided «Первая партия с Магом» → полная глава Mage. Источник требует первые две задачи как уровни 1–2, затем полноценную главу Mage как уровень 3; позднее user asks *добавить* ещё две ловушечные задачи, размещение которых нужно утвердить. В текущем виде duplicate game и training counter сдвигают старт основного пути.

### P1 — интерфейс задачи, обучение и завершение

6. **Нумерация/заголовки отсутствуют:** active title — только `lessonTitle` или `opponent`; map — «Уроки Мага» и «Главы». Нет согласованного `Уровень N — Название` и имён `Собрать линию`/`Передать фигуру`.
7. **Активная цель не закреплена в боковой панели:** в sidebar для кампании по-прежнему показываются `СЧЁТ ТУРНИРА`, имена, score и round. Правило главы показывается на карте; игровая область не сохраняет постоянный критерий цели. Это прямо повторяет UX, от которого отказались.
8. **Подсказки/диалог не соответствуют принятой системе:** нет текста первого уровня о легальном, но не победном ходе; нет заданных контекстных строк с `C2` и «зелёной без отверстия» на соответствующих задачах. Повторный feedback статичен по фазе и не считает номер/повтор попытки. `lessonHint` рендерится отдельной строкой; не реализована постепенная печать и полнотекстовый reduced-motion fallback.
9. **Кампания ломает второе лицо в логах/полных матчах:** обычный `startCampaignRound` создаёт матч с `names[1]` (`Рыцарь` по умолчанию или пользовательский name), а упражнение задаёт literal name `Ты`. `session.ts:43–57` генерирует «Ты передаёт»/«Ты ставит», а phase text может говорить «Ты, выберите…». Примеры корректного обращения в источнике — «Твой ход», «Поставь фигуру…», «Ты ставишь в C2».
10. **Размер подписи свойств неверен:** текущие campaign/general legend label 10px; решение — 8px.
11. **Для первых двух задач отсутствует принятый экран победы/ошибки:** нет трёхсекундного удержания доски, немедленного `QUARTO!`, управляемой подсветки результата и центрального старо-аркадного окна с 14px заголовком, одной смысловой фразой и одной кнопкой «Дальше». Сейчас exercise завершает ход текстом и кнопкой в action bar; никаких 3 секунд нет.
12. **Bonus timing/UI regression:** центральное окно задерживается `1400ms` на win / `400ms` при miss, а не 3s; в win header есть название свойства и 4 cells подсвечиваются, но exact `QUARTO!` не выводится; bonus modal button — «К главам», feedback прямо сообщает развернутый ответ. Требовалось QUARTO/линия/3s, статус «Попытка завершена» при miss, затем окно итога; обе кнопки «Дальше» возвращают на карту.
13. **Outcome window общего матча не полностью соответствует принятой подаче:** win-by-bot заголовок `Поражение` и отсутствие confetti уже есть, но имя выигравшего бота и буквальная строка свойства остаются в окне. Проверить, выполняют ли они роль краткого объяснения без прежнего впечатления «игрок победил». После продвижения `Дальше` в коде ведёт на карту, а не непосредственно к следующему матчу; «К главам» как secondary есть. Поражение/ничья/time-out имеют отдельные исходы; текущая победная задержка общего окна 1.4s, однако общая трёхсекундная пауза для полных матчей не была подтверждена как требование.
14. **Постоянное задание и контекст в tower defense неполны:** `currentChapter()` возвращает generic rule «Защита башни. Побеждай претендентов подряд.» и лишь меняет `enemy`; карта не показывает rule-specific условие каждого претендента. Исходный дизайн говорит, что перед каждой волной видны противник и конкретное правило.

### P2 — прогресс, границы поведения и проверяемость

15. **Прогресс — линейный указатель, не журнал прохождения.** `training`, `chapter`, aggregate `victories/losses/draws`, `puzzle`, `defense/record` позволяют продолжить кампанию и вывести уже пройденный префикс уровней; это может удовлетворять требованию сохранять факт прохождения в линейной кампании. Отдельные попытки/feedback/результаты по каждому уровню не хранятся. Формула ранга (`ranks[progress.chapter]`) и адаптация legacy `chapter>0 → training=lessons.length` не подтверждены как оригинальная шкала и при добавлении уровней могут автоматически пропустить новые уровни на старом сохранении.
16. **Bonus расходование не определено.** Сейчас `clarity` сбрасывается на каждом `initCampaignBoard`, значит разрешает одну активацию на match; все опасные gifts остаются доступны из-за `losingGifts`, но включённая ability кнопка блокируется на этот матч. Нельзя считать, что это совпадает с открытым исходным решением о расходе.
17. **Tower behavior and Mage-scoping risk:** current defense reuses chapter objects by `defense % chapters.length`, so after the tower unlock it inherits selected opponent `skill`, `seconds` and `squares`; `currentChapter` overrides generic rule/wins but does not clear seconds. The source says the special Mage improvement must not alter tower-defense Mage; future AI wiring must use an explicit encounter context, not merely opponent name. Exact per-wave rules remain unrecovered beyond «different conditions».
18. **Нет тестов кампании в `e2e/`.** Последний ранее выполненный `npm test` вернул 0 tests; это не доказывает текущую корректность. Для актуального состояния puzzle boards, every legal alternative, persistence, route, timing and bot gating не покрыты найденными tests. В рамках текущего docs-only задания build/E2E не запускались.
19. **Не считать случайный novice mistake гарантированной помощью.** Текущая novice chance — 45%, adept — 15%, master — 0%; это несвязанный stochastic error и не покрывает детерминированное причинное действие Мага.
20. **Точные решения не делать из идеи:** предложенный шаг Мага на `A4`, 30 секунд на действие Часового, незафиксированные способности/формулы очков не реализовывать без подтверждения.

## Явные противоречия и исправления прошлых выводов

- **Исправление прошлой ошибки анализа:** `chapters[1]` — индекс 1, а не глобальный номер 2. С учётом первых заданий это Часовой, уровень 4. В `campaign.ts` `seconds:60` и таймер всего матча соответствуют тестированной версии; нельзя записывать это как регрессию «таймер на уровне 2». Сомнение остаётся только по окончательному балансу 60s после критики.
- **Содержание начальных levels vs новые trap lessons:** старый Level1 «Собрать линию» и Level2 «Передать фигуру» сохраняются как исходные. Позднее user asked for *additional* trap-creation/escape levels. Не заменять ими исходные; insertion order/numbering — открытый вопрос.
- **Таймер vs bot:** поздняя инструкция сохраняет таймер level 4, но запрещает усиливать bot с level 4 onward. 30 sec per action — непроверенное предложение Codex; не считать его требованием. Тестовые 60 sec whole match — факт из истории, но итоговый баланс не закрыт.
- **Маг level 3 vs Tower Mage:** согласованное специальное поведение — только campaign Mage level 3; обычный ИИ и Mage в tower не меняются. Позднее требование equal bot difficulty starting level 4 не даёт разрешения изменить все профили оппонента по имени.
- **Текущий код не является спецификацией:** `gift`, `escape`, `guided`, все-novice, current feedback and generic result modal — фактические implementation choices; ими не заменять решения из «Шторма».

## План восстановления с критериями приёмки

Работы ниже — будущий план после проверки документов пользователем. Сейчас ни один пункт реализации не выполнялся. Не переписывать игру; сохранять общую архитектуру match engine, прогресс и некампанийные изменения, менять только campaign data/AI context/UI flows, где это достаточно.

### Этап 0 — закрыть только обязательные продуктовые развилки

Зафиксировать с Roman, не выбирая молча:
1. Куда именно вставить два дополнительных уровня ловушек относительно двух исходных заданий и главы Мага; как нумеровать после добавления.
2. Оставить ли для Clock 60 секунд на всю партию как финал либо ещё менять баланс. Сохранить сам таймер уровня 4 при любом выборе; не заменять на предложенные 30 секунд/ход без согласия.
3. Как трактовать расход «Ясности ума», если все доступные фигуры опасны.
4. Уточнить ли имя/feedback заголовка поражения и tower-wave конкретные условия, если они меняют сохранённое поведение.

**Приёмка:** DESIGN/DECISIONS называют каждый ответ/открытый вопрос; номера и последовательность зафиксированы до изменения данных прогресса; неполученные ответы остаются явно открытыми.

### Этап 1 — характеризационные тесты и некампанийный safety

Добавить/подготовить тесты текущего `match.ts` для legal transitions/Quarto line/puzzle, чистые campaign tests для save/migrate, и baseline для онлайн/локальной игры. Не объединять режимы и не модифицировать некампанийную часть без необходимости. Отдельно проверить `finishCampaignRound`, legacy saves, timeout, streak reset, reset prompt.

**Приёмка:** зафиксированы ожидаемые проходы для исходных механик; тесты показывают исходное поведение до правок; стабильная TypeScript/Svelte проверка и существующие game/network smoke tests проходят; кампанийные ошибки имеют воспроизводимый test case.

### Этап 2 — единая модель progression и названий

После решения этапа 0 описать узлы/порядок как явные numbered campaign levels, не смешивая array index и глобальный номер. Сохранить исходные два уровня, добавить два отдельных trap levels в одобренное место, затем оставить Mage/Clock/Duelist/Keeper. Удалить лишнее дублирование guided party, если Roman подтвердит, что это не отдельный уровень. Сохранить совместимость `quarto-campaign-v1`, безопасно мигрировать существующие users without skipping unfinished levels; не сохранять mid-game board.

**Приёмка:** карта и заголовки всегда показывают `Уровень N — Название`; у игрока один основной путь вперёд; прогресс после завершения level 1 возвращает к исходному level 2; переход/legacy save не перепрыгивает новые обязательные levels и не обнуляет уже полученную награду/статистику; уровни 3–6 сохраняют кампанийный порядок, новые номера согласованы.

### Этап 3 — исходный Level 1 «Собрать линию»

Собрать стартовое состояние: Mag передаёт красную фигуру; заранее выставить фигуры в `D1`, `B3`, `A4` в заявленном порядке; игрок получает фигуру на placement. Целевая установка `C2` замыкает diagonal. Уровень должен оставлять остальные свободные cells легальными, но проигрышными как one-move solution. Ошибка возвращает/оставляет тот же неизменённый puzzle state.

**Приёмка:** детерминированно проверены все свободные клетки; `C2` единственный immediate win; board coords совпадают с UI координатами; wrong legal move показывает согласованный текст и разрешает повтор на том же setup; correct move показывает QUARTO, highlights exactly 4 cells и ждёт ровно 3s до централизованного result. Проверены reload/progress semantics.

### Этап 4 — исходный Level 2 «Передать фигуру»

Reuse and promote the existing `gift` board: `A1=0`, `A2=2`, `A3=4`, `A4` empty; player starts in gift phase and chooses the piece Mag receives. Keep the existing rules-based `unsafeGifts` evaluation. Do not force Mag to place the received piece on A4: that was an unconfirmed suggestion. The hint says “зелёная фигура без отверстия”; don't present a piece identity unless its safety has been verified for the board.

**Приёмка:** перебором проверено каждое legal gift; помеченные опасные действительно дают Mag immediate winning placement, safe choice не даёт; опасный выбор показывает смысловую реакцию и retries same state; safe choice завершает level; last hint сообщает зелёная без отверстия только если она действительно безопасна в зафиксированной позиции; уровень state/transition сохраняется.

### Этап 5 — два дополнительных уровня: trap creation и trap escape

Сценарии не брать из предыдущего Hermes brainstorm как будто они утверждены. Спроектировать с учётом новых требований Roman; после получения/одобрения конкретных позиций проверить всю последовательность legal gifts/placements, все существенные выборы бота/игрока, отсутствие принудительно очевидного одного клика, осмысленные mistake outcomes и восстановление/повтор. Детали начальной позиции и последовательности не восстанавливать догадкой.

**Приёмка создания:** игрок делает содержательные positional choices; по его позиции у соперника нет безопасной фигуры для передачи либо точно определённая ответная ветка приводит к forced winning gift игроку; player сам находит winning placement; ошибка имеет объяснение и не ломает/не стирает puzzle.

**Приёмка выхода:** игрок сначала распознаёт конкретную опасность; для выбранного placement и subsequent gift имеется безопасная пара; проверены небезопасные пары и корректные объяснения; после ошибки можно осмысленно изменить ход/переиграть позицию; сообщение не подсказывает ответ до первой попытки.

**Общая приёмка:** каждый уровень короткий, игрово понятный, не sequence-of-clicks; solution checker проверяет конечный сценарий, а не случайный пример; pass/fail, retries, save and next route тестируются.

### Этап 6 — Mag AI только на уровне 3

В существующем `chooseBotMove`/strategy boundary добавить ограниченный context для campaign Mage level 3, оставив generic `novice/adept/master`, ordinary bot и tower opponents. Логика в порядке: пропустить первое immediate winning placement только если существует иное legal placement; при gift phase найти piece с доступным immediate player win; при bot placement предпочитать ход, который оставляет такую gift-возможность; если candidates нет — обычное действие. Должно работать одновременно с первым пропуском победы.

**Приёмка:** unit tests отдельно для каждой из трёх стадий, случая без альтернативы, отсутствия доступного winning piece/placement, уже существующего immediate win, повторной попытки и fallback; бот не выбирает нелегальный ход; в campaign Mage игрок реально получает winning piece и сам выбирает cell; обычный AI unchanged; tower-defense Mage unchanged. Не применять teaching flag случайно к guided exercise либо всем `opponent === 'Маг'`.

### Этап 7 — Level 4 Clock и общая кривая сложности

Сохранить таймер на глобальном уровне 4 и его распространение на действия обоих игроков. Не усиливать алгоритм с level 4 и далее относительно заявленного level 3; сама длительность ограничивает вызов и должна быть оценена отдельно от AI. Подтвердить duration на этапе 0. Не внедрять отвергнутый или неподтверждённый 30-sec-per-action вариант.

**Приёмка:** UI показывает согласованный остаток; timer starts at party start, decrements during player and AI turns, ends in distinct timeout result and progress count; no pause/restart loophole; bot profile from level 4 does not add strategic strengthening beyond the intended third-level baseline; real playtest confirms challenge curve remains fair after Mag. Test covers Clock in tower defense independently, without leaking level-3 Mage teaching.

### Этап 8 — campaign UI and narrative feedback

На активном campaign screen заменить tournament score block на persistent current objective; title exact level number/name; player addressed as “ты” using grammatically correct templates, no name entry; property labels 8px. Put instruction/action feedback/refinement into one Mag dialogue block; add contextual accepted texts, repeat/attempt count and progressively more specific hints. Use typewriter with full immediate text when `prefers-reduced-motion`.

**Приёмка:** UI screenshot/DOM confirms objective stays visible throughout each level; no campaign tournament score; level title/number correct on map and active board; exact strings and actions align; “Ты ставит/Ты ходит” does not appear; hints evolve after repeated failure; reduced-motion renders whole text without animation; 8px labels remain single-line at target supported layout.

### Этап 9 — result, defeat and route flow

For levels 1–2 and bonus implement board-first 3-second reveal, `QUARTO!`, four winning cells highlight, then dark overlay central result window; title font 14px, one compact meaning sentence and primary «Дальше», no redundant “level completed” or literal combination. Successful full-match route «Дальше» goes directly to next match; map is secondary «К главам». Loss title «Поражение», no cup/confetti, explanation, «Попробовать ещё»; draw and timeout have distinct states.

**Приёмка:** automated clock/state tests ensure exact 3s sequence and no early dimming; board remains visible; highlights match `Result.line.cells`; result phrase differs appropriately for Level1/2; primary vs secondary navigation targets verified at Mage→Clock and after first exercises; defeat never says «Победа!» or makes winner appear to be player; don't impose unapproved 3s delay on ordinary complete matches unless separately approved.

### Этап 10 — bonus, save/reset and tower defense boundaries

Preserve map unlock only after Mage win, one puzzle attempt, reward persistence, D2 solution, and Clarity selection behavior. Restore bonus result timing/status/button. Test all-unsafe gifts while leaving consumption unresolved until Roman answers. Verify level completion, rank/stats/record persistence and reset confirmation; unfinished round still starts fresh after reload. Tower defense shows each opponent and specific rule before wave; keep special Mage AI out of tower mode.

**Приёмка:** bonus appears exactly when unlocked; win persists reward/ability, miss persists spent attempt but allows campaign; D2 win animation/pause/result correct; every dangerous gift is gray and disabled except all-danger case where choices remain available; ability consumption follows explicit answer; reset clears campaign/progress/stats/reward and opens Level1 only after confirmation; reloading after Level1 opens Level2; tower data/rule visible and AI remains independent.

### Этап 11 — final regression and verification

**Приёмка:** tests cover original levels 1–6, two new lessons, retries/hints, every state/persistence edge, Clock timing, Mage-specific behavior isolation, bonus and Tower; E2E routes verify numbered title, side objective, dialogs, nav and first-run/reloaded/legacy-save flows. Existing Quarto local/bot/online behavior and non-campaign changes remain intact. Record actual test/build outputs; do not mark puzzle solvability or story acceptance based only on screenshots or a plausible board.

## Остаточные неизвестные

1. Точные исходные inventory pieces/вся board-позиция уровня 2, кроме угрозы в `A4` и безопасной подсказки `зелёная без отверстия`.
2. Конкретное место вставки и номера двух дополнительных trap levels; это additive request, но numbering/path needs explicit approval.
3. Финальная длительность и баланс Clock после замечания о скачке; 60s all-match — проверенный вариант, 30s per action — только неподтверждённое предложение.
4. Что именно считается одинаковой сложностью Level4 vs special teaching Mage in measurable bot behavior/playtest.
5. Расход Clarity при всех опасных gifts; campaign rank formula and detailed per-level history schema.
6. Точная спецификация Tower candidates/rules beyond different conditions and preserved streak/record; whether the Clock timer/squares carry into tower is not established by primary design narrative.
7. Полный исходный Codex rollout, messages, tool output and exact source patch after `fcb50b6`.

**Текущий этап завершён на документации. Игровые исходники не редактировались; следующий шаг — проверка документов Roman, затем отдельное решение по открытым развилкам и только после этого точечная реализация.**
