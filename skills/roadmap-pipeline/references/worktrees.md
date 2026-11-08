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

| Key            | Meaning                                                                 |
| :------------- | :---------------------------------------------------------------------- |
| `root`         | Directory that holds the worktrees. Must be gitignored; `init` adds it. |
| `base`         | Branch the card merges back into.                                       |
| `branchPrefix` | Prefixed to the card ID: `pipeline/ORD-01`.                             |

Absent = disabled, and the pipeline behaves exactly as before. Opt-in is deliberate: it costs a checkout and a
merge, and a repository with a single stream of work needs neither.

## Lifecycle

| Step  | Action                                                                                                                           |
| :---- | :------------------------------------------------------------------------------------------------------------------------------- |
| Open  | `git worktree add -b pipeline/<ID> <root>/<ID> <base>`, from a **clean** base tree.                                              |
| Enter | OpenCode: `session_move` into the directory. Other harnesses: start the session inside it.                                       |
| Work  | Phases 2–5 run there, including the fragment, the board and the two commits: the card's state travels with its code.             |
| Close | After `APPROVE (0B/0M)`: merge `pipeline/<ID>` into `<base>` from the base tree, then `git worktree remove` and `git branch -d`. |
| Abort | `git worktree remove --force <root>/<ID>`; keep the branch and record why in the fragment.                                       |

The base tree is the only place that merges. A conflict during the close is `Blocked / Human Supervision`, never
something the orchestrator resolves silently.

## Harness support

| Harness                | Enter / leave                                        | Note                                                                                                                                                                                                                               |
| :--------------------- | :--------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenCode               | `session_move` in, `worktree_remove` out             | Subagents inherit the session directory, so every role lands in the worktree. Create it with `git worktree add`: the native worktree tool picks its own path and branch, and the pipeline needs `<root>/<ID>` and `pipeline/<ID>`. |
| Claude Code, Codex CLI | `git worktree add`, then start the session inside it | Without a session move, a role writing by relative path writes into the wrong tree. Do not fake it with `cd`.                                                                                                                      |

## Resume

1. Run `git worktree list` first: the on-disk state answers where the card lives.
2. `<root>/<ID>` exists → enter it and continue from the fragment (Phase 3, 4 or 5). Never restart the card in
   the base tree.
3. The branch is merged but the worktree still exists → remove it; the card is closed.
4. The branch exists and the worktree does not (crash, machine change) → recreate the worktree from the branch.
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
  branch, so the merge is the only integration point.
- `docs/pipeline/kanban.md` is written inside the card branch; a conflict on it means the queue was not
  serialized.
- `<root>/` never enters version control.

## Parallel cards are out of scope

Running N cards at once needs a single writer for the index and a merge queue for the boards. Without them the
kanban becomes last-write-wins and the hash registry lies. The pipeline stays serial until that exists: one
worktree per card removes residue, it does not buy concurrency.
