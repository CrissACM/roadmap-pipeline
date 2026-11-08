# Project Init (`/roadmap init`) — greenfield inception

Phase 0i of the protocol. Read this reference only when the mode runs; it is not part of the hot path.

## When it applies

- **Greenfield**: `docs/pipeline/profile.md` exists, but its `sourceRoots` hold no code yet, so `gates` are still
  placeholders and the pipeline cannot reach a Plan Gate.
- **Never brownfield**: if `sourceRoots` already contain code, stop and route to `/roadmap audit <flow...>`.
  Reconstructing a domain you did not design is guesswork with a confident voice.

The mode runs in the Orchestrator session. Every decision it records is the human's: B1 is an interview and B3
is a decision log, so it is never dispatched to a subagent.

## Why the phase exists

`profile.gates` must be real commands, and the profile guard fails while placeholders remain. An empty
repository has no toolchain, so no gate can run, so the pipeline is blocked on itself: it needs a toolchain to
have gates and a plan to have a toolchain. `/roadmap init` breaks that loop by producing, in one phase, the
smallest project that can pass its own gates.

## B1 — Product intent (interview)

One question at a time; look before asking; never invent a who/why.

1. Actors and the jobs they hire this product for.
2. The first three journeys that must work, as `Given / When / Then`.
3. Non-goals, written down: they bound B2 as much as the goals do.
4. Play the whole thing back in ≤200 words and let the human correct it. Anything you inferred is labelled.

One round is the budget, exactly like Phase 0a. Design belongs to B2/B3, not here.

## B2 — Event storming

Cheap, textual, and it yields the artifacts the rest of the pipeline consumes.

| Ask                         | Becomes                                         |
| :-------------------------- | :---------------------------------------------- |
| Domain Events (past tense)  | `SPEC.md` scenarios and Domain Event signatures |
| Commands                    | Application commands + contract §3              |
| Aggregates                  | Bounded Context candidates                      |
| Policies ("when X, then Y") | Application services and subscribers            |
| Hot spots and disagreements | ADRs in B3                                      |

Rules: one note, one sentence; events in past tense; no persistence, no transport and no framework names at this
stage. A candidate earns its own module only when it owns its own language — otherwise it is a module inside one.

## B3 — Context map and ADRs

Every irreversible decision gets `docs/adr/ADR-00X.md`:

- status, date and deciders;
- context and the forces;
- the decision, in one sentence;
- rejected alternatives and why they lost;
- consequences: what gets easier, what gets harder;
- **revisit trigger**: the observable condition that reopens the decision.

Irreversible in practice: language and runtime, persistence, auth and tenancy, event delivery, deployment
target, and any public contract consumed by something you do not control. Reversible choices belong in the plan,
not in an ADR.

## B4 — Spec and contract seed

For the **first** context only:

1. `SPEC.md` with ≥3 `Given / When / Then` scenarios (template in `contract-guards.md`).
2. `<contracts>/<module>.contract.md` with invariants, commands, queries and typed error codes.
3. One **drift guard**: break the contract once, prove the guard fails, restore it. A guard you never saw fail is
   decoration.

Never seed contracts for contexts you have not stormed: an empty contract is worse than a missing one, because
it looks like an agreement.

## B5 — Walking skeleton (slice 0)

The thinnest path that is real: one entry point → application → domain → persistence, a test at every boundary,
and authorization on the entry point. No stub that returns a constant.

Then fill the profile — `moduleRoot`, `layers`, `contracts`, `specs`, `gates`, `graph`, `tiers` — with zero
placeholders, and prove `bun run roadmap:check` green. Gates run in order, fastest first.

Slice 0 is deliberately small: it exists to make the gates real, not to ship a feature.

## B6 — Emit cards

3–5 cards, each with an `Intent` block (`Intent source: human`), on one board, index in sync, ordered so every
card's dependencies are already in the Done registry or earlier in the backlog. Then `/roadmap loop`.

## Bootstrap Gate

- [ ] `profile.md` has zero placeholders and every `sourceRoots` entry exists.
- [ ] Every gate in the profile runs green on the slice-0 commit.
- [ ] Context map: each context has a one-sentence responsibility and a public surface, or one ADR says
      "single context".
- [ ] One ADR per irreversible decision, each with a revisit trigger.
- [ ] First context has `SPEC.md`, a contract, and a drift guard **proved red once**.
- [ ] Slice 0 is committed and end to end.
- [ ] ≥3 cards with `Given / When / Then`, priorities and dependencies.
- [ ] `docs/pipeline/inception.md` ≤200 lines (`references/templates/inception.md`), annexes for long payloads.

Any unchecked line is `BLOCKED`, exactly like a Plan Gate. Do not "continue and fill it later": the first card
would plan against a profile that does not describe the project.

## Anti-patterns

- Storming every context before writing any code: big design up front with extra steps.
- Seeding contracts for contexts that do not exist yet.
- A drift guard that has never failed.
- A walking skeleton that stubs the domain "for now".
- Turning the interview into a design session.
