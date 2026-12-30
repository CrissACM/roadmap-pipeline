# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), [SemVer](https://semver.org/).

## [0.3.0] - 2026-12-30

### Added

- **`/roadmap grill`** (protocol Phase 0a) replaces one-question intent intake with a deep
  intent/decision interview: codebase first, dependency-aware decision tree, one question at a time with
  a recommended answer, confirmation playback, and persistence of `Intent` + `Resolved decisions`.
  New playbook `references/grill.md`.
- **Closed planning contract**: the planner emits exact files, signatures, edge cases/adversarial tests,
  focused verification commands and the verbatim official `gates` command(s).
- **Adversarial/boundary coverage and sensitivity probes**: critical invariants require negative tests and
  a targeted condition-inversion probe; the review checklist flags missing boundary coverage as a Blocker.
- **Per-role model tiers**: `tiers` accepts optional `orchestrator`, `planner`, `implementer`,
  `implementer_ui`, `reviewer`, `auditor` and `workers` overrides on top of `deep`/`fast`; the installer
  supports per-role env overrides (`*_MODEL_PLANNER`, `*_MODEL_AUDITOR`, `*_MODEL_REVIEWER`,
  `*_MODEL_IMPLEMENTER`).
- **Static prompt-cacheable role prefixes**: every role prompt starts with static project rules and
  tool routing with no dynamic variables; dispatch and handoffs run in English end-to-end.
- **Harness-agnostic worktrees**: card identity is the branch `pipeline/<ID>` across harnesses; close by
  merge or PR; resume locates the worktree by branch in `git worktree list`.

### Changed

- **Reviewer isolation**: `roadmap-reviewer` receives exclusively three inputs — the planning plan, the
  final `git diff` and the clean test output — never implementer history or intermediate errors.
- **Sole official gate runner**: the reviewer executes the profile's `gates` once per card; the
  implementer runs only focused fast-loop TDD tests.
- `/roadmap` now has ten modes (`init | grill | status | audit | plan | next | review | close | loop | resume`);
  `intent` is replaced by `grill` and `debt` is no longer a `/roadmap` phase. The `pipeline-debt` guard and
  `roadmap-pipeline debt` CLI remain as an optional shortcut-ledger utility.
- Fragment and board templates carry `Resolved decisions`, closed contract fields, focused test evidence and
  reviewer-executed official gates.
- Generic multi-harness adaptation: any delegating harness maps the same four role IDs, profile tiers and
  permission boundaries; OpenCode, Claude Code and Codex remain built-in installer targets.

### Tooling

- Migrated to Bun 1.5 built-in tooling: `bun test`, `bun lint`, `bun check`, `bun fmt` and `bun compile`.
  Removed `oxlint`, `oxfmt` and `typescript` devDependencies, added `bunfig.toml`, and updated CI/publish
  workflows and contributor docs.

## [0.2.0] - 2026-11-07

### Added

- **`/roadmap init`** (protocol Phase 0i): the greenfield entry point. It breaks the bootstrap loop — a new
  repository has no toolchain, so it has no real `gates`, so it cannot pass `roadmap:check` or a Plan Gate.
  Runs in the orchestrator session: interview → event storming → context map + one ADR per irreversible decision
  → `SPEC.md` + contract seed + a drift guard proved red → walking skeleton → profile filled with zero
  placeholders → 3–5 cards. Closes on the **Bootstrap Gate**; brownfield routes to `audit`.
- **`references/inception.md`** playbook and **`references/templates/inception.md`** artifact (≤200 lines),
  both reachable from the router and covered by the skill budget ratchet.
- `init` now seeds `docs/contracts/` and `docs/adr/`, and its final message routes to `/roadmap init` while the
  profile still has placeholders (`/roadmap status` once it is complete).
- **`tests/modes.test.ts`**: the mode table, the command description, the router and the protocol's phase
  headings can no longer drift apart.
- **Worktrees (opt-in)**: a `worktrees` block in the profile (`root`, `base`, `branchPrefix`) puts every card in
  its own `git worktree` on `pipeline/<ID>`; the fragment, the board and both commits travel with it, and the
  close merges and removes it. Playbook: `references/worktrees.md`. `init` adds the root to `.gitignore` only
  when the profile enables it. Absent = the previous behaviour, unchanged.

### Fixed

- `consumers/scripts/pipeline-skill-budget.test.ts` resolved the skill only at `.agents/skills/<name>`, so a
  bare `bun test` from the package root failed. It now also resolves the package layout.

## [0.1.0] - 2026-11-03

### Added

- **Skill** `roadmap-pipeline`: `/roadmap` with ten modes — `intent`, `status`, `audit`, `debt`, `plan`, `next`,
  `review`, `close`, `loop`, `resume`.
- **Four canonical roles**: `flow-auditor`, `roadmap-planner`, `roadmap-implementer`, `roadmap-reviewer`, with a
  multi-harness installer (OpenCode, Claude Code, Codex CLI) that pins model tiers and permission boundaries.
- **Seven-criteria Plan Gate**, including intent presence and minimum necessary design.
- **`0B/0M` review standard** with a finding format (what it does, what goes wrong, how to fix, cost of skipping)
  and a complexity axis for speculative abstraction.
- **Shortcut ledger**: `shortcut: <limit>; upgrade when <condition>` plus `/roadmap debt` harvest.
- **On-disk state**: kanban index, one board per workstream, fragments with a 300-line budget and append-only
  annexes, two-commit close with a hash registry.
- **Workspace profiles** (`generic`, `bun-nestjs-ddd`): paths, gates, graph tools and model tiers live in
  `docs/pipeline/profile.md`, never in the protocol.
- **CLI**: `init`, `check`, `debt`, `install`, `--version`, plus `--dry-run`, `--link`, `--force`, `--skip-agents`.
- **Guards**: fragment budget and annex links, shortcut format, profile integrity, and a ratchet on the skill's
  own hot path.
