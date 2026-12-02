# Campaign Recovery Report

Date of inspection: 2026-12-02. Repository: `C:\iRGames\quarto-tournament`.

## Executive result

- Current working tree was preserved on local branch `backup/quarto-pre-campaign-recovery-20261202` in anchor commit `8bbb26e683fe2cd0577f590d0e5ac192db94517d`. No push, merge, or deletion of branches was performed.
- Stable pre-campaign repository point: `1ccfefa06288792ffc0fedd76531a46e2e65b50f` (`Refine Quarto match interface and event log`). The backup anchor's parent is this commit. `main` and `origin/main` remain at this commit.
- The named lost copy, `fcb50b6`, branch `experiment/campaign`, and later history were not recovered. No Codex rollout containing the original campaign discussion was found in the accessible session directories. Available Codex Desktop logs are app telemetry and conversation-route metadata, not transcript/command logs.
- Some campaign implementation is saved in the current repository snapshot and an older ignored project copy. It is not possible to establish that either is the original implementation or a faithful record of decisions from the lost branch.
- Context recovery is therefore **partial and insufficient to authorize a faithful implementation**. Exact requirements stated directly by the user are documented in `DESIGN.md` and `DECISIONS.md`; all other details remain explicitly open.

## Sources inspected

### Git and repository

- `git status`, all local/remote refs, `git worktree list`, `git log --all --graph`, `git reflog --all`.
- Refs present before recovery: `main`, `origin/main`, `origin/HEAD`; all pointed to `1ccfefa`. No `experiment/campaign` ref/worktree was present.
- `git cat-file -t fcb50b6` failed with “Not a valid object name”; `git fsck --full --no-reflogs --unreachable` reported only the empty tree object, no unreachable campaign commits.
- Worktree contents were reviewed for untracked source/config files. The backup commit contains 20 project files (tracked edits and relevant untracked source/config/tests); ignored dependencies, build output, and test-result artifacts were not added. No credential-like keys or secret material were found in the staged additions.
- Anchor recovery check: `git show --stat 8bbb26e` lists all 20 files; `git ls-tree -r --name-only 8bbb26e` contains `src/game/campaign.ts` and all captured files. The anchor commit is reachable from its local branch. At the time of its creation the worktree was clean. `git diff --cached --check` initially reported a pre-existing trailing whitespace at `e2e/start-vite.mjs:15`; this was preserved rather than silently edited in the backup.

### Codex settings, session files and databases

- `CODEX_HOME` was unset in the environment. The default profile directory `C:\Users\raxen\.codex` was inspected.
- `%USERPROFILE%\.codex\sessions` and `%USERPROFILE%\.codex\archived_sessions` were enumerated. The only plain session file from 2026-11-30 onward was:
  - `C:\Users\raxen\.codex\sessions\2026\11\30\rollout-2026-11-30T04-20-55-01a22a0a-6a6a-7d32-ad14-ab77fdca6bb1.jsonl` — session ID `01a22a0a-6a6a-7d32-ad14-ab77fdca6bb1`, title/metadata identify a Guardian review in an unrelated personal project, not Quarto.
- `archived_sessions` contained rollout files dated through 2026-11-18; none were a campaign rollout from the requested period. Older compressed archives were not treated as likely evidence for a session beginning 2026-11-30.
- `state_5.sqlite` contains a project-root registration named `Quarto Tournament` → `C:\iRGames\quarto-tournament`, but no linked Codex thread rows. `thread_history_1.sqlite` contained no exact `quarto-tournament`, `experiment/campaign`, or `fcb50b6` entries. These findings do not rule out remote ChatGPT history; they show the local Codex rollout database did not expose it.
- Local Codex Desktop logs were also searched because the active session rollouts were absent. Relevant files include:
  - `C:\Users\raxen\AppData\Local\Codex\Logs\2026\11\30\codex-desktop-ade9de4e-fc23-4297-840b-a3dd72af711e-21992-t0-i1-001422-0.log` (workspace routing events for the Quarto project; conversation IDs include `6b0ccccd-6c1c-83e9-b9df-0e3cbbd7384c`, `6b0cd087-abe4-83e9-bb06-495e1a081eb9` and others).
  - `C:\Users\raxen\AppData\Local\Codex\Logs\2026\12\01\codex-desktop-ade9de4e-fc23-4297-840b-a3dd72af711e-21992-t0-i1-000016-0.log` (conversation refetch/lifecycle events for `6b0f1637-85ac-83ea-b987-fa1acaf31595`; no user/assistant transcript or source edits in the log).
  - `C:\Users\raxen\AppData\Local\Codex\Logs\2026\12\02\codex-desktop-497d6500-ea8e-4c3c-b776-135df218c4e6-15180-t0-i1-085512-0.log` (same conversation reference, with local app session ID `497d6500-ea8e-4c3c-b776-135df218c4e6`; only browser/conversation lifecycle events).
  - A smaller 2026-11-30 log, `...-12652-t0-i1-001434-0.log`, only records Git safe-directory/origin lookup warnings.
- These Desktop log UUIDs identify app-log files or ChatGPT conversation routes; they are **not verified Codex rollout session IDs**. The logs do not include original prompt text, assistant responses, command invocations, diffs or approvals. A direct browser retrieval attempt for the conversation displayed only a loading/interstitial page; it did not provide the transcript. No commands from log text were executed.

### Temporary copies, patches and other files

- Windows `%TEMP%` resolves to `C:\Users\raxen\AppData\Local\Temp`. `C:\Users\raxen\AppData\Local\Temp\quarto-campaign` did not exist; a search of that Temp tree found no Quarto campaign copy, patch or diff.
- A bounded search of `C:\iRGames` excluding `.git`, `node_modules` and build output found no other Quarto campaign branch/copy or patch. The earlier expected path `%TEMP%\quarto-campaign` is absent.
- `node_modules/.quarto-campaign-check/` exists but is ignored under the dependency tree. It contains an older project snapshot, including `src/game/campaign.ts`, `src/App.svelte`, `src/game/bot.ts`, and `src/game/match.ts`. Its campaign file describes four chapters and older exercises (`puzzle`/`gift`), not the user-specified trap-creation and trap-escape lessons. It is an incidental snapshot, not an authenticated original or a Git recovery source.

## Stable point and preservation of non-campaign work

`1ccfefa` is the last committed point before the present campaign worktree edits: it is the parent of the backup anchor and contains no campaign branch history. It is a defensible stable base, but it does not contain later non-campaign work found in the current tree.

The backup commit preserves all of that work without trying to split mixed changes into separate commits. Obvious support/non-campaign additions include Playwright setup and E2E checks (`e2e/`, `playwright.config.mjs`, package scripts/dependency, README test instructions), project/agent instructions (`AGENTS.md`, `.codex/agents/`, `tools/codex-agents/`), `.gitignore` adjustments, and changes in `server/rooms.mjs`/`src/game/online.ts`. `src/App.svelte`, `src/game/bot.ts`, `src/game/match.ts`, `src/game/session.ts`, and `src/styles/game.css` contain campaign work mixed with shared gameplay/interface code; without original diffs or session logs, their campaign and unrelated portions cannot be reliably separated. Keep the backup anchor as the preservation source and do not reset to `1ccfefa` as a way to discard current work.

## Recovery inventory: code and known mismatches

| Artifact | Recovery status | Notes |
|---|---|---|
| `src/game/campaign.ts` in current worktree | Fully preserved in backup commit | Newly added; code exists, but not proven to be original branch source or approved design. |
| Campaign integration in `src/App.svelte` | Fully preserved in backup commit | Mixed with extensive application and shared flow changes. |
| Shared bot changes in `src/game/bot.ts` | Fully preserved in backup commit | Contains `novice`/`adept`/`master` mistake probabilities and teaching behavior; exact original intended values cannot be authenticated. |
| Shared rules/helpers in `src/game/match.ts`, `src/game/session.ts` | Fully preserved in backup commit | Intertwined with gameplay/log refactor; no per-commit attribution available. |
| Campaign styles in `src/styles/game.css` | Fully preserved in backup commit | Mixed with general style edits. |
| Earlier snapshot under ignored `node_modules/.quarto-campaign-check/` | File-level code available locally | Older campaign variant; no commit/branch provenance. Do not copy wholesale over current work. |
| Original `%TEMP%\quarto-campaign` tree and `fcb50b6` commit | Not recovered | No working tree, ref, object, reflog entry or patch found locally. |
| Original session conversation, subsequent decisions/commits, precise diffs | Not recovered | Desktop telemetry does not carry message bodies; local Codex session search found no matching Quarto rollout. |

Explicit mismatch from user requirements: current working-tree timer is on chapter two (`seconds: 60`) while the user says retain the timer in chapter four; the code assigns `novice` at chapter four but chapter-three intended difficulty is not established by primary code/history; current chapter-four square rule and lesson setup are implementation choices without recovered user approval.

## Completeness assessment

- **Current-state preservation:** complete for tracked changes and reviewed untracked source/config/test files in anchor commit `8bbb26e`; ignored dependency/build/test-output directories were intentionally excluded.
- **Git history recovery:** complete for refs, worktrees, reflog and unreachable object inspection in the current repository; no `experiment/campaign` or `fcb50b6` recovered.
- **Codex conversation recovery:** incomplete. The local session and app-log locations were inspected, but the original transcript and edits are absent/inaccessible.
- **Product-decision reconstruction:** partial. Only the user's messages present in the available Telegram/Hermes transcript can be treated as confirmed. Earlier alternatives, reasons for their acceptance/rejection, and exact lesson playthroughs remain unknown.
- **Original source recovery:** partial. Current and incidental snapshot code survive, but identity with the original code cannot be established.

## Unrecovered requirements and recommended starting point

Unrecovered: the exact chapter rules/timer semantics and duration; chapter-three skill value; original chapter-four challenge set; progression/reward/narrative; actual initial boards and opponent response trees for both lessons; hints, retry and error feedback details; sequence of original proposals and user critiques; original implementation commits after `fcb50b6`.

For any later reimplementation, use `backup/quarto-pre-campaign-recovery-20261202` as the safe preservation point and `1ccfefa06288792ffc0fedd76531a46e2e65b50f` as the last stable committed base reference. Preserve the unrelated work in the backup branch; isolate or reapply only after a deliberate diff review. Do not reset the working tree or treat the ignored snapshot/current campaign code as authoritative. Reimplementation should wait for Roman's review of these documents and, if available, import of the missing original Codex transcript or patch. No implementation was performed in this recovery task.
