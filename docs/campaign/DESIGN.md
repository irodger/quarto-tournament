# Quarto Tournament — Campaign Design

## Evidence status

This document records only requirements explicitly stated by Roman in the available conversation and distinguishes them from code that happens to exist. The original Codex discussion/rollout for the campaign was not recoverable during this pass. Therefore this is a **partial verified design record**, not a claim that the original campaign spec has been fully reconstructed. Unknowns are kept open rather than filled with design guesses.

## Explicitly stated requirements

Source: Roman's messages in the Telegram/Hermes conversation on 2026-12-02 (available transcript; no Codex session UUID or source-message line number is exposed here).

1. Keep the timer in chapter four. Exact duration and timer behavior from the lost original are not independently recoverable from Codex primary logs.
2. From chapter four onward, bot difficulty must match the difficulty in chapter three. Campaign challenge should come from additional chapter conditions, not from making the bot algorithm stronger.
3. Add two training levels for now:
   - **Create a trap:** teach forming a position in which the opponent is forced to give the player a winning piece.
   - **Escape a trap:** teach recognizing the threat and finding a safe combination of placing the received piece and giving a piece back.
4. Lessons should be short, playful, understandable, and allow meaningful mistakes with explanations. Do not reduce them to an obvious sequence of clicks.

Verbatim user wording (first request):

> «Я хотел обучалку прокачать и сложность бота уменьшить с 4 и далее компании, вернее сказать - сделать настолько же сложным как и в третьем уровне, в 4 сложность изза ограничения по времени, а не фактического усложнения бота. Обучение прокачать дополнительными уровнями - уровень где обучается ставить ловушки, уровень где игрока обучаем выходить из ловушек, ну пока хватит. Нужно продумать чтоб это было весело и также не сложно»

Verbatim correction:

> «Таймер в четвёртой главе СОХРАНЯЕМ. • Сложность бота начиная с четвёртой главы должна соответствовать третьей. Сложность кампании повышается за счёт дополнительных условий, а не усиления алгоритма бота. • Урок создания ловушки должен обучать формированию позиции, в которой противник вынужден передать тебе выигрышную фигуру. • Урок выхода из ловушки должен обучать распознаванию угрозы и поиску безопасной комбинации установки и передачи фигуры. Уроки должны быть короткими, игровыми, понятными и допускать осмысленные ошибки с объяснениями. Не превращай их в последовательность очевидных кликов.»

The correction is the latest explicit statement and governs if earlier wording is read as ambiguous. In particular: **the fourth-chapter timer is retained**.

## Requirements versus implementation

The working-tree implementation is evidence of code only, not acceptance of product decisions. At backup commit `8bbb26e683fe2cd0577f590d0e5ac192db94517d`, the implementation currently describes four chapters in `src/game/campaign.ts`, but it does not match the explicit requirements in every respect:

- Its timer is on chapter two (`seconds: 60`), not chapter four.
- It uses `skill: 'novice'` for all four chapters. This does not establish that the chapter-four bot matches the chapter-three bot's intended difficulty; the original chapter-three difficulty value is unknown.
- Its fourth chapter adds 2×2 square wins, but the explicit original fourth-chapter condition set is not recoverable.
- It lists lessons `gift`, `escape`, and `guided`; the agreed additions are trap creation and trap escape. Names, ordering, and guided-game details in the code are not confirmed as user-approved.
- The current `gift` and `escape` scenario setup/lesson resolution exists in `src/game/campaign.ts` and `src/App.svelte`, but its current behavior must not be used to redefine the intended lessons.

These are observations, not proposed replacements. No new chapter conditions, timing values, lesson sequence, or narrative are specified here.

## Open / unrecovered design details

The recovered user statements do not specify:

- the exact timer duration, start/pause/reset semantics, or failure consequence for chapter four;
- what additional chapter-four condition(s) accompany the timer, or the exact conditions in other chapters;
- the named/implemented bot skill used in chapter three and how equality should be measured;
- exact starting board states, opponent responses, accepted solution set, hint policy, retries, or recovery flow for either lesson;
- campaign narrative, chapter order beyond the reference to chapter four, win thresholds, rewards, progression/save rules, or accessibility behavior.

Do not infer these from the present code or from the prior Hermes brainstorming. Recover them from the original Codex conversation/patch if it becomes available, or ask Roman before making new product decisions.
