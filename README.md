# roadmap-pipeline

**Autonomous delivery for coding agents, with state on disk and gates that cannot be skipped.**

A [skill](https://opencode.ai) plus four dispatched subagents that take a card from _human intent_ to a
reviewed, committed change through DDD + SDD + BDD: a persistent kanban in your repo, a zero-ambiguity plan
gate, auditable Red→Green TDD, and a fresh reviewer that re-runs the gates itself.

```bash
bunx roadmap-pipeline init --profile bun-nestjs-ddd
/roadmap grill live order tracking
/roadmap next ORD-01
```

---

## Why another agent workflow?

Most agent workflows keep the plan in the conversation. When the context compacts, the plan is gone, the
reviewer inherits the implementer's reasoning, and "tests pass" is a claim rather than evidence. This one
refuses all three:

| Principle                        | What it means in practice                                                                                                                                                                  |
| :------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **State on disk, never in chat** | Kanban index, one board per workstream, one fragment per card, commit hashes. `/roadmap resume` recovers the exact phase from disk.                                                        |
| **The plan must be closed**      | A **7-criteria Plan Gate** rejects "consider whether…". The implementer is a fast model that executes mechanically, not a second architect.                                                |
| **Evidence, not claims**         | Red→Green is proven with a `git stash` + sensitivity probe; the fresh reviewer receives only plan + final diff + clean test output, is the sole official gate runner, and reports `0B/0M`. |
| **The smallest complete change** | Reuse first, no speculative abstraction, deliberate limits marked `shortcut: …; upgrade when …` (optional ledger utility).                                                                 |
| **No stack in the protocol**     | Paths, gates, graph tools and model tiers live in `docs/pipeline/profile.md`. The core never names your framework.                                                                         |

## Quickstart

Requirements: **Bun ≥ 1.5**, macOS or Linux, a git repository.

```bash
# 1. Scaffold: skill, profile, state skeleton, guards, /roadmap command, agents
bunx roadmap-pipeline init --profile generic

# 2a. Greenfield: open the agent and build the first slice with the pipeline
#     (Phase 0i: interview → context map → ADRs → spec + contract → walking skeleton → cards)
/roadmap init

# 2b. Existing repo: fill the placeholders yourself (moduleRoot, contracts, gates)
$EDITOR docs/pipeline/profile.md

# 3. Prove the guards are green
bun run roadmap:check
```

`init` copies the skill into `.agents/skills/roadmap-pipeline`, writes `docs/pipeline/{profile,kanban,README}.md`,
seeds `docs/contracts/` and `docs/adr/`, installs the guards in `scripts/` and generates the four subagents plus
the `/roadmap` command for the harnesses it finds (`opencode`, `claude`, `codex`). Everything is idempotent, and
`--dry-run` shows the plan first.

## The modes

`/roadmap` has ten modes; each one reads and writes only what it needs.

The optional `roadmap-pipeline debt` / `bun run roadmap:debt` utility still reports `shortcut:` markers; it is no
longer a `/roadmap` phase.

| Mode               | What it does                                                                                                                                                                                                                                                                                                                                                                                                                           |
| :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `init`             | **Greenfield only.** Breaks the bootstrap loop: without a toolchain there are no real gates, and without gates no project passes a Plan Gate. Interviews the intent, storms the events, writes one ADR per irreversible decision, seeds the first `SPEC.md` + contract + a drift guard proved red, builds the walking skeleton, fills the profile and emits the first cards. Ends on the Bootstrap Gate. Brownfield routes to `audit`. |
| `grill <ID\|desc>` | The only mode that asks questions: explores the code first, walks a dependency-aware decision tree one question at a time with a recommended answer, then records `Intent` + `Resolved decisions` as a card.                                                                                                                                                                                                                           |
| `audit [flow…]`    | Parallel read-only auditors over an E2E flow; consolidates findings into stable card IDs and boards.                                                                                                                                                                                                                                                                                                                                   |
| `plan <ID…>`       | Dispatches the deep-tier planner and enforces the Plan Gate.                                                                                                                                                                                                                                                                                                                                                                           |
| `next [ID…]`       | One full cycle: plan → gate → focused TDD implementation → fresh review (official gates) → two-commit close.                                                                                                                                                                                                                                                                                                                           |
| `review <ID…>`     | Fresh reviewer over the working tree, then the `APPROVE / REJECT` decision tree.                                                                                                                                                                                                                                                                                                                                                       |
| `close <ID…>`      | Two-commit close, only when the fragment already says `APPROVE (0B/0M)`.                                                                                                                                                                                                                                                                                                                                                               |
| `loop [max]`       | Repeats `next` until the backlog is empty, the budget is reached, the tree is dirty, or a card is blocked.                                                                                                                                                                                                                                                                                                                             |
| `resume`           | Cold start: recover the exact phase from disk.                                                                                                                                                                                                                                                                                                                                                                                         |
| `status`           | Read-only report of board, active fragment and next action.                                                                                                                                                                                                                                                                                                                                                                            |

## How a card moves

```text
grill ──▶ card ──▶ planner ──▶ Plan Gate (7 checks) ──▶ implementer (focused Red→Green TDD)
                                      │                          │
                                      ▼                          ▼
                              BLOCKED → human       fresh reviewer (official gates, 0B/0M)
                                                                 │
                                    B>0 / M>0 ──▶ rework (max 2) │
                                                                 ▼
                                              functional commit → state commit
```

**The Plan Gate** (all seven required, verified by the orchestrator):

1. Intent present (`## 0`: who/why, Given/When/Then, resolved decisions, non-goals).
2. Exact files across the profile's layers and verbatim verification command(s).
3. Closed contracts, types and edge cases, including typed errors.
4. Red→Green focus test strategy, case by case, including adversarial/boundary cases.
5. Zero open architectural decisions.
6. Minimum necessary design (`Design ladder:` line; no dependency or abstraction without a second consumer).
7. Fragment ≤300 lines and every annex link resolves.

**The review gate**: a fresh session that never saw the implementation receives exclusively three inputs — the
planning plan, the final `git diff` and the clean test output — reads the code the diff _touches_, executes the
profile's official `gates` as sole gate runner, and classifies every finding as Blocker, Major or Follow-up.
`APPROVE` requires `0B/0M`. Auto-injected cross-session memory and implementer history are explicitly forbidden
there: they would destroy the independence the gate depends on.

## Worktrees: one card, one branch

Isolation is opt-in through the profile:

```json pipeline-profile
"worktrees": { "root": ".worktrees", "base": "main", "branchPrefix": "pipeline/" }
```

With it, every card runs in its own worktree on branch `pipeline/<ID>` — fragment, board and commits included —
so the base tree stays clean, an abandoned card leaves no residue, and `resume` finds the card by branch in `git
worktree list` regardless of harness path. On close the branch merges into `base` (or opens a PR) and the
worktree is removed; a conflict is `Blocked / Human Supervision`. `init` adds the root to `.gitignore` for you.
OpenCode enters the worktree with a session move (subagents inherit the directory); Claude Code and Codex start
the session inside it; harnesses with native worktree handoff manage the path. Details:
[references/worktrees.md](skills/roadmap-pipeline/references/worktrees.md).

Parallel cards are deliberately **not** supported yet: N cards at once need a single writer for the index and a
merge queue for the boards. One worktree removes residue; it does not buy concurrency.

## Profiles: your stack, not the protocol's

```json pipeline-profile
{
  "name": "bun-nestjs-ddd",
  "version": "0.3.0",
  "moduleRoot": "apps/api/src/<module>",
  "layers": ["domain", "application", "infrastructure", "presentation"],
  "sourceRoots": ["apps", "packages"],
  "contracts": "docs/contracts/<module>.contract.md",
  "specs": "apps/api/src/<module>/SPEC.md",
  "gates": ["bun run lint", "bun run check", "bun run --cwd apps/api test"],
  "graph": ["codebase-memory-mcp", "codegraph"],
  "tiers": { "deep": "", "fast": "" }
}
```

`tiers` accepts `deep`/`fast` defaults plus optional per-role overrides (`planner`, `auditor`, `reviewer`,
`implementer`, `orchestrator`, `workers`); empty means the harness default. Built-in: `generic` (fill the
placeholders) and `bun-nestjs-ddd` (a worked monorepo example). Pass `--profile path/to/your-profile.md` for your
own. See [docs/adapters.md](docs/adapters.md).

## Guards

The pipeline ships its own ratchets, so the process cannot rot silently:

- `pipeline-fragment-budget.test.ts` — fragments stay under 300 lines; every annex link resolves.
- `pipeline-debt.test.ts` — every `shortcut:` marker is well formed (optional ledger utility).
- `pipeline-profile.test.ts` — the profile parses, has no placeholders and its source roots exist.
- `pipeline-skill-budget.test.ts` — the skill's own hot path stays under budget.

```bash
bun run roadmap:check   # all of the above
bun run roadmap:debt    # the declared-debt table
```

## Relationship to other agent skills

| Project                                                | What it optimizes                                                     | How this differs                                                                                                                         |
| :----------------------------------------------------- | :-------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| [Superpowers](https://github.com/obra/superpowers)     | Behaviour: brainstorming, plans, TDD, review as auto-triggered skills | This is infrastructure: on-disk kanban, dispatched roles with permissions, gates enforced by the orchestrator and by tests.              |
| [Ponytail](https://github.com/DietrichGebert/ponytail) | The smallest change; no over-engineering                              | Its best rules (reuse ladder, `shortcut:` ledger, "never cut validation") are built into the planner, implementer and `0B/0M` checklist. |
| [claude-mem](https://github.com/thedotmack/claude-mem) | Persistent memory across sessions                                     | Deliberately rejected for the reviewer. This keeps state in versioned files you can read, diff and audit.                                |

They compose: if you already run a behavioural skill, this one governs the process and the reviewer gate.

## Documentation

- [Methodology](docs/methodology.md) — the triad, the `0B/0M` standard, why four roles.
- [Adapters](docs/adapters.md) — write a profile, support a harness, tune model tiers.
- [Español](docs/i18n/README.es.md) — guía rápida.

## Requirements and limits

- Bun ≥ 1.5 (`bunx`); the installer is bash, so macOS/Linux. Windows is untested.
- One card at a time per working tree; the orchestrator refuses to run on a dirty tree.
- The protocol is harness-agnostic: OpenCode, Claude Code and Codex ship adapters; any other harness maps the
  same four role IDs and profile tiers through its own delegation API.
- The pipeline is opinionated about DDD + contracts + living specs. If your repo has none of that, start with
  `modular monolith` boundaries and the `generic` profile — or, on a brand-new project, let `/roadmap init`
  create those boundaries with you.

## License

MIT © crissacm
