# Deep Intent & Decision Interview (`/roadmap grill`)

On-demand playbook for `/roadmap grill <ID | description>`. Runs in the Orchestrator session because every decision recorded belongs to the human; never dispatch to a subagent.

## Purpose

Human intake and decision-tree interview (`grill-me` pattern) for new ideas, features, refactors, or `BLOCKED` cards. Adapts naturally to complexity: 1 quick round if the request is already sharp, or multi-round interrogation when hidden branches, invariants, or edge cases would otherwise force `roadmap-planner` to guess or stop.

## Targets

- **`/roadmap grill <description>`**: explore the codebase, interview until shared understanding, then emit 1+ prioritized backlog card(s) with `Intent` + `Resolved decisions` in the owning board (`Intent source: human`).
- **`/roadmap grill <ID>`**: read the existing card, its fragment (if any), and touched code; grill every unresolved branch or `BLOCKED` decision; update the card's `Intent` block (and unblock it if resolved) for `/roadmap plan <ID>`.

## Interview Rules (Strict)

1. **Codebase first, human second.** Before asking any question, read `docs/pipeline/profile.md`, touched modules, `SPEC.md`, contracts (`docs/contracts/`), relevant ADRs, and prior fragments (`grep`). Never ask anything the repository already answers; state repo facts briefly when they constrain a branch.
2. **Dependency-aware decision tree.** Walk branches in order — settle upstream prerequisites before asking downstream questions:
   - **Trunk (Intent & Scope):** actors, problem, success criteria, explicit non-goals.
   - **Domain & Invariants:** source of truth, state transitions, ownership, failure modes.
   - **Data & Contracts:** API/DTO/schema changes, client/server boundaries, backwards compatibility, migrations.
   - **UX, Edge Cases & Ops:** permissions, empty/error/offline states, concurrency/idempotency, rollout/flags.
3. **One question at a time.** Never dump a multi-question list. Ask the single highest-leverage unresolved branch next.
4. **Recommended answer on every question.** Lead with your recommended option and a 1-sentence rationale grounded in the repo's existing architecture and patterns, so the human can confirm, tweak, or push back.
5. **No premature planning or coding.** Never write production code, file-level edit plans, or `## 2. Technical Plan` — implementation design belongs to `roadmap-planner`. Resolve _what_ must hold and _which constraints/decisions_ bind the planner.
6. **Convergence.** Keep interviewing until every blocking or high-leverage branch is settled, or the human explicitly ends the interview. Never fabricate answers for skipped branches — record them under `Open questions`.

## Convergence & Persistence (Handoff to Planner)

1. **Decision playback (≤250 words).** Before writing to disk, summarize for human confirmation:
   - **Who / why** and **explicit non-goals**.
   - **Core `Given / When / Then` scenarios** (happy path + critical edge/failure cases).
   - **Resolved decisions** (settled branches + rationale; flag any irreversible decision that needs an ADR).
   - **Card breakdown** (1 card or N ordered cards with board prefix and dependencies).
2. **Persist to disk (pipeline state only).** After confirmation:
   - Write or update the card(s) in `docs/pipeline/kanban/<prefix>.md` with the standard `Intent` block (`Intent source: human`) plus a **Resolved decisions:** bullet list.
   - If the decision log exceeds 20 lines, save it in `docs/pipeline/plans/<ID>-grill.md` and link it from the card's `Intent` block so the board stays compact.
   - Keep `docs/pipeline/kanban.md` index counters in sync and commit pipeline state only.
3. **Planner handoff.** `roadmap-planner` copies the card's `Intent` block (and linked grill decisions) into fragment `## 0` verbatim and treats every resolved decision as a fixed constraint.

Close with the standard `/roadmap` output block (`NEXT: /roadmap plan <ID>` or `/roadmap next <ID>`).
