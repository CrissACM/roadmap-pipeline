# Inception: [project name]

- **Mode:** greenfield (brownfield → `/roadmap audit`; record the routing and stop)
- **Profile:** `docs/pipeline/profile.md` — placeholders: `none` | `<list>`
- **Slice 0:** `<commit>` | pending
- **Annexes:** `docs/pipeline/inception/` for any payload >20 lines

## 1. Product Intent

- **Actors / who:** ...
- **Jobs / why:** ...
- **Journeys (Given / When / Then):** the three that must work first.
- **Non-goals:** what this project deliberately does not do.

## 2. Event Storming

| Domain Event | Command | Aggregate | Policy |
| :----------- | :------ | :-------- | :----- |

## 3. Context Map

| Context | Responsibility (one sentence) | Public surface | Upstream / downstream |
| :------ | :---------------------------- | :------------- | :-------------------- |

## 4. Decisions (ADR index)

| ID  | Decision | Rejected alternatives | Revisit when |
| :-- | :------- | :-------------------- | :----------- |

## 5. Seed Artifacts

- `SPEC.md`: `<path>` — `<n>` scenarios
- Contract: `<path>` — invariants `<INV-…>`
- Drift guard: `<path>` — proved red on `<date>`

## 6. Cards Emitted

| ID  | Title | Depends on | Intent source |
| :-- | :---- | :--------- | :------------ |

## 7. Open Questions

One line each, with who can answer it.

## Bootstrap Gate

- [ ] Profile: 0 placeholders, every gate green.
- [ ] Context map complete; one ADR per irreversible decision.
- [ ] Spec + contract + drift guard proved red once.
- [ ] Slice 0 committed, end to end.
- [ ] ≥3 cards with Given/When/Then and dependencies.
