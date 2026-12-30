# Methodology

This document explains _why_ the pipeline is shaped the way it is. The normative protocol lives in the skill
([`skills/roadmap-pipeline/references/pipeline-protocol.md`](../skills/roadmap-pipeline/references/pipeline-protocol.md));
this is the reasoning behind it.

## The triad

| Level             | Method                | Artifact                                                 | Question it answers                   |
| :---------------- | :-------------------- | :------------------------------------------------------- | :------------------------------------ |
| Internal model    | DDD + CQRS + ROP      | Aggregates, Value Objects, Domain Events, `Result<T, E>` | What is true regardless of transport? |
| Front integration | SDD / contract-driven | `docs/contracts/<module>.contract.md` + drift guards     | What may a consumer rely on?          |
| Product alignment | BDD / living specs    | `SPEC.md` with Given/When/Then                           | What must the user observe?           |

Each level has a guard: layer rules for DDD, drift guards for the contract, scenario/invariant links for the
spec. A change that updates one without the others is a Blocker, not a style issue.

## Why four roles

| Role                  | Tier | Access                            | Why it is separate                                                                                                             |
| :-------------------- | :--- | :-------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| `flow-auditor`        | fast | read-only                         | Discovery has no business writing. Parallel readers scale; a writer in the swarm corrupts the board.                           |
| `roadmap-planner`     | deep | writes `docs/pipeline/**`         | Planning is where ambiguity is expensive. It must not be able to "fix it while planning".                                      |
| `roadmap-implementer` | fast | writes code                       | Execution is mechanical _because_ the plan is closed. A fast model is enough and cheaper.                                      |
| `roadmap-reviewer`    | deep | writes `docs/pipeline/**` + shell | A fresh session with only plan + final diff + clean test output can certify independence; it is the sole official gate runner. |

`deep`/`fast` are the default tiers; optional per-role keys override them. Permissions are part of the contract,
not advice: a prompt is not a security boundary. On OpenCode the installer writes deny rules; on Claude Code it
restricts `tools`; on Codex the role prompt is the only boundary, so keep the working tree clean and review the
diff anyway. Any other harness maps the same role IDs, tiers and access levels through its own delegation API.

## Why a project init phase

The pipeline assumes a workspace that already has a toolchain: `profile.gates` must be real commands, and the
profile guard fails while placeholders remain. A brand-new repository has neither, so the process is blocked on
itself — it needs a toolchain to have gates and a plan to have a toolchain.

`/roadmap init` (protocol Phase 0i) breaks the loop in one phase, and only on greenfield:

| Step                | Artifact            | Gate                                                      |
| :------------------ | :------------------ | :-------------------------------------------------------- |
| B1 Intent           | `inception.md` §1   | three journeys as Given/When/Then                         |
| B2 Event storming   | §2                  | one sentence of responsibility per candidate context      |
| B3 Map + ADRs       | §3, `docs/adr/`     | one ADR per irreversible decision, with a revisit trigger |
| B4 Spec + contract  | `SPEC.md`, contract | drift guard proved red once                               |
| B5 Walking skeleton | slice 0             | every gate in the profile green, zero placeholders        |
| B6 Cards            | board + index       | ≥3 cards with intent and dependencies                     |

Brownfield is deliberately out of scope: reconstructing a domain you did not design is guesswork with a
confident voice. Existing code goes to `/roadmap audit`, which derives findings from the implementation.

## Why grill

A single one-question intake leaves hidden branches for the planner to guess or block on. `/roadmap grill`
explores the repository first, walks a dependency-aware decision tree one question at a time with a recommended
answer, and records `Intent` + `Resolved decisions` on the card. It stops at _what_ must hold and _which
constraints bind the plan_; implementation design stays with the planner.

## Why one worktree per card

The serial queue makes the shared tree a liability: an abandoned card leaves residue, a dirty tree stalls
everything behind it, and the reviewer may audit a tree that already contains the next change. With
`worktrees` in the profile, the card gets its own checkout and branch, so:

- the base tree stays clean and is only written by the merge;
- a card can be abandoned with `git worktree remove` and the branch kept for inspection;
- `resume` has an unambiguous answer: locate `pipeline/<ID>` in `git worktree list`;
- the reviewer audits exactly the code that will merge or open as a PR, state included.

The cost is a checkout and a merge per card, which is why it is opt-in. Parallel cards are a different problem —
they need a single writer for the kanban index and a merge queue for the boards, and without them the registry
would lie. Until that exists, isolation is per card and the pipeline stays serial.

## Why state on disk

Conversation memory does not survive compaction. Real sessions have re-implemented work whose commits already
existed. The pipeline keeps four artifacts:

- **Kanban index** — the mirror of what is in progress and blocked.
- **One board per workstream** — the source of truth for cards with that ID prefix.
- **Fragments** — intent, plan, execution evidence, review verdicts and closure, one file per card.
- **Git** — the hash registry that proves each closed card exists.

`/roadmap resume` reads those four and recovers the exact phase. Nothing is reconstructed from chat.

## The `0B/0M` standard

A card is approved only with **zero Blockers and zero Majors**:

- **Blocker**: broken invariant, layer violation, contract drift, false-positive test, regression, security leak.
- **Major**: wrong error model, mutable Aggregate state, coupling, `any`, unnecessary complexity, unmarked shortcut.
- **Follow-up**: out of scope; goes to `## 6` and the board.

Every finding must state: what the code does, what goes wrong, how to fix it, and what happens if it is skipped.

## Evidence, not claims

A test written after the fact proves nothing: it passes immediately and encodes whatever the code already does.
The implementer must show the test failing without the production change (temporary `git stash`), then passing
with it, and run a sensitivity probe on critical invariants (invert the decisive condition and confirm the test
fails). The implementer runs only focused fast-loop TDD tests. The fresh reviewer receives exclusively the plan,
the final diff and the clean test output, and executes the profile's official `gates` once per card; a gate nobody
executed is not a gate.

## The smallest complete change

The reviewer's checklist has a necessity axis, because correctness is not enough:

- Reuse before invention: a parallel implementation of something the repo already has is a Major.
- No speculative generality: a new abstraction, option, config or dependency needs a second consumer.
- Deliberate limits are allowed, but marked `shortcut: <the limit>; upgrade when <condition>`; the optional
  `roadmap-pipeline debt` utility reports them and an unmarked shortcut is a Major.

## Budgets

| Artifact                  |    Budget | Enforced by                         |
| :------------------------ | --------: | :---------------------------------- |
| Fragment                  | 300 lines | `pipeline-fragment-budget.test.ts`  |
| Inception record          | 200 lines | `references/templates/inception.md` |
| Skill router (`SKILL.md`) |  40 lines | `pipeline-skill-budget.test.ts`     |
| Protocol (hot path)       | 200 lines | `pipeline-skill-budget.test.ts`     |
| Role prompt               |  40 lines | `pipeline-skill-budget.test.ts`     |

The budgets exist because instructions dilute: the more rules a model reads, the less each one is followed.
A new rule must declare its tier (router, protocol, role, reference) and what it compresses or displaces.
Verbatim output goes to annexes; the fragment keeps commands and numbers.

## Non-goals

- **Not a chat workflow.** It does not "keep the plan in mind"; it writes it down.
- **Not a test framework.** It runs the commands the profile declares, never invents one.
- **Not stack-specific.** The protocol names no framework; the profile does.
- **Not a memory plugin.** Cross-session memory is rejected for the reviewer by design.
- **Not harness-specific.** Roles, tiers and gates are harness-agnostic; the profile and dispatch adapter bind them.
