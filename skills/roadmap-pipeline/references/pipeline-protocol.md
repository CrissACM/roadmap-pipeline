---
name: roadmap-pipeline
description: >-
  Batch-oriented autonomous delivery workflow driven by DDD + SDD (Contract-Driven) + BDD (Living Specs)
  with multi-agent orchestration over a persistent Kanban board and dynamic task fragments: Grill Interview
  (human intent & decisions before cards), Discovery Swarm (parallel read-only auditors), Planner (deep tier), Implementer
  (fast tier with strict Red->Green TDD and focused tests), and Reviewer (deep tier in a fresh session enforcing
  0B/0M). Use when capturing intent, auditing E2E flows, building complex features, executing refactors,
  resolving bug batches, or synchronizing backend/frontend contracts.
---

# Roadmap Pipeline (DDD + SDD + BDD & Multi-Agent Kanban)

Normative protocol for autonomous feature delivery and codebase audits in cohesive batches, with strict
quality gates, model tiering, DDD, and context hygiene backed by on-disk state.

---

## 1. Methodological Triad (`DDD + SDD + BDD`)

| Level                 | Methodology               | Location                                                         | Purpose & Core Rules                                                                                                                                                                                          |
| :-------------------- | :------------------------ | :--------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Internal Modeling** | **DDD + CQRS + ROP**      | `<moduleRoot>/domain/` & `application/` (see the profile)        | Aggregates, Value Objects, Domain Events, strict Command/Query separation, and _Railway Oriented Programming_ (`Result<T, E>` with typed domain errors — never raw unhandled exceptions for domain failures). |
| **Front Integration** | **SDD / Contract-Driven** | `<contracts>/<module>.contract.md` & guard tests                 | The backend models in DDD and exports a formal contract consumed by web/admin agents. Protected by automated _drift-guards_ for schemas, DTOs, and enums.                                                     |
| **Product Alignment** | **Living Specs / BDD**    | `SPEC.md` inside each module (`<moduleRoot>/SPEC.md` by default) | Living business rules in Ubiquitous Language using **Given / When / Then** scenarios.                                                                                                                         |

> Templates and guard tests (`SPEC.md`, module contract, enum drift-guard, coverage guard): [references/contract-guards.md](contract-guards.md).
> `0B/0M` layer-by-layer review checklist: [references/ddd-code-review.md](ddd-code-review.md).
> Artifact templates (fragment, kanban index, workstream board): [references/templates/](templates/).
> Boundary rules and Bounded Context anatomy: companion `ddd-architecture` skill, when installed.

### 1.1 Workspace Profile (`docs/pipeline/profile.md`)

The protocol never names a stack. Every consumer declares its paths, gates and tools in one file, created by
`roadmap-pipeline init`; roles use those values verbatim and never invent a command.

```json pipeline-profile
{
  "version": "0.3.0",
  "moduleRoot": "src/<module>",
  "layers": ["domain", "application", "infrastructure", "presentation"],
  "sourceRoots": ["src"],
  "contracts": "docs/contracts/<module>.contract.md",
  "specs": "<moduleRoot>/SPEC.md",
  "gates": ["<your test command>"],
  "graph": [],
  "tiers": { "deep": "", "fast": "" }
}
```

Missing or unparsable profile → `BLOCKED` at the Plan Gate; the Orchestrator proposes `roadmap-pipeline init`.

---

## 2. Orchestrator Invocation Modes

The single entrypoint is `/roadmap` (`commands/roadmap.md`): `$ARGUMENTS` = `<mode> [targets...]`, run in the current session with the `build` agent, so the Orchestrator can commit and dispatch subagents. Targets and required actions per mode are defined **only** there.

Mode semantics: `init` → §5 Phase 0i · `grill` → §5 Phase 0a ([grill.md](grill.md)) · `audit` → §5 Phase 0b · `next`/`loop` → §5 Phases 2–5 · `plan` → §5 Phase 2 · `review` → §5 Phase 4 · `close` → §5 Phase 5 · `resume` → §7 · `status` → read-only (index + owning board + `git status` + `git worktree list`).

---

## 3. Operating Principles & Multi-Harness Dispatch

1. **Stateless Orchestrator (disk-backed state).** The Orchestrator never accumulates implementation work in its own context and never relies on chat history. State lives in four artifacts: the **Kanban Index** (`docs/pipeline/kanban.md`), one **Workstream Board** per ID prefix (`docs/pipeline/kanban/<prefix>.md`), **Dynamic Task Fragments** (`docs/pipeline/fragments/<ID>.md`), and git history (hash registry). Board resolution follows the card ID (`ORD-01` → `kanban/ord.md`) and is enforced by the command's orchestrator rules.
2. **Subagent dispatch & model tiering.** The 4 canonical roles (`flow-auditor`, `roadmap-planner`, `roadmap-implementer`, `roadmap-reviewer`) are authored once in [`references/roles/`](roles/) and translated into each harness by the idempotent [`scripts/install-harnesses.sh`](../scripts/install-harnesses.sh); never edit generated files by hand.
   - **Tier contract**: profile `tiers.fast` is the default for the implementer/auditor and `tiers.deep` the default for planner/reviewer; optional per-role keys (`planner`, `auditor`, `reviewer`, `implementer`, `orchestrator`, `workers`) override them. The installer writes them into the agent files so a parent session cannot silently downgrade. Empty tier = harness default, never a silent downgrade to a free model.
   - **Free-limit fallback**: on a free-limit/rate-limit error, re-dispatch the same role with the profile's paid fallback and note it in §3; if the Orchestrator's own session hits the limit, ask the user to raise the tier and continue from disk (`/roadmap resume`).
   - **Prompt caching & dispatch**: keep static project/architecture rules at the top of every role prompt with no dynamic variables (timestamps, IDs); dispatch payloads, briefs and handoffs in English end-to-end (paths/signatures/literals verbatim). **`access`** is enforced by harness permissions, not by the prompt: the auditor has no write/shell, planner and reviewer write only under `docs/pipeline/`, the implementer alone touches production code.
3. **Auditable TDD evidence (`Red -> Green`).** Every fix or feature must prove the new/updated test fails without the production implementation (before writing it, or via a temporary `git stash` on production changes) and passes with it. Critical invariants and trust boundaries also get a sensitivity probe: mutate or invert the decisive condition once, confirm the test fails, then restore it.
4. **Tool honesty.** This workspace is not required to be graph-indexed. Roles use the graph when `.codegraph/` or a `codebase-memory-mcp` project exists and fall back to bounded `read`/`grep` when it does not, stating which case applies. No role ever claims graph evidence it did not collect; `graph=0` is a valid audit line on an unindexed repo.
5. **One card, one worktree.** When the profile declares `worktrees`, the card runs in its own worktree on `pipeline/<ID>`: the base tree stays clean, the close merges it (or opens a PR), and `resume` re-enters it. Playbook: [references/worktrees.md](worktrees.md).

---

## 4. End-to-End Flow

```text
/roadmap grill (human) ..... card with Intent + Resolved decisions
Kanban (index + owning board) -> planner -> Plan Gate -> implementer (focused TDD) -> fresh reviewer (official gates)
  B > 0 or M > 0 ............ implementer (max 2 iterations, then stop)
  Human decision ............ card -> Blocked / Human Supervision
  APPROVE (0B/0M) ........... functional commit -> hash-registry commit -> Kanban
```

---

## 5. Execution Phases

### Phase 0i: Project Init (`/roadmap init`, greenfield only)

Runs once per project, in the Orchestrator session: every decision it records is the human's, so it is never
dispatched. **Brownfield** (code in `sourceRoots`) is out of scope: route to `/roadmap audit`. It exists because
`gates` cannot be real before a toolchain exists — see the playbook: [references/inception.md](inception.md).

1. **B1 Intent**: actors, jobs, the first three Given/When/Then journeys and the non-goals, played back in ≤200 words.
2. **B2 Event storming**: events → commands → aggregates → policies; one sentence of responsibility per context.
3. **B3 Map + ADRs**: `docs/adr/ADR-00X.md` per irreversible decision, each with a revisit trigger.
4. **B4 Seed**: the first `SPEC.md`, the first contract, and a drift guard **proved red once**.
5. **B5 Skeleton**: one end-to-end path with a test per boundary; then fill the profile and prove every gate green.
6. **B6 Cards**: 3–5 with `Intent source: human`, one board, index in sync, ordered by dependency.

Record it in `docs/pipeline/inception.md` ([template](templates/inception.md), ≤200 lines). The **Bootstrap Gate** (playbook, 8 checks) closes the phase; any unchecked line is `BLOCKED`, exactly like a Plan Gate.

### Phase 0a: Deep Intent & Decision Interview (`/roadmap grill`)

Runs in the Orchestrator session because the human is present; it is the only phase that asks questions. Playbook: [references/grill.md](grill.md). Explore the codebase first, walk the decision tree one question at a time with a recommended answer until converged, confirm a ≤250-word playback, and persist the card's `Intent` + `Resolved decisions` block (`Intent source: human`) in the owning board. The Planner copies it into fragment `## 0` verbatim; Plan Gate criterion 0 verifies it.

### Phase 0b: Flow Discovery Swarm (E2E audits and large epics)

1. **Partition** the primary actors and end-to-end journeys across modules.
2. **Swarm**: spawn parallel `flow-auditor` subagents (e.g. 4 per flow, split by stage or module) auditing `SPEC.md` + contracts against the implementation. Every dispatch carries exactly three things — the routing contract, the tool-honesty rule and the audit line already live in the role prompt — `Target` (the flow/stage slice and its modules), `Graph project` (the `list_projects` entry whose `root_path` contains the workspace, only when indexed) and `Output contract` (findings with `path:LXX` + violated invariant + the `tools:` audit line). In an indexed repo, a report built on grep/read with zero graph calls is re-dispatched once with the routing contract restated; a second failure is recorded in the board, not accepted silently.
3. **Kanban initialization**: consolidate findings into stable IDs (`ORD-01`, `ORD-02`, ...), batch items that touch the same Aggregate/module, assign a workstream prefix per batch, write one board per prefix plus the index, then commit (`chore(pipeline): initialize kanban and discovery findings`). Existing `Intent source: human` blocks are never overwritten by the swarm.

### Phase 1: Specification & Contract (`SPEC.md` + `<contracts>/<module>.contract.md`)

Before implementing a feature or fixing an architectural gap, make the specification explicit: `SPEC.md` (BDD, Given/When/Then) and the module contract (SDD/DDD published language). Both templates live in [references/contract-guards.md](contract-guards.md); do not inline them here.

### Phase 2: Planning & Plan Gate (Planner)

The Orchestrator picks the next item (or cohesive batch) from the board and delegates to `roadmap-planner`; the planner owns analysis, design, migrations, and follow-ups. When the profile enables worktrees, the Orchestrator opens the card's worktree on `pipeline/<ID>` from a clean base tree and runs the whole card there, itself included ([worktrees.md](worktrees.md)).

**Recall first (no extra tooling).** Before designing, the planner searches previous decisions for the affected module, invariants and Aggregate — `grep -rn "<INV-…>\|<module>\|<Aggregate>" docs/pipeline/fragments <contracts> docs/pipeline/kanban` plus the board's Done registry — and records one line in `## 2`: `Prior art: <ID> (<what happened and why it was rejected>)` or `Prior art: none`. A design that contradicts a previously rejected one is `BLOCKED` until it states what is different this time.

**Plan Gate** (`0 blockers / 0 ambiguity`, seven checks) — the Orchestrator verifies all of them before invoking the Implementer:

- [ ] **Intent present**: fragment `## 0` filled from the card (`who/why` + Given/When/Then + resolved decisions), or `Intent source: finding <ID>` with the violated invariant.
- [ ] **Exact files & verification command**: exact paths to create/modify under `moduleRoot` and verbatim `gates` command(s).
- [ ] **Closed contracts & edge cases**: exact function/interface/Command/Event/error (`Result<T, E>`) signatures and edge cases.
- [ ] **Red → Green test strategy**: exact unit, integration/auth, and drift-guard cases that must fail before and pass after.
- [ ] **Zero open architectural decisions**: no "consider whether…", "maybe…".
- [ ] **Minimum necessary design**: a `Design ladder:` line states what was reused (existing helper/pattern, stdlib, platform, installed dependency), and every new dependency or abstraction has a second consumer or a one-line justification.
- [ ] **Within budget**: fragment ≤300 lines and every annex link resolves (§6.D).

### Phase 3: Execution & Field Notes (Implementer)

Once the Plan Gate passes, the Orchestrator moves the card to `IN_PROGRESS` and delegates to `roadmap-implementer`, which owns the TDD cycle, contract/spec updates, and focused TDD test runs (the Reviewer owns the official profile gates). The Orchestrator only verifies the handoff line.

The implementer ships the **smallest complete change**: it reuses what the codebase already has, adds no dependency or abstraction the plan does not justify, and never cuts validation, error handling, security or any gate below.

The Implementer runs only focused TDD tests for the touched suites (fast-loop commands; incremental, no packaging, never the full native suite) and never runs the official profile `gates` list; it never creates the closing commit, leaves the tree ready for audit, and records execution notes, test metrics, migrations, and touched contracts in the fragment.

### Phase 4: Independent Fresh-Session Review (Reviewer)

On implementer completion the Orchestrator moves the card to `IN_REVIEW` and spawns a **fresh** `roadmap-reviewer`, which reads the code the diff touches (not only the diff), inspects `git diff`, reads the fragment, independently executes the profile's `gates` verbatim as sole official gate runner once per card (plus narrower suites), and classifies findings under `0B/0M` (definitions: [references/ddd-code-review.md](ddd-code-review.md)).

**Independence is a gate, not a preference.** Never pass implementer conversation history or intermediate errors; pass **exclusively three inputs**: (1) the planning plan, (2) the final `git diff`, and (3) the clean test output. No cross-session memory may be injected.

**Orchestrator decision tree:**

- **`APPROVE (0B/0M)`** → Phase 5.
- **`B > 0` or `M > 0`** → re-invoke the Implementer on the same fragment (max 2–3 iterations before escalating).
- **Human supervision required** → document the decision in the fragment, move the card to `Blocked / Human Supervision`, continue with an independent item or notify the user.

### Phase 5: Two-Commit Close & Triage

1. **Commit 1 — Functional** (code + tests + `SPEC.md` + contracts), message `ORD-01 + ORD-02: <concise domain/contract summary>`; capture `git rev-parse --short HEAD`.
2. **Triage & stamp**: write `APPROVE (0B/0M)` under `**Final Verdict:**` and the short hash under `**Commit:**` in the fragment; move the card to the board's `✅ Completed & Hash Registry (Done)` table with its hash; promote approved `## 6. Follow-ups` as new cards in the matching board's backlog.
3. **Commit 2 — Pipeline state**: stage the fragment, its annexes (`docs/pipeline/fragments/<ID>/**`), the board and the index (when counters or the mirror changed); message `chore(pipeline): record commit hash (<ID>)`; leave the tree 100% clean. With worktrees, both commits land on `pipeline/<ID>`; the close then merges it into the base branch (or opens a PR) and removes the worktree ([worktrees.md](worktrees.md)).

---

## 6. State Artifacts & Budget

**A/B/C — templates.** `references/templates/fragment.md` (§A), `kanban-index.md` (§B) and `workstream-board.md` (§C). Read the template when creating or restructuring an artifact; never keep an inline copy anywhere else.

### D. Fragment Size Budget & Annexes (300 lines)

The fragment is an **index of decisions and verdicts, not a log**. Hard budget: **300 lines** for `docs/pipeline/fragments/<ID>.md`, enforced by `pipeline-fragment-budget.test.ts` (ratchet: fragments written before this rule may only shrink).

**Stays in the fragment**: §0 intent + origin; §1 problem + invariants; §2 closed decisions (`D<n>`: decision + exact paths/signatures), `Prior art` and `Design ladder` + scope table; §3 one row per iteration + Red→Green evidence + focused tests as command → result; §4 verdicts + official gates as command → result + findings table; §5 closure registry; §6 open follow-ups, one line each.

**Annexes** (`docs/pipeline/fragments/<ID>/`, append-only): `plan-payloads.md` for payloads >20 lines, `iterations/<n>.md` for a closed iteration plus its verbatim output, `full-<date>.md` for the byte-identical archive a rewrite requires, and `README.md` as the annex index with the archived sha256.

**Rules.** Verbatim output and any payload >20 lines live in the annex, never inline; closed iterations rotate at
every hand-off; rewriting to fit requires a byte-identical `full-<date>.md` archive first; annexes are
append-only and `README.md` indexes them with the archived sha256; every anchor must resolve.

---

## 7. Clean-Context Resume Protocol (`/roadmap resume`)

1. **Physical state**: run `git status`, `git log -n 5 --oneline` and `git worktree list`; read `docs/pipeline/kanban.md` and, when a card is active, its board.
2. **Active transaction recovery**: enter the worktree for `pipeline/<ID>` first when it exists ([worktrees.md](worktrees.md)); then, if a card is `IN_PROGRESS`/`IN_REVIEW`, open its fragment — `## 3` filled and `Final Verdict` blank → dispatch `roadmap-reviewer`; unresolved `B > 0`/`M > 0` → dispatch `roadmap-implementer`; verdict `APPROVE (0B/0M)` without its commits → Phase 5.
3. **Queue advancement**: with a clean tree and no active transaction, take the next item (or cohesive batch) from `Prioritized Backlog` and dispatch `roadmap-planner`.
4. **Card source**: a backlog card with `Intent source: human` and no fragment → `/roadmap plan <ID>`; a fragment with `## 0` empty is `BLOCKED` (criterion 0).
