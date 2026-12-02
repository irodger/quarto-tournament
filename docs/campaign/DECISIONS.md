# Campaign Decisions and History

## Scope and evidence labels

- **Explicitly agreed** — stated directly by the user in the available conversation.
- **Superseded** — an earlier or looser formulation corrected by a later explicit user statement.
- **Rejected** — the user explicitly said the interpretation was wrong.
- **Suggested, not agreed** — proposed by Hermes/Codex but no user approval is evidenced.
- **Observed in code, not accepted** — implementation exists; this is not proof of product approval.
- **Unrecoverable** — the relevant primary source is absent or inaccessible in the material inspected.

The local Codex telemetry does not include conversation bodies. The decisions below therefore cite the available user messages in the 2026-12-02 Telegram/Hermes transcript, not a Codex transcript. No Codex session UUID for the actual campaign work was found.

## Chronology

### Before the recovery request — original campaign work

- **Status: Unrecoverable.** Roman later identified the lost implementation as a local copy at `%TEMP%\quarto-campaign`, branch `experiment/campaign`, starting commit `fcb50b6`, with possible subsequent commits.
- The folder was absent when checked. `fcb50b6` was not present in the current repository's object database. No original Codex prompt/response sequence or later commits could be verified. No variants, critique, or acceptance history from that original session can be reconstructed from available primary sources.
- Do not treat the later `src/game/campaign.ts` as a faithful continuation of those lost decisions.

### 2026-12-02 — user's request to restore lost branch/history

Exact user statement in this conversation: «Кампания создавалась в отдельной локальной копии %TEMP%\quarto-campaign, ветка experiment/campaign, коммит fcb50b6. Проверь её наличие и последующие коммиты.»

- **Status: Explicitly agreed direction.** Inspect the named local copy, branch, and commits before designing or implementing anything.
- The accompanying product correction was explicit: «Таймер в четвёртой главе СОХРАНЯЕМ.» The timer must remain in chapter four.
- **Status: Explicitly agreed.** Bot difficulty starting from chapter four matches chapter three; campaign difficulty comes from additional conditions rather than strengthening the bot algorithm.
- **Status: Explicitly agreed.** Trap-creation teaching is about forming a position where the opponent is forced to give the player a winning piece.
- **Status: Explicitly agreed.** Trap-escape teaching is about recognizing the threat and finding a safe combination of placing and giving a piece.
- **Status: Explicitly agreed.** Lessons should be short, playful, understandable, allow meaningful mistakes with explanations, and not be obvious click sequences.
- **Status: Explicitly agreed process constraint.** First find and study the actual campaign and existing lessons; then propose concrete scenarios and verify solvability; do not implement at that stage.

### Earlier user wording in the same conversation

Exact user statement: «…сложность бота уменьшить с 4 и далее компании, вернее сказать - сделать настолько же сложным как и в третьем уровне, в 4 сложность изза ограничения по времени, а не фактического усложнения бота.»

- **Status: Superseded/clarified by the later correction.** The phrase about difficulty “because of the time limit” was clarified: keep the timer in chapter four, and do not increase bot algorithm difficulty from chapter four onward. Timer and bot skill are separate dimensions.
- Exact timer value and mechanics remain **unrecoverable** from primary Codex sources.

### Earlier Hermes interpretation after the source copy was missing

Hermes proposed a chapter-four design without a timer and suggested specific trap/defense scenarios, including a forced-gift state and safe placements.

- **Status: Rejected.** Roman's next message began «Ты неверно понял требования» and explicitly retained the timer. The illustrative lesson scenarios were Hermes proposals, not user-approved designs. They must not be used as agreed requirements or as evidence that the original puzzles were solvable.

### Current working-tree campaign code

The uncommitted `src/game/campaign.ts` and related application changes were captured in local backup commit `8bbb26e683fe2cd0577f590d0e5ac192db94517d` on `backup/quarto-pre-campaign-recovery-20261202`.

- **Status: Observed in code, not accepted.** Four chapters, a 60-second timer on chapter two, novice skill at all four chapters, square-win condition on chapter four, progress and post-campaign defense.
- **Status: Observed in code, not accepted.** Training sequence is `gift`, `escape`, `guided`; the setup and feedback are currently in `src/game/campaign.ts` and `src/App.svelte`.
- There is no recovered user message approving this code as the original design. These facts do not override the explicit timer-in-chapter-four requirement or the two lesson definitions above.

## Rejected or unsafe assumptions to avoid repeating

1. Do not remove the fourth-chapter timer. The user expressly said to retain it.
2. Do not raise bot skill as the campaign difficulty mechanism from chapter four onward. Difficulty should come from additional conditions.
3. Do not reduce trap lessons to “choose a safe gift” or a single obvious winning-cell click. Those do not express the user's stated learning goals.
4. Do not claim a puzzle is valid merely because some board position looks plausible. The original task explicitly asks for scenario solvability checks; verify legal transitions and all relevant player/opponent choices before asserting solvability.
5. Do not treat any assistant brainstorm or current implementation as accepted unless a user message explicitly approves it.
6. Do not silently fill missing timer rules, chapter conditions, bot skill values, lesson boards, rewards, or narrative with defaults.

## Source references and limitations

- User requirements and correction: this Telegram/Hermes conversation on 2026-12-02, in order: request to find `%TEMP%\quarto-campaign`; requirement clarification beginning «Ты неверно понял требования»; subsequent restoration request. The transcript supplied to this task does not expose platform message IDs or timestamps for each message.
- Codex Desktop diagnostic logs: see `RECOVERY.md`. They prove workspace/conversation activity, not the content or approval status of messages.
- Lost Codex rollout/session, patch and `fcb50b6` diff: **not recovered**. Accordingly, the original chronology of proposals, alternatives, critique and implementation revisions remains unknown.
