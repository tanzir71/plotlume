# Plotlume handover: portable charts core

This folder drives a cheaper executor model through the build, one card per fresh session. The
plan is in `00-OVERVIEW.md`, the frozen shared names in `01-CONTRACTS.md`, the order in
`TASK-GRAPH.json` and the cards in `cards/`.

## Before the first run

1. Commit the handover (the loop refuses a dirty working tree):
   `git add -A` then `git commit -m "handover: portable charts core"`
2. Install dependencies once: `pnpm install --frozen-lockfile`
3. Sign in to Command Code once: `cmdc login` (DeepSeek is built in; no API key).
4. Optional: run `cmdc --list-models`, then put the DeepSeek model id into
   `loop.config.json` → `harnesses.command-code.model`. Leave it empty to use your default.
   On macOS or Linux, change `exe` from `cmdc` to `cmd`.

## Run

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File handover\run-loop.ps1 -DryRun
powershell -NoProfile -ExecutionPolicy Bypass -File handover\run-loop.ps1
```

`-DryRun` prints the next card and writes its prompt to `handover\.run\` without starting a
session. Useful flags: `-Card T012` (one card), `-MaxCards 5` (stop after five cards),
`-Harness manual` (see below).

Each card: the loop starts a fresh `cmdc -p` session with the card, then runs
`verify.ps1 -Card <ID>` itself (scope check plus the card's commands). Pass: it commits
`<ID>: <title>`. Fail: it stashes the attempt (`git stash list`), retries once with a note, then
records the card in `BLOCKED.md` and moves on. Two blocked cards in a row, or a blocked
checkpoint, stops the loop.

## Manual mode (any IDE with DeepSeek built in)

`run-loop.ps1 -Harness manual` does everything except start the session: for each card it prints
one instruction and copies it to the clipboard. Paste it into a NEW agent chat in your IDE at
the repository root, let it finish, then press Enter in the terminal. The loop runs the gate
and commits or stashes exactly as above.

## When the loop stops

Open `BLOCKED.md`. Ask the planner (Claude with the deepseek-handover skill) to repair the
handover; it reads `BLOCKED.md`, the logs in `.run/logs/` and the stashed attempt, fixes the
plan with new cards, and tells you to rerun the loop. Do not edit passed cards.

## Status

`next-task.ps1 -List` prints every card with its status. `STATE.json` holds the loop's state;
`PROGRESS.md` holds the executor reports.
