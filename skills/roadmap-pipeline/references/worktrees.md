# Worktrees: one card, one workspace

Optional isolation for `/roadmap`. Read this when `docs/pipeline/profile.md` declares `worktrees`.

## Why

Without isolation the card runs in your working tree: an abandoned card leaves residue, a dirty tree blocks the
queue, and the reviewer audits a tree that may already contain the next change. A worktree gives the card its own
checkout on its own branch, so the base tree stays clean and `resume` has one unambiguous place to return to.

## Profile

```json pipeline-profile
"worktrees": { "root": ".worktrees", "base": "main", "branchPrefix": "pipeline/" }
```

| Key            | Meaning                                                                                      |
| :------------- | :------------------------------------------------------------------------------------------- |
| `root`         | Directory for CLI/non-managing harnesses (`.worktrees`). Must be gitignored; `init` adds it. |
| `base`         | Branch the card starts from and merges/PRs back into.                                        |
| `branchPrefix` | Prefixed to the card ID: `pipeline/ORD-01` (canonical identity across all harnesses).        |

Absent = disabled, and the pipeline behaves exactly as before. Opt-in is deliberate: it costs a checkout and a
merge, and a repository with a single stream of work needs neither.

## Lifecycle

| Step  | Action                                                                                                                                                                                                                 |
| :---- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open  | Create the card worktree on branch `pipeline/<ID>` from a **clean** base tree. Harnesses with a native worktree/session handoff may manage the path; otherwise `git worktree add -b pipeline/<ID> <root>/<ID> <base>`. |
| Enter | Use the harness mechanism to run the card session inside the worktree (session move, handoff, or starting the session in the directory). Subagents must inherit that working directory.                                |
| Work  | Phases 2–5 run there, including the fragment, the board and the two commits: the card's state travels with its code.                                                                                                   |
| Close | After `APPROVE (0B/0M)`: merge `pipeline/<ID>` into `<base>` from the base tree, or open a PR to `<base>`; then remove the worktree.                                                                                   |
| Abort | Remove the worktree (`git worktree remove --force <path>`); keep the branch and record why in the fragment.                                                                                                            |

The base tree is the only place that merges locally. A conflict during the close is `Blocked / Human Supervision`,
never something the orchestrator resolves silently.

## Harness support

| Harness                | Enter / leave                                        | Note                                                                                                                                                                                                                               |
| :--------------------- | :--------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenCode               | `session_move` in, `worktree_remove` out             | Subagents inherit the session directory, so every role lands in the worktree. Create it with `git worktree add`: the native worktree tool picks its own path and branch, and the pipeline needs `<root>/<ID>` and `pipeline/<ID>`. |
| Claude Code, Codex CLI | `git worktree add`, then start the session inside it | Without a session move, a role writing by relative path writes into the wrong tree. Do not fake it with `cd`.                                                                                                                      |
| Harness-managed        | Use the harness's worktree handoff/session API       | Always request branch `pipeline/<ID>` and the profile `base`; managed worktrees may live outside `<root>`, so identity is the branch, never the path. Do not create a second worktree with `git worktree add` for the same card.   |

## Resume

1. Run `git worktree list` first and locate the card **by branch (`pipeline/<ID>`)** — do not assume `<root>/<ID>`;
   some harnesses store worktrees outside the repository root.
2. A worktree for `pipeline/<ID>` exists → work inside it and continue from the fragment (Phase 3, 4 or 5). Never
   restart the card in the base tree.
3. The branch is merged into `<base>` (`git merge-base --is-ancestor`) but the worktree still exists → remove it;
   the card is closed.
4. The branch exists and no worktree holds it (crash, machine change) → recreate the worktree from the branch.
5. Never delete a branch with unmerged commits. A card closes by merge, not by deletion.

## Status

`/roadmap status` reports every live worktree with one of three phases, and never writes:

| Phase                       | How to tell                                                                         |
| :-------------------------- | :---------------------------------------------------------------------------------- |
| `IN_PROGRESS` / `IN_REVIEW` | the branch has commits not yet reachable from `<base>` (`git log <base>..<branch>`) |
| merged-but-present          | `git merge-base --is-ancestor <branch> <base>` succeeds; the worktree is removable  |
| orphan                      | the worktree exists but its branch does not; recreate or remove it by hand          |

## Invariants

- One card per worktree, one worktree per card.
- The base branch is read-only for the card: code, tests, spec, contract and pipeline state all land on the card
  branch, so the merge/PR is the only integration point.
- `docs/pipeline/kanban.md` is written inside the card branch; a conflict on it means the queue was not
  serialized.
- `<root>/` never enters version control.

## Parallel cards are out of scope

Running N cards at once needs a single writer for the index and a merge queue for the boards. Without them the
kanban becomes last-write-wins and the hash registry lies. The pipeline stays serial until that exists: one
worktree per card removes residue, it does not buy concurrency.
