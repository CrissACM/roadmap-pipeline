# Pipeline Profile: generic

The machine-readable block is the contract the protocol reads. Replace every `<placeholder>` with the real
value for this repository before the first Plan Gate; `bun run roadmap:check` fails while placeholders remain.
On a **greenfield** repository run `/roadmap init` (Phase 0i) instead of filling this by hand: it builds the
walking skeleton, then fills this file and proves the gates green.

```json pipeline-profile
{
  "name": "generic",
  "version": "0.3.0",
  "moduleRoot": "src/<module>",
  "layers": ["domain", "application", "infrastructure", "presentation"],
  "sourceRoots": ["src"],
  "contracts": "docs/contracts/<module>.contract.md",
  "specs": "<moduleRoot>/SPEC.md",
  "gates": ["<the exact command that runs this repo's tests>"],
  "graph": [],
  "tiers": { "deep": "", "fast": "" }
}
```

## What each key means

| Key           | Used by                                 | Meaning                                                                                                                                                        |
| :------------ | :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `moduleRoot`  | planner, implementer, reviewer, auditor | Path pattern of one bounded context. `<module>` is replaced by the module name.                                                                                |
| `layers`      | planner, reviewer                       | The directories under `moduleRoot` the plan and the review must respect.                                                                                       |
| `sourceRoots` | `pipeline-debt.ts` (optional utility)   | Top-level directories scanned for `shortcut:` markers.                                                                                                         |
| `contracts`   | planner, reviewer, auditor              | Published-language contract per module.                                                                                                                        |
| `specs`       | planner, reviewer                       | Living BDD spec per module.                                                                                                                                    |
| `gates`       | planner, reviewer                       | Exact official commands, run verbatim by the reviewer and never invented.                                                                                      |
| `graph`       | every role                              | Graph tools available (`codebase-memory-mcp`, `codegraph`) or `[]`.                                                                                            |
| `tiers`       | installer / dispatch                    | `deep`/`fast` defaults plus optional per-role overrides (`planner`, `auditor`, `reviewer`, `implementer`, `orchestrator`, `workers`); empty = harness default. |

## Notes

- The **reviewer** is the sole official gate runner: it runs `gates` in order once per card and reports every touched root.
  The implementer only runs focused fast-loop TDD tests for the touched suites; document those fast-loop commands
  in the prose below when they differ from `gates`.
- Keep `gates` fastest-first so the reviewer stops at the first failure. If a gate is conditional (integration only
  when the slice touches HTTP), name it in the prose below, not in `gates`: the reviewer never sub-selects a gate.
- `tiers` is optional in practice; leaving it empty is honest and avoids pinning a provider you do not use.
  Per-role keys override the `deep`/`fast` defaults for a single role.
- `worktrees` is optional and opt-in. Add
  `"worktrees": { "root": ".worktrees", "base": "<main|master>", "branchPrefix": "pipeline/" }` to isolate each
  card on its own branch; `init` then adds the root to `.gitignore`. Without it, cards run in the base tree.
